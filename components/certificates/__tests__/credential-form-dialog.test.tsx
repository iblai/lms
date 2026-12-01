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
// The pickers have their own tests; here they are buttons that add one item.
vi.mock('../catalog-item-picker', () => ({
  CatalogItemPicker: ({ kind, selected, onChange }: any) => (
    <div data-testid={`${kind}-picker`} data-selected={selected.map((s: any) => s.id).join(',')}>
      <button
        type="button"
        onClick={() => onChange([...selected, { id: `${kind}-1`, name: `${kind} one` }])}
      >
        add {kind}
      </button>
    </div>
  ),
}));

const hooks = vi.hoisted(() => ({
  issuers: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  creating: false,
  updating: false,
}));
vi.mock('@/services/credentials', () => ({
  useListIssuersQuery: (...args: any[]) => hooks.issuers(...args),
  useCreateCredentialMutation: () => [hooks.create, { isLoading: hooks.creating }],
  useUpdateCredentialMutation: () => [hooks.update, { isLoading: hooks.updating }],
}));
vi.mock('@/hooks/use-tenant-param', () => ({ useTenantParam: () => 'acme' }));
vi.mock('@/utils/helpers', () => ({ getUserName: () => 'admin' }));

import { toast } from 'sonner';
import { CredentialFormDialog, formFromCredential } from '../credential-form-dialog';

const issuer = { entityId: 'iss-1', name: 'Acme', org: 'acme' };
const credential = {
  entityId: 'c1',
  name: 'Course Cert',
  description: 'Awarded on completion',
  credentialType: 'COURSE_CERTIFICATE',
  signal: 'COURSE_COMPLETED',
  issuerDetails: { entityId: 'iss-1', name: 'Acme' },
  courses: [
    { course_id: 'course-1', name: 'Course One' },
    { course_id: 'course-2', name: '' },
  ],
  programs: [{ program_id: 'p-1', name: 'Program One' }],
  pathways: [],
} as any;

const ok = (value: unknown) => ({ unwrap: () => Promise.resolve(value) });
const fail = (message: string) => ({ unwrap: () => Promise.reject(new Error(message)) });

const typeSelect = () => screen.getByLabelText('Type') as HTMLSelectElement;

describe('formFromCredential', () => {
  it('maps a credential into the form, naming unnamed attachments by id', () => {
    expect(formFromCredential(credential)).toEqual({
      name: 'Course Cert',
      description: 'Awarded on completion',
      issuer: 'iss-1',
      credentialType: 'COURSE_CERTIFICATE',
      signal: 'COURSE_COMPLETED',
      courses: [
        { id: 'course-1', name: 'Course One' },
        { id: 'course-2', name: 'course-2' },
      ],
      programs: [{ id: 'p-1', name: 'Program One' }],
    });
  });

  it('fills defaults for a sparse credential', () => {
    expect(
      formFromCredential({ entityId: 'x', name: null, courses: null, programs: null } as any),
    ).toEqual({
      name: '',
      description: '',
      issuer: '',
      credentialType: 'COURSE_CERTIFICATE',
      signal: 'COURSE_PASSED',
      courses: [],
      programs: [],
    });
  });
});

