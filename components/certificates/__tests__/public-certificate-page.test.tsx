import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

const headerValues = vi.hoisted(() => ({ current: {} as Record<string, string> }));
vi.mock('next/headers', () => ({
  headers: async () => ({ get: (name: string) => headerValues.current[name] ?? null }),
}));
const seo = vi.hoisted(() => ({
  buildCertificateMetadata: vi.fn(),
  certificateJsonLd: vi.fn(),
  fetchPublicCertificate: vi.fn(),
}));
vi.mock('@/lib/utils/certificate-seo', () => seo);
const serverMetadata = vi.hoisted(() => ({
  fetchTenantLogo: vi.fn(),
  extractTenantFromCookies: vi.fn(),
}));
vi.mock('@/lib/utils/server-metadata', () => serverMetadata);
vi.mock('@/components/json-ld', () => ({
  JsonLd: ({ data }: { data: object }) => (
    <script data-testid="json-ld" type="application/ld+json">
      {JSON.stringify(data)}
    </script>
  ),
}));
vi.mock('../public-certificate', () => ({
  PublicCertificate: ({
    entityId,
    logo,
    platformName,
  }: {
    entityId: string;
    logo?: string | null;
    platformName?: string | null;
  }) => (
    <div
      data-testid="public-certificate"
      data-entity={entityId}
      data-logo={logo ?? ''}
      data-platform={platformName ?? ''}
    />
  ),
}));

import {
  PublicCertificatePage,
  certificatePageMetadata,
  platformNameFromCookies,
} from '../public-certificate-page';

const params = (credential_id: string) => ({ params: Promise.resolve({ credential_id }) });

describe('public certificate page (server)', () => {
  beforeEach(() => {
    Object.values(seo).forEach((fn) => fn.mockReset());
    Object.values(serverMetadata).forEach((fn) => fn.mockReset());
    serverMetadata.extractTenantFromCookies.mockReturnValue('acme');
    serverMetadata.fetchTenantLogo.mockResolvedValue('https://cdn/logo.png');
    headerValues.current = {
      host: 'lms.test',
      'x-forwarded-proto': 'https',
      cookie: 'tenant=acme',
    };
  });

  it('builds the metadata for the decoded id against the request origin', async () => {
    seo.buildCertificateMetadata.mockResolvedValue({ title: 'T' });
    await expect(certificatePageMetadata(params('a%201'))).resolves.toEqual({ title: 'T' });
    expect(seo.buildCertificateMetadata).toHaveBeenCalledWith('a 1', 'https://lms.test');

    headerValues.current = { 'x-forwarded-host': 'proxy.test' };
    await certificatePageMetadata(params('a1'));
    expect(seo.buildCertificateMetadata).toHaveBeenLastCalledWith('a1', 'https://proxy.test');
  });

  it('puts the structured data next to the certificate', async () => {
    seo.fetchPublicCertificate.mockResolvedValue({ entityId: 'a1' });
    seo.certificateJsonLd.mockReturnValue({ '@type': 'Person' });
    render(await PublicCertificatePage(params('a1')));
    expect(seo.certificateJsonLd).toHaveBeenCalledWith({ entityId: 'a1' }, 'https://lms.test');
    expect(screen.getByTestId('json-ld')).toHaveTextContent('Person');
    expect(screen.getByTestId('public-certificate')).toHaveAttribute('data-entity', 'a1');
    // The logo comes from the host's tenant, which the certificate itself does not name.
    expect(serverMetadata.extractTenantFromCookies).toHaveBeenCalledWith('tenant=acme');
    expect(serverMetadata.fetchTenantLogo).toHaveBeenCalledWith('lms.test', 'acme');
    expect(screen.getByTestId('public-certificate')).toHaveAttribute(
      'data-logo',
      'https://cdn/logo.png',
    );
  });

  it("names the platform from the visitor's current-tenant cookie", async () => {
    seo.fetchPublicCertificate.mockResolvedValue(null);
    headerValues.current = {
      host: 'lms.test',
      cookie: `a=1; ibl_current_tenant=${encodeURIComponent(
        JSON.stringify({ key: 'acme', platform_name: 'Acme University' }),
      )}`,
    };
    render(await PublicCertificatePage(params('a1')));
    expect(screen.getByTestId('public-certificate')).toHaveAttribute(
      'data-platform',
      'Acme University',
    );
  });

  it('reads no platform name from a missing, nameless or corrupt cookie', () => {
    expect(platformNameFromCookies(null)).toBeNull();
    expect(platformNameFromCookies('tenant=acme')).toBeNull();
    expect(platformNameFromCookies('ibl_current_tenant=%7B%22key%22%3A%22a%22%7D')).toBeNull();
    expect(platformNameFromCookies('ibl_current_tenant=%7Bbroken')).toBeNull();
  });

  it('leaves the structured data out when the certificate is gone', async () => {
    seo.fetchPublicCertificate.mockResolvedValue(null);
    render(await PublicCertificatePage(params('gone')));
    expect(screen.queryByTestId('json-ld')).not.toBeInTheDocument();
    expect(screen.getByTestId('public-certificate')).toBeInTheDocument();
  });
});
