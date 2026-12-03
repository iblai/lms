import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

type Captured = { url: string; method: string; service?: string };
let captured: Captured[] = [];
vi.mock('@/lib/utils', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/utils')>();
  return {
    ...original,
    iblFetchBaseQuery: async (args: any) => {
      captured.push({
        url: args.url,
        method: (args.method ?? 'GET').toUpperCase(),
        service: args.service,
      });
      return { data: { count: 0, next_page: null, previous_page: null, results: [] } };
    },
  };
});

import { PlatformSlice } from '../platform';

const makeStore = () =>
  configureStore({
    reducer: { [PlatformSlice.reducerPath]: PlatformSlice.reducer },
    middleware: (getDefault) => getDefault().concat(PlatformSlice.middleware),
  });

describe('PlatformSlice.searchPlatformUsers', () => {
  beforeEach(() => {
    captured = [];
  });

  it('searches the platform directory with the paging and query params', async () => {
    const store = makeStore();
    const result = await store.dispatch(
      PlatformSlice.endpoints.searchPlatformUsers.initiate({
        platformKey: 'acme',
        query: 'ada l',
        page: 2,
        pageSize: 8,
      }),
    );
    expect(captured[0]).toEqual({
      url: '/api/core/platform/users/?platform_key=acme&query=ada+l&page=2&page_size=8',
      method: 'GET',
      service: 'DM',
    });
    expect(result.data).toEqual({ count: 0, next_page: null, previous_page: null, results: [] });
  });

  it('sends only the platform key when nothing else is given', async () => {
    const store = makeStore();
    await store.dispatch(
      PlatformSlice.endpoints.searchPlatformUsers.initiate({ platformKey: 'acme' }),
    );
    expect(captured[0].url).toBe('/api/core/platform/users/?platform_key=acme');
  });
});

describe('PlatformSlice.getUserTenants', () => {
  beforeEach(() => {
    captured = [];
  });

  it("reads the signed-in user's platforms from DM", async () => {
    window.localStorage.setItem('userData', JSON.stringify({ user_nicename: 'ada l' }));
    await makeStore().dispatch(PlatformSlice.endpoints.getUserTenants.initiate(null));
    expect(captured[0]).toEqual({
      url: '/api/core/users/platforms/?username=ada%20l',
      method: 'GET',
      service: 'DM',
    });
  });

  it('sends an empty username when nobody is signed in', async () => {
    window.localStorage.removeItem('userData');
    await makeStore().dispatch(PlatformSlice.endpoints.getUserTenants.initiate(null));
    expect(captured[0].url).toBe('/api/core/users/platforms/?username=');
  });
});
