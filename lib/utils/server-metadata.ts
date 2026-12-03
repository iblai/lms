import { config } from '@/lib/config';

// Server-safe default app information for skillsAI
const DEFAULT_APP_INFORMATION = {
  metaTitle: 'ibl.ai | Agentic LMS',
  favicon: '/favicon.ico',
  description: 'Build Your Skills with AI',
  // Dynamic 1200x630 social card (app/opengraph-image.tsx) — used when a tenant
  // has no custom display_logo. Replaces the previously broken /skills-logo.png.
  logo: '/opengraph-image',
};

interface AppWebConfig {
  authorize_only_password_login?: boolean;
  title?: string;
  display_title_info?: string;
  display_description_info?: string;
  display_images?: Array<{ image: string; alt: string }>;
  display_logo?: string;
  display_slide_panel_logo?: string;
  favicon?: string;
  privacy_policy_url?: string;
  terms_of_use_url?: string;
}

interface TenantMetadata {
  platform_key: string;
  platform_name: string;
  metadata: {
    show_faq?: boolean;
    show_help?: boolean;
    support_email?: string;
    show_web_search?: string;
    accessibility_menu?: boolean;
    auth_web_skillsai?: AppWebConfig;
    auth_web_mentorai?: AppWebConfig;
    auth_web_analyticsai?: AppWebConfig;
    [key: string]: unknown;
  };
}

interface CustomDomain {
  id: number;
  custom_domain: string;
  spa: string;
  spa_display?: string;
  registered_with_dns_pro?: boolean;
  dns_pro_display?: string;
  instructions?: string;
  platform_id?: number;
  platform_key?: string;
  platform_name?: string;
  platform_metadata?: {
    auth_web_skillsai?: AppWebConfig;
    auth_web_mentorai?: AppWebConfig;
    auth_web_analyticsai?: AppWebConfig;
  };
  created_at?: string;
  updated_at?: string;
  is_deleted?: boolean;
}

interface CustomDomainsResponse {
  custom_domains: CustomDomain[];
  count: number;
}

/**
 * Fetches tenant metadata from the server
 */
