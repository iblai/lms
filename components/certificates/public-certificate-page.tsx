import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { JsonLd } from '@/components/json-ld';
import {
  buildCertificateMetadata,
  certificateJsonLd,
  fetchPublicCertificate,
} from '@/lib/utils/certificate-seo';
import { getSiteUrl } from '@/lib/utils/seo';
import { extractTenantFromCookies, fetchTenantLogo } from '@/lib/utils/server-metadata';
import { PublicCertificate } from './public-certificate';

export type CertificateRouteParams = { params: Promise<{ credential_id: string }> };

const requestBaseUrl = async () => {
  const headersList = await headers();
  return getSiteUrl(
    headersList.get('x-forwarded-host') || headersList.get('host'),
    headersList.get('x-forwarded-proto') || 'https',
  );
};

/** The platform name a visitor's current-tenant cookie carries, if any. */
export const platformNameFromCookies = (cookie: string | null): string | null => {
  const raw = cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith('ibl_current_tenant='))
    ?.slice('ibl_current_tenant='.length);
  if (!raw) return null;
  try {
    const name = JSON.parse(decodeURIComponent(raw))?.platform_name;
    return typeof name === 'string' && name ? name : null;
  } catch {
    return null;
  }
};

const requestLogo = async () => {
  const headersList = await headers();
  return fetchTenantLogo(
    headersList.get('x-forwarded-host') || headersList.get('host') || undefined,
    extractTenantFromCookies(headersList.get('cookie')),
  );
};

export async function certificatePageMetadata({
  params,
}: CertificateRouteParams): Promise<Metadata> {
  const { credential_id } = await params;
  return buildCertificateMetadata(decodeURIComponent(credential_id), await requestBaseUrl());
}

/** The shared certificate, with its structured data in the server HTML for crawlers. */
export async function PublicCertificatePage({ params }: CertificateRouteParams) {
  const entityId = decodeURIComponent((await params).credential_id);
  const [certificate, baseUrl, logo, headersList] = await Promise.all([
    fetchPublicCertificate(entityId),
    requestBaseUrl(),
    requestLogo(),
    headers(),
  ]);
  return (
    <>
      {certificate && <JsonLd data={certificateJsonLd(certificate, baseUrl)} />}
      <PublicCertificate
        entityId={entityId}
        logo={logo}
        platformName={platformNameFromCookies(headersList.get('cookie'))}
      />
    </>
  );
}
