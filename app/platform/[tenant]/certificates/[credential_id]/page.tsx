'use client';

import { useEffect } from 'react';
import { redirect, useParams } from 'next/navigation';
import { CredentialDetail } from '@/components/certificates/credential-detail';
import { useCertificatesAdminAccess } from '@/hooks/certificates/use-certificates-admin-access';
import { useTenantParam } from '@/hooks/use-tenant-param';

export default function CertificateDetailPage() {
  const params = useParams();
  const tenant = useTenantParam();
  const entityId = decodeURIComponent(String(params.credential_id ?? ''));
  const { canManage, isResolved } = useCertificatesAdminAccess(tenant);

  useEffect(() => {
    if (isResolved && !canManage) redirect(`/platform/${tenant}`);
  }, [tenant, isResolved, canManage]);

  if (!canManage) return null;

  return (
    <div className="h-full overflow-y-auto px-4 py-6 sm:px-6">
      <CredentialDetail tenant={tenant} entityId={entityId} />
    </div>
  );
}
