import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const redirect = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ redirect: (...args: any[]) => redirect(...args) }));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
const access = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/certificates/use-certificates-admin-access', () => ({
  useCertificatesAdminAccess: (...args: any[]) => access(...args),
}));
vi.mock('@/components/certificates/certificates-list', () => ({
  CertificatesList: ({ tenant }: { tenant: string }) => (
    <div data-testid="certificates-list" data-tenant={tenant} />
  ),
}));

import CertificatesPage from '../page';

describe('CertificatesPage', () => {
  beforeEach(() => {
    redirect.mockReset();
  });

  it('renders the list for an admin, leaving the heading to the navbar', () => {
    access.mockReturnValue({ canManage: true, isResolved: true });
    render(<CertificatesPage />);
    expect(access).toHaveBeenCalledWith('acme');
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.getByTestId('certificates-list')).toHaveAttribute('data-tenant', 'acme');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('renders nothing while the access check is pending', () => {
    access.mockReturnValue({ canManage: false, isResolved: false });
    const { container } = render(<CertificatesPage />);
    expect(container).toBeEmptyDOMElement();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('sends a resolved non-admin to the tenant home', () => {
    access.mockReturnValue({ canManage: false, isResolved: true });
    const { container } = render(<CertificatesPage />);
    expect(container).toBeEmptyDOMElement();
    expect(redirect).toHaveBeenCalledWith('/platform/acme');
  });
});
