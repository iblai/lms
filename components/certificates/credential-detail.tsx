'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FileBadge, Pencil, Send, Trash2 } from 'lucide-react';
import { useGetCredentialQuery } from '@/services/credentials';
import {
  certificatesPath,
  credentialSignalLabel,
  credentialTargets,
  credentialTypeLabel,
  formatIssuedOn,
  targetKey,
  targetPath,
} from '@/utils/certificates';
import { getUserName } from '@/utils/helpers';
import { ActionButton, Notice, Panel, errorMessage } from './certificate-ui';
import { CredentialFormDialog } from './credential-form-dialog';
import { DeleteCredentialDialog } from './delete-credential-dialog';
import { IssueCertificateDialog } from './issue-certificate-dialog';
import { IssuedCertificatesTable } from './issued-certificates-table';
import { AppLoader } from '@/components/app-loader';

const KIND_LABEL = { course: 'Course', program: 'Program', pathway: 'Pathway' } as const;

const SummaryFact = ({ label, value }: { label: string; value: string }) => (
  <div className="min-w-0">
    <dt className="text-xs font-medium tracking-wide text-gray-500 uppercase">{label}</dt>
    <dd className="mt-0.5 text-sm font-medium text-gray-900">{value}</dd>
  </div>
);

/** One certificate: what it is, where it is earned, and every copy issued so far. */
export function CredentialDetail({ tenant, entityId }: { tenant: string; entityId: string }) {
  const router = useRouter();
  const username = getUserName() ?? '';
  const [issuing, setIssuing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const {
    data: credential,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetCredentialQuery({
    org: tenant,
    username,
    entityId,
  });

  const listPath = certificatesPath(tenant);

  if (isLoading) {
    return (
      <div className="flex justify-center p-12" role="status" aria-label="Loading certificate">
        <div aria-hidden="true">
          <AppLoader className="h-auto" />
        </div>
      </div>
    );
  }

  if (isError || !credential) {
    return (
      <div className="space-y-3" data-testid="credential-detail-error">
        <Notice tone="error">
          {errorMessage(error, 'This certificate could not be loaded.')}{' '}
          <button type="button" onClick={() => refetch()} className="font-medium underline">
            Try again
          </button>
        </Notice>
        <Link href={listPath} className="text-sm font-medium text-amber-700 hover:underline">
          Back to certificates
        </Link>
      </div>
    );
  }

  const targets = credentialTargets(credential);

  return (
    <div className="space-y-6" data-testid="credential-detail">
      <Link
        href={listPath}
        className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All certificates
      </Link>

      <section
        className="rounded-xl border border-gray-200 bg-white p-5"
        aria-label="Certificate summary"
        data-testid="credential-summary"
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-start">
          {credential.iconImage ? (
            <Image
              src={credential.iconImage}
              alt={`${credential.name} badge`}
              width={80}
              height={80}
              unoptimized
              className="h-20 w-20 shrink-0 rounded-xl border border-gray-200 object-cover"
            />
          ) : (
            <span
              className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#93C5FD] text-white"
              data-testid="credential-badge-placeholder"
            >
              <FileBadge className="h-9 w-9" aria-hidden />
            </span>
          )}

          <div className="min-w-0 flex-1 space-y-4">
            {credential.description ? (
              <p className="max-w-3xl text-sm leading-relaxed text-gray-700">
                {credential.description}
              </p>
            ) : (
              <p className="text-sm text-gray-400 italic">No description</p>
            )}
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2 xl:grid-cols-4">
              <SummaryFact label="Type" value={credentialTypeLabel(credential.credentialType)} />
              <SummaryFact label="Issuer" value={credential.issuerDetails?.name || '—'} />
              <SummaryFact label="Awarded" value={credentialSignalLabel(credential.signal)} />
              <SummaryFact label="Created" value={formatIssuedOn(credential.createdAt)} />
            </dl>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2 md:justify-end">
            <ActionButton
              variant="primary"
              type="button"
              onClick={() => setIssuing(true)}
              disabled={targets.length === 0}
              data-testid="issue-certificate"
            >
              <Send className="h-4 w-4" aria-hidden />
              Issue Certificate
            </ActionButton>
            <ActionButton type="button" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil className="h-4 w-4" aria-hidden />
              Edit
            </ActionButton>
            <ActionButton type="button" variant="danger" onClick={() => setDeleting(true)}>
              <Trash2 className="h-4 w-4" aria-hidden />
              Delete
            </ActionButton>
          </div>
        </div>
      </section>

      <Panel
        title="Earned on"
        description="Learners receive this certificate for these courses and programs."
        testId="credential-attachments"
      >
        {targets.length === 0 ? (
          <Notice tone="info">
            Not attached to any course or program, so it cannot be issued. Create a new certificate
            with attachments instead.
          </Notice>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {targets.map((target) => {
              const href = targetPath(tenant, target);
              const label = (
                <>
                  <span className="shrink-0 text-xs text-gray-500 uppercase">
                    {KIND_LABEL[target.kind]}
                  </span>
                  <span className="min-w-0 font-medium break-words">{target.name}</span>
                </>
              );
              return (
                <li key={targetKey(target)} className="max-w-full">
                  {href ? (
                    <Link
                      href={href}
                      className="inline-flex max-w-full items-center gap-2 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-800 hover:border-amber-300 hover:bg-amber-50"
                    >
                      {label}
                    </Link>
                  ) : (
                    <span className="inline-flex max-w-full items-center gap-2 rounded-md border border-gray-200 px-3 py-1.5 text-sm text-gray-800">
                      {label}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel
        title="Issued certificates"
        description="Everyone who holds this certificate. Revoking one withdraws it straight away."
        testId="credential-issued"
      >
        <IssuedCertificatesTable credential={credential} />
      </Panel>

      <IssueCertificateDialog open={issuing} onOpenChange={setIssuing} credential={credential} />
      <CredentialFormDialog open={editing} onOpenChange={setEditing} credential={credential} />
      <DeleteCredentialDialog
        credential={deleting ? credential : null}
        onOpenChange={setDeleting}
        onDeleted={() => router.push(listPath)}
      />
    </div>
  );
}