async function fetchTenantMetadata(tenantKey: string): Promise<TenantMetadata | null> {
  try {
    const baseUrl = config.urls.dm();
    const url = `${baseUrl}/api/core/orgs/${tenantKey}/metadata/`;

    const response = await fetch(url, {
      cache: 'no-store', // Ensure fresh data for metadata
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to fetch tenant metadata:', error);
    return null;
  }
}

/** The custom domain's record for this SPA, when the host is one. */
async function fetchCustomDomain(domain: string): Promise<CustomDomain | null> {
  try {
    const baseUrl = config.urls.dm();
    const response = await fetch(
      `${baseUrl}/api/custom-domains?domain=${encodeURIComponent(domain)}`,
      {
        cache: 'no-store', // Ensure fresh data for metadata
      },
    );

    if (!response.ok) {
      return null;
    }

    const data: CustomDomainsResponse = await response.json();

    // Check if we have a response with custom_domains array
    if (data && Array.isArray(data.custom_domains)) {
      // Find first match where skillsai is contained in the spa key
      return (
        data.custom_domains.find((cd: CustomDomain) =>
          cd.spa?.toLowerCase().includes('skillsai'),
        ) ?? null
      );
    }

    return null;
  } catch (error) {
    console.error('Failed to fetch custom domain data:', error);
    return null;
  }
}

/**
 * Fetches custom domain metadata from the server
 */
async function fetchCustomDomainMetadata(domain: string): Promise<AppWebConfig | null> {
  const match = await fetchCustomDomain(domain);
  return match?.platform_metadata?.auth_web_skillsai || null;
}

/**
 * The logo printed on a shared certificate, which lives at no
 * `/platform/<tenant>` route. Resolved like the page metadata: the custom
 * domain's tenant, then the tenant cookie, then the main platform; the
 * tenant's display logo, or its org logo endpoint.
 */
export async function fetchTenantLogo(
  host?: string,
  tenantCookie?: string | null,
): Promise<string | null> {
  const customDomain = host ? await fetchCustomDomain(host) : null;
  const tenantKey = customDomain?.platform_key || tenantCookie || config.settings.mainPlatformKey();
  if (!tenantKey) return null;
  const displayLogo =
    customDomain?.platform_metadata?.auth_web_skillsai?.display_logo ||
    (await fetchTenantMetadata(tenantKey))?.metadata?.auth_web_skillsai?.display_logo;
  return displayLogo || `${config.urls.dm()}/api/core/orgs/${encodeURIComponent(tenantKey)}/logo/`;
}

/**
 * Parses a cookie string and returns the value of a specific cookie
 */
function getCookieValue(cookieString: string | null, name: string): string | null {
  if (!cookieString) return null;

  const cookies = cookieString.split(';');
  for (const cookie of cookies) {
    const [cookieName, ...cookieValueParts] = cookie.trim().split('=');
    if (cookieName === name) {
      return decodeURIComponent(cookieValueParts.join('='));
    }
  }
  return null;
}

/**
 * Fetches metadata for the app based on domain and tenant
 * Priority: custom domain > tenant cookie > defaults
 */
export async function fetchAppMetadata(
  host?: string,
  tenantCookie?: string | null,
): Promise<{ title: string; favicon: string; description: string; logo: string }> {
  const defaults = DEFAULT_APP_INFORMATION;

  let metadata: AppWebConfig | null = null;

  // Priority 1: Fetch custom domain metadata if host is provided
  if (host) {
    metadata = await fetchCustomDomainMetadata(host);
  }

  // Priority 2: Fetch tenant metadata if tenantCookie is provided and no custom domain metadata found
  if (!metadata && tenantCookie) {
    const tenantData = await fetchTenantMetadata(tenantCookie);

    if (tenantData?.metadata) {
      metadata = tenantData.metadata.auth_web_skillsai || null;
    }
  }

  // Apply metadata if found, otherwise use defaults
  if (metadata && typeof metadata === 'object') {
    return {
      title: metadata.title || metadata.display_title_info || defaults.metaTitle,
      favicon: metadata.favicon || defaults.favicon,
      description: metadata.display_description_info || defaults.description,
      logo: metadata.display_logo || defaults.logo,
    };
  }

  // Fallback to defaults
  return {
    title: defaults.metaTitle,
    favicon: defaults.favicon,
    description: defaults.description,
    logo: defaults.logo,
  };
}

/**
 * Extracts tenant key from cookies
 * Priority: ibl_current_tenant (JSON with key) > tenant (plain string)
 *
 * Note: localStorage is not accessible server-side, so we rely on cookies
 * that are synced from localStorage by the auth-provider
 */
export function extractTenantFromCookies(cookieString: string | null): string | null {
  if (!cookieString) return null;

  // Priority 1: Try ibl_current_tenant (JSON format with 'key' property)
  const currentTenantCookie = getCookieValue(cookieString, 'ibl_current_tenant');
  if (currentTenantCookie) {
    try {
      const parsed = JSON.parse(currentTenantCookie);
      if (parsed?.key) {
        return parsed.key;
      }
    } catch (error) {
      console.error('Failed to parse ibl_current_tenant cookie:', error);
      // If parsing fails, the cookie might be corrupted, continue to fallback
    }
  }

  // Priority 2: Try plain 'tenant' cookie (simple string value)
  const tenantCookie = getCookieValue(cookieString, 'tenant');
  if (tenantCookie) {
    return tenantCookie;
  }

  return null;
}

/**
 * Global SEO index override. Some deployments (e.g. a single public marketing
 * tenant) want indexing on regardless of the per-tenant flag. Set
 * NEXT_PUBLIC_SEO_INDEXABLE=true to force pages indexable everywhere.
 */
function seoIndexOverride(): boolean {
  return (
    process.env.NEXT_PUBLIC_SEO_INDEXABLE === 'true' ||
    process.env.NEXT_PUBLIC_SEO_INDEXABLE === '1'
  );
}

interface PublicPlatformConfig {
  platform_key?: string;
  /** When true, the tenant allows anonymous self-linking, i.e. it is public. */
  allow_self_linking?: boolean;
}

/**
 * Fetches the tenant's public platform config. This is the same
 * `allow_self_linking` signal the client-side SelfLinkingGuard uses, exposed by
 * a public (no-auth) endpoint so it can be read in Server Components.
 */
export async function fetchPublicPlatformConfig(
  platformKey: string,
): Promise<PublicPlatformConfig | null> {
  try {
    const url = `${config.urls.dm()}/api/core/users/platforms/config/public/?platform_key=${encodeURIComponent(
      platformKey,
    )}`;
    const response = await fetch(url, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as PublicPlatformConfig;
  } catch (error) {
    console.error('Failed to fetch public platform config:', error);
    return null;
  }
}

/**
 * Resolves whether the current tenant is publicly accessible (and therefore
 * indexable), for SEO decisions in Server Components. A tenant is public when
 * its public platform config has `allow_self_linking: true`. Defaults to
 * private (noindex) when the tenant or flag is unknown, unless the global
 * NEXT_PUBLIC_SEO_INDEXABLE override is set.
 */
export async function fetchTenantSeoFlags(
  tenantKey: string | null,
): Promise<{ isPublic: boolean; platformName: string | null }> {
  const override = seoIndexOverride();
  // Crawlers don't send tenant cookies, so fall back to the main platform key
  // to resolve the primary tenant on the shared domain.
  const resolvedKey = tenantKey || config.settings.mainPlatformKey();
  if (!resolvedKey) {
    return { isPublic: override, platformName: null };
  }
  const publicConfig = await fetchPublicPlatformConfig(resolvedKey);
  const isPublic = publicConfig?.allow_self_linking === true || override;
  return { isPublic, platformName: null };
}

// Check if we're in a development environment
export const isDevelopment = process.env.NODE_ENV === 'development';

// Log environment information (useful for debugging)
export const logEnvironmentInfo = (): void => {
  if (typeof window === 'undefined') {
    console.log(`[Server] Environment: ${process.env.NODE_ENV}`);
    console.log(`[Server] API Base URL: ${process.env.NEXT_PUBLIC_API_BASE_URL}`);
  }
};
