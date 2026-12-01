import { describe, it, expect, vi, beforeEach } from 'vitest';
import { configureStore } from '@reduxjs/toolkit';

// Capture the args each endpoint builds instead of hitting fetch (jsdom's
// AbortSignal is rejected by undici's Request constructor on Node 25).
type Captured = { url: string; method: string; body?: unknown; isJson?: boolean; service?: string };
let captured: Captured[] = [];
let nextResponse: unknown = { ok: true };
let responseQueue: unknown[] = [];
let nextStatusResult: { data?: unknown; error?: unknown } = { data: {} };
vi.mock('@/lib/utils', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/utils')>();
  return {
    ...original,
    iblFetchBaseQuery: async (args: any) => {
      captured.push({
        url: args.url,
        method: (args.method ?? 'GET').toUpperCase(),
        body: args.body,
        isJson: args.isJson,
        service: args.service,
      });
      if (responseQueue.length) {
        const queued = responseQueue.shift();
        return queued instanceof Error
          ? { error: { status: 500, data: queued.message } }
          : { data: queued };
      }
      return { data: nextResponse };
    },
    iblStatusFetchBaseQuery: async (args: any) => {
      captured.push({
        url: args.url,
        method: (args.method ?? 'GET').toUpperCase(),
        service: args.service,
        noAuth: args.noAuth,
      } as Captured);
      return nextStatusResult;
    },
  };
});

import {
  CredentialsSlice,
  credentialsBase,
  normalizePage,
  unwrapList,
  unwrapResult,
} from '../credentials';

const me = { org: 'acme', username: 'ada' };
const BASE = '/api/credentials/orgs/acme/users/ada';
const page = (data: unknown[]) => ({
  next: null,
  previous: null,
  count: data.length,
  data,
  num_pages: 1,
  page_number: 1,
  max_page_size: 1000,
});

const makeStore = () =>
  configureStore({
    reducer: { [CredentialsSlice.reducerPath]: CredentialsSlice.reducer },
    middleware: (getDefault) => getDefault().concat(CredentialsSlice.middleware),
  });

describe('response normalisers', () => {
  it('unwraps DM envelopes and leaves bare payloads alone', () => {
    expect(unwrapResult({ status: {}, result: { a: 1 } })).toEqual({ a: 1 });
    expect(unwrapResult({ a: 1 })).toEqual({ a: 1 });
    expect(unwrapResult(null)).toBeNull();
  });

  it('takes the first item of a one-item list', () => {
    expect(unwrapList([{ a: 1 }])).toEqual({ a: 1 });
    expect(unwrapList({ a: 1 })).toEqual({ a: 1 });
  });

  it('normalises every page shape DM uses, and falls back to an empty page', () => {
    const list = page([{ entityId: 'x' }]);
    expect(normalizePage(list)).toEqual(list);
    expect(normalizePage([list])).toEqual(list);
    expect(normalizePage({ status: {}, result: list })).toEqual(list);
    expect(normalizePage({ status: {}, result: { nope: true } })).toMatchObject({
      count: 0,
      data: [],
    });
    expect(normalizePage(undefined)).toMatchObject({ count: 0, data: [] });
    expect(normalizePage('text')).toMatchObject({ count: 0, data: [] });
  });

  it('URL-encodes the org and caller segments', () => {
    expect(credentialsBase('a b', 'c/d')).toBe('/api/credentials/orgs/a%20b/users/c%2Fd');
  });
});

