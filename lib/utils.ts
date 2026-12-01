import { fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type {
  BaseQueryFn,
  FetchArgs,
  FetchBaseQueryError,
  FetchBaseQueryMeta,
} from '@reduxjs/toolkit/query';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { SERVICES } from './constants';
import { config } from './config';
import { LOCALSTORAGE_KEYS } from '@/constants/storage';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function isTauriApp(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

/**
 * Check if we're being served from the offline server (localhost:3456)
 * This is the most reliable way to detect offline mode, as it works even before
 * Tauri initialization scripts run or localStorage is restored
 */
export function isOfflineServerOrigin(): boolean {
  if (typeof window === 'undefined') return false;
  const origin = window.location.origin;
  return origin === 'http://127.0.0.1:3456' || origin === 'http://localhost:3456';
}

export interface CustomQueryArgs extends Omit<FetchArgs, 'url'> {
  url: string;
  service: SERVICES;
  includeCredentials?: boolean;
  isJson?: boolean;
  noAuth?: boolean;
}

export type ExtendedFetchBaseQueryError = FetchBaseQueryError & {
  data?: { detail?: string; message?: string } | string;
};

const isErrorObject = (data: unknown): data is { detail?: string; message?: string } => {
  return typeof data === 'object' && data !== null && ('detail' in data || 'message' in data);
};

/** DM's own envelope for a refused write: `{ status: { success: false, description } }`. */
const statusDescription = (data: unknown): string | null => {
  if (typeof data !== 'object' || data === null || !('status' in data)) return null;
  const status = (data as { status: unknown }).status;
  if (typeof status !== 'object' || status === null) return null;
  const description = (status as { description?: unknown }).description;
  return typeof description === 'string' && description ? description : null;
};

/**
 * DRF-style validation errors (`{ field_errors: { field: { developer_message } } }`),
 * as the Open edX discussion API returns them, flattened to one line per field.
 */
const fieldErrorsMessage = (data: unknown): string | null => {
  if (typeof data !== 'object' || data === null || !('field_errors' in data)) return null;
  const fieldErrors = (data as { field_errors: unknown }).field_errors;
  if (typeof fieldErrors !== 'object' || fieldErrors === null) return null;
  const lines = Object.entries(fieldErrors).map(([field, error]) => {
    const detail =
      typeof error === 'object' && error !== null
        ? ((error as { developer_message?: string; user_message?: string }).user_message ??
          (error as { developer_message?: string }).developer_message)
        : undefined;
    return `${field}: ${detail ?? String(error)}`;
  });
  return lines.length ? lines.join('; ') : null;
};

// `LMS` / `STUDIO` go through DM's edX proxy with the DM token; only the
// `*_DIRECT` services reach the edX hosts themselves, with the edX JWT.
export const getServiceUrl = (service: SERVICES) => {
  switch (service) {
    case SERVICES.LMS:
      return `${config.urls.dm()}/v1/lms`;
    case SERVICES.LMS_DIRECT:
      return config.urls.lms();
    case SERVICES.DM:
      return config.urls.dm();
    case SERVICES.AXD:
      return config.urls.axd();
    case SERVICES.STUDIO:
      return `${config.urls.dm()}/v1/studio`;
    case SERVICES.STUDIO_DIRECT:
      return config.urls.studio();
    default:
      return config.urls.dm(); // Default to DM URL if no match
  }
};

/**
 * A stored token, bare. A writer that JSON-encodes strings (the SDK's token
 * refresh through `LocalStorageService`) leaves `"token"` behind, which DM
 * refuses as invalid.
 */
export const getStoredToken = (key: string) => {
  const token = window.localStorage.getItem(key);
  return token && token.startsWith('"') && token.endsWith('"') ? token.slice(1, -1) : token;
};

function getHeaders(service: SERVICES) {
  switch (service) {
    case SERVICES.LMS_DIRECT:
    case SERVICES.STUDIO_DIRECT:
      return { Authorization: `JWT ${getStoredToken(LOCALSTORAGE_KEYS.EDX_TOKEN_KEY)}` };
    case SERVICES.AXD:
      return { Authorization: `Token ${getStoredToken(LOCALSTORAGE_KEYS.AXD_TOKEN_KEY)}` };
    default:
      // DM itself, and the LMS / Studio calls that go through its edX proxy.
      return { Authorization: `Token ${getStoredToken(LOCALSTORAGE_KEYS.DM_TOKEN_KEY)}` };
  }
}

const baseQuery = (service: SERVICES, isJson = true, noAuth = false) =>
  fetchBaseQuery({
    baseUrl: getServiceUrl(service),
    credentials: 'omit',
    prepareHeaders: (headers) => {
      const authHeaders = getHeaders(service);

      // Remove this in favor of the isForm flag in the future
      if (isJson) {
        headers.set('Content-Type', 'application/json');
      }

      Object.entries(authHeaders).forEach(([key, value]) => {
        headers.set(key, value);
      });

      if (noAuth) {
        headers.delete('Authorization');
      }

      return headers;
    },
  });

/**
 * `iblFetchBaseQuery` without the error rewriting: a failed request comes back
 * as `{ error }` with its HTTP status intact, for callers that branch on it.
 */
export const iblStatusFetchBaseQuery: BaseQueryFn<
  CustomQueryArgs,
  unknown,
  FetchBaseQueryError,
  Record<string, unknown>,
  FetchBaseQueryMeta
> = (args, api, extraOptions) =>
  baseQuery(args.service, args.isJson, args.noAuth)(args, api, extraOptions);

export const iblFetchBaseQuery: BaseQueryFn<
  CustomQueryArgs,
  unknown,
  ExtendedFetchBaseQueryError,
  Record<string, unknown>,
  FetchBaseQueryMeta
> = async (args, api, extraOptions) => {
  try {
    const result = await baseQuery(args.service, args.isJson, args.noAuth)(args, api, extraOptions);
    if (result.error) {
      const errorData = result.error.data;
      const errorMessage =
        typeof errorData === 'string'
          ? errorData
          : isErrorObject(errorData)
            ? errorData.detail || errorData.message || 'Unknown server error'
            : (fieldErrorsMessage(errorData) ??
              statusDescription(errorData) ??
              'Unknown server error');
      throw new Error(errorMessage); // Let this error bubble up directly
    }
    return { data: result?.data };
  } catch (e) {
    // Only catch unexpected errors that aren't from our explicit error handling above
    if (
      e instanceof Error &&
      e.message !== 'Unknown server error' &&
      !isErrorObject(e) &&
      typeof e !== 'string'
    ) {
      throw new Error('something went wrong fetching data');
    }
    throw e; // Re-throw the original error
  }
};
