'use client';

import { WorkspaceLoader } from '@iblai/iblai-js/web-containers';

/**
 * The app-level loading state: the SDK's animated WorkspaceLoader (the rising
 * skyline). A Client Component, so Server Components such as `loading.tsx` can
 * show it without pulling the SDK barrel across the server boundary.
 */
export function AppLoader() {
  return <WorkspaceLoader />;
}
