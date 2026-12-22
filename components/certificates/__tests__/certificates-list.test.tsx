import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('@/components/default-empty-box', () => ({
  DefaultEmptyBox: ({ message }: { message: string }) => (
    <div data-testid="empty-box">{message}</div>
  ),
}));
vi.mock('../credential-form-dialog', () => ({
  CredentialFormDialog: ({ open, credential, onOpenChange }: any) =>
    open ? (
      <div data-testid="form-dialog" data-credential={credential?.entityId ?? ''}>
        <button type="button" onClick={() => onOpenChange(false)}>
          close form
        </button>
      </div>
    ) : null,
}));
const list = vi.hoisted(() => vi.fn());
vi.mock('@/services/credentials', () => ({
  useListAllCredentialsQuery: (...args: any[]) => list(...args),
}));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));
vi.mock('@/components/discover-filter-drawer', () => ({
  DiscoverFilterDrawer: ({ title }: { title: string }) => (
    <div data-testid="filter-drawer">{title}</div>
  ),
}));
vi.mock('../certificate-card', () => ({
  CertificateCard: ({ credential, tenant, logo }: any) => (
    <div data-testid="certificate-card" data-tenant={tenant} data-logo={logo ?? ''}>
      {credential.name}
    </div>
  ),
}));
const tenantLogo = vi.hoisted(() => vi.fn());
vi.mock('@iblai/iblai-js/web-containers', () => ({
  WorkspaceLoader: () => <div role="status" data-testid="workspace-loader" />,
  useTenantLogo: (...args: any[]) => tenantLogo(...args),
}));

import { CertificatesList } from '../certificates-list';

const credential = (overrides: Record<string, unknown> = {}) => ({
  entityId: 'c1',
  name: 'Course Cert',
  description: 'For finishing',
  credentialType: 'COURSE_CERTIFICATE',
  signal: 'COURSE_PASSED',
  courses: [{ course_id: 'course-1', name: 'Course One' }],
  programs: [],
  pathways: [],
  ...overrides,
});
const result = (data: unknown[] | undefined, extra: Record<string, unknown> = {}) => ({
  data,
  isLoading: false,
  isError: false,
  error: undefined,
  refetch: vi.fn(),
  ...extra,
});

const results = () => within(screen.getByTestId('certificates-results'));

const cardNames = () => screen.queryAllByTestId('certificate-card').map((card) => card.textContent);

