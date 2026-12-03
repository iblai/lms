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
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useDeleteCredentialMutation } from '@/services/credentials';
import type { CredentialDefinition } from '@/types/credentials';
import { getUserName } from '@/utils/helpers';
import { ActionButton, Notice, errorMessage } from './certificate-ui';

/**
 * Delete a certificate definition. DM refuses (409) while learners still hold
 * an active copy; the message says so and the admin revokes those first.
 */
export function DeleteCredentialDialog({
  credential,
  onOpenChange,
  onDeleted,
}: {
  credential: CredentialDefinition | null;
  onOpenChange: (open: boolean) => void;
  onDeleted?: (credential: CredentialDefinition) => void;
}) {
  const tenant = useTenantParam();
  const username = getUserName() ?? '';
  const [error, setError] = useState<string | null>(null);
  const [remove, { isLoading }] = useDeleteCredentialMutation();
  const open = !!credential;

  useEffect(() => {
    if (open) setError(null);
  }, [open]);

  const confirm = async () => {
    if (!credential) return;
    setError(null);
    try {
      await remove({ org: tenant, username, entityId: credential.entityId }).unwrap();
      toast.success('Certificate deleted');
      onDeleted?.(credential);
      onOpenChange(false);
    } catch (deleteError) {
      setError(errorMessage(deleteError, 'The certificate could not be deleted'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-testid="delete-credential-dialog">
        <DialogHeader>
          <DialogTitle>Delete “{credential?.name ?? ''}”?</DialogTitle>
          <DialogDescription>
            The certificate definition is removed for good. It cannot be deleted while learners
            still hold an active copy — revoke those first.
          </DialogDescription>
        </DialogHeader>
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
            type="button"
            variant="destructive"
            onClick={confirm}
            disabled={isLoading}
            data-testid="delete-credential-submit"
          >
            {isLoading ? 'Deleting…' : 'Delete Certificate'}
          </ActionButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
