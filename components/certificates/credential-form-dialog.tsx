'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { useTenantParam } from '@/hooks/use-tenant-param';
import {
  useCreateCredentialMutation,
  useListIssuersQuery,
  useUpdateCredentialMutation,
} from '@/services/credentials';
import type { CredentialDefinition, CredentialPayload } from '@/types/credentials';
import {
  CREDENTIAL_SIGNAL_OPTIONS,
  CREDENTIAL_TYPE_OPTIONS,
  attachmentKind,
  credentialTypeLabel,
} from '@/utils/certificates';
import { getUserName } from '@/utils/helpers';
import { CatalogItemPicker, type CatalogPick } from './catalog-item-picker';
import { ActionButton, Chip, Notice, errorMessage } from './certificate-ui';

type FormState = {
  name: string;
  description: string;
  issuer: string;
  credentialType: string;
  signal: string;
  courses: CatalogPick[];
  programs: CatalogPick[];
};

const emptyForm = (preset?: { courses?: CatalogPick[]; programs?: CatalogPick[] }): FormState => ({
  name: '',
  description: '',
  issuer: '',
  credentialType: preset?.programs?.length ? 'PROGRAM_CERTIFICATE' : 'COURSE_CERTIFICATE',
  signal: 'COURSE_PASSED',
  courses: preset?.courses ?? [],
  programs: preset?.programs ?? [],
});

export const formFromCredential = (credential: CredentialDefinition): FormState => ({
  name: credential.name ?? '',
  description: credential.description ?? '',
  issuer: credential.issuerDetails?.entityId ?? '',
  credentialType: credential.credentialType ?? 'COURSE_CERTIFICATE',
  signal: credential.signal ?? 'COURSE_PASSED',
  courses: (credential.courses ?? []).map((course) => ({
    id: course.course_id,
    name: course.name || course.course_id,
  })),
  programs: (credential.programs ?? []).map((program) => ({
    id: program.program_id,
    name: program.name || program.program_id,
  })),
});

const ATTACHMENT_COPY = {
  courses: 'Attach the certificate to at least one course. Learners earn it on those courses.',
  programs: 'Attach the certificate to at least one program. Learners earn it on those programs.',
} as const;

/**
 * Create or edit a certificate (a DM credential). The tenant is the issuer,
 * so none is asked for. Attachments are fixed at creation — the update
 * endpoint ignores them — so editing shows them read-only.
 */
