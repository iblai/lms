'use client';

import { useCallback, useMemo, useState } from 'react';
import { useGetUserMetadataQuery, useUpdateUserMetadataMutation } from '@iblai/iblai-js/data-layer';

import { config } from '@/lib/config';

import type { TourAudience } from './tour-steps';

/** Bump to show a reworked tour again to people who finished the previous one. */
export const PRODUCT_TOUR_VERSION = 1;

/**
 * `product` is the first-visit tour, from Home into a course. `course` is its
 * last part on its own, for people who open a course without having seen it.
 */
export type TourId = 'product' | 'course';

export type TourOutcome = 'finished' | 'skipped';

/** What is stored on the user's metadata, under `public_metadata[tourMetadataKey(...)]`. */
export type ProductTourRecord = {
  status: TourOutcome;
  version: number;
  completed_at: string;
};

/**
 * The `public_metadata` key: `<appName>-<tour>-tour` for the user tour, e.g.
 * `skills-product-tour`, and `<appName>-admin-<tour>-tour` for the admin one,
 * so seeing one never hides the other. Mirrored in `e2e/utils/product-tour.ts`.
 */
export function tourMetadataKey(tour: TourId, audience: TourAudience = 'user'): string {
  const app = config.settings.appName() || 'skills';
  return audience === 'admin' ? `${app}-admin-${tour}-tour` : `${app}-${tour}-tour`;
}

/** Parse a stored value; anything this code did not write reads as "not seen". */
export function readTourRecord(value: unknown): ProductTourRecord | null {
  if (!value || typeof value !== 'object') return null;
  const { status, version, completed_at } = value as Record<string, unknown>;
  if (status !== 'finished' && status !== 'skipped') return null;
  return {
    status,
    version: typeof version === 'number' ? version : 0,
    completed_at: typeof completed_at === 'string' ? completed_at : '',
  };
}

/**
 * Which of this audience's tours the user has been through. Read from, and written to, the
 * user's metadata (`useUpdateUserMetadataMutation`), so it follows the account
 * across browsers and devices instead of one browser's storage.
 */
export function useTourCompletion(username: string | null | undefined, audience: TourAudience) {
  const { data, isLoading, isError } = useGetUserMetadataQuery(
    { params: { username: username ?? '' } },
    { skip: !username },
  );
  const [updateUserMetadata] = useUpdateUserMetadataMutation();
  type UpdatePayload = Parameters<typeof updateUserMetadata>[0];
  // Optimistic: a tour must not come back while the save is in flight, or if it fails.
  const [localRecords, setLocalRecords] = useState<Record<string, ProductTourRecord>>({});

  // The SDK types `public_metadata` as the profile fields; it is a free-form bag server-side.
  const publicMetadata = useMemo(
    () => ({ ...(data?.public_metadata as Record<string, unknown> | undefined), ...localRecords }),
    [data, localRecords],
  );

  const isCompleted = (tour: TourId) => {
    const record = readTourRecord(publicMetadata[tourMetadataKey(tour, audience)]);
    return !!record && record.version >= PRODUCT_TOUR_VERSION;
  };

  const markCompleted = useCallback(
    async (tours: TourId[], status: TourOutcome) => {
      const record: ProductTourRecord = {
        status,
        version: PRODUCT_TOUR_VERSION,
        completed_at: new Date().toISOString(),
      };
      const records = Object.fromEntries(
        tours.map((tour) => [tourMetadataKey(tour, audience), record]),
      );
      setLocalRecords((previous) => ({ ...previous, ...records }));
      if (!username) return;
      try {
        // Partial update, like the start page's; merged because the endpoint
        // replaces `public_metadata` wholesale.
        await updateUserMetadata({
          username,
          public_metadata: { ...publicMetadata, ...records },
        } as unknown as UpdatePayload).unwrap();
      } catch (error) {
        console.error('[product-tour] Could not save the tour outcome to the user metadata', error);
      }
    },
    [username, audience, publicMetadata, updateUserMetadata],
  );

  return {
    completed: { product: isCompleted('product'), course: isCompleted('course') },
    /** True until the user's metadata has been read; the tour must not start before. */
    isLoading: !!username && isLoading,
    /** The metadata could not be read, so whether a tour was seen is unknown. */
    isError: !!username && isError,
    markCompleted,
  };
}
