import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache: <T>(fn: T) => fn,
}));
vi.mock('@/lib/config', () => ({ config: { urls: { dm: () => 'https://dm.test' } } }));

import {
  buildCertificateMetadata,
  certificateCanonicalUrl,
  certificateJsonLd,
  fetchPublicCertificate,
} from '../certificate-seo';

const certificate = (overrides: Record<string, unknown> = {}) =>
  ({
    entityId: 'a 1',
    issuedOn: '2026-11-26 07:38:08+00:00',
    credentialDetails: { name_override: null, signatories: [] },
    recipient: { name: 'Ada Lovelace' },
    course: { name: 'Logic I', course_id: 'c' },
    ...overrides,
  }) as any;

const respond = (body: unknown, ok = true) =>
  vi.mocked(fetch).mockResolvedValueOnce({ ok, json: async () => body } as Response);

describe('certificate SEO', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn());
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('reads the anonymous assertion lookup, and gives null when it is gone or failing', async () => {
    respond(certificate());
    await expect(fetchPublicCertificate('a 1')).resolves.toMatchObject({ entityId: 'a 1' });
    expect(fetch).toHaveBeenCalledWith('https://dm.test/api/credentials/public/assertions/a%201/', {
      cache: 'no-store',
    });

    respond(null, false);
    await expect(fetchPublicCertificate('gone')).resolves.toBeNull();

    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
    await expect(fetchPublicCertificate('x')).resolves.toBeNull();

    await expect(fetchPublicCertificate('')).resolves.toBeNull();
    expect(fetch).toHaveBeenCalledTimes(3);
  });

  it('builds indexable share metadata with the /certificates URL as canonical', async () => {
    respond(certificate());
    const metadata = await buildCertificateMetadata('a 1', 'https://lms.test');
    expect(metadata.title).toBe('Ada Lovelace earned a certificate for Logic I');
    expect(metadata.description).toContain('for completing Logic I on Nov 26, 2026');
    expect(metadata.alternates).toEqual({ canonical: 'https://lms.test/certificates/a%201' });
    expect(metadata.robots).toMatchObject({ index: true, follow: true });
    expect(metadata.openGraph).toMatchObject({
      title: 'Ada Lovelace earned a certificate for Logic I',
      url: 'https://lms.test/certificates/a%201',
      type: 'website',
    });
    // The segment's image files supply the pictures.
    expect(metadata.openGraph).not.toHaveProperty('images');
    expect(metadata.twitter).toMatchObject({ card: 'summary_large_image' });
    expect(metadata.twitter).not.toHaveProperty('images');
  });

  it('keeps a missing or revoked certificate out of the index', async () => {
    respond(null, false);
    await expect(buildCertificateMetadata('gone')).resolves.toEqual({
      title: 'Certificate not found',
      description: 'This certificate does not exist or has been revoked by its issuer.',
      robots: { index: false, follow: false },
    });
  });

  it('describes the credential for search engines, held by its recipient', () => {
    expect(certificateCanonicalUrl('a 1')).toBe('/certificates/a%201');
    expect(certificateJsonLd(certificate(), 'https://lms.test')).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Ada Lovelace',
      hasCredential: {
        '@type': 'EducationalOccupationalCredential',
        name: 'Ada Lovelace earned a certificate for Logic I',
        alternateName: 'Certificate of Achievement',
        description: expect.stringContaining('Verified certificate'),
        credentialCategory: 'certificate',
        identifier: 'a 1',
        url: 'https://lms.test/certificates/a%201',
        about: { '@type': 'Course', name: 'Logic I' },
        dateCreated: '2026-11-26T07:38:08+00:00',
      },
    });
    const bare = certificateJsonLd(
      certificate({ recipient: null, course: null, issuedOn: '' }),
    ) as Record<string, unknown>;
    expect(bare['@type']).toBe('EducationalOccupationalCredential');
    expect(bare).not.toHaveProperty('about');
    expect(bare).not.toHaveProperty('dateCreated');
  });
});
