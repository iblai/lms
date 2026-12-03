import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import Providers, { isPaywallResponse } from '../index';
import '@testing-library/jest-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';

// Mock all external dependencies
vi.mock('@iblai/iblai-js/data-layer', () => ({
  initializeDataLayer: vi.fn(),
}));

vi.mock('@/lib/config', () => ({
  config: {
    urls: {
      dm: () => 'https://dm.example.com',
      lms: () => 'https://lms.example.com',
      legacyLmsUrl: () => 'https://lms.example.com',
      studio: () => 'https://api.example.com/studio',
      studioUrl: () => 'https://studio.example.com',
      mentor: () => 'https://mentor.example.com',
    },
    settings: {
      mainPlatformKey: () => 'main',
      supportEmail: () => 'support@example.com',
      stripeEnabled: () => true,
      planFeatures: () => ({ free: [], premium: [], max: [], ultra: [] }),
    },
  },
}));

vi.mock('@/utils/localstorage', () => ({
  handleTenantSwitch: vi.fn(),
  LocalStorageService: {
    getInstance: () => ({
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
    }),
  },
  useCurrentTenant: () => ({
    saveCurrentTenant: vi.fn(),
  }),
  useUserTenants: () => ({
    saveUserTenants: vi.fn(),
  }),
  saveUserTokens: vi.fn(),
}));

const mockHandle402Error = vi.hoisted(() => vi.fn(async () => {}));
const mockPathname = vi.hoisted(() => ({ current: '/dashboard' }));
const mockParams = vi.hoisted(() => ({
  current: { tenant: 'test-tenant' } as Record<string, string>,
}));
const providerProps = vi.hoisted(() => ({ auth: {} as any, tenant: {} as any }));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  AuthProvider: (props: any) => {
    providerProps.auth = props;
    return (
      <div data-testid="auth-provider" data-skip={String(!!props.skip)}>
        {props.children}
      </div>
    );
  },
  TenantProvider: (props: any) => {
    providerProps.tenant = props;
    return (
      <div data-testid="tenant-provider" data-skip={String(!!props.skip)}>
        {props.children}
      </div>
    );
  },
  SubscriptionConfigProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="subscription-config-provider">{children}</div>
  ),
  use402ErrorCheck: () => ({ handle402Error: mockHandle402Error }),
  isLoggedIn: vi.fn(() => true),
  setAccessCheckResponse: vi.fn(() => ({ type: 'auth/setAccessCheckResponse' })),
  useCurrentTenant: () => ({ saveCurrentTenant: vi.fn() }),
}));

vi.mock('@/utils/helpers', () => ({
  getTenant: () => 'test-tenant',
  getUserName: () => 'test-user',
  hasNonExpiredAuthToken: vi.fn(() => true),
  redirectToAuthSpa: vi.fn(),
  getErrorPageUrl: (code: number, tenant: string) => `/error/${code}?tenant=${tenant}`,
}));

