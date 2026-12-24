export const LOCALSTORAGE_KEYS = {
  CURRENT_TENANT: 'current_tenant',
  TENANT: 'tenant',
  TENANTS: 'tenants',
  REDIRECT_TO: 'redirect-to',
  REDIRECT_PATH: 'redirect-path',
  // The Data Manager token is what the app authenticates with; it is accepted
  // on every endpoint that took an AXD token and lasts a fortnight rather than
  // a day (iblai-platform#3086).
  AUTH_TOKEN: 'dm_token',
  TOKEN_EXPIRY: 'dm_token_expires',
  DM_TOKEN_EXPIRY: 'dm_token_expires',
  AXD_TOKEN_EXPIRY: 'axd_token_expires',
  EDX_TOKEN_KEY: 'edx_jwt_token',
  DM_TOKEN_KEY: 'dm_token',
  AXD_TOKEN_KEY: 'axd_token',
  USER_DATA: 'userData',
  USER_TENANTS: 'tenants',
};

export const ENV_KEYS = {
  API_BASE_URL: 'NEXT_PUBLIC_API_BASE_URL',
};