export function CredentialFormDialog({
  open,
  onOpenChange,
  credential,
  presetCourses,
  presetPrograms,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credential?: CredentialDefinition | null;
  presetCourses?: CatalogPick[];
  presetPrograms?: CatalogPick[];
  onSaved?: (credential: CredentialDefinition) => void;
}) {
  const tenant = useTenantParam();
  const username = getUserName() ?? '';
  const editing = !!credential;
  const [form, setForm] = useState<FormState>(() => emptyForm());
  const [error, setError] = useState<string | null>(null);

  const { data: issuers = [], isLoading: loadingIssuers } = useListIssuersQuery(
    { org: tenant, username },
    { skip: !open },
  );
  const [createCredential, { isLoading: creating }] = useCreateCredentialMutation();
  const [updateCredential, { isLoading: updating }] = useUpdateCredentialMutation();
  const saving = creating || updating;

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      credential
        ? formFromCredential(credential)
        : emptyForm({ courses: presetCourses, programs: presetPrograms }),
    );
    // The presets are only read when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, credential]);

  // The platform's own issuer, created with it; the certificate carries it.
  useEffect(() => {
    if (!form.issuer && issuers.length > 0) {
      setForm((prev) => (prev.issuer ? prev : { ...prev, issuer: issuers[0].entityId }));
    }
  }, [issuers, form.issuer]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const kind = attachmentKind(form.credentialType);
  const picks = form[kind];
  // A type without an option of its own (a legacy value) is still named.
  const typeOptions = CREDENTIAL_TYPE_OPTIONS.some((option) => option.value === form.credentialType)
    ? CREDENTIAL_TYPE_OPTIONS
    : [
        ...CREDENTIAL_TYPE_OPTIONS,
        { value: form.credentialType, label: credentialTypeLabel(form.credentialType) },
      ];

  const changeType = (credentialType: string) =>
    setForm((prev) => ({
      ...prev,
      credentialType,
      // Only the matching kind is attached, so the other kind's picks go.
      courses: attachmentKind(credentialType) === 'courses' ? prev.courses : [],
      programs: attachmentKind(credentialType) === 'programs' ? prev.programs : [],
    }));

  const noIssuer = !loadingIssuers && issuers.length === 0 && !form.issuer;
  const canSubmit =
    !saving && form.name.trim() !== '' && form.issuer !== '' && (editing || picks.length > 0);

  const submit = async () => {
    setError(null);
    const body: CredentialPayload = {
      name: form.name.trim(),
      description: form.description.trim(),
      issuer: form.issuer,
      credentialType: form.credentialType,
      signal: form.signal,
    };
    try {
      let saved: CredentialDefinition;
      if (credential) {
        saved = await updateCredential({
          org: tenant,
          username,
          entityId: credential.entityId,
          body,
        }).unwrap();
        toast.success('Certificate updated');
      } else {
        saved = await createCredential({
          org: tenant,
          username,
          body: {
            ...body,
            courses: kind === 'courses' ? picks.map((pick) => pick.id) : [],
            programs: kind === 'programs' ? picks.map((pick) => pick.id) : [],
          },
        }).unwrap();
        toast.success('Certificate created');
      }
      onSaved?.(saved);
      onOpenChange(false);
    } catch (saveError) {
      setError(errorMessage(saveError, 'The certificate could not be saved'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-h-[90vh] max-w-2xl overflow-y-auto"
        data-testid="credential-form-dialog"
      >
        <DialogHeader>
          <DialogTitle>{editing ? 'Edit Certificate' : 'Create Certificate'}</DialogTitle>
          <DialogDescription>
            {editing
              ? 'Change how this certificate is named and issued.'
              : 'Define a certificate and attach it to the courses or programs it is earned on.'}
          </DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (canSubmit) submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="credential-name">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="credential-name"
              value={form.name}
              onChange={(event) => set('name', event.target.value)}
              placeholder="e.g. Certificate of Completion"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="credential-description">Description</Label>
            <Textarea
              id="credential-description"
              rows={3}
              value={form.description}
              onChange={(event) => set('description', event.target.value)}
              placeholder="What this certificate recognises"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="credential-type">Type</Label>
            <NativeSelect
              id="credential-type"
              className="w-full"
              value={form.credentialType}
              onChange={(event) => changeType(event.target.value)}
              disabled={editing}
            >
              {typeOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
            {editing && (
              <p className="text-xs text-gray-500">
                The type goes with the courses or programs it is attached to, so it is fixed too.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="credential-signal">Issue automatically</Label>
            <NativeSelect
              id="credential-signal"
              className="w-full"
              value={form.signal}
              onChange={(event) => set('signal', event.target.value)}
            >
              {CREDENTIAL_SIGNAL_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </NativeSelect>
            <p className="text-xs text-gray-500">
              {CREDENTIAL_SIGNAL_OPTIONS.find((option) => option.value === form.signal)?.hint} You
              can also issue it to learners by hand at any time.
            </p>
          </div>

          {editing ? (
            <div className="space-y-1.5" data-testid="credential-attachments">
              <Label>Attached to</Label>
              <div className="flex flex-wrap gap-1.5">
                {form.courses.length + form.programs.length === 0 && (
                  <span className="text-sm text-gray-500">Nothing yet</span>
                )}
                {form.courses.map((pick) => (
                  <Chip key={`course-${pick.id}`} label={pick.name} />
                ))}
                {form.programs.map((pick) => (
                  <Chip key={`program-${pick.id}`} label={pick.name} />
                ))}
              </div>
              <p className="text-xs text-gray-500">
                Courses and programs are fixed once a certificate exists. Create a new certificate
                to attach it elsewhere.
              </p>
            </div>
          ) : (
            <div className="space-y-4 rounded-md border border-gray-200 p-3">
              <p className="text-xs text-gray-500">{ATTACHMENT_COPY[kind]}</p>
              <CatalogItemPicker
                key={kind}
                kind={kind}
                selected={picks}
                onChange={(selected) => set(kind, selected)}
              />
            </div>
          )}

          {noIssuer && (
            <Notice tone="error">
              This platform has no certificate issuer yet, so a certificate cannot be saved.
            </Notice>
          )}
          {error && <Notice tone="error">{error}</Notice>}

          <DialogFooter>
            <ActionButton
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </ActionButton>
            <ActionButton
              variant="primary"
              type="submit"
              disabled={!canSubmit}
              data-testid="credential-form-submit"
            >
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Certificate'}
            </ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
