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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useRevokeCredentialMutation } from '@/services/credentials';
import type { IssuedCredential } from '@/types/credentials';
import { issuedFor, recipientLabel } from '@/utils/certificates';
import { getUserName } from '@/utils/helpers';
import { ActionButton, Notice, errorMessage } from './certificate-ui';

/** Revoke one issued certificate; the API insists on a reason. */
export function RevokeCertificateDialog({
  issued,
  credentialEntityId,
  onOpenChange,
  onRevoked,
}: {
  /** The certificate to revoke; `null` keeps the dialog closed. */
  issued: IssuedCredential | null;
  credentialEntityId: string;
  onOpenChange: (open: boolean) => void;
  onRevoked?: (issued: IssuedCredential) => void;
}) {
  const tenant = useTenantParam();
  const username = getUserName() ?? '';
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [revoke, { isLoading }] = useRevokeCredentialMutation();
  const open = !!issued;

  useEffect(() => {
    if (open) {
      setReason('');
      setError(null);
    }
  }, [open]);

  const submit = async () => {
    if (!issued || !reason.trim()) return;
    setError(null);
    try {
      const revoked = await revoke({
        org: tenant,
        username,
        credentialEntityId,
        assertionEntityId: issued.entityId,
        reason: reason.trim(),
      }).unwrap();
      toast.success('Certificate revoked');
      onRevoked?.(revoked);
      onOpenChange(false);
    } catch (revokeError) {
      setError(errorMessage(revokeError, 'The certificate could not be revoked'));
    }
  };

  const target = issued ? issuedFor(issued) : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="revoke-certificate-dialog">
        <DialogHeader>
          <DialogTitle>Revoke Certificate</DialogTitle>
          <DialogDescription>
            {issued
              ? `${recipientLabel(issued)} will lose “${issued.credentialDetails?.name ?? 'this certificate'}”${
                  target ? ` for ${target.name}` : ''
                }. The certificate link stops working straight away.`
              : ''}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="revoke-reason">
              Reason <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="revoke-reason"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Why this certificate is being withdrawn"
              required
            />
          </div>
          {error && <Notice tone="error">{error}</Notice>}
          <DialogFooter>
            <ActionButton
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </ActionButton>
            <ActionButton
              type="submit"
              variant="destructive"
              disabled={isLoading || !reason.trim()}
              data-testid="revoke-certificate-submit"
            >
              {isLoading ? 'Revoking…' : 'Revoke Certificate'}
            </ActionButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