describe('CertificatesList', () => {
  beforeEach(() => {
    list.mockReset();
    tenantLogo.mockReset();
    tenantLogo.mockReturnValue('https://cdn/logo.png');
  });

  const mixed = () => [
    credential(),
    credential({
      entityId: 'c2',
      name: 'Program Cert',
      description: null,
      credentialType: 'PROGRAM_CERTIFICATE',
      signal: 'COURSE_COMPLETED',
      courses: [],
      programs: [{ program_id: 'p1', name: 'Program One' }],
    }),
  ];

  it('loads every certificate and shows them as cards beside the filters', () => {
    list.mockReturnValue(result(mixed()));
    render(<CertificatesList tenant="acme" />);
    expect(list).toHaveBeenCalledWith({ org: 'acme', username: 'admin' });
    expect(cardNames()).toEqual(['Course Cert', 'Program Cert']);
    expect(screen.getAllByTestId('certificate-card')[0]).toHaveAttribute('data-tenant', 'acme');
    expect(tenantLogo).toHaveBeenCalledWith('acme', expect.stringMatching(/^https?:\/\//));
    expect(screen.getAllByTestId('certificate-card')[0]).toHaveAttribute(
      'data-logo',
      'https://cdn/logo.png',
    );
    const filters = within(screen.getByTestId('certificate-filters'));
    expect(filters.getByText('Type')).toBeInTheDocument();
    expect(filters.getByLabelText('Course certificate (1)')).toBeInTheDocument();
    expect(filters.getByLabelText('Program One (1)')).toBeInTheDocument();
  });

  it('filters by a facet, shows it as a removable chip, and clears it', () => {
    list.mockReturnValue(result(mixed()));
    render(<CertificatesList tenant="acme" />);
    const filters = within(screen.getByTestId('certificate-filters'));
    fireEvent.click(filters.getByLabelText('Program certificate (1)'));
    expect(cardNames()).toEqual(['Program Cert']);
    expect(screen.getByTestId('certificate-filter-chips')).toHaveTextContent(
      'Type:Program certificate',
    );
    fireEvent.click(
      screen.getByRole('button', { name: 'Remove filter Type: Program certificate' }),
    );
    expect(cardNames()).toHaveLength(2);

    fireEvent.click(filters.getByLabelText('Course One (1)'));
    fireEvent.click(filters.getByLabelText('Program certificate (1)'));
    expect(results().getByTestId('empty-box')).toHaveTextContent(
      'No certificates match your search or filters.',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Clear Filters' }));
    expect(screen.queryByTestId('certificate-filter-chips')).not.toBeInTheDocument();
    expect(cardNames()).toHaveLength(2);
  });

  it('searches the names and descriptions', () => {
    list.mockReturnValue(result(mixed()));
    render(<CertificatesList tenant="acme" />);
    fireEvent.change(screen.getByLabelText('Search certificates'), {
      target: { value: 'finishing' },
    });
    expect(cardNames()).toEqual(['Course Cert']);
    fireEvent.change(screen.getByLabelText('Search certificates'), {
      target: { value: 'nothing' },
    });
    expect(results().getByTestId('empty-box')).toHaveTextContent('No certificates match');
  });

  it('opens the filter drawer on small screens', () => {
    list.mockReturnValue(result(mixed()));
    render(<CertificatesList tenant="acme" />);
    expect(screen.queryByTestId('filter-drawer')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Filter' }));
    expect(screen.getByTestId('filter-drawer')).toHaveTextContent('Filter certificates');
  });

  it('opens and closes the create dialog', () => {
    list.mockReturnValue(result([credential()]));
    render(<CertificatesList tenant="acme" />);
    expect(screen.queryByTestId('form-dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('create-certificate'));
    expect(screen.getByTestId('form-dialog')).toHaveAttribute('data-credential', '');
    fireEvent.click(screen.getByText('close form'));
    expect(screen.queryByTestId('form-dialog')).not.toBeInTheDocument();
  });

  it('invites creating the first certificate when there are none', () => {
    list.mockReturnValue(result([]));
    render(<CertificatesList tenant="acme" />);
    expect(results().getByTestId('empty-box')).toHaveTextContent('No certificates yet');
  });

  it('shows loading and error states', () => {
    list.mockReturnValue(result(undefined, { isLoading: true }));
    const { rerender } = render(<CertificatesList tenant="acme" />);
    expect(screen.getByRole('status', { name: 'Loading certificates' })).toBeInTheDocument();

    const refetch = vi.fn();
    list.mockReturnValue(result(undefined, { isError: true, error: new Error('down'), refetch }));
    rerender(<CertificatesList tenant="acme" />);
    expect(screen.getByRole('alert')).toHaveTextContent('down');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
    expect(results().queryByTestId('empty-box')).not.toBeInTheDocument();
  });

  it('pages through the certificates and returns to the first page when filtering', () => {
    const many = Array.from({ length: 14 }, (_, index) =>
      credential({ entityId: `c${index}`, name: `Cert ${index}` }),
    );
    list.mockReturnValue(result(many));
    render(<CertificatesList tenant="acme" />);
    expect(screen.getByText(/Page 1 of 2 · 14 certificates/)).toBeInTheDocument();
    expect(cardNames()).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(cardNames()).toEqual(['Cert 12', 'Cert 13']);
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(cardNames()).toHaveLength(12);

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.change(screen.getByLabelText('Search certificates'), { target: { value: 'Cert' } });
    expect(screen.getByText(/Page 1 of 2/)).toBeInTheDocument();
  });
});
