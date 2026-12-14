/**
 * The whole way through a forced sign-in, with only next/navigation and
 * window.location faked: the real TenantRedirect, the app's redirectToAuthSpa
 * over the SDK helper that stores the return path, and this page over the
 * SDK's SsoLogin that reads it back. The auth SPA's leg is what it sends today
 * when an app hands it only its origin:
 * `/sso-login-complete?redirect-path=%2F&data=…`.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, waitFor, cleanup } from '@testing-library/react';

const mockReplace = vi.fn();
let mockPathname = '/';
let mockSearchParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace, push: vi.fn() }),
  usePathname: () => mockPathname,
  useSearchParams: () => mockSearchParams,
  useParams: () => ({}),
}));

import { TenantRedirect } from '@/components/tenant-redirect';
import { redirectToAuthSpa } from '@/utils/helpers';
import SsoLoginComplete from '../page';

const ORIGIN = 'https://skillsai.iblai.org';
const COURSE_PATH = '/courses/course-v1:acme+C1+2026';
const PROGRAM_PATH = '/programs/program-v1:acme+P1';
const PURCHASE_QUERY = '?email=buyer%40example.com&platform_key=babatunde&subscription_id=sub_123';

let navigations: string[] = [];

function setLocation(url: string) {
  const u = new URL(url);
  const location = {
    get href() {
      return u.href;
    },
    set href(value: string) {
      navigations.push(value);
    },
    origin: u.origin,
    protocol: u.protocol,
    host: u.host,
    hostname: u.hostname,
    port: u.port,
    pathname: u.pathname,
    search: u.search,
    hash: u.hash,
    replace: (value: string) => navigations.push(value),
    assign: (value: string) => navigations.push(value),
    reload: () => {},
    toString: () => u.href,
  };
  Object.defineProperty(window, 'location', {
    value: location,
    writable: true,
    configurable: true,
  });
}

async function startSignIn(start: () => unknown) {
  await start();
  await waitFor(() => expect(navigations).toHaveLength(1), { timeout: 3000 });
  return new URL(navigations[0]);
}

// Signs in on the auth SPA and comes back; resolves with where the page sends the visitor.
async function completeSignIn() {
  const future = new Date(Date.now() + 3_600_000).toISOString();
  const data = {
    axd_token: 'axd',
    axd_token_expires: future,
    userData: JSON.stringify({ user_id: 7, user_nicename: 'buyer' }),
    dm_token: 'dm',
    dm_token_expires: future,
    tenant: 'babatunde',
    current_tenant: JSON.stringify({ key: 'babatunde' }),
  };
  const returnUrl = `${ORIGIN}/sso-login-complete?redirect-path=%2F&data=${encodeURIComponent(
    JSON.stringify(data),
  )}`;
  setLocation(returnUrl);
  mockPathname = '/sso-login-complete';
  mockSearchParams = new URL(returnUrl).searchParams;
  render(<SsoLoginComplete />);
  await waitFor(() => expect(navigations).toHaveLength(2), { timeout: 3000 });
  return navigations[1];
}

function renderTenantRedirectAt(url: string) {
  cleanup();
  setLocation(url);
  mockPathname = new URL(url).pathname;
  render(<TenantRedirect />);
}

describe('signing in from a page brings the visitor back to it', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    navigations = [];
    window.localStorage.clear();
  });

  it('returns a buyer on a fresh device to the course Stripe sent them to, under the seller', async () => {
    const signIn = await startSignIn(() =>
      renderTenantRedirectAt(`${ORIGIN}${COURSE_PATH}${PURCHASE_QUERY}`),
    );

    expect(signIn.pathname).toBe('/login');
    expect(signIn.searchParams.get('redirect-to')).toBe(ORIGIN);
    expect(signIn.searchParams.get('tenant')).toBe('babatunde');
    expect(window.localStorage.getItem('redirect-path')).toBe(`${COURSE_PATH}${PURCHASE_QUERY}`);

    expect(await completeSignIn()).toBe(`${ORIGIN}${COURSE_PATH}${PURCHASE_QUERY}`);
    expect(window.localStorage.getItem('redirect-path')).toBeNull();
    expect(window.localStorage.getItem('redirect-to')).toBeNull();

    renderTenantRedirectAt(`${ORIGIN}${COURSE_PATH}${PURCHASE_QUERY}`);
    expect(mockReplace).toHaveBeenCalledWith(`/platform/babatunde${COURSE_PATH}${PURCHASE_QUERY}`);
  });

  it('returns a buyer on a fresh device to the program Stripe sent them to', async () => {
    const signIn = await startSignIn(() =>
      renderTenantRedirectAt(`${ORIGIN}${PROGRAM_PATH}${PURCHASE_QUERY}`),
    );

    expect(signIn.searchParams.get('tenant')).toBe('babatunde');
    expect(await completeSignIn()).toBe(`${ORIGIN}${PROGRAM_PATH}${PURCHASE_QUERY}`);

    renderTenantRedirectAt(`${ORIGIN}${PROGRAM_PATH}${PURCHASE_QUERY}`);
    expect(mockReplace).toHaveBeenCalledWith(`/platform/babatunde${PROGRAM_PATH}${PURCHASE_QUERY}`);
  });

  it('returns a visitor sent to sign in from a tenant course page, as SelfLinkingGuard does, to that page', async () => {
    const path = `/platform/babatunde${COURSE_PATH}`;
    setLocation(`${ORIGIN}${path}${PURCHASE_QUERY}`);
    mockPathname = path;

    const signIn = await startSignIn(() => redirectToAuthSpa());

    expect(signIn.searchParams.get('tenant')).toBe('babatunde');
    expect(await completeSignIn()).toBe(`${ORIGIN}${path}${PURCHASE_QUERY}`);
    expect(window.localStorage.getItem('redirect-path')).toBeNull();
  });
});
