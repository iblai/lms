// @ts-ignore
import { StorageService, TokenResponse } from '@iblai/iblai-js/data-layer';
import { z } from 'zod';
import { userDataSchema, tenantSchema } from '@/types/storage';
import { useLocalStorage } from '@/hooks/localstorage/use-local-storage';
import { LOCALSTORAGE_KEYS } from '@/constants/storage';
import { config } from '@/lib/config';
import { Tenant } from '@iblai/iblai-js/web-utils';
import { handleTenantSwitch as sdkHandleTenantSwitch } from '@iblai/iblai-js/web-utils/auth';

export class LocalStorageService implements StorageService {
  private static instance: LocalStorageService;

  private constructor() {}

  public static getInstance(): LocalStorageService {
    if (!LocalStorageService.instance) {
      LocalStorageService.instance = new LocalStorageService();
    }
    return LocalStorageService.instance;
  }

  async getItem<T>(key: string): Promise<T | null> {
    return window.localStorage.getItem(key) as T;
  }

  async setItem<T>(key: string, item: T): Promise<void> {
    // `getItem` reads raw, so a string must be written raw. Stringifying it
    // here double-encodes the value: the SDK's cookie sync then parses it to a
    // string rather than an object, reads `key`/`user_id` as undefined, treats
    // every comparison as "changed", writes it back and refreshes the page —
    // forever. Non-strings are still serialised so object callers keep working.
    window.localStorage.setItem(
      key,
      typeof item === 'string' ? item : JSON.stringify(item),
    );
  }

  async removeItem(key: string): Promise<void> {
    window.localStorage.removeItem(key);
  }
}

export const getLocalStorageItem = (key: string): string | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return window.localStorage.getItem(key);
  } catch (error) {
    console.error('Error accessing localStorage:', error);
    return null;
  }
};

export const setLocalStorageItem = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Error setting localStorage:', error);
  }
};

export const removeLocalStorageItem = (key: string): void => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.removeItem(key);
  } catch (error) {
    console.error('Error removing localStorage item:', error);
  }
};

export function useUserData() {
  const [data] = useLocalStorage<z.infer<typeof userDataSchema> | null>(
    LOCALSTORAGE_KEYS.USER_DATA,
    null,
  );

  const validationResult = userDataSchema.safeParse(data);
  if (!validationResult.success) {
    return null;
  }

  return validationResult.data;
}

/**
 * Stores the tokens bare, exactly as the SSO login page does: every reader
 * (the app's and the SDK's `getHeaders`, the expiry checks) sends the stored
 * value as-is, and a JSON-encoded `"token"` is refused by DM as invalid.
 */
export function saveUserTokens(tokenResponse: TokenResponse) {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(LOCALSTORAGE_KEYS.AXD_TOKEN_KEY, tokenResponse.axd_token.token);
    window.localStorage.setItem(LOCALSTORAGE_KEYS.TOKEN_EXPIRY, tokenResponse.axd_token.expires);
    window.localStorage.setItem(LOCALSTORAGE_KEYS.DM_TOKEN_KEY, tokenResponse.dm_token.token);
    window.localStorage.setItem(LOCALSTORAGE_KEYS.DM_TOKEN_EXPIRY, tokenResponse.dm_token.expires);
  } catch (error) {
    console.error('Error setting localStorage:', error);
  }
}

export function useUsername() {
  const userData = useUserData();

  if (!userData) {
    return null;
  }

  return userData.user_nicename;
}

export function useCurrentTenant() {
  const [data, setValue] = useLocalStorage<Tenant | null>(LOCALSTORAGE_KEYS.CURRENT_TENANT, null);

  return { currentTenant: data, saveCurrentTenant: setValue };
}

export function useUserTenants() {
  const [data, setValue] = useLocalStorage<Tenant[]>(LOCALSTORAGE_KEYS.USER_TENANTS, []);

  return { userTenants: data, saveUserTenants: setValue };
}

export function useIsAdmin() {
  const { currentTenant } = useCurrentTenant();

  if (!currentTenant) {
    return false;
  }

  return currentTenant.is_admin;
}

export function useGetAllTenants() {
  const [data] = useLocalStorage(LOCALSTORAGE_KEYS.TENANTS, null);

  const validationResult = z.array(tenantSchema).safeParse(data);

  if (!validationResult.success) {
    return null;
  }

  return validationResult.data;
}

// No current tenant means nothing to sell from, and a stored tenant list that
// is not a list (storage hands back a stored "null" as the text itself) counts
// as empty. Layouts call this while rendering, so neither may throw.
export const canMonetize = (currentTenant: Tenant | null | undefined, allTenants: unknown) => {
  if (!currentTenant) return false;
  if (!Boolean(currentTenant.enable_monetization)) {
    const tenants: Tenant[] = Array.isArray(allTenants) ? allTenants : [];
    const tenant = tenants.find((tenant) => tenant.key === currentTenant.key);
    if (!tenant) {
      return false;
    }
    return tenant.enable_monetization;
  }
  return currentTenant.enable_monetization;
};

export const handleSaveCurrentTenant = (currentTenant: Tenant) => {
  const currentPath = `${window.location.pathname}${window.location.search}`;
  localStorage.setItem(LOCALSTORAGE_KEYS.REDIRECT_PATH, currentPath);
  localStorage.setItem(LOCALSTORAGE_KEYS.CURRENT_TENANT, JSON.stringify(currentTenant));
};

export const handleTenantSwitch = async (
  tenant: string,
  saveRedirect = false,
  redirectUrl?: string,
) => {
  const { clearCurrentTenantCookie } = await import('@iblai/iblai-js/web-utils');
  return sdkHandleTenantSwitch(tenant, {
    authUrl: config.urls.auth(),
    redirectPathStorageKey: LOCALSTORAGE_KEYS.REDIRECT_PATH,
    queryParams: { redirectTo: LOCALSTORAGE_KEYS.REDIRECT_TO },
    clearCurrentTenantCookie,
    saveRedirect,
    redirectUrl,
  });

  // console.log('##handleTenantSwitch1', tenant, saveRedirect, redirectUrl);
  // const { clearCurrentTenantCookie } = await import('@iblai/iblai-js/web-utils');
  // clearCurrentTenantCookie();
  // // Preserve the current path before clearing localStorage
  // const currentPath = `${window.location.pathname}${window.location.search}`;
  // // Get JWT token before clearing localStorage
  // const jwtToken = localStorage.getItem('edx_jwt_token');
  // localStorage.clear();

  // const url = `${config.urls.auth()}/login/complete`;
  // const params: Record<string, string> = {
  //   tenant,
  //   [LOCALSTORAGE_KEYS.REDIRECT_TO]: redirectUrl ?? window.location.origin,
  // };

  // // Add token if it exists
  // if (jwtToken) {
  //   params.token = jwtToken;
  // }

  // const param = new URLSearchParams(params).toString();

  // localStorage.setItem('tenant', tenant);
  // if (saveRedirect) {
  //   // Restore the redirect path after setting tenant
  //   localStorage.setItem(LOCALSTORAGE_KEYS.REDIRECT_PATH, currentPath);
  // }
  // await new Promise((resolve) => setTimeout(resolve, 100));
  // window.location.href = `${url}?${param}`;
};
