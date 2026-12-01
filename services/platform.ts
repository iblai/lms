import { createApi } from '@reduxjs/toolkit/query/react';
import { Tenant } from '@/types/tenants';
import type { PlatformUsersResponse } from '@/types/users';
import { iblFetchBaseQuery } from '@/lib/utils';
import { SERVICES } from '@/lib/constants';
import { getUserName } from '@/utils/helpers';

// Define a service using a base URL and expected endpoints
export const PlatformSlice = createApi({
  reducerPath: 'PlatformSlice',
  baseQuery: iblFetchBaseQuery,
  endpoints: (builder) => ({
    // The DM view the edX `/api/ibl/users/manage/platform/` endpoint used to
    // proxy; takes `username=<self>`.
    getUserTenants: builder.query<Tenant[], null>({
      query: () => ({
        url: `/api/core/users/platforms/?username=${encodeURIComponent(getUserName() ?? '')}`,
        service: SERVICES.DM,
      }),
    }),
    // Admin listing of the platform's members; `query` matches name, username and email.
    searchPlatformUsers: builder.query<
      PlatformUsersResponse,
      { platformKey: string; query?: string; page?: number; pageSize?: number }
    >({
      query: ({ platformKey, query, page, pageSize }) => {
        const params = new URLSearchParams({ platform_key: platformKey });
        if (query) params.set('query', query);
        if (page) params.set('page', String(page));
        if (pageSize) params.set('page_size', String(pageSize));
        return { url: `/api/core/platform/users/?${params.toString()}`, service: SERVICES.DM };
      },
    }),
  }),
});

// Export hooks for usage in functional components, which are
// auto-generated based on the defined endpoints
export const {
  useGetUserTenantsQuery,
  useLazyGetUserTenantsQuery,
  useSearchPlatformUsersQuery,
  useLazySearchPlatformUsersQuery,
} = PlatformSlice;
