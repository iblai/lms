'use client';

import { useEffect } from 'react';
import { redirect } from 'next/navigation';
import { CertificatesList } from '@/components/certificates/certificates-list';
import { useCertificatesAdminAccess } from '@/hooks/certificates/use-certificates-admin-access';
import { useTenantParam } from '@/hooks/use-tenant-param';

export default function CertificatesPage() {
  const tenant = useTenantParam();
  const { canManage, isResolved } = useCertificatesAdminAccess(tenant);

  useEffect(() => {
    if (isResolved && !canManage) redirect(`/platform/${tenant}`);
  }, [tenant, isResolved, canManage]);

  if (!canManage) return null;

  return (
    <div className="h-full min-h-0">
      <CertificatesList tenant={tenant} />
    </div>
  );
}
