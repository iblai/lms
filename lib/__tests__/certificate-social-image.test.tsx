import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactElement } from 'react';

const rendered = vi.hoisted(() => ({ element: null as ReactElement | null, options: null as any }));
vi.mock('next/og', () => ({
  ImageResponse: class {
    constructor(element: ReactElement, options: unknown) {
      rendered.element = element;
      rendered.options = options;
    }
  },
}));
const lookup = vi.hoisted(() => vi.fn());
vi.mock('@/lib/utils/certificate-seo', () => ({ fetchPublicCertificate: lookup }));

import { renderCertificateSocialImage } from '../certificate-social-image';

const markup = () => renderToStaticMarkup(rendered.element as ReactElement);

describe('renderCertificateSocialImage', () => {
  beforeEach(() => {
    lookup.mockReset();
  });

  it('draws the recipient, course, date and verified mark at 1200x630', async () => {
    lookup.mockResolvedValue({
      entityId: 'a1',
      issuedOn: '2026-11-26 07:38:08+00:00',
      credentialDetails: { name_override: 'Diploma' },
      recipient: { name: 'Ada Lovelace' },
      course: { name: 'Logic I' },
    });
    await renderCertificateSocialImage('a1');
    expect(lookup).toHaveBeenCalledWith('a1');
    expect(rendered.options).toEqual({ width: 1200, height: 630 });
    const html = markup();
    expect(html).toContain('Nov 26, 2026');
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('has successfully completed');
    expect(html).toContain('Logic I');
    expect(html).toContain('Diploma');
    expect(html).toContain('Verified certificate');
    expect(html).toContain('COURSE');
    expect(html).toContain('CERTIFICATE');
  });

  it('falls back to the title and the generic label when details are missing', async () => {
    lookup.mockResolvedValue({
      entityId: 'a1',
      issuedOn: 'bad',
      credentialDetails: null,
      recipient: null,
      course: null,
    });
    await renderCertificateSocialImage('a1');
    const html = markup();
    expect(html).toContain('Certificate of Achievement');
    expect(html).not.toContain('has successfully completed');
    expect(html).toContain('Verified certificate');
  });

  it('says a revoked or unknown certificate is no longer available, without claiming it is verified', async () => {
    lookup.mockResolvedValue(null);
    await renderCertificateSocialImage('gone');
    const html = markup();
    expect(html).toContain('This certificate is no longer available');
    expect(html).not.toContain('Verified certificate');
  });
});
