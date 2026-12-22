/**
 * Product tour helpers (components/product-tour).
 *
 * The first-visit tour, and its in-course part for people who open a course
 * directly, start on their own, once per user, and their overlay blocks the
 * rest of the page. Admins get their own version of both. Whether each was
 * seen lives on the user's metadata (`public_metadata["skills-product-tour"]`
 * and `["skills-course-tour"]`, `["skills-admin-product-tour"]` and
 * `["skills-admin-course-tour"]` for admins), so the auth setup marks all four
 * there; Journey 38 replays them with `?tour=1`.
 *
 * The SDK reads that metadata from DM and writes `public_metadata` to the edX
 * plugin endpoint through DM's edX proxy (`{dm}/v1/lms/...`, the LMS runs with
 * `edxProxy: true`), authorised with the same DM token as the read.
 */
import { expect, type Page, type Response } from '@playwright/test';
import { getCurrentTenant } from './navigation';

/** Mirror `tourMetadataKey()` in components/product-tour/use-tour-completion.ts. */
export const PRODUCT_TOUR_METADATA_KEY = 'skills-product-tour';
export const COURSE_TOUR_METADATA_KEY = 'skills-course-tour';
export const ADMIN_PRODUCT_TOUR_METADATA_KEY = 'skills-admin-product-tour';
export const ADMIN_COURSE_TOUR_METADATA_KEY = 'skills-admin-course-tour';
const TOUR_METADATA_KEYS = [
  PRODUCT_TOUR_METADATA_KEY,
  COURSE_TOUR_METADATA_KEY,
  ADMIN_PRODUCT_TOUR_METADATA_KEY,
  ADMIN_COURSE_TOUR_METADATA_KEY,
];

const USER_METADATA_READ_PATH = '/api/core/users/metadata/proxy/';
const USER_METADATA_WRITE_PATH = '/v1/lms/api/ibl/users/manage/metadata/';

export const isUserMetadataResponse = (response: Response, method: 'GET' | 'POST'): boolean =>
  response.url().includes(method === 'GET' ? USER_METADATA_READ_PATH : USER_METADATA_WRITE_PATH) &&
  response.request().method() === method;

/** The proxied write URL, on the same DM base (path prefix included) as the read. */
function userMetadataWriteUrl(readUrl: string, username: string): string {
  const base = readUrl.slice(0, readUrl.indexOf(USER_METADATA_READ_PATH));
  return `${base}${USER_METADATA_WRITE_PATH}?username=${encodeURIComponent(username)}`;
}

export type CapturedUserMetadata = {
  /** Full URL of the app's own DM metadata read, `?username=` included. */
  url: string;
  authorization: string;
  body: Record<string, any>;
};

/**
 * Remember the app's own user-metadata GET (URL, auth header, payload). It
 * carries everything a direct call to the same endpoint needs, so the tests
 * need no LMS host or token configuration of their own. Attach before the
 * first navigation.
 */
export function trackUserMetadata(page: Page) {
  let latest: CapturedUserMetadata | null = null;

  const capture = async (response: Response): Promise<CapturedUserMetadata | null> => {
    if (!isUserMetadataResponse(response, 'GET') || !response.ok()) return null;
    const headers = await response.request().allHeaders();
    latest = {
      url: response.url(),
      authorization: headers['authorization'] ?? '',
      body: await response.json().catch(() => ({})),
    };
    return latest;
  };

  page.on('response', (response) => {
    void capture(response).catch(() => undefined);
  });

  return {
    /** The latest capture, or the next successful GET when none has happened yet. */
    async current(timeout = 60_000): Promise<CapturedUserMetadata> {
      if (latest) return latest;
      const response = await page.waitForResponse(
        (candidate) => isUserMetadataResponse(candidate, 'GET') && candidate.ok(),
        { timeout },
      );
      return (await capture(response)) ?? (latest as CapturedUserMetadata);
    },
  };
}

/**
 * Mark every tour as seen on the user's metadata through the same proxied
 * write the app uses. Keeps existing records; no-op when all are there.
 */
export async function markProductTourSeen(
  page: Page,
  tracker: ReturnType<typeof trackUserMetadata>,
): Promise<void> {
  const metadata = await tracker.current();
  const publicMetadata: Record<string, any> = metadata.body?.public_metadata ?? {};
  const missing = TOUR_METADATA_KEYS.filter((key) => !publicMetadata[key]);
  if (missing.length === 0) return;

  const username: string =
    metadata.body?.username ?? new URL(metadata.url).searchParams.get('username') ?? '';
  expect(username, 'username missing from the user metadata').toBeTruthy();
  const tenant = await getCurrentTenant(page);

  // DM's edX proxy learns the tenant and user from these headers, not the token.
  const response = await page.request.post(userMetadataWriteUrl(metadata.url, username), {
    headers: {
      authorization: metadata.authorization,
      'content-type': 'application/json',
      'iblai-user': username,
      ...(tenant ? { 'iblai-org': tenant } : {}),
    },
    data: {
      username,
      public_metadata: {
        ...publicMetadata,
        ...Object.fromEntries(
          missing.map((key) => [
            key,
            {
              status: 'skipped',
              version: 1,
              completed_at: new Date().toISOString(),
              // Extra field, ignored by the app; tells a seeded record from a real one.
              source: 'e2e-auth-setup',
            },
          ]),
        ),
      },
    },
  });
  expect(response.ok(), `marking the tour as seen failed: ${response.status()}`).toBeTruthy();
}

/**
 * Run `action` (clicking Done or the X) and return the `public_metadata` the
 * app sent to the user-metadata endpoint, once that request has succeeded.
 */
export async function saveTourOutcome(
  page: Page,
  action: () => Promise<void>,
): Promise<Record<string, any>> {
  const saved = page.waitForResponse((response) => isUserMetadataResponse(response, 'POST'), {
    timeout: 30_000,
  });
  await action();
  const response = await saved;
  expect(response.ok(), `saving the tour outcome failed: ${response.status()}`).toBeTruthy();
  return response.request().postDataJSON()?.public_metadata ?? {};
}

/**
 * The record the app just saved for `tour`: the user's or the admin's,
 * whichever is newer, as the test user may be either.
 */
export function savedTourRecord(
  publicMetadata: Record<string, any>,
  tour: 'product' | 'course',
): Record<string, any> | undefined {
  const keys =
    tour === 'product'
      ? [PRODUCT_TOUR_METADATA_KEY, ADMIN_PRODUCT_TOUR_METADATA_KEY]
      : [COURSE_TOUR_METADATA_KEY, ADMIN_COURSE_TOUR_METADATA_KEY];
  return keys
    .map((key) => publicMetadata[key])
    .filter(Boolean)
    .sort((a, b) => String(b.completed_at).localeCompare(String(a.completed_at)))[0];
}