describe('CredentialFormDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hooks.creating = false;
    hooks.updating = false;
    hooks.issuers.mockReturnValue({ data: [issuer], isLoading: false });
  });

  it('renders nothing while closed and skips the issuer fetch', () => {
    render(<CredentialFormDialog open={false} onOpenChange={() => {}} />);
    expect(screen.queryByTestId('dialog')).not.toBeInTheDocument();
    expect(hooks.issuers).toHaveBeenCalledWith({ org: 'acme', username: 'admin' }, { skip: true });
  });

  it('creates a course certificate with its courses, carrying the platform issuer unasked', async () => {
    hooks.create.mockReturnValue(ok({ entityId: 'new', name: 'Completion' }));
    const onOpenChange = vi.fn();
    const onSaved = vi.fn();
    render(<CredentialFormDialog open onOpenChange={onOpenChange} onSaved={onSaved} />);

    expect(screen.getByRole('heading')).toHaveTextContent('Create Certificate');
    const submit = screen.getByTestId('credential-form-submit');
    expect(submit).toHaveTextContent('Create Certificate');
    expect(submit).toBeDisabled();
    expect(screen.queryByLabelText(/Issuer/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Badge/)).not.toBeInTheDocument();
    expect(Array.from(typeSelect().options).map((option) => option.textContent)).toEqual([
      'Course certificate',
      'Program certificate',
    ]);
    expect(typeSelect()).toHaveValue('COURSE_CERTIFICATE');
    expect(screen.getByTestId('courses-picker')).toBeInTheDocument();
    expect(screen.queryByTestId('programs-picker')).not.toBeInTheDocument();
    expect(screen.getByText(/Attach the certificate to at least one course\./)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: ' Completion ' } });
    fireEvent.change(screen.getByLabelText('Description'), { target: { value: 'Done ' } });
    fireEvent.change(screen.getByLabelText('Issue automatically'), {
      target: { value: 'COURSE_COMPLETED' },
    });
    expect(submit).toBeDisabled();
    fireEvent.click(screen.getByText('add courses'));
    expect(submit).toBeEnabled();

    fireEvent.click(submit);
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith({ entityId: 'new', name: 'Completion' }),
    );
    expect(hooks.create).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      body: {
        name: 'Completion',
        description: 'Done',
        issuer: 'iss-1',
        credentialType: 'COURSE_CERTIFICATE',
        signal: 'COURSE_COMPLETED',
        courses: ['courses-1'],
        programs: [],
      },
    });
    expect(toast.success).toHaveBeenCalledWith('Certificate created');
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('attaches programs instead once the type is a program certificate, dropping picked courses', async () => {
    hooks.create.mockReturnValue(ok({ entityId: 'new' }));
    render(<CredentialFormDialog open onOpenChange={() => {}} />);
    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Program Cert' } });
    fireEvent.click(screen.getByText('add courses'));

    fireEvent.change(typeSelect(), { target: { value: 'PROGRAM_CERTIFICATE' } });
    expect(screen.queryByTestId('courses-picker')).not.toBeInTheDocument();
    expect(screen.getByTestId('programs-picker')).toHaveAttribute('data-selected', '');
    expect(
      screen.getByText(/Attach the certificate to at least one program\./),
    ).toBeInTheDocument();
    expect(screen.getByTestId('credential-form-submit')).toBeDisabled();

    fireEvent.click(screen.getByText('add programs'));
    // Back and forth: the programs go, the courses start empty again.
    fireEvent.change(typeSelect(), { target: { value: 'COURSE_CERTIFICATE' } });
    expect(screen.getByTestId('courses-picker')).toHaveAttribute('data-selected', '');
    fireEvent.change(typeSelect(), { target: { value: 'PROGRAM_CERTIFICATE' } });
    fireEvent.click(screen.getByText('add programs'));

    fireEvent.click(screen.getByTestId('credential-form-submit'));
    await waitFor(() => expect(hooks.create).toHaveBeenCalled());
    expect(hooks.create.mock.calls[0][0].body).toMatchObject({
      credentialType: 'PROGRAM_CERTIFICATE',
      courses: [],
      programs: ['programs-1'],
    });
  });

  it('starts from preset attachments, defaulting the type to a program certificate', () => {
    render(
      <CredentialFormDialog
        open
        onOpenChange={() => {}}
        presetPrograms={[{ id: 'p-9', name: 'Preset' }]}
      />,
    );
    expect(typeSelect()).toHaveValue('PROGRAM_CERTIFICATE');
    expect(screen.getByTestId('programs-picker')).toHaveAttribute('data-selected', 'p-9');
    expect(screen.queryByTestId('courses-picker')).not.toBeInTheDocument();
  });

  it('edits a certificate, with its type and attachments fixed', async () => {
    hooks.update.mockReturnValue(ok({ entityId: 'c1', name: 'Renamed' }));
    const onSaved = vi.fn();
    render(
      <CredentialFormDialog
        open
        onOpenChange={() => {}}
        credential={credential}
        onSaved={onSaved}
      />,
    );

    expect(screen.getByRole('heading')).toHaveTextContent('Edit Certificate');
    expect(typeSelect()).toBeDisabled();
    expect(typeSelect()).toHaveValue('COURSE_CERTIFICATE');
    expect(screen.getByText(/The type goes with the courses or programs/)).toBeInTheDocument();
    const attachments = screen.getByTestId('credential-attachments');
    expect(attachments).toHaveTextContent('Course One');
    expect(attachments).toHaveTextContent('course-2');
    expect(attachments).toHaveTextContent('Program One');
    expect(screen.queryByTestId('courses-picker')).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Renamed' } });
    fireEvent.submit(screen.getByTestId('credential-form-submit').closest('form')!);
    await waitFor(() => expect(onSaved).toHaveBeenCalledWith({ entityId: 'c1', name: 'Renamed' }));
    expect(hooks.update).toHaveBeenCalledWith({
      org: 'acme',
      username: 'admin',
      entityId: 'c1',
      body: {
        name: 'Renamed',
        description: 'Awarded on completion',
        issuer: 'iss-1',
        credentialType: 'COURSE_CERTIFICATE',
        signal: 'COURSE_COMPLETED',
      },
    });
    expect(toast.success).toHaveBeenCalledWith('Certificate updated');
  });

  it('still names a legacy type when editing one', () => {
    render(
      <CredentialFormDialog
        open
        onOpenChange={() => {}}
        credential={{ ...credential, credentialType: 'MICROCREDENTIAL', courses: [], programs: [] }}
      />,
    );
    expect(typeSelect()).toHaveValue('MICROCREDENTIAL');
    expect(typeSelect().selectedOptions[0]).toHaveTextContent('Micro-credential');
    expect(screen.getByTestId('credential-attachments')).toHaveTextContent('Nothing yet');
  });

  it('shows the save error and stays open', async () => {
    hooks.update.mockReturnValue(fail('No Issuer matching entity_id'));
    const onOpenChange = vi.fn();
    render(<CredentialFormDialog open onOpenChange={onOpenChange} credential={credential} />);
    fireEvent.click(screen.getByTestId('credential-form-submit'));
    expect(await screen.findByRole('alert')).toHaveTextContent('No Issuer matching entity_id');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('waits for the issuer, explains when the platform has none, cancels, and blocks a submit while saving', () => {
    hooks.issuers.mockReturnValue({ data: undefined, isLoading: true });
    const onOpenChange = vi.fn();
    const { rerender } = render(<CredentialFormDialog open onOpenChange={onOpenChange} />);
    fireEvent.change(screen.getByLabelText(/Name/), { target: { value: 'Cert' } });
    fireEvent.click(screen.getByText('add courses'));
    expect(screen.getByTestId('credential-form-submit')).toBeDisabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    hooks.issuers.mockReturnValue({ data: [], isLoading: false });
    rerender(<CredentialFormDialog open onOpenChange={onOpenChange} />);
    expect(screen.getByRole('alert')).toHaveTextContent('no certificate issuer');
    expect(screen.getByTestId('credential-form-submit')).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);

    hooks.issuers.mockReturnValue({ data: [issuer], isLoading: false });
    hooks.creating = true;
    rerender(<CredentialFormDialog open onOpenChange={onOpenChange} />);
    expect(screen.getByTestId('credential-form-submit')).toHaveTextContent('Saving…');
    expect(screen.getByTestId('credential-form-submit')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
    fireEvent.submit(screen.getByTestId('credential-form-submit').closest('form')!);
    expect(hooks.create).not.toHaveBeenCalled();
  });
});
