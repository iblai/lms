'use client';

import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { usePersonnalizedCatalog } from '@/hooks/search/use-personnalized-catalog';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useBulkIssueCredentialMutation, useIssueCredentialMutation } from '@/services/credentials';
import type { BulkIssueResult, CredentialDefinition } from '@/types/credentials';
import type { PlatformUser } from '@/types/users';
import { credentialTargets, targetKey, type CredentialTarget } from '@/utils/certificates';
import { getUserName } from '@/utils/helpers';
import { ActionButton, Notice, errorMessage } from './certificate-ui';
import { UserPicker, userLabel } from './user-picker';

const TARGET_LABEL: Record<CredentialTarget['kind'], string> = {
  course: 'Course',
  program: 'Program',
  pathway: 'Pathway',
};

/**
 * Issue a certificate to one or more learners for one of the courses /
 * programs it is attached to. One learner goes through the single endpoint
 * (which explains a refusal); several go through the bulk one, which reports
 * who was issued and who was skipped. A program is issued by its program key,
 * which the credential does not carry (it names programs by id), so it is
 * looked up in the catalog first.
 */
export function IssueCertificateDialog({
  open,
  onOpenChange,
  credential,
  presetTarget,
  onIssued,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  credential: CredentialDefinition;
  /** Pre-selects the course / program, e.g. from a course's own admin area. */
  presetTarget?: Pick<CredentialTarget, 'kind' | 'id'>;
  onIssued?: (result: BulkIssueResult) => void;
}) {
  const tenant = useTenantParam();
  const username = getUserName() ?? '';
  const targets = credentialTargets(credential);
  const presetKey = presetTarget ? targetKey(presetTarget) : '';
  const defaultKey = targets.some((t) => targetKey(t) === presetKey)
    ? presetKey
    : targets.length === 1
      ? targetKey(targets[0])
      : '';

  const [target, setTarget] = useState(defaultKey);
  const [learners, setLearners] = useState<PlatformUser[]>([]);
  const [result, setResult] = useState<BulkIssueResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [issueOne, { isLoading: issuingOne }] = useIssueCredentialMutation();
  const [issueMany, { isLoading: issuingMany }] = useBulkIssueCredentialMutation();
  const issuing = issuingOne || issuingMany;
  const { handleSearch } = usePersonnalizedCatalog();
  // `handleSearch` is recreated every render; the lookup only cares about the program.
  const searchRef = useRef(handleSearch);
  searchRef.current = handleSearch;
  // program_id → program_key; null when the catalog does not know the program.
  const programKeys = useRef<Record<string, string | null>>({});
  const [, keysResolved] = useState(0);

  useEffect(() => {
    if (!open) return;
    setTarget(defaultKey);
    setLearners([]);
    setResult(null);
    setError(null);
    // Reset only when the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const selectedTarget = targets.find((t) => targetKey(t) === target);
  // A key the credential already carries needs no lookup.
  const programId =
    selectedTarget?.kind === 'program' && !selectedTarget.key ? selectedTarget.id : '';

  useEffect(() => {
    if (!open || !programId || programId in programKeys.current) return;
    let cancelled = false;
    searchRef
      .current({ username, tenant, content: ['programs'], programId, returnItems: true })
      .then((response) => {
        if (cancelled) return;
        // A lookup by id answers the program itself; a text search wraps it as `{ type, data }`.
        const hit = response?.data?.results?.[0] as
          | { type?: string; data?: { program_key?: string }; program_key?: string }
          | undefined;
        const program = hit?.type && hit.data ? hit.data : hit;
        programKeys.current[programId] = program?.program_key || null;
        keysResolved((count) => count + 1);
      });
    return () => {
      cancelled = true;
    };
  }, [open, programId, tenant, username]);

  const programKey =
    selectedTarget?.key ?? (programId ? programKeys.current[programId] : undefined);
  const canSubmit =
    !issuing && !!selectedTarget && learners.length > 0 && (!programId || !!programKey);

  const submit = async () => {
    if (!selectedTarget) return;
    setError(null);
    const where =
      selectedTarget.kind === 'program'
        ? { program: programKey as string }
        : { [selectedTarget.kind]: selectedTarget.id };
    const common = { org: tenant, username, entityId: credential.entityId };
    try {
      let outcome: BulkIssueResult;
      if (learners.length === 1) {
        await issueOne({
          ...common,
          body: { recipient: { identity: learners[0].username }, ...where },
        }).unwrap();
        outcome = { issued: [learners[0].username], skipped: [] };
      } else {
        outcome = await issueMany({
          ...common,
          body: { users: learners.map((learner) => learner.username), ...where },
        }).unwrap();
      }
      setResult(outcome);
      onIssued?.(outcome);
      if (outcome.issued.length > 0) {
        toast.success(
          outcome.issued.length === 1
            ? 'Certificate issued'
            : `Certificate issued to ${outcome.issued.length} learners`,
        );
      }
    } catch (issueError) {
      setError(errorMessage(issueError, 'The certificate could not be issued'));
    }
  };

  const nameOf = (learnerUsername: string) => {
    const learner = learners.find((l) => l.username === learnerUsername);
    return learner ? userLabel(learner) : learnerUsername;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl" data-testid="issue-certificate-dialog">
        <DialogHeader>
          <DialogTitle>Issue “{credential.name}”</DialogTitle>
          <DialogDescription>
            Pick the learners and the course or program they earned it for.
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-3" data-testid="issue-result">
            {result.issued.length > 0 && (
              <Notice tone="success">Issued to {result.issued.map(nameOf).join(', ')}.</Notice>
            )}
            {result.skipped.length > 0 && (
              <Notice tone="info">
                Skipped {result.skipped.map(nameOf).join(', ')} — they already hold this certificate
                or could not be found.
              </Notice>
            )}
            <DialogFooter>
              <ActionButton
                type="button"
                variant="secondary"
                onClick={() => {
                  setResult(null);
                  setLearners([]);
                }}
              >
                Issue to More Learners
              </ActionButton>
              <ActionButton variant="primary" type="button" onClick={() => onOpenChange(false)}>
                Done
              </ActionButton>
            </DialogFooter>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit) submit();
            }}
          >
            {targets.length === 0 ? (
              <Notice tone="error">
                This certificate is not attached to any course or program, so it cannot be issued.
              </Notice>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="issue-target">Earned for</Label>
                <NativeSelect
                  id="issue-target"
                  className="w-full"
                  value={target}
                  onChange={(event) => setTarget(event.target.value)}
                  disabled={targets.length === 1}
                >
                  {targets.length > 1 && <option value="">Select a course or program</option>}
                  {targets.map((option) => (
                    <option key={targetKey(option)} value={targetKey(option)}>
                      {TARGET_LABEL[option.kind]}: {option.name}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            )}

            <UserPicker selected={learners} onChange={setLearners} disabled={issuing} />

            {programKey === null && (
              <Notice tone="error">
                This program could not be found in the catalog, so the certificate cannot be issued
                for it.
              </Notice>
            )}
            {error && <Notice tone="error">{error}</Notice>}

            <DialogFooter>
              <ActionButton
                type="button"
                variant="secondary"
                onClick={() => onOpenChange(false)}
                disabled={issuing}
              >
                Cancel
              </ActionButton>
              <ActionButton
                variant="primary"
                type="submit"
                disabled={!canSubmit}
                data-testid="issue-certificate-submit"
              >
                {issuing
                  ? 'Issuing…'
                  : learners.length > 1
                    ? `Issue to ${learners.length} learners`
                    : 'Issue Certificate'}
              </ActionButton>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
