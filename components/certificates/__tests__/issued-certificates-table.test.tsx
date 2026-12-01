import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('@/hooks/users/use-user-display-name', () => ({
  useUserDisplayName: (username: string, fallback?: string) => fallback || username,
}));
// Radix popovers need pointer APIs jsdom lacks; open on trigger click instead.
vi.mock('@/components/ui/popover', async () => {
  const React = await import('react');
  const Ctx = React.createContext<{ open: boolean; toggle: () => void }>({
    open: false,
    toggle: () => {},
  });
  return {
    Popover: ({ children }: any) => {
      const [open, setOpen] = React.useState(false);
      return (
        <Ctx.Provider value={{ open, toggle: () => setOpen((o) => !o) }}>{children}</Ctx.Provider>
      );
    },
    PopoverTrigger: ({ children }: any) => {
      const { toggle } = React.useContext(Ctx);
      return React.cloneElement(children, { onClick: toggle });
    },
    PopoverContent: ({ children, ...props }: any) => {
      const { open } = React.useContext(Ctx);
      const { align, collisionPadding, ...rest } = props;
      return open ? <div {...rest}>{children}</div> : null;
    },
  };
});

vi.mock('../revoke-certificate-dialog', () => ({
  RevokeCertificateDialog: ({ issued, credentialEntityId, onOpenChange }: any) =>
    issued ? (
      <div
        data-testid="revoke-dialog"
        data-issued={issued.entityId}
        data-credential={credentialEntityId}
      >
        <button type="button" onClick={() => onOpenChange(false)}>
          close revoke
        </button>
      </div>
    ) : null,
}));
const list = vi.hoisted(() => vi.fn());
vi.mock('@/services/credentials', () => ({
  useListCredentialAssertionsQuery: (...args: any[]) => list(...args),
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { IssuedCertificatesTable } from '../issued-certificates-table';

const issued = (overrides: Record<string, unknown> = {}) => ({
  entityId: 'a1',
  issuedOn: '2025-11-11 12:03:23+00:00',
  credentialDetails: {},
  recipient: { username: 'grace', name: 'Grace H' },
  metadata: null,
  course: { course_id: 'c1', name: 'Course One' },
  program: null,
  narrative: null,
  revoked: false,
  revocationReason: null,
  acceptance: 'Unaccepted',
  expires: null,
  ...overrides,
});
const page = (data: unknown[], extra: Record<string, unknown> = {}) => ({
  data: {
    next: null,
    previous: null,
    count: data.length,
    data,
    num_pages: 1,
    page_number: 1,
    ...extra,
  },
  isLoading: false,
  isFetching: false,
  isError: false,
  error: undefined,
  refetch: vi.fn(),
});

describe('IssuedCertificatesTable', () => {
  beforeEach(() => {
    list.mockReset();
  });

  it('lists active and revoked certificates and opens the revoke dialog', () => {
    list.mockReturnValue(
      page([
        issued(),
        issued({
          entityId: 'a2',
          recipient: { username: 'ada', name: '' },
          course: null,
          program: { program_id: 'p1', name: 'Program One' },
          revoked: true,
          revocationReason: 'Issued in error',
        }),
      ]),
    );
    render(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(list).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      entityId: 'c1',
      page: 1,
      pageSize: 10,
    });
    const rows = screen.getAllByTestId('issued-certificate-row');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent('Grace H');
    expect(rows[0]).toHaveTextContent('Course One');
    expect(rows[0]).toHaveTextContent('Nov 11, 2025');
    expect(rows[0]).toHaveTextContent('Active');
    expect(rows[1]).toHaveTextContent('ada');
    expect(rows[1]).toHaveTextContent('Program One');
    expect(rows[1]).toHaveTextContent('Revoked');
    // The reason stays out of the row until asked for.
    expect(rows[1]).not.toHaveTextContent('Issued in error');
    fireEvent.click(screen.getByRole('button', { name: 'Why it was revoked' }));
    expect(screen.getByTestId('revocation-reason')).toHaveTextContent(
      'Revocation reasonIssued in error',
    );
    expect(screen.getAllByRole('button', { name: 'Revoke' })).toHaveLength(1);
    const publicLinks = screen.getAllByRole('link', { name: 'View public certificate' });
    expect(publicLinks).toHaveLength(1);
    expect(publicLinks[0]).toHaveAttribute('href', '/certificates/a1');
    expect(publicLinks[0]).toHaveAttribute('target', '_blank');
    expect(screen.queryByText(/Page 1 of/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Revoke' }));
    const dialog = screen.getByTestId('revoke-dialog');
    expect(dialog).toHaveAttribute('data-issued', 'a1');
    expect(dialog).toHaveAttribute('data-credential', 'c1');
    fireEvent.click(screen.getByText('close revoke'));
    expect(screen.queryByTestId('revoke-dialog')).not.toBeInTheDocument();
  });

  it('offers no reason button for a copy revoked without one', () => {
    list.mockReturnValue(page([issued({ revoked: true, revocationReason: null })]));
    render(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(screen.getByTestId('issued-certificate-row')).toHaveTextContent('Revoked');
    expect(screen.queryByRole('button', { name: 'Why it was revoked' })).not.toBeInTheDocument();
  });

  it('shows a dash when the item is unknown', () => {
    list.mockReturnValue(page([issued({ course: null })]));
    render(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(screen.getByTestId('issued-certificate-row')).toHaveTextContent('—');
  });

  it('shows loading, empty and error states', () => {
    list.mockReturnValue({ ...page([]), isLoading: true, data: undefined });
    const { rerender } = render(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(screen.getByText('Loading issued certificates…')).toBeInTheDocument();

    list.mockReturnValue(page([]));
    rerender(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(screen.getByTestId('issued-certificates-empty')).toBeInTheDocument();

    const refetch = vi.fn();
    list.mockReturnValue({
      ...page([]),
      isError: true,
      error: new Error('nope'),
      data: undefined,
      refetch,
    });
    rerender(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('nope');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
    expect(screen.queryByTestId('issued-certificates-empty')).not.toBeInTheDocument();
  });

  it('pages through the results', () => {
    list.mockReturnValue(page([issued()], { num_pages: 3 }));
    render(<IssuedCertificatesTable credential={{ entityId: 'c1' }} pageSize={1} />);
    expect(screen.getByText(/Page 1 of 3/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, pageSize: 1 }));
    expect(screen.getByText(/Page 2 of 3/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }));
  });

  it('shows a refresh spinner while refetching a page', () => {
    list.mockReturnValue({ ...page([issued()]), isFetching: true });
    render(<IssuedCertificatesTable credential={{ entityId: 'c1' }} />);
    expect(screen.getByText(/Page 1 of 1/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();
  });
});
