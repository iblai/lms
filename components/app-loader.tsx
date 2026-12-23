'use client';

import { WorkspaceLoader } from '@iblai/iblai-js/web-containers';

/**
 * The app-level loading state: the SDK's animated WorkspaceLoader (the rising
 * skyline). A Client Component, so Server Components such as `loading.tsx` can
 * show it without pulling the SDK barrel across the server boundary. Fills the
 * viewport unless `className` says otherwise (`h-full` fills the parent).
 */
export function AppLoader({ className }: { className?: string }) {
  return <WorkspaceLoader className={className} />;
}
