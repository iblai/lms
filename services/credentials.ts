import { createApi } from '@reduxjs/toolkit/query/react';
import type { Issuer } from '@iblai/iblai-api';
import type {
  BulkIssueCredentialPayload,
  BulkIssueResult,
  CredentialDefinition,
  CredentialPayload,
  CredentialsResponse,
  IssueCredentialPayload,
  IssuedCredential,
  Paginated,
  PublicCertificate,
  UploadedCredentialImage,
} from '@/types/credentials';
import {
  iblFetchBaseQuery,
  iblStatusFetchBaseQuery,
  type ExtendedFetchBaseQueryError,
} from '@/lib/utils';
import { SERVICES } from '@/lib/constants';

/** The caller is the user segment of every authenticated credentials URL. */
export const credentialsBase = (org: string, username: string) =>
  `/api/credentials/orgs/${encodeURIComponent(org)}/users/${encodeURIComponent(username)}`;

const query = (params: Record<string, string | number | boolean | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  });
  const encoded = search.toString();
  return encoded ? `?${encoded}` : '';
};

type Enveloped<T> = { status?: unknown; result: T };

/** DM wraps credential and issuer reads as `{ status, result }`; the assertion ones are bare. */
export const unwrapResult = <T>(response: Enveloped<T> | T): T =>
  response && typeof response === 'object' && 'result' in (response as object)
    ? (response as Enveloped<T>).result
    : (response as T);

/** Some assertion endpoints answer with the payload wrapped in a one-item list. */
export const unwrapList = <T>(response: T | T[]): T =>
  Array.isArray(response) ? (response[0] as T) : response;

const EMPTY_PAGE: Paginated<never> = {
  next: null,
  previous: null,
  count: 0,
  data: [],
  num_pages: 0,
  page_number: 1,
};

export const normalizePage = <T>(response: unknown): Paginated<T> => {
  const page = unwrapResult<Paginated<T> | undefined>(
    unwrapList(response as Paginated<T> | Paginated<T>[]),
  );
  if (!page || typeof page !== 'object' || !Array.isArray(page.data)) {
    return EMPTY_PAGE as Paginated<T>;
  }
  return page;
};

type Caller = { org: string; username: string };

const MAX_PAGES = 20;

