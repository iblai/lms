'use client';

import { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { PublicCertificate as CertificatePage } from '@iblai/iblai-js/web-containers';
import { config } from '@/lib/config';
import { inAppCertificatePath } from '@/utils/certificates';

/**
 * The SDK's certificate page on this app's routes: a visitor sees it as a page
 * of its own; someone signed in here is sent to the same certificate inside
 * the app (`/platform/<tenant>/credentials/<id>`), where it renders `inApp`.
 */
export function PublicCertificate({
  entityId,
  logo,
  platformName,
  inApp = false,
}: {
  entityId: string;
  logo?: string | null;
  platformName?: string | null;
  inApp?: boolean;
}) {
  const router = useRouter();
  const inAppHref = useCallback(
    (tenant: string) => inAppCertificatePath(tenant, entityId),
    [entityId],
  );
  const onNavigate = useCallback((href: string) => router.replace(href), [router]);

  return (
    <CertificatePage
      entityId={entityId}
      apiBaseUrl={config.urls.dm()}
      logo={logo}
      platformName={platformName}
      // The course page is on this app.
      lmsUrl=""
      inApp={inApp}
      inAppHref={inAppHref}
      onNavigate={onNavigate}
    />
  );
}
