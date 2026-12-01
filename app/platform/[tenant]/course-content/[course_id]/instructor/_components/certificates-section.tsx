'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Plus, Send, Settings2 } from 'lucide-react';
import {
  ActionButton,
  actionButtonClass,
  Notice,
  Panel,
  errorMessage,
} from '@/components/certificates/certificate-ui';
import { CredentialFormDialog } from '@/components/certificates/credential-form-dialog';
import { IssueCertificateDialog } from '@/components/certificates/issue-certificate-dialog';
import { IssuedCertificatesTable } from '@/components/certificates/issued-certificates-table';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useGetCourseMetaDataQuery } from '@/services/course-metadata';
import { useListCredentialsQuery } from '@/services/credentials';
import type { CredentialDefinition } from '@/types/credentials';
import {
  certificatePath,
  certificatesPath,
  credentialSignalLabel,
  credentialTypeLabel,
} from '@/utils/certificates';
import { getUserName } from '@/utils/helpers';

/**
 * The certificates attached to this course, each with the copies issued so
 * far and a way to issue it to more learners by hand.
 */
export function CertificatesSection({ courseId }: { courseId: string }) {
  const tenant = useTenantParam();
  const username = getUserName() ?? '';
  const [creating, setCreating] = useState(false);
  const [issuing, setIssuing] = useState<CredentialDefinition | null>(null);
  const { data, isLoading, isError, error, refetch } = useListCredentialsQuery({
    org: tenant,
    username,
    course: courseId,
    pageSize: 50,
  });
  const { data: course } = useGetCourseMetaDataQuery({ courseKey: courseId });
  const credentials = data?.data ?? [];

  return (
    <div className="space-y-4" data-testid="certificates-section">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          Certificates attached to this course are issued automatically on their signal, or by hand
          from here.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href={certificatesPath(tenant)} className={actionButtonClass('secondary')}>
            All certificates
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
          <ActionButton
            variant="primary"
            type="button"
            onClick={() => setCreating(true)}
            data-testid="create-certificate"
          >
            <Plus className="h-4 w-4" aria-hidden />
            Create Certificate
          </ActionButton>
        </div>
      </div>

      {isError && (
        <Notice tone="error">
          {errorMessage(error, 'The certificates could not be loaded.')}{' '}
          <button type="button" onClick={() => refetch()} className="font-medium underline">
            Try again
          </button>
        </Notice>
      )}
      {isLoading && <p className="text-sm text-gray-500">Loading certificates…</p>}
      {!isLoading && !isError && credentials.length === 0 && (
        <Notice tone="info">No certificate is attached to this course yet.</Notice>
      )}

      {credentials.map((credential) => (
        <Panel
          key={credential.entityId}
          title={credential.name}
          description={`${credentialTypeLabel(credential.credentialType)} · ${credentialSignalLabel(
            credential.signal,
          )}`}
          testId="course-certificate"
          actions={
            <div className="flex flex-wrap gap-2">
              <Link
                href={certificatePath(tenant, credential.entityId)}
                className={actionButtonClass('secondary')}
              >
                <Settings2 className="h-4 w-4" aria-hidden />
                Manage
              </Link>
              <ActionButton
                type="button"
                variant="secondary"
                onClick={() => setIssuing(credential)}
                data-testid="issue-course-certificate"
              >
                <Send className="h-4 w-4" aria-hidden />
                Issue
              </ActionButton>
            </div>
          }
        >
          <IssuedCertificatesTable credential={credential} pageSize={5} />
        </Panel>
      ))}

      <CredentialFormDialog
        open={creating}
        onOpenChange={setCreating}
        presetCourses={[{ id: courseId, name: course?.title || courseId }]}
      />
      {issuing && (
        <IssueCertificateDialog
          open
          onOpenChange={(open) => {
            if (!open) setIssuing(null);
          }}
          credential={issuing}
          presetTarget={{ kind: 'course', id: courseId }}
        />
      )}
    </div>
  );
}
