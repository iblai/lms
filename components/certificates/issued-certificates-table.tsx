'use client';

import { useState, type ReactNode } from 'react';
import { Ban, ExternalLink, Info, RefreshCw } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { UserDisplayName } from '@/components/user-display-name';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useListCredentialAssertionsQuery } from '@/services/credentials';
import type { CredentialDefinition, IssuedCredential } from '@/types/credentials';
import {
  formatIssuedOn,
  issuedFor,
  publicCertificatePath,
  recipientLabel,
} from '@/utils/certificates';
import { getUserName } from '@/utils/helpers';
import { ActionButton, Notice, errorMessage } from './certificate-ui';
import { RevokeCertificateDialog } from './revoke-certificate-dialog';

export const PAGE_SIZE = 10;

const StatusPill = ({ tone, children }: { tone: 'active' | 'revoked'; children: ReactNode }) => (
  <span
    className={
      tone === 'active'
        ? 'inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800'
        : 'inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700'
    }
  >
    {children}
  </span>
);

/**
 * The reason can run to paragraphs, so it opens in a popover from an info
 * button (click, so it also works on touch) and every row keeps one height.
 */
const RevokedStatus = ({ reason }: { reason: string | null }) => (
  <span className="inline-flex items-center gap-1">
    <StatusPill tone="revoked">Revoked</StatusPill>
    {reason && (
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Why it was revoked"
            title="Why it was revoked"
            className="rounded-full p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 focus-visible:ring-2 focus-visible:ring-[var(--primary)] focus-visible:outline-none"
          >
            <Info className="h-3.5 w-3.5" aria-hidden />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          collisionPadding={16}
          className="w-80 max-w-[calc(100vw-32px)] border-gray-200 bg-white p-3 shadow-lg"
          data-testid="revocation-reason"
        >
          <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
            Revocation reason
          </p>
          <p className="mt-1 max-h-60 overflow-y-auto text-sm break-words whitespace-pre-wrap text-gray-800">
            {reason}
          </p>
        </PopoverContent>
      </Popover>
    )}
  </span>
);

/**
 * Every copy of a certificate that has been issued, with a Revoke action on
 * the active ones.
 */
export function IssuedCertificatesTable({
  credential,
  pageSize = PAGE_SIZE,
}: {
  credential: Pick<CredentialDefinition, 'entityId'>;
  pageSize?: number;
}) {
  const tenant = useTenantParam();
  const username = getUserName() ?? '';
  const [page, setPage] = useState(1);
  const [revoking, setRevoking] = useState<IssuedCredential | null>(null);
  const { data, isLoading, isFetching, isError, error, refetch } = useListCredentialAssertionsQuery(
    {
      org: tenant,
      username,
      entityId: credential.entityId,
      page,
      pageSize,
    },
  );

  const rows = data?.data ?? [];
  const totalPages = Math.max(1, data?.num_pages ?? 1);

  return (
    <div className="space-y-3" data-testid="issued-certificates">
      {isError && (
        <Notice tone="error">
          {errorMessage(error, 'The issued certificates could not be loaded.')}{' '}
          <button type="button" onClick={() => refetch()} className="font-medium underline">
            Try again
          </button>
        </Notice>
      )}
      {isLoading && <p className="text-sm text-gray-500">Loading issued certificates…</p>}
      {!isLoading && !isError && rows.length === 0 && (
        <p className="text-sm text-gray-500" data-testid="issued-certificates-empty">
          No certificates issued yet.
        </p>
      )}
      {rows.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm" data-testid="issued-certificates-table">
            <thead className="text-left text-xs font-medium tracking-wide text-gray-500 uppercase">
              <tr>
                <th className="py-1.5 pr-3">Learner</th>
                <th className="py-1.5 pr-3">Earned for</th>
                <th className="py-1.5 pr-3">Issued</th>
                <th className="py-1.5 pr-3">Status</th>
                <th className="py-1.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((issued) => {
                const target = issuedFor(issued);
                return (
                  <tr
                    key={issued.entityId}
                    className="border-t border-gray-100"
                    data-testid="issued-certificate-row"
                  >
                    <td className="py-2 pr-3 text-gray-900">
                      <UserDisplayName
                        username={issued.recipient?.username}
                        fallback={recipientLabel(issued)}
                      />
                      <span className="block text-xs text-gray-500">
                        {issued.recipient?.username}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-gray-700">{target?.name ?? '—'}</td>
                    <td className="py-2 pr-3 text-gray-700">{formatIssuedOn(issued.issuedOn)}</td>
                    <td className="py-2 pr-3">
                      {issued.revoked ? (
                        <RevokedStatus reason={issued.revocationReason} />
                      ) : (
                        <StatusPill tone="active">Active</StatusPill>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      {!issued.revoked && (
                        <div className="flex items-center justify-end gap-1">
                          <a
                            href={publicCertificatePath(issued.entityId)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="View public certificate"
                            title="View public certificate"
                            className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                          >
                            <ExternalLink className="h-4 w-4" aria-hidden />
                          </a>
                          <button
                            type="button"
                            onClick={() => setRevoking(issued)}
                            aria-label="Revoke"
                            title="Revoke"
                            className="rounded p-1.5 text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Ban className="h-4 w-4" aria-hidden />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {(totalPages > 1 || isFetching) && rows.length > 0 && (
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>
            Page {page} of {totalPages}
            {isFetching && <RefreshCw className="ml-2 inline h-3 w-3 animate-spin" aria-hidden />}
          </span>
          <span className="flex gap-2">
            <ActionButton
              type="button"
              variant="secondary"
              disabled={page <= 1 || isFetching}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </ActionButton>
            <ActionButton
              type="button"
              variant="secondary"
              disabled={page >= totalPages || isFetching}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </ActionButton>
          </span>
        </div>
      )}
      <RevokeCertificateDialog
        issued={revoking}
        credentialEntityId={credential.entityId}
        onOpenChange={(open) => {
          if (!open) setRevoking(null);
        }}
      />
    </div>
  );
}
