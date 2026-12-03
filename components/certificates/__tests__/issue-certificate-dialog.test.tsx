import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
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
// The picker has its own tests; here it adds a fixed learner per click.
const LEARNERS = [
  { user_id: 1, username: 'ada', email: 'ada@x.org', name: 'Ada' },
  { user_id: 2, username: 'grace', email: 'grace@x.org', name: '' },
];
vi.mock('../user-picker', async (importOriginal) => {
  const original = await importOriginal<typeof import('../user-picker')>();
  return {
    ...original,
    UserPicker: ({ selected, onChange, disabled }: any) => (
      <div data-testid="user-picker" data-disabled={String(!!disabled)}>
        <button type="button" onClick={() => onChange([...selected, LEARNERS[selected.length]])}>
          add learner
        </button>
      </div>
    ),
  };
});
const hooks = vi.hoisted(() => ({
  one: vi.fn(),
  many: vi.fn(),
  issuingOne: false,
  issuingMany: false,
}));
vi.mock('@/services/credentials', () => ({
  useIssueCredentialMutation: () => [hooks.one, { isLoading: hooks.issuingOne }],
  useBulkIssueCredentialMutation: () => [hooks.many, { isLoading: hooks.issuingMany }],
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { toast } from 'sonner';
import { IssueCertificateDialog } from '../issue-certificate-dialog';

const credential = {
  entityId: 'c1',
  name: 'Course Cert',
  courses: [{ course_id: 'course-1', name: 'Course One' }],
  programs: [{ program_id: 'p-1', name: 'Program One' }],
  pathways: [],
} as any;
const ok = (value: unknown) => ({ unwrap: () => Promise.resolve(value) });
const fail = (message: string) => ({ unwrap: () => Promise.reject(new Error(message)) });

describe('IssueCertificateDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hooks.issuingOne = false;
    hooks.issuingMany = false;
  });

  it('issues to one learner through the single endpoint and reports it', async () => {
    hooks.one.mockReturnValue(ok({ entityId: 'a1' }));
    const onIssued = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <IssueCertificateDialog
        open
        onOpenChange={onOpenChange}
        credential={credential}
        onIssued={onIssued}
      />,
    );
    expect(screen.getByRole('heading')).toHaveTextContent('Issue “Course Cert”');
    const submit = screen.getByTestId('issue-certificate-submit');
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByLabelText('Earned for'), { target: { value: 'program:p-1' } });
    fireEvent.click(screen.getByText('add learner'));
    expect(submit).toBeEnabled();
    expect(submit).toHaveTextContent('Issue Certificate');
    fireEvent.click(submit);

    expect(await screen.findByTestId('issue-result')).toHaveTextContent('Issued to Ada.');
    expect(hooks.one).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      entityId: 'c1',
      body: { recipient: { identity: 'ada' }, program: 'p-1' },
    });
    expect(onIssued).toHaveBeenCalledWith({ issued: ['ada'], skipped: [] });
    expect(toast.success).toHaveBeenCalledWith('Certificate issued');

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('issues to several learners in bulk and lists who was skipped', async () => {
    hooks.many.mockReturnValue(ok({ issued: ['ada'], skipped: ['grace'] }));
    render(
      <IssueCertificateDialog
        open
        onOpenChange={() => {}}
        credential={credential}
        presetTarget={{ kind: 'course', id: 'course-1' }}
      />,
    );
    expect(screen.getByLabelText('Earned for')).toHaveValue('course:course-1');
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByText('add learner'));
    const submit = screen.getByTestId('issue-certificate-submit');
    expect(submit).toHaveTextContent('Issue to 2 learners');
    fireEvent.submit(submit.closest('form')!);

    const result = await screen.findByTestId('issue-result');
    expect(result).toHaveTextContent('Issued to Ada.');
    expect(result).toHaveTextContent('Skipped grace@x.org');
    expect(hooks.many).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      entityId: 'c1',
      body: { users: ['ada', 'grace'], course: 'course-1' },
    });
    expect(toast.success).toHaveBeenCalledWith('Certificate issued');

    fireEvent.click(screen.getByRole('button', { name: 'Issue to More Learners' }));
    expect(screen.queryByTestId('issue-result')).not.toBeInTheDocument();
    // The learners start over, so the next round cannot re-send the same people.
    expect(screen.getByTestId('issue-certificate-submit')).toBeDisabled();
    fireEvent.click(screen.getByText('add learner'));
    expect(screen.getByTestId('issue-certificate-submit')).toHaveTextContent('Issue Certificate');
  });

  it('names several issued learners in the toast and skips an unknown username', async () => {
    hooks.many.mockReturnValue(ok({ issued: ['ada', 'grace'], skipped: ['ghost'] }));
    render(<IssueCertificateDialog open onOpenChange={() => {}} credential={credential} />);
    fireEvent.change(screen.getByLabelText('Earned for'), { target: { value: 'course:course-1' } });
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByTestId('issue-certificate-submit'));
    expect(await screen.findByTestId('issue-result')).toHaveTextContent('Skipped ghost');
    expect(toast.success).toHaveBeenCalledWith('Certificate issued to 2 learners');
  });

  it('does not toast when nobody was issued', async () => {
    hooks.many.mockReturnValue(ok({ issued: [], skipped: ['ada', 'grace'] }));
    render(<IssueCertificateDialog open onOpenChange={() => {}} credential={credential} />);
    fireEvent.change(screen.getByLabelText('Earned for'), { target: { value: 'course:course-1' } });
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByTestId('issue-certificate-submit'));
    expect(await screen.findByTestId('issue-result')).toHaveTextContent('Skipped Ada, grace@x.org');
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('shows the refusal from the single endpoint', async () => {
    hooks.one.mockReturnValue(fail('This credential has already been issued to ada'));
    render(<IssueCertificateDialog open onOpenChange={() => {}} credential={credential} />);
    fireEvent.change(screen.getByLabelText('Earned for'), { target: { value: 'course:course-1' } });
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByTestId('issue-certificate-submit'));
    expect(await screen.findByRole('alert')).toHaveTextContent('already been issued');
  });

  it('pre-selects the only target and ignores a preset it does not have', () => {
    render(
      <IssueCertificateDialog
        open
        onOpenChange={() => {}}
        credential={{ ...credential, programs: [] }}
        presetTarget={{ kind: 'course', id: 'other' }}
      />,
    );
    const select = screen.getByLabelText('Earned for');
    expect(select).toHaveValue('course:course-1');
    expect(select).toBeDisabled();
  });

  it('refuses to issue a certificate with no attachments', () => {
    render(
      <IssueCertificateDialog
        open
        onOpenChange={() => {}}
        credential={{ ...credential, courses: [], programs: [] }}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('not attached to any course or program');
    fireEvent.click(screen.getByText('add learner'));
    expect(screen.getByTestId('issue-certificate-submit')).toBeDisabled();
  });

  it('cancels, blocks submits while issuing, and renders nothing when closed', () => {
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <IssueCertificateDialog open onOpenChange={onOpenChange} credential={credential} />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    fireEvent.submit(screen.getByTestId('issue-certificate-submit').closest('form')!);
    expect(hooks.one).not.toHaveBeenCalled();

    hooks.issuingOne = true;
    rerender(<IssueCertificateDialog open onOpenChange={onOpenChange} credential={credential} />);
    expect(screen.getByText('Issuing…')).toBeDisabled();
    expect(screen.getByTestId('user-picker')).toHaveAttribute('data-disabled', 'true');

    rerender(
      <IssueCertificateDialog open={false} onOpenChange={onOpenChange} credential={credential} />,
    );
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
  });

  it('issues for a program by its program_id, even when the credential carries a key', async () => {
    hooks.one.mockReturnValue(ok({ entityId: 'a1' }));
    render(
      <IssueCertificateDialog
        open
        onOpenChange={vi.fn()}
        credential={{
          ...credential,
          programs: [{ program_id: 'p-1', name: 'Program One', program_key: 'program-v1:k+p-1' }],
        }}
      />,
    );
    fireEvent.change(screen.getByLabelText('Earned for'), { target: { value: 'program:p-1' } });
    fireEvent.click(screen.getByText('add learner'));
    fireEvent.click(screen.getByTestId('issue-certificate-submit'));
    await screen.findByTestId('issue-result');
    expect(hooks.one.mock.calls[0][0].body).toEqual({
      recipient: { identity: 'ada' },
      program: 'p-1',
    });
  });
});
