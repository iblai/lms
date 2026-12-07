'use client';

import React, { Suspense } from 'react';
import { LOCAL_STORAGE_KEYS } from '@iblai/iblai-js/web-utils';
import { SsoLogin as SsoLoginComponent } from '@iblai/iblai-js/web-containers/next';
import { AppLoader } from '@/components/app-loader';

function SsoLoginCompleteContent() {
  return (
    <SsoLoginComponent
      localStorageKeys={{
        CURRENT_TENANT: LOCAL_STORAGE_KEYS.CURRENT_TENANT,
        USER_DATA: LOCAL_STORAGE_KEYS.USER_DATA,
        TENANTS: LOCAL_STORAGE_KEYS.TENANTS,
      }}
      redirectPathKey="redirect-path"
      defaultRedirectPath="/"
    />
  );
}

export default function SsoLoginComplete() {
  // The SDK component renders nothing while it stores the session and
  // redirects, so the page would be blank: show the app loader meanwhile.
  return (
    <>
      <AppLoader />
      <Suspense fallback={null}>
        <SsoLoginCompleteContent />
      </Suspense>
    </>
  );
}