export const CredentialsSlice = createApi({
  reducerPath: 'CredentialsSlice',
  baseQuery: iblFetchBaseQuery,
  tagTypes: ['Credentials', 'CredentialAssertions', 'Issuers'],
  endpoints: (builder) => ({
    getUserCredentials: builder.query<
      CredentialsResponse,
      { org: string; username: string; query?: Record<string, any> }
    >({
      query: ({ org, username, query }) => ({
        url: `/api/credentials/orgs/${org}/users/${username}/assertions/?${new URLSearchParams(
          query,
        ).toString()}`,
        service: SERVICES.DM,
        includeCredentials: false,
      }),
    }),

    listCredentials: builder.query<
      Paginated<CredentialDefinition>,
      Caller & {
        page?: number;
        pageSize?: number;
        search?: string;
        course?: string;
        program?: string;
      }
    >({
      query: ({ org, username, page, pageSize, search, course, program }) => ({
        url: `${credentialsBase(org, username)}/${query({
          page,
          page_size: pageSize,
          search,
          course,
          program,
        })}`,
        service: SERVICES.DM,
      }),
      transformResponse: (response: unknown) => normalizePage<CredentialDefinition>(response),
      providesTags: (result) => [
        { type: 'Credentials', id: 'LIST' },
        ...(result?.data ?? []).map((credential) => ({
          type: 'Credentials' as const,
          id: credential.entityId,
        })),
      ],
    }),

    // DM filters only by search and one course or program, and caps a page at
    // 100, so the admin list loads every certificate and filters client-side.
    listAllCredentials: builder.query<CredentialDefinition[], Caller>({
      queryFn: async ({ org, username }, _api, _extra, baseQuery) => {
        const all: CredentialDefinition[] = [];
        for (let page = 1; page <= MAX_PAGES; page += 1) {
          const result = await baseQuery({
            url: `${credentialsBase(org, username)}/${query({ page, page_size: 100 })}`,
            service: SERVICES.DM,
          });
          if (result.error) return { error: result.error as ExtendedFetchBaseQueryError };
          const current = normalizePage<CredentialDefinition>(result.data);
          all.push(...current.data);
          if (!current.next || page >= current.num_pages) break;
        }
        return { data: all };
      },
      providesTags: (result) => [
        { type: 'Credentials', id: 'LIST' },
        ...(result ?? []).map((credential) => ({
          type: 'Credentials' as const,
          id: credential.entityId,
        })),
      ],
    }),

    getCredential: builder.query<CredentialDefinition, Caller & { entityId: string }>({
      query: ({ org, username, entityId }) => ({
        url: `${credentialsBase(org, username)}/${encodeURIComponent(entityId)}`,
        service: SERVICES.DM,
      }),
      transformResponse: (response: Enveloped<CredentialDefinition> | CredentialDefinition) =>
        unwrapResult(response),
      providesTags: (_result, _error, { entityId }) => [{ type: 'Credentials', id: entityId }],
    }),

    createCredential: builder.mutation<CredentialDefinition, Caller & { body: CredentialPayload }>({
      query: ({ org, username, body }) => ({
        url: `${credentialsBase(org, username)}/`,
        method: 'POST',
        body,
        service: SERVICES.DM,
      }),
      transformResponse: (response: Enveloped<CredentialDefinition> | CredentialDefinition) =>
        unwrapResult(response),
      invalidatesTags: [{ type: 'Credentials', id: 'LIST' }],
    }),

    updateCredential: builder.mutation<
      CredentialDefinition,
      Caller & { entityId: string; body: Partial<CredentialPayload> }
    >({
      query: ({ org, username, entityId, body }) => ({
        url: `${credentialsBase(org, username)}/${encodeURIComponent(entityId)}`,
        method: 'PUT',
        body,
        service: SERVICES.DM,
      }),
      transformResponse: (response: Enveloped<CredentialDefinition> | CredentialDefinition) =>
        unwrapResult(response),
      invalidatesTags: (_result, _error, { entityId }) => [
        { type: 'Credentials', id: 'LIST' },
        { type: 'Credentials', id: entityId },
      ],
    }),

    // 409 while active (unrevoked, unexpired) certificates exist for it.
    deleteCredential: builder.mutation<void, Caller & { entityId: string }>({
      query: ({ org, username, entityId }) => ({
        url: `${credentialsBase(org, username)}/${encodeURIComponent(entityId)}`,
        method: 'DELETE',
        service: SERVICES.DM,
      }),
      invalidatesTags: (_result, _error, { entityId }) => [
        { type: 'Credentials', id: 'LIST' },
        { type: 'Credentials', id: entityId },
      ],
    }),

    listIssuers: builder.query<Issuer[], Caller>({
      query: ({ org, username }) => ({
        url: `${credentialsBase(org, username)}/issuers/${query({ platform_key: org })}`,
        service: SERVICES.DM,
      }),
      transformResponse: (response: unknown) => normalizePage<Issuer>(response).data,
      providesTags: ['Issuers'],
    }),

    uploadCredentialImage: builder.mutation<UploadedCredentialImage, Caller & { file: File }>({
      query: ({ org, username, file }) => {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('name', file.name);
        return {
          url: `${credentialsBase(org, username)}/images/`,
          method: 'POST',
          body: formData,
          service: SERVICES.DM,
          isJson: false,
        };
      },
    }),

    listCredentialAssertions: builder.query<
      Paginated<IssuedCredential>,
      Caller & { entityId: string; page?: number; pageSize?: number }
    >({
      query: ({ org, username, entityId, page, pageSize }) => ({
        url: `${credentialsBase(org, username)}/${encodeURIComponent(entityId)}/assertions/${query({
          page,
          page_size: pageSize,
        })}`,
        service: SERVICES.DM,
      }),
      transformResponse: (response: unknown) => normalizePage<IssuedCredential>(response),
      providesTags: (_result, _error, { entityId }) => [
        { type: 'CredentialAssertions', id: entityId },
      ],
    }),

    issueCredential: builder.mutation<
      IssuedCredential,
      Caller & { entityId: string; body: IssueCredentialPayload }
    >({
      query: ({ org, username, entityId, body }) => ({
        url: `${credentialsBase(org, username)}/${encodeURIComponent(entityId)}/assertions/`,
        method: 'POST',
        body,
        service: SERVICES.DM,
      }),
      transformResponse: (response: IssuedCredential | IssuedCredential[]) => unwrapList(response),
      invalidatesTags: (_result, _error, { entityId }) => [
        { type: 'CredentialAssertions', id: entityId },
      ],
    }),

    bulkIssueCredential: builder.mutation<
      BulkIssueResult,
      Caller & { entityId: string; body: BulkIssueCredentialPayload }
    >({
      query: ({ org, username, entityId, body }) => ({
        url: `${credentialsBase(org, username)}/${encodeURIComponent(entityId)}/assertions/bulk/`,
        method: 'POST',
        body,
        service: SERVICES.DM,
      }),
      invalidatesTags: (_result, _error, { entityId }) => [
        { type: 'CredentialAssertions', id: entityId },
      ],
    }),

    // Anonymous, so it can back a shareable page. Keeps the HTTP status (404 =
    // unknown or revoked) instead of the slice's error-message rewriting.
    getPublicCertificate: builder.query<PublicCertificate, string>({
      queryFn: async (entityId, api, extraOptions) => {
        const result = await iblStatusFetchBaseQuery(
          {
            url: `/api/credentials/public/assertions/${encodeURIComponent(entityId)}/`,
            service: SERVICES.DM,
            noAuth: true,
          },
          api,
          extraOptions,
        );
        return result.error
          ? { error: result.error as ExtendedFetchBaseQueryError }
          : { data: result.data as PublicCertificate };
      },
    }),

    revokeCredential: builder.mutation<
      IssuedCredential,
      Caller & { credentialEntityId: string; assertionEntityId: string; reason: string }
    >({
      query: ({ org, username, assertionEntityId, reason }) => ({
        url: `${credentialsBase(org, username)}/assertions/${encodeURIComponent(assertionEntityId)}`,
        method: 'PUT',
        body: { revoked: true, revocationReason: reason },
        service: SERVICES.DM,
      }),
      transformResponse: (response: IssuedCredential | IssuedCredential[]) => unwrapList(response),
      invalidatesTags: (_result, _error, { credentialEntityId }) => [
        { type: 'CredentialAssertions', id: credentialEntityId },
      ],
    }),
  }),
});

export const {
  useGetUserCredentialsQuery,
  useLazyGetUserCredentialsQuery,
  useListCredentialsQuery,
  useLazyListCredentialsQuery,
  useListAllCredentialsQuery,
  useGetCredentialQuery,
  useCreateCredentialMutation,
  useUpdateCredentialMutation,
  useDeleteCredentialMutation,
  useListIssuersQuery,
  useUploadCredentialImageMutation,
  useListCredentialAssertionsQuery,
  useIssueCredentialMutation,
  useBulkIssueCredentialMutation,
  useRevokeCredentialMutation,
  useGetPublicCertificateQuery,
} = CredentialsSlice;
