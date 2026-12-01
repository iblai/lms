import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const replace = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/lib/config', () => ({ config: { urls: { dm: () => 'https://dm.test' } } }));
const page = vi.hoisted(() => vi.fn());
vi.mock('@iblai/iblai-js/web-containers', () => ({
  PublicCertificate: (props: any) => {
    page(props);
    return <div data-testid="sdk-certificate" />;
  },
}));

import { PublicCertificate } from '../public-certificate';

describe('PublicCertificate', () => {
  beforeEach(() => {
    page.mockReset();
    replace.mockReset();
  });

  it("renders the SDK's certificate page against this app's DM and routes", () => {
    render(<PublicCertificate entityId="a 1" logo="https://cdn/logo.png" platformName="Acme" />);
    expect(screen.getByTestId('sdk-certificate')).toBeInTheDocument();
    const props = page.mock.calls[0][0];
    expect(props).toMatchObject({
      entityId: 'a 1',
      apiBaseUrl: 'https://dm.test',
      logo: 'https://cdn/logo.png',
      platformName: 'Acme',
      lmsUrl: '',
      inApp: false,
    });
    expect(props.inAppHref('acme')).toBe('/platform/acme/credentials/a%201');
    props.onNavigate('/platform/acme/credentials/a%201');
    expect(replace).toHaveBeenCalledWith('/platform/acme/credentials/a%201');
  });

  it('passes the in-app mode through', () => {
    render(<PublicCertificate entityId="a1" inApp />);
    expect(page.mock.calls[0][0]).toMatchObject({ entityId: 'a1', inApp: true, logo: undefined });
  });
});
