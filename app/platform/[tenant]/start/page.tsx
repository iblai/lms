'use client';

import dynamic from 'next/dynamic';
import { AppLoader } from '@/components/app-loader';
import { config } from '@/lib/config';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useTenantMetadata } from '@iblai/iblai-js/web-utils';
import { redirect } from 'next/navigation';

// Onboarding pulls framer-motion across its slides; defer it past the metadata guard.
const OnboardingFlow = dynamic(() => import('@/components/onboarding'), {
  ssr: false,
  loading: () => <AppLoader />,
});

export default function StartOnboarding() {
  const tenant = useTenantParam();
  const {
    metadata,
    isLoading: isLoadingMetadata,
    isError: isErrorMetadata,
  } = useTenantMetadata({
    org: tenant,
  });

  const startPageEnabled =
    config.settings.startPageEnabled() && metadata?.enable_start_screen_display === true;

  if (!startPageEnabled || isErrorMetadata) {
    redirect(`/platform/${tenant}/home`);
  }

  if (isLoadingMetadata) {
    return <AppLoader />;
  }

  return <OnboardingFlow />;
}
