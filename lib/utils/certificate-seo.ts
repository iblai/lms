import { cache } from 'react';
import type { Metadata } from 'next';
import { config } from '@/lib/config';
import type { PublicCertificate } from '@/types/credentials';
import { certificateSeoText, publicCertificatePath } from '@/utils/certificates';
import { SEO_DEFAULTS, absoluteUrl, buildOpenGraph, buildRobots, buildTwitter } from './seo';

/**
 * The anonymous assertion lookup, read on the server so crawlers (LinkedIn,
 * Facebook, X, search engines) get the certificate in the HTML. Revoked and
 * unknown ids come back as `null` (DM answers 404). Cached per request so the
 * metadata, the page and the social image share one call.
 */
export const fetchPublicCertificate = cache(
  async (entityId: string): Promise<PublicCertificate | null> => {
    if (!entityId) return null;
    try {
      const response = await fetch(
        `${config.urls.dm()}/api/credentials/public/assertions/${encodeURIComponent(entityId)}/`,
        { cache: 'no-store' },
      );
      if (!response.ok) return null;
      return (await response.json()) as PublicCertificate;
    } catch (error) {
      console.error('Failed to fetch the public certificate:', error);
      return null;
    }
  },
);

const withoutImages = <T extends object | null | undefined>(block: T): T => {
  if (!block) return block;
  const { images: _images, ...rest } = block as T & { images?: unknown };
  return rest as T;
};

export const certificateCanonicalUrl = (entityId: string, baseUrl?: string) =>
  absoluteUrl(publicCertificatePath(entityId), baseUrl);

/**
 * Metadata for a shared certificate. Both `/certificates/<id>` and its
 * `/credentials/<id>` alias name the `/certificates` URL as canonical, so
 * shares and search results collect on one address. The social image comes
 * from the segment's `opengraph-image` / `twitter-image` files.
 */
export async function buildCertificateMetadata(
  entityId: string,
  baseUrl?: string,
): Promise<Metadata> {
  const certificate = await fetchPublicCertificate(entityId);
  if (!certificate) {
    return {
      title: 'Certificate not found',
      description: 'This certificate does not exist or has been revoked by its issuer.',
      robots: { index: false, follow: false },
    };
  }
  const { title, description } = certificateSeoText(certificate);
  const url = certificateCanonicalUrl(certificate.entityId, baseUrl);
  return {
    title,
    description,
    ...(url && { alternates: { canonical: url } }),
    robots: buildRobots(true),
    // `images` is left out so the segment's opengraph-image / twitter-image
    // files fill it; an explicit empty list would replace them.
    openGraph: withoutImages(
      buildOpenGraph({
        title,
        description,
        images: [],
        siteName: SEO_DEFAULTS.siteName,
        url,
        type: 'website',
      }),
    ),
    twitter: withoutImages(buildTwitter({ title, description, images: [] })),
  };
}

/**
 * schema.org data for the certificate: the credential, held by the recipient
 * (`Person.hasCredential`) when the certificate names one.
 */
export function certificateJsonLd(certificate: PublicCertificate, baseUrl?: string) {
  const { recipient, itemName, certificateTitle, title, description } =
    certificateSeoText(certificate);
  const url = certificateCanonicalUrl(certificate.entityId, baseUrl);
  const credential = {
    '@type': 'EducationalOccupationalCredential',
    name: title,
    alternateName: certificateTitle,
    description,
    credentialCategory: 'certificate',
    identifier: certificate.entityId,
    ...(url && { url }),
    ...(itemName && { about: { '@type': 'Course', name: itemName } }),
    ...(certificate.issuedOn && { dateCreated: certificate.issuedOn.replace(' ', 'T') }),
  };
  return recipient
    ? {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: recipient,
        hasCredential: credential,
      }
    : { '@context': 'https://schema.org', ...credential };
}
