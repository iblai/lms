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
const remove = vi.hoisted(() => vi.fn());
const mutationState = vi.hoisted(() => ({ isLoading: false }));
vi.mock('@/services/credentials', () => ({
  useDeleteCredentialMutation: () => [remove, mutationState],
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { toast } from 'sonner';
import { DeleteCredentialDialog } from '../delete-credential-dialog';

const credential = { entityId: 'c1', name: 'Course Cert' } as any;

describe('DeleteCredentialDialog', () => {
  beforeEach(() => {
    remove.mockReset();
    mutationState.isLoading = false;
  });

  it('stays closed without a credential', () => {
    render(<DeleteCredentialDialog credential={null} onOpenChange={() => {}} />);
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
  });

  it('deletes on confirm and reports back', async () => {
    remove.mockReturnValue({ unwrap: () => Promise.resolve(undefined) });
    const onOpenChange = vi.fn();
    const onDeleted = vi.fn();
    render(
      <DeleteCredentialDialog
        credential={credential}
        onOpenChange={onOpenChange}
        onDeleted={onDeleted}
      />,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('Delete “Course Cert”?');
    fireEvent.click(screen.getByTestId('delete-credential-submit'));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(remove).toHaveBeenCalledWith({ org: 'acme', username: 'admin', entityId: 'c1' });
    expect(onDeleted).toHaveBeenCalledWith(credential);
    expect(toast.success).toHaveBeenCalledWith('Certificate deleted');
  });

  it('surfaces the 409 message when active certificates still exist', async () => {
    remove.mockReturnValue({
      unwrap: () => Promise.reject(new Error('Cannot delete credential. 2 active assertion(s)')),
    });
    const onOpenChange = vi.fn();
    render(<DeleteCredentialDialog credential={credential} onOpenChange={onOpenChange} />);
    fireEvent.click(screen.getByTestId('delete-credential-submit'));
    expect(await screen.findByRole('alert')).toHaveTextContent('2 active assertion(s)');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('cancels, and disables the buttons while deleting', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <DeleteCredentialDialog credential={credential} onOpenChange={onOpenChange} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    mutationState.isLoading = true;
    rerender(<DeleteCredentialDialog credential={credential} onOpenChange={onOpenChange} />);
    expect(screen.getByText('Deleting…')).toBeDisabled();
  });
});
