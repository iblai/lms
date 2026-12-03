import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/components/ui/dialog', () => ({
  Dialog: ({ children, open }: any) => (open ? <div data-testid="dialog">{children}</div> : null),
  DialogContent: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
}));
const revoke = vi.hoisted(() => vi.fn());
const mutationState = vi.hoisted(() => ({ isLoading: false }));
vi.mock('@/services/credentials', () => ({
  useRevokeCredentialMutation: () => [revoke, mutationState],
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { toast } from 'sonner';
import { RevokeCertificateDialog } from '../revoke-certificate-dialog';

const issued = {
  entityId: 'a1',
  issuedOn: '2025-11-11 12:03:23+00:00',
  credentialDetails: { name: 'Course Cert' } as any,
  recipient: { username: 'grace', name: 'Grace H' },
  metadata: null,
  course: { course_id: 'c1', name: 'Course One' },
  program: null,
  narrative: null,
  revoked: false,
  revocationReason: null,
  acceptance: 'Unaccepted',
  expires: null,
};

describe('RevokeCertificateDialog', () => {
  beforeEach(() => {
    revoke.mockReset();
    mutationState.isLoading = false;
    vi.mocked(toast.success).mockClear();
  });

  it('stays closed without a certificate', () => {
    render(
      <RevokeCertificateDialog issued={null} credentialEntityId="c" onOpenChange={() => {}} />,
    );
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
  });

  it('explains what is revoked and needs a reason before submitting', async () => {
    revoke.mockReturnValue({ unwrap: () => Promise.resolve({ ...issued, revoked: true }) });
    const onOpenChange = vi.fn();
    const onRevoked = vi.fn();
    render(
      <RevokeCertificateDialog
        issued={issued}
        credentialEntityId="cred"
        onOpenChange={onOpenChange}
        onRevoked={onRevoked}
      />,
    );
    expect(screen.getByText(/Grace H will lose “Course Cert” for Course One/)).toBeInTheDocument();
    const submit = screen.getByTestId('revoke-certificate-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: '  Issued in error ' } });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);

    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(revoke).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      credentialEntityId: 'cred',
      assertionEntityId: 'a1',
      reason: 'Issued in error',
    });
    expect(onRevoked).toHaveBeenCalledWith({ ...issued, revoked: true });
    expect(toast.success).toHaveBeenCalledWith('Certificate revoked');
  });

  it('shows the API refusal and keeps the dialog open', async () => {
    revoke.mockReturnValue({ unwrap: () => Promise.reject(new Error('Forbidden')) });
    const onOpenChange = vi.fn();
    render(
      <RevokeCertificateDialog
        issued={{
          ...issued,
          course: null,
          credentialDetails: {} as any,
          recipient: { username: 'x' },
        }}
        credentialEntityId="cred"
        onOpenChange={onOpenChange}
      />,
    );
    expect(screen.getByText(/x will lose “this certificate”\./)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Reason/), { target: { value: 'why' } });
    fireEvent.submit(screen.getByTestId('revoke-certificate-submit').closest('form')!);
    expect(await screen.findByRole('alert')).toHaveTextContent('Forbidden');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('ignores a submit with a blank reason, cancels, and disables while revoking', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <RevokeCertificateDialog
        issued={issued}
        credentialEntityId="cred"
        onOpenChange={onOpenChange}
      />,
    );
    fireEvent.submit(screen.getByTestId('revoke-certificate-submit').closest('form')!);
    expect(revoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    mutationState.isLoading = true;
    rerender(
      <RevokeCertificateDialog
        issued={issued}
        credentialEntityId="cred"
        onOpenChange={onOpenChange}
      />,
    );
    expect(screen.getByText('Revoking…')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});
