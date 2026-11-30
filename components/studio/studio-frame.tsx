'use client';

import { useEffect, useState } from 'react';
import { useLazyGetEdxSSOTokenQuery } from '@/services/edx-sso';
import { getUserName } from '@/utils/helpers';
import { edxSsoLoginUrl, studioAuthoringUrl } from '@/utils/studio';

/**
 * Studio's own authoring page for a course (outline, units, xblocks), embedded.
 * The frame is entered through the edX SSO login view with a freshly minted
 * one-time code, so the author is signed into Studio without a detour.
 */
export function StudioFrame({ courseId }: { courseId: string }) {
  const [getSsoToken] = useLazyGetEdxSSOTokenQuery();
  const authoringUrl = studioAuthoringUrl(courseId);
  const [frameUrl, setFrameUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setFrameUrl(null);
    setFailed(false);
    getSsoToken({ username: getUserName() ?? '', redirect_url: authoringUrl })
      .unwrap()
      .then(({ sso_auth_token }) => {
        if (cancelled) return;
        if (sso_auth_token) setFrameUrl(edxSsoLoginUrl(sso_auth_token, authoringUrl));
        else setFailed(true);
      })
      .catch((error) => {
        console.error('Failed to start a Studio session:', error);
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [authoringUrl, getSsoToken]);

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-testid="studio-frame">
      {failed ? (
        <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-gray-600">
          We couldn&apos;t sign you into Studio here. Please reload the page to try again.
        </div>
      ) : frameUrl ? (
        <iframe
          src={frameUrl}
          title="Course outline in Studio"
          className="min-h-0 w-full flex-1 border-0"
          allow="clipboard-read; clipboard-write; fullscreen"
        />
      ) : (
        <div className="flex flex-1 items-center justify-center" data-testid="studio-frame-loading">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-amber-500 border-t-transparent" />
        </div>
      )}
    </div>
  );
}
