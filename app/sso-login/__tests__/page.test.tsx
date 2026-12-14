import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';

let mockSearchParams = new URLSearchParams();
vi.mock('next/navigation', () => ({
  useSearchParams: () => mockSearchParams,
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  LOCAL_STORAGE_KEYS: {
    CURRENT_TENANT: 'current_tenant',
    USER_DATA: 'userData',
    TENANTS: 'tenants',
  },
}));

import SsoLogin, { initializeLocalStorageWithObject } from '../page';

const KEYS = { CURRENT_TENANT: 'current_tenant', USER_DATA: 'userData', TENANTS: 'tenants' };
const SESSION = {
  axd_token: 'axd',
  dm_token: 'dm',
  tenant: 't',
  current_tenant: JSON.stringify({ key: 't' }),
  userData: JSON.stringify({ user_nicename: 'learner' }),
  tenants: JSON.stringify([{ key: 't' }]),
};

let navigations: string[] = [];
let cookieWrites: string[] = [];

function setHost(hostname: string) {
  const origin = `https://${hostname}`;
  Object.defineProperty(window, 'location', {
    value: {
      hostname,
      origin,
      get href() {
        return `${origin}/sso-login`;
      },
      set href(value: string) {
        navigations.push(value);
      },
    },
    writable: true,
    configurable: true,
  });
}

function arriveFromAuthSpa(params: Record<string, string>) {
  mockSearchParams = new URLSearchParams(params);
  render(<SsoLogin />);
}

describe('legacy /sso-login page', () => {
  beforeEach(() => {
    navigations = [];
    cookieWrites = [];
    window.localStorage.clear();
    setHost('skills.iblai.org');
    vi.spyOn(console, 'log').mockImplementation(() => {});
    Object.defineProperty(document, 'cookie', {
      get: () => '',
      set: (value: string) => {
        cookieWrites.push(value);
      },
      configurable: true,
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns to the page the app stored under redirect-path before sign-in, then forgets it', async () => {
    window.localStorage.setItem('redirect-path', '/platform/t/courses/x?subscription_id=sub_1');

    arriveFromAuthSpa({ 'redirect-path': '/', data: JSON.stringify(SESSION) });

    await waitFor(() =>
      expect(navigations).toEqual([
        'https://skills.iblai.org/platform/t/courses/x?subscription_id=sub_1',
      ]),
    );
    expect(window.localStorage.getItem('redirect-path')).toBeNull();
  });

  it('installs the session it was handed', async () => {
    window.localStorage.setItem('visiting_tenant', 'old');
    window.localStorage.setItem('current_tenant', JSON.stringify({ key: 'old' }));

    arriveFromAuthSpa({ data: JSON.stringify(SESSION) });

    await waitFor(() => expect(navigations).toHaveLength(1));
    expect(window.localStorage.getItem('axd_token')).toBe('axd');
    expect(window.localStorage.getItem('tenant')).toBe('t');
    expect(window.localStorage.getItem('current_tenant')).toBe(JSON.stringify({ key: 't' }));
    expect(window.localStorage.getItem('visiting_tenant')).toBeNull();
  });

  it('falls back to the redirect-path the auth SPA sends when nothing is stored', async () => {
    arriveFromAuthSpa({ 'redirect-path': '/platform/t/home', data: JSON.stringify(SESSION) });

    await waitFor(() => expect(navigations).toEqual(['https://skills.iblai.org/platform/t/home']));
  });

  it('lands on the root when nothing names a page', async () => {
    arriveFromAuthSpa({ data: JSON.stringify(SESSION) });

    await waitFor(() => expect(navigations).toEqual(['https://skills.iblai.org/']));
  });

  it('does nothing without sign-in data', async () => {
    window.localStorage.setItem('redirect-path', '/platform/t/courses/x');

    arriveFromAuthSpa({ 'redirect-path': '/' });

    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(navigations).toEqual([]);
    expect(window.localStorage.getItem('redirect-path')).toBe('/platform/t/courses/x');
  });

  it('shares the new session with the other apps through parent-domain cookies', async () => {
    arriveFromAuthSpa({ data: JSON.stringify(SESSION) });

    await waitFor(() => expect(navigations).toHaveLength(1));
    const written = (name: string) =>
      cookieWrites.find((c) => c.startsWith(`${name}=`) && !c.startsWith(`${name}=;`));
    expect(written('ibl_current_tenant')).toContain(';domain=.iblai.org');
    expect(written('ibl_user_data')).toContain(';domain=.iblai.org');
    expect(written('ibl_tenant')).toContain(';domain=.iblai.org');
    expect(written('ibl_login_timestamp')).toContain(';domain=.iblai.org');
    // Stale cookies go first, on every domain they may have been set for.
    const cleared = cookieWrites.filter((c) => c.startsWith('ibl_tenant_switching=;'));
    expect(cleared).toEqual(
      expect.arrayContaining([
        expect.stringContaining('domain=.iblai.org'),
        expect.stringContaining('domain=skills.iblai.org'),
      ]),
    );
  });

  it('copies to cookies only what the session carries', async () => {
    await initializeLocalStorageWithObject({ axd_token: 'axd', dm_token: 'dm' }, KEYS);

    expect(cookieWrites.some((c) => /^ibl_(current_tenant|user_data|tenant)=[^;]/.test(c))).toBe(
      false,
    );
    expect(window.localStorage.getItem('axd_token')).toBe('axd');
  });

  it.each([
    ['localhost', ';domain=localhost'],
    ['10.0.0.1', ';domain=10.0.0.1'],
    ['iblai.org', ';domain=iblai.org'],
    ['intranet', ';domain=intranet'],
  ])('sets the shared cookies for %s on that host itself', async (hostname, domain) => {
    setHost(hostname);

    await initializeLocalStorageWithObject({ current_tenant: SESSION.current_tenant }, KEYS);

    const written = cookieWrites.find((c) => c.startsWith('ibl_current_tenant=%7B'));
    expect(written).toContain(domain);
  });
});