vi.mock('next/navigation', () => ({
  useParams: () => mockParams.current,
  usePathname: () => mockPathname.current,
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

// SentryInit has its own suite; here it would only pull the real @sentry/nextjs
// SDK into an otherwise fully mocked tree.
vi.mock('@/components/sentry-init', () => ({
  SentryInit: () => null,
}));

vi.mock('@/features/rbac', () => ({
  updateRbacPermissions: vi.fn(() => ({ type: 'rbac/updatePermissions' })),
}));

vi.mock('@/features/tenant', () => ({
  selectRequestedTenant: () => '',
}));

// Create a minimal test store
const createTestStore = () =>
  configureStore({
    reducer: {
      test: (state = {}) => state,
    },
  });

describe('Providers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock window.__ENV__ to avoid dynamic script loading
    Object.defineProperty(window, '__ENV__', {
      value: { DM_URL: 'https://dm.example.com' },
      writable: true,
      configurable: true,
    });
  });

  it('renders children when ready', async () => {
    const store = createTestStore();

    const { getByText } = render(
      <Provider store={store}>
        <Providers>
          <div>Test Child</div>
        </Providers>
      </Provider>,
    );

    // Wait for the component to become ready
    await waitFor(() => {
      expect(getByText('Test Child')).toBeInTheDocument();
    });
  });

  it('wraps children with AuthProvider and TenantProvider', async () => {
    const store = createTestStore();

    const { getByTestId } = render(
      <Provider store={store}>
        <Providers>
          <div>Test Child</div>
        </Providers>
      </Provider>,
    );

    await waitFor(() => {
      expect(getByTestId('auth-provider')).toBeInTheDocument();
      expect(getByTestId('tenant-provider')).toBeInTheDocument();
    });
  });

  it('lets a shared certificate link past the sign-in and tenant checks', async () => {
    const store = createTestStore();
    const renderAt = (pathname: string) => {
      mockPathname.current = pathname;
      return render(
        <Provider store={store}>
          <Providers>
            <div>Test Child</div>
          </Providers>
        </Provider>,
      );
    };
    try {
      const shared = renderAt('/certificates/abc');
      await waitFor(() => {
        expect(shared.getByTestId('auth-provider')).toHaveAttribute('data-skip', 'true');
        expect(shared.getByTestId('tenant-provider')).toHaveAttribute('data-skip', 'true');
      });
      shared.unmount();

      const admin = renderAt('/dashboard');
      await waitFor(() => {
        expect(admin.getByTestId('auth-provider')).toHaveAttribute('data-skip', 'false');
      });
    } finally {
      mockPathname.current = '/dashboard';
    }
  });

  it('initializes data layer when window.__ENV__ is defined', async () => {
    const store = createTestStore();
    // @ts-ignore
    const { initializeDataLayer } = await import('@iblai/iblai-js/data-layer');

    render(
      <Provider store={store}>
        <Providers>
          <div>Test Child</div>
        </Providers>
      </Provider>,
    );

    await waitFor(() => {
      expect(initializeDataLayer).toHaveBeenCalled();
    });
  });

  // Two things answer 402: the paywall (a course the person has not bought)
  // and the credits ledger (the organization ran out of AI credits). Only the
  // second goes to the SDK's credits routing, like the embedded agent's 402.
  describe('402 routing', () => {
    it('tells a paywall body from a credits body', () => {
      expect(isPaywallResponse({ has_access: false, item_type: 'course', pricing: null })).toBe(
        true,
      );
      expect(isPaywallResponse({ item_type: 'program', item_id: 'p1' })).toBe(true);
      expect(isPaywallResponse({ error: 'Insufficient balance', pricing_table: {} })).toBe(false);
      expect(isPaywallResponse({ error: 'Insufficient balance' })).toBe(false);
      expect(isPaywallResponse(undefined)).toBe(false);
      expect(isPaywallResponse('nope')).toBe(false);
    });

    it('sends a credits 402 to the SDK handler and a paywall 402 to the monetization slice', async () => {
      const store = createTestStore();
      // @ts-ignore
      const { initializeDataLayer } = await import('@iblai/iblai-js/data-layer');
      const { setAccessCheckResponse } = await import('@iblai/iblai-js/web-utils');
      vi.mocked(initializeDataLayer).mockClear();
      vi.mocked(setAccessCheckResponse).mockClear();
      mockHandle402Error.mockClear();

      render(
        <Provider store={store}>
          <Providers>
            <div>Test Child</div>
          </Providers>
        </Provider>,
      );
      await waitFor(() => {
        expect(initializeDataLayer).toHaveBeenCalled();
      });
      const handlers = vi.mocked(initializeDataLayer).mock.calls.at(-1)![4] as Record<
        number,
        (body: unknown) => void
      >;

      const credits = {
        error: 'Insufficient balance',
        pricing_table: { pricing_table_id: 'prc_1' },
      };
      handlers[402](credits);
      expect(mockHandle402Error).toHaveBeenCalledWith(credits);
      expect(setAccessCheckResponse).not.toHaveBeenCalled();

      const paywall = {
        has_access: false,
        item_type: 'course',
        item_id: 'c1',
        pricing: { prices: [] },
      };
      handlers[402](paywall);
      expect(setAccessCheckResponse).toHaveBeenCalledWith(paywall);
      expect(mockHandle402Error).toHaveBeenCalledTimes(1);
    });
  });

  describe('wiring', () => {
    const renderProviders = () =>
      render(
        <Provider store={createTestStore()}>
          <Providers>
            <div>Test Child</div>
          </Providers>
        </Provider>,
      );

    it('lets the public routes past the auth check and logs out on a 401', async () => {
      // @ts-ignore
      const { initializeDataLayer } = await import('@iblai/iblai-js/data-layer');
      const helpers = await import('@/utils/helpers');
      renderProviders();
      await waitFor(() => expect(providerProps.auth.middleware).toBeDefined());

      const middleware = providerProps.auth.middleware as Map<RegExp, () => Promise<boolean>>;
      for (const check of middleware.values()) {
        await expect(check()).resolves.toBe(false);
      }
      const isPublic = (path: string) => [...middleware.keys()].some((re) => re.test(path));
      expect(isPublic('/certificates/abc')).toBe(true);
      expect(isPublic('/credentials/abc')).toBe(true);
      expect(isPublic('/platform/acme/certificates/abc')).toBe(false);

      providerProps.auth.redirectToAuthSpa();
      expect(helpers.redirectToAuthSpa).toHaveBeenLastCalledWith(undefined, undefined, false, true);

      const handlers = vi.mocked(initializeDataLayer).mock.calls.at(-1)![4] as Record<
        number,
        (body?: unknown) => void
      >;
      vi.spyOn(console, 'log').mockImplementation(() => {});
      handlers[401]();
      expect(helpers.redirectToAuthSpa).toHaveBeenLastCalledWith(undefined, undefined, true);
    });

    it('hands tenant events to storage, the store and the error page', async () => {
      const localstorage = await import('@/utils/localstorage');
      const { updateRbacPermissions } = await import('@/features/rbac');
      renderProviders();
      await waitFor(() => expect(providerProps.tenant.onTenantMismatch).toBeDefined());
      const tenant = providerProps.tenant;

      tenant.saveCurrentTenant({ key: 'acme' });
      tenant.saveUserTokens({ axd_token: 't' });
      expect(localstorage.saveUserTokens).toHaveBeenCalledWith({ axd_token: 't' });
      tenant.handleTenantSwitch('acme', true);
      expect(localstorage.handleTenantSwitch).toHaveBeenCalledWith('acme', true);
      tenant.onLoadPlatformPermissions({ can: true });
      tenant.onLoadPlatformPermissions(undefined);
      expect(updateRbacPermissions).toHaveBeenCalledWith({ can: true });
      expect(updateRbacPermissions).toHaveBeenCalledWith({});

      const original = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...original, href: '', pathname: '/dashboard' },
      });
      const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      try {
        tenant.onAuthFailure('denied');
        expect(window.location.href).toBe('/error/409?tenant=test-tenant');
        window.location.href = '';
        tenant.onTenantMismatch();
        expect(window.location.href).toBe('/error/409?tenant=test-tenant');
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: original });
        errorSpy.mockRestore();
      }
    });

    it('renders nothing on a tenant URL that names no tenant', async () => {
      const original = window.location;
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { ...original, pathname: '/platform/' },
      });
      mockParams.current = {};
      mockPathname.current = '/platform/';
      try {
        // @ts-ignore
        const { initializeDataLayer } = await import('@iblai/iblai-js/data-layer');
        vi.mocked(initializeDataLayer).mockClear();
        const { queryByText } = renderProviders();
        await waitFor(() => expect(initializeDataLayer).toHaveBeenCalled());
        expect(queryByText('Test Child')).not.toBeInTheDocument();
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: original });
        mockParams.current = { tenant: 'test-tenant' };
        mockPathname.current = '/dashboard';
      }
    });

    it('boots once /env.js has loaded', async () => {
      // @ts-expect-error deliberately unset so Providers injects the script.
      delete window.__ENV__;
      // @ts-ignore
      const { initializeDataLayer } = await import('@iblai/iblai-js/data-layer');
      vi.mocked(initializeDataLayer).mockClear();
      const { getByText } = renderProviders();
      const scripts = document.querySelectorAll('script[src="/env.js"]');
      const script = scripts[scripts.length - 1] as HTMLScriptElement;
      script.onload?.(new Event('load'));
      await waitFor(() => expect(getByText('Test Child')).toBeInTheDocument());
      expect(initializeDataLayer).toHaveBeenCalled();
      scripts.forEach((node) => node.remove());
    });
  });

  describe('error reporting', () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      errorSpy.mockRestore();
    });

    // Without env.js every runtime-configured URL silently falls back to a
    // build-time default, so the app boots pointed at the wrong services.
    it('reports a failure to load /env.js and still boots', async () => {
      // @ts-expect-error deliberately unset so Providers injects the script.
      delete window.__ENV__;
      const store = createTestStore();

      const { getByText } = render(
        <Provider store={store}>
          <Providers>
            <div>Test Child</div>
          </Providers>
        </Provider>,
      );

      const script = document.querySelector('script[src="/env.js"]') as HTMLScriptElement;
      expect(script).toBeTruthy();
      script.onerror?.(new Event('error'));

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          'Failed to load /env.js; falling back to build-time config',
        );
      });
      await waitFor(() => expect(getByText('Test Child')).toBeInTheDocument());
    });
  });
});
