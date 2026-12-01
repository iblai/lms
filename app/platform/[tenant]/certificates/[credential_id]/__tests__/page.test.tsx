import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const redirect = vi.hoisted(() => vi.fn());
const params = vi.hoisted(() => ({ credential_id: 'c%201' as string | undefined }));
vi.mock('next/navigation', () => ({
  redirect: (...args: any[]) => redirect(...args),
  useParams: () => params,
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
const access = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/certificates/use-certificates-admin-access', () => ({
  useCertificatesAdminAccess: (...args: any[]) => access(...args),
}));
vi.mock('@/components/certificates/credential-detail', () => ({
  CredentialDetail: ({ tenant, entityId }: { tenant: string; entityId: string }) => (
    <div data-testid="credential-detail" data-tenant={tenant} data-entity={entityId} />
  ),
}));

import CertificateDetailPage from '../page';

describe('CertificateDetailPage', () => {
  beforeEach(() => {
    redirect.mockReset();
    params.credential_id = 'c%201';
  });

  it('renders the decoded certificate for an admin', () => {
    access.mockReturnValue({ canManage: true, isResolved: true });
    render(<CertificateDetailPage />);
    const detail = screen.getByTestId('credential-detail');
    expect(detail).toHaveAttribute('data-tenant', 'acme');
    expect(detail).toHaveAttribute('data-entity', 'c 1');
    expect(redirect).not.toHaveBeenCalled();
  });

  it('copes with a missing route param', () => {
    params.credential_id = undefined;
    access.mockReturnValue({ canManage: true, isResolved: true });
    render(<CertificateDetailPage />);
    expect(screen.getByTestId('credential-detail')).toHaveAttribute('data-entity', '');
  });

  it('renders nothing while pending and redirects a resolved non-admin', () => {
    access.mockReturnValue({ canManage: false, isResolved: false });
    const { container, rerender } = render(<CertificateDetailPage />);
    expect(container).toBeEmptyDOMElement();
    expect(redirect).not.toHaveBeenCalled();

    access.mockReturnValue({ canManage: false, isResolved: true });
    rerender(<CertificateDetailPage />);
    expect(redirect).toHaveBeenCalledWith('/platform/acme');
  });
});
