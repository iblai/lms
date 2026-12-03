import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('next/navigation', () => ({ useParams: () => ({ credential_id: 'a%201' }) }));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/lib/config', () => ({ config: { urls: { dm: () => 'https://dm.test' } } }));
const tenantLogo = vi.hoisted(() => vi.fn((..._args: any[]) => 'https://cdn/logo.png'));
vi.mock('@iblai/iblai-js/web-containers', () => ({
  useTenantLogo: (...args: any[]) => tenantLogo(...args),
}));
vi.mock('@/components/certificates/public-certificate', () => ({
  PublicCertificate: (props: any) => (
    <div
      data-testid="public-certificate"
      data-entity={props.entityId}
      data-logo={props.logo}
      data-in-app={String(props.inApp)}
    />
  ),
}));

import IssuedCertificatePage from '../page';

describe('IssuedCertificatePage', () => {
  it('shows the decoded certificate inside the app with the tenant logo', () => {
    render(<IssuedCertificatePage />);
    expect(tenantLogo).toHaveBeenCalledWith('acme', 'https://dm.test');
    const certificate = screen.getByTestId('public-certificate');
    expect(certificate).toHaveAttribute('data-entity', 'a 1');
    expect(certificate).toHaveAttribute('data-logo', 'https://cdn/logo.png');
    expect(certificate).toHaveAttribute('data-in-app', 'true');
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });
});