describe('CredentialsSlice', () => {
  let store: ReturnType<typeof makeStore>;
  const { endpoints } = CredentialsSlice;

  beforeEach(() => {
    captured = [];
    responseQueue = [];
    nextResponse = { ok: true };
    store = makeStore();
  });

  it('lists credentials with the optional filters and unwraps the page', async () => {
    const credential = { entityId: 'c1', name: 'Cert' };
    nextResponse = { status: {}, result: page([credential]) };
    const result = await store.dispatch(
      endpoints.listCredentials.initiate({
        ...me,
        page: 2,
        pageSize: 10,
        search: 'cert',
        course: 'course-v1:a+b+c',
      }),
    );
    expect(captured[0]).toMatchObject({
      url: `${BASE}/?page=2&page_size=10&search=cert&course=course-v1%3Aa%2Bb%2Bc`,
      method: 'GET',
      service: 'DM',
    });
    expect(result.data?.data).toEqual([credential]);
  });

  it('lists credentials without a query string when nothing is filtered', async () => {
    nextResponse = { status: {}, result: page([]) };
    const result = await store.dispatch(
      endpoints.listCredentials.initiate({ ...me, program: '', search: undefined }),
    );
    expect(captured[0].url).toBe(`${BASE}/`);
    expect(result.data).toMatchObject({ data: [], count: 0 });
  });

  it('loads every page of credentials for the admin list', async () => {
    responseQueue = [
      { status: {}, result: { ...page([{ entityId: 'c1' }]), next: 'p2', num_pages: 2 } },
      { status: {}, result: { ...page([{ entityId: 'c2' }]), next: null, num_pages: 2 } },
    ];
    const result = await store.dispatch(endpoints.listAllCredentials.initiate(me));
    expect(captured.map((call) => call.url)).toEqual([
      `${BASE}/?page=1&page_size=100`,
      `${BASE}/?page=2&page_size=100`,
    ]);
    expect(result.data).toEqual([{ entityId: 'c1' }, { entityId: 'c2' }]);
  });

  it('stops at the last page and reports a failed page', async () => {
    responseQueue = [
      { status: {}, result: { ...page([{ entityId: 'c1' }]), next: 'p2', num_pages: 1 } },
    ];
    const single = await store.dispatch(endpoints.listAllCredentials.initiate(me));
    expect(captured).toHaveLength(1);
    expect(single.data).toEqual([{ entityId: 'c1' }]);

    store = makeStore();
    responseQueue = [new Error('down')];
    const failed = await store.dispatch(endpoints.listAllCredentials.initiate(me));
    expect(failed.error).toEqual({ status: 500, data: 'down' });
  });

  it('reads one credential', async () => {
    nextResponse = { status: {}, result: { entityId: 'c1' } };
    const result = await store.dispatch(
      endpoints.getCredential.initiate({ ...me, entityId: 'c 1' }),
    );
    expect(captured[0]).toMatchObject({ url: `${BASE}/c%201`, method: 'GET' });
    expect(result.data).toEqual({ entityId: 'c1' });
  });

  it('creates, updates and deletes a credential', async () => {
    nextResponse = { status: {}, result: { entityId: 'new' } };
    const created = await store
      .dispatch(
        endpoints.createCredential.initiate({
          ...me,
          body: { name: 'Cert', issuer: 'iss', courses: ['course-v1:a+b+c'] },
        }),
      )
      .unwrap();
    expect(created).toEqual({ entityId: 'new' });
    expect(captured[0]).toMatchObject({
      url: `${BASE}/`,
      method: 'POST',
      body: { name: 'Cert', issuer: 'iss', courses: ['course-v1:a+b+c'] },
    });

    nextResponse = { entityId: 'new', name: 'Renamed' };
    const updated = await store
      .dispatch(
        endpoints.updateCredential.initiate({ ...me, entityId: 'new', body: { name: 'Renamed' } }),
      )
      .unwrap();
    expect(updated).toEqual({ entityId: 'new', name: 'Renamed' });
    expect(captured[1]).toMatchObject({
      url: `${BASE}/new`,
      method: 'PUT',
      body: { name: 'Renamed' },
    });

    await store.dispatch(endpoints.deleteCredential.initiate({ ...me, entityId: 'new' })).unwrap();
    expect(captured[2]).toMatchObject({ url: `${BASE}/new`, method: 'DELETE' });
  });

  it('lists the issuers of the platform', async () => {
    nextResponse = { status: {}, result: page([{ entityId: 'iss', name: 'acme' }]) };
    const result = await store.dispatch(endpoints.listIssuers.initiate(me));
    expect(captured[0]).toMatchObject({ url: `${BASE}/issuers/?platform_key=acme`, method: 'GET' });
    expect(result.data).toEqual([{ entityId: 'iss', name: 'acme' }]);
  });

  it('uploads a badge image as multipart form data', async () => {
    nextResponse = { id: 7, name: 'badge.png', image: 'https://cdn/badge.png' };
    const file = new File(['x'], 'badge.png', { type: 'image/png' });
    const uploaded = await store
      .dispatch(endpoints.uploadCredentialImage.initiate({ ...me, file }))
      .unwrap();
    expect(uploaded).toEqual({ id: 7, name: 'badge.png', image: 'https://cdn/badge.png' });
    expect(captured[0]).toMatchObject({ url: `${BASE}/images/`, method: 'POST', isJson: false });
    const body = captured[0].body as FormData;
    expect(body.get('image')).toBe(file);
    expect(body.get('name')).toBe('badge.png');
  });

  it('lists the certificates issued for a credential, unwrapping the one-item list', async () => {
    const issued = { entityId: 'a1', revoked: false };
    nextResponse = [page([issued])];
    const result = await store.dispatch(
      endpoints.listCredentialAssertions.initiate({ ...me, entityId: 'c1', page: 1, pageSize: 5 }),
    );
    expect(captured[0]).toMatchObject({
      url: `${BASE}/c1/assertions/?page=1&page_size=5`,
      method: 'GET',
    });
    expect(result.data?.data).toEqual([issued]);
  });

  it('issues a certificate to one learner', async () => {
    nextResponse = { entityId: 'a1' };
    const issued = await store
      .dispatch(
        endpoints.issueCredential.initiate({
          ...me,
          entityId: 'c1',
          body: { recipient: { identity: 'grace' }, course: 'course-v1:a+b+c' },
        }),
      )
      .unwrap();
    expect(issued).toEqual({ entityId: 'a1' });
    expect(captured[0]).toMatchObject({
      url: `${BASE}/c1/assertions/`,
      method: 'POST',
      body: { recipient: { identity: 'grace' }, course: 'course-v1:a+b+c' },
    });
  });

  it('issues a certificate in bulk', async () => {
    nextResponse = { issued: ['grace'], skipped: ['ada'] };
    const outcome = await store
      .dispatch(
        endpoints.bulkIssueCredential.initiate({
          ...me,
          entityId: 'c1',
          body: { users: ['grace', 'ada'], program: '2025' },
        }),
      )
      .unwrap();
    expect(outcome).toEqual({ issued: ['grace'], skipped: ['ada'] });
    expect(captured[0]).toMatchObject({
      url: `${BASE}/c1/assertions/bulk/`,
      method: 'POST',
      body: { users: ['grace', 'ada'], program: '2025' },
    });
  });

  it('revokes a certificate with a reason', async () => {
    nextResponse = [{ entityId: 'a1', revoked: true, revocationReason: 'Mistake' }];
    const revoked = await store
      .dispatch(
        endpoints.revokeCredential.initiate({
          ...me,
          credentialEntityId: 'c1',
          assertionEntityId: 'a1',
          reason: 'Mistake',
        }),
      )
      .unwrap();
    expect(revoked).toMatchObject({ entityId: 'a1', revoked: true });
    expect(captured[0]).toMatchObject({
      url: `${BASE}/assertions/a1`,
      method: 'PUT',
      body: { revoked: true, revocationReason: 'Mistake' },
    });
  });

  it('looks up an issued certificate anonymously, keeping the HTTP status on failure', async () => {
    nextStatusResult = { data: { entityId: 'a 1', recipient: { name: 'Ada' } } };
    const found = await store.dispatch(endpoints.getPublicCertificate.initiate('a 1'));
    expect(captured[0]).toMatchObject({
      url: '/api/credentials/public/assertions/a%201/',
      method: 'GET',
      service: 'DM',
      noAuth: true,
    });
    expect(found.data).toMatchObject({ entityId: 'a 1' });

    nextStatusResult = { error: { status: 404, data: '' } };
    const missing = await store.dispatch(endpoints.getPublicCertificate.initiate('gone'));
    expect(missing.error).toEqual({ status: 404, data: '' });
  });

  it("keeps the learner's own credentials read on its old URL", async () => {
    await store.dispatch(
      endpoints.getUserCredentials.initiate({
        org: 'acme',
        username: 'ada',
        query: { limit: '3' },
      }),
    );
    expect(captured[0]).toMatchObject({
      url: `${BASE}/assertions/?limit=3`,
      method: 'GET',
      service: 'DM',
    });
  });
});
