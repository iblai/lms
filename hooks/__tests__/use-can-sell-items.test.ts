import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';

const state = vi.hoisted(() => ({
  currentTenant: null as any,
  userTenants: [] as any[],
  permissions: {} as Record<string, unknown>,
  enableRBAC: true,
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: () => state.permissions,
}));

vi.mock('@/lib/config', () => ({
  config: { settings: { enableRBAC: () => state.enableRBAC } },
}));

vi.mock('@/features/rbac', () => ({
  selectRbacPermissions: vi.fn(),
}));

const mockCheckRbacPermission = vi.hoisted(() => vi.fn((..._args: any[]) => true));
vi.mock('@/hoc', () => ({
  checkRbacPermission: (...args: any[]) => mockCheckRbacPermission(...args),
}));

vi.mock('@/utils/localstorage', async () => {
  const actual =
    await vi.importActual<typeof import('@/utils/localstorage')>('@/utils/localstorage');
  return {
    canMonetize: actual.canMonetize,
    useCurrentTenant: () => ({ currentTenant: state.currentTenant }),
    useUserTenants: () => ({ userTenants: state.userTenants }),
  };
});

import { useCanSellItems, useCanSellItemsResolved } from '../use-can-sell-items';

describe('useCanSellItems', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.currentTenant = { key: 'acme', enable_monetization: true };
    state.userTenants = [];
    state.permissions = {};
    state.enableRBAC = true;
    mockCheckRbacPermission.mockReturnValue(true);
  });

  it('is true when the tenant has monetization and the user can sell', () => {
    const { result } = renderHook(() => useCanSellItems('acme'));
    expect(result.current).toBe(true);
    expect(mockCheckRbacPermission).toHaveBeenCalledWith({}, '/platforms/acme/#can_sell_items');
  });

  it('is false without the can_sell_items permission', () => {
    mockCheckRbacPermission.mockReturnValue(false);
    const { result } = renderHook(() => useCanSellItems('acme'));
    expect(result.current).toBe(false);
  });

  it('is false when the tenant has monetization off', () => {
    state.currentTenant = { key: 'acme', enable_monetization: false };
    const { result } = renderHook(() => useCanSellItems('acme'));
    expect(result.current).toBe(false);
  });

  it('falls back to the user tenant list for the monetization flag', () => {
    state.currentTenant = { key: 'acme' };
    state.userTenants = [{ key: 'acme', enable_monetization: true }];
    const { result } = renderHook(() => useCanSellItems('acme'));
    expect(result.current).toBe(true);
  });

  it('is false before the current tenant is known', () => {
    state.currentTenant = null;
    const { result } = renderHook(() => useCanSellItems('acme'));
    expect(result.current).toBe(false);
  });
});

describe('useCanSellItemsResolved', () => {
  beforeEach(() => {
    state.permissions = {};
    state.enableRBAC = true;
  });

  it("is false until the tenant's platform permissions are in the store", () => {
    state.permissions = { '/platforms/other/': { actions: [] } };
    const { result } = renderHook(() => useCanSellItemsResolved('acme'));
    expect(result.current).toBe(false);
  });

  it("is true once the tenant's entry has arrived, whatever it grants", () => {
    state.permissions = { '/platforms/acme/': { actions: [] } };
    const { result } = renderHook(() => useCanSellItemsResolved('acme'));
    expect(result.current).toBe(true);
  });

  it('is true at once with RBAC off', () => {
    state.enableRBAC = false;
    const { result } = renderHook(() => useCanSellItemsResolved('acme'));
    expect(result.current).toBe(true);
  });
});
