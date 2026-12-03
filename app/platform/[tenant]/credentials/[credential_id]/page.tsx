'use client';

import { useParams } from 'next/navigation';
import { useTenantLogo } from '@iblai/iblai-js/web-containers';
import { PublicCertificate } from '@/components/certificates/public-certificate';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { config } from '@/lib/config';

/** An issued certificate, inside the app for people signed in here. */
export default function IssuedCertificatePage() {
  const params = useParams();
  const tenant = useTenantParam();
  const entityId = decodeURIComponent(String(params.credential_id ?? ''));
  const logo = useTenantLogo(tenant, config.urls.dm());

  return <PublicCertificate entityId={entityId} logo={logo} inApp />;
}
