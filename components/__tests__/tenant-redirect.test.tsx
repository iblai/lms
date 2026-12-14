import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

const mockReplace = vi.fn();
let mockPathname = '/';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: mockReplace }),
  usePathname: () => mockPathname,
}));

vi.mock('@/utils/helpers', () => ({
  getTenant: vi.fn(() => 'test-tenant'),
  redirectToAuthSpa: vi.fn(),
}));

// The app-level loader (SDK WorkspaceLoader behind a client wrapper).
vi.mock('@/components/app-loader', () => ({
  AppLoader: () => <div role="status" aria-label="Loading your workspace…" />,
}));

import { TenantRedirect } from '../tenant-redirect';
import { getTenant, redirectToAuthSpa } from '@/utils/helpers';

function setLocation(search = '', hash = '') {
  Object.defineProperty(window, 'location', {
    value: { ...window.location, search, hash },
    writable: true,
    configurable: true,
  });
}

describe('TenantRedirect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = '/';
    setLocation('', '');
  });

  it('forwards the root path to the tenant-scoped root', () => {
    vi.mocked(getTenant).mockReturnValue('test-tenant');
    render(<TenantRedirect />);
    expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant');
    expect(redirectToAuthSpa).not.toHaveBeenCalled();
  });

  it('preserves the legacy sub-path under the tenant prefix', () => {
    mockPathname = '/analytics/courses/abc';
    render(<TenantRedirect />);
    expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/analytics/courses/abc');
  });

  it('preserves the query string and hash', () => {
    mockPathname = '/programs/p1';
    setLocation('?trigger_cta=1', '#section');
    render(<TenantRedirect />);
    expect(mockReplace).toHaveBeenCalledWith(
      '/platform/test-tenant/programs/p1?trigger_cta=1#section',
    );
  });

  it('redirects to the auth SPA when no tenant is known', () => {
    vi.mocked(getTenant).mockReturnValue('');
    render(<TenantRedirect />);
    expect(redirectToAuthSpa).toHaveBeenCalledTimes(1);
    expect(vi.mocked(redirectToAuthSpa).mock.calls[0][1]).toBeUndefined();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('signs a buyer back from billing in to the organization the return URL names', () => {
    vi.mocked(getTenant).mockReturnValue('');
    mockPathname = '/courses/course-v1:acme+C1+2026';
    setLocation('?email=buyer%40example.com&platform_key=babatunde&subscription_id=sub_123');
    render(<TenantRedirect />);
    expect(redirectToAuthSpa).toHaveBeenCalledWith(undefined, 'babatunde');
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('names no organization when the platform_key is empty', () => {
    vi.mocked(getTenant).mockReturnValue('');
    setLocation('?platform_key=');
    render(<TenantRedirect />);
    expect(redirectToAuthSpa).toHaveBeenCalledTimes(1);
    expect(vi.mocked(redirectToAuthSpa).mock.calls[0][1]).toBeUndefined();
  });

  it('keeps the stored organization when there is one, whatever the URL names', () => {
    vi.mocked(getTenant).mockReturnValue('test-tenant');
    mockPathname = '/courses/abc';
    setLocation('?platform_key=babatunde');
    render(<TenantRedirect />);
    expect(mockReplace).toHaveBeenCalledWith(
      '/platform/test-tenant/courses/abc?platform_key=babatunde',
    );
    expect(redirectToAuthSpa).not.toHaveBeenCalled();
  });

  it('falls back to a hard navigation when router.replace throws', () => {
    vi.mocked(getTenant).mockReturnValue('test-tenant');
    mockPathname = '/courses/abc';
    const mockLocationReplace = vi.fn();
    Object.defineProperty(window, 'location', {
      value: { ...window.location, search: '', hash: '', replace: mockLocationReplace },
      writable: true,
      configurable: true,
    });
    mockReplace.mockImplementationOnce(() => {
      throw new Error('navigation failed');
    });
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(<TenantRedirect />);

    expect(mockReplace).toHaveBeenCalledWith('/platform/test-tenant/courses/abc');
    expect(mockLocationReplace).toHaveBeenCalledWith('/platform/test-tenant/courses/abc');
    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
