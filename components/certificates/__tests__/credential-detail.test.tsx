import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('next/image', () => ({ default: ({ src, alt }: any) => <img src={src} alt={alt} /> }));
vi.mock('../issued-certificates-table', () => ({
  IssuedCertificatesTable: ({ credential }: any) => (
    <div data-testid="issued-table" data-credential={credential.entityId} />
  ),
}));
vi.mock('../issue-certificate-dialog', () => ({
  IssueCertificateDialog: ({ open, onOpenChange }: any) =>
    open ? (
      <div data-testid="issue-dialog">
        <button type="button" onClick={() => onOpenChange(false)}>
          close issue
        </button>
      </div>
    ) : null,
}));
vi.mock('../credential-form-dialog', () => ({
  CredentialFormDialog: ({ open, credential, onOpenChange }: any) =>
    open ? (
      <div data-testid="form-dialog" data-credential={credential.entityId}>
        <button type="button" onClick={() => onOpenChange(false)}>
          close form
        </button>
      </div>
    ) : null,
}));
vi.mock('../delete-credential-dialog', () => ({
  DeleteCredentialDialog: ({ credential, onOpenChange, onDeleted }: any) =>
    credential ? (
      <div data-testid="delete-dialog">
        <button type="button" onClick={() => onOpenChange(false)}>
          close delete
        </button>
        <button type="button" onClick={() => onDeleted(credential)}>
          confirm delete
        </button>
      </div>
    ) : null,
}));
const get = vi.hoisted(() => vi.fn());
vi.mock('@/services/credentials', () => ({
  useGetCredentialQuery: (...args: any[]) => get(...args),
}));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { CredentialDetail } from '../credential-detail';

const credential = {
  entityId: 'c1',
  name: 'Course Cert',
  description: 'For finishing',
  createdAt: '2026-07-02T15:30:02.148671Z',
  credentialType: 'COURSE_CERTIFICATE',
  signal: 'COURSE_PASSED',
  iconImage: 'https://cdn/badge.png',
  issuerDetails: { name: 'Acme', entityId: 'iss' },
  courses: [{ course_id: 'course-1', name: 'Course One' }],
  programs: [{ program_id: 'p1', name: 'Program One' }],
  pathways: [{ pathway_id: 'w1', name: 'Pathway One' }],
};
const loaded = (data: unknown) => ({
  data,
  isLoading: false,
  isError: false,
  error: undefined,
  refetch: vi.fn(),
});

describe('CredentialDetail', () => {
  beforeEach(() => {
    get.mockReset();
    push.mockReset();
  });

  it('shows the certificate, where it is earned, and the issued table', () => {
    get.mockReturnValue(loaded(credential));
    const { container } = render(<CredentialDetail tenant="acme" entityId="c1" />);
    expect(get).toHaveBeenCalledWith({ org: 'acme', username: 'admin', entityId: 'c1' });
    // The name is the navbar's heading; the page carries no h1 of its own.
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    const summary = within(screen.getByTestId('credential-summary'));
    expect(summary.getByText('For finishing')).toBeInTheDocument();
    const facts = Object.fromEntries(
      summary.getAllByRole('term').map((term) => [term.textContent, term.nextSibling?.textContent]),
    );
    expect(facts).toEqual({
      Type: 'Course certificate',
      Issuer: 'Acme',
      Awarded: 'When the learner passes the course',
      Created: 'Jul 2, 2026',
    });
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://cdn/badge.png');
    expect(container.querySelector('img')).toHaveAttribute('alt', 'Course Cert badge');
    expect(screen.getByRole('link', { name: 'All certificates' })).toHaveAttribute(
      'href',
      '/platform/acme/certificates',
    );

    const attachments = screen.getByTestId('credential-attachments');
    expect(attachments).toHaveTextContent('Course One');
    expect(screen.getByRole('link', { name: /Course One/ })).toHaveAttribute(
      'href',
      '/platform/acme/courses/course-1',
    );
    expect(screen.getByRole('link', { name: /Program One/ })).toHaveAttribute(
      'href',
      '/platform/acme/programs/p1',
    );
    // Pathways have no page of their own.
    expect(screen.queryByRole('link', { name: /Pathway One/ })).not.toBeInTheDocument();
    expect(attachments).toHaveTextContent('Pathway One');
    expect(screen.getByTestId('issued-table')).toHaveAttribute('data-credential', 'c1');
  });

  it('falls back to a generic badge and disables issuing with no attachments', () => {
    get.mockReturnValue(
      loaded({
        ...credential,
        iconImage: null,
        description: null,
        issuerDetails: null,
        courses: [],
        programs: [],
        pathways: [],
      }),
    );
    const { container } = render(<CredentialDetail tenant="acme" entityId="c1" />);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('credential-badge-placeholder')).toBeInTheDocument();
    expect(screen.getByText('No description')).toBeInTheDocument();
    expect(screen.getByText('Issuer').nextSibling).toHaveTextContent('—');
    expect(screen.getByTestId('issue-certificate')).toBeDisabled();
    expect(screen.getByRole('status')).toHaveTextContent('Not attached to any course or program');
  });

  it('opens the issue, edit and delete dialogs, and leaves after a delete', () => {
    get.mockReturnValue(loaded(credential));
    render(<CredentialDetail tenant="acme" entityId="c1" />);

    fireEvent.click(screen.getByTestId('issue-certificate'));
    expect(screen.getByTestId('issue-dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByText('close issue'));
    expect(screen.queryByTestId('issue-dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(screen.getByTestId('form-dialog')).toHaveAttribute('data-credential', 'c1');
    fireEvent.click(screen.getByText('close form'));
    expect(screen.queryByTestId('form-dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByTestId('delete-dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByText('close delete'));
    expect(screen.queryByTestId('delete-dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(screen.getByText('confirm delete'));
    expect(push).toHaveBeenCalledWith('/platform/acme/certificates');
  });

  it('shows the loading and error states', () => {
    get.mockReturnValue({ ...loaded(undefined), isLoading: true });
    const { rerender } = render(<CredentialDetail tenant="acme" entityId="c1" />);
    expect(screen.getByRole('status', { name: 'Loading certificate' })).toBeInTheDocument();

    const refetch = vi.fn();
    get.mockReturnValue({ ...loaded(undefined), isError: true, error: new Error('gone'), refetch });
    rerender(<CredentialDetail tenant="acme" entityId="c1" />);
    expect(screen.getByTestId('credential-detail-error')).toHaveTextContent('gone');
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(refetch).toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Back to certificates' })).toHaveAttribute(
      'href',
      '/platform/acme/certificates',
    );

    get.mockReturnValue(loaded(undefined));
    rerender(<CredentialDetail tenant="acme" entityId="c1" />);
    expect(screen.getByTestId('credential-detail-error')).toHaveTextContent(
      'This certificate could not be loaded.',
    );
  });
});
