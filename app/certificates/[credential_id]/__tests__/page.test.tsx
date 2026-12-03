import { describe, it, expect, vi } from 'vitest';

const server = vi.hoisted(() => ({
  PublicCertificatePage: vi.fn(() => null),
  certificatePageMetadata: vi.fn(async () => ({ title: 'T' })),
}));
vi.mock('@/components/certificates/public-certificate-page', () => server);
const image = vi.hoisted(() => vi.fn(async (id: string) => `image:${id}`));
vi.mock('@/lib/certificate-social-image', () => ({ renderCertificateSocialImage: image }));

import Page, { generateMetadata } from '../page';
import OpenGraphImage, * as openGraph from '../opengraph-image';
import TwitterImage, * as twitter from '../twitter-image';

describe('certificates certificate route', () => {
  const props = { params: Promise.resolve({ credential_id: 'a%201' }) };

  it('serves the shared certificate page and its metadata', async () => {
    await expect(generateMetadata(props)).resolves.toEqual({ title: 'T' });
    expect(server.certificatePageMetadata).toHaveBeenCalledWith(props);
    const element = Page(props);
    expect(element.type).toBe(server.PublicCertificatePage);
    expect(element.props).toEqual(props);
  });

  it('draws the 1200x630 social images for the decoded id', async () => {
    for (const [render, config] of [
      [OpenGraphImage, openGraph],
      [TwitterImage, twitter],
    ] as const) {
      await expect(render({ params: Promise.resolve({ credential_id: 'a%201' }) })).resolves.toBe(
        'image:a 1',
      );
      await expect(render({ params: { credential_id: 'b' } })).resolves.toBe('image:b');
      expect(config.size).toEqual({ width: 1200, height: 630 });
      expect(config.contentType).toBe('image/png');
      expect(config.runtime).toBe('nodejs');
      expect(config.alt).toBe('Verified certificate');
    }
  });
});
