'use client';

import { useCallback } from 'react';
import { config } from '@/lib/config';
import { useLazyGetEdxSSOTokenQuery } from '@/services/edx-sso';
import { getUserName } from '@/utils/helpers';
import { edxSsoLoginUrl } from '@/utils/studio';

/** The fields of Studio's asset upload response the form reads. */
export interface StudioAsset {
  display_name: string;
  url: string;
  content_type?: string;
}

export const STUDIO_IMAGE_TYPES = ['image/jpeg', 'image/png'];
const SESSION_TIMEOUT_MS = 15_000;

class NotSignedInError extends Error {}

/**
 * One upload to Studio's Files & Uploads, the way Studio's own settings page
 * does it. The endpoint is a session view: it ignores the edX JWT and needs
 * Studio's session cookie plus a CSRF token, so it is called on the Studio
 * host with credentials rather than through the API gateway.
 */
async function postAsset(courseKey: string, file: File): Promise<StudioAsset> {
  const studio = config.urls.studioUrl();
  const csrf = await fetch(`${studio}/csrf/api/v1/token`, { credentials: 'include' });
  const { csrfToken } = (await csrf.json()) as { csrfToken?: string };

  const body = new FormData();
  body.append('file', file, file.name);
  const response = await fetch(`${studio}/assets/${encodeURIComponent(courseKey)}/`, {
    method: 'POST',
    body,
    credentials: 'include',
    headers: { Accept: 'application/json', ...(csrfToken && { 'X-CSRFToken': csrfToken }) },
  });
  const data = (await response.json().catch(() => null)) as
    | (StudioAsset & { asset?: StudioAsset })
    | null;
  // The upload answers `{ asset: {…} }`; accept the bare asset as well.
  const asset = data?.asset ?? data;
  if (response.ok && asset?.url) return asset;
  // Without a Studio session the view answers with an HTML error page.
  throw new NotSignedInError(`Studio rejected the upload (${response.status}).`);
}

/** Loads a page in a hidden frame and resolves once it has loaded (or timed out). */
function loadHidden(url: string) {
  return new Promise<void>((resolve) => {
    const frame = document.createElement('iframe');
    frame.style.display = 'none';
    frame.setAttribute('aria-hidden', 'true');
    const done = () => {
      clearTimeout(timer);
      frame.remove();
      resolve();
    };
    const timer = setTimeout(done, SESSION_TIMEOUT_MS);
    frame.addEventListener('load', done);
    frame.src = url;
    document.body.appendChild(frame);
  });
}

/**
 * Uploads course images to Studio. When the browser has no Studio session
 * yet, it signs into Studio through the edX SSO login (in a hidden frame) and
 * retries once.
 */
export function useStudioAssetUpload(courseKey: string) {
  const [getSsoToken] = useLazyGetEdxSSOTokenQuery();

  return useCallback(
    async (file: File): Promise<StudioAsset> => {
      if (!STUDIO_IMAGE_TYPES.includes(file.type)) {
        throw new Error('Only JPEG and PNG images can be uploaded.');
      }
      try {
        return await postAsset(courseKey, file);
      } catch (error) {
        if (!(error instanceof NotSignedInError)) throw error;
      }
      const studioHome = `${config.urls.studioUrl()}/home`;
      const { sso_auth_token } = await getSsoToken({
        username: getUserName() ?? '',
        redirect_url: studioHome,
      }).unwrap();
      if (!sso_auth_token) throw new Error('Could not sign you into Studio.');
      await loadHidden(edxSsoLoginUrl(sso_auth_token, studioHome));
      return postAsset(courseKey, file);
    },
    [courseKey, getSsoToken],
  );
}
