import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('@/lib/config', () => ({
  config: { urls: { studioUrl: () => 'https://studio.example.com' } },
}));
vi.mock('@/utils/helpers', () => ({ getUserName: vi.fn(() => 'jane') }));
const mockGetSsoToken = vi.fn();
vi.mock('@/services/edx-sso', () => ({
  useLazyGetEdxSSOTokenQuery: () => [mockGetSsoToken],
}));
vi.mock('@/utils/studio', () => ({
  edxSsoLoginUrl: (code: string, redirect: string) =>
    `https://lms.example.com/login?code=${code}&next=${redirect}`,
}));

import { getUserName } from '@/utils/helpers';
import { useStudioAssetUpload } from '../use-studio-asset-upload';

const COURSE_KEY = 'course-v1:org+CS101+2026';
const ASSET = { display_name: 'zem.jpg', url: '/asset-v1:org+CS101+2026+type@asset+block@zem.jpg' };
const json = (body: unknown, status = 200) =>
  ({ ok: status < 400, status, json: () => Promise.resolve(body) }) as Response;
const html = (status: number) =>
  ({ ok: false, status, json: () => Promise.reject(new Error('not json')) }) as Response;

describe('useStudioAssetUpload', () => {
  const fetchMock = vi.fn();
  const image = () => new File(['x'], 'zem.jpg', { type: 'image/jpeg' });
  const upload = () => renderHook(() => useStudioAssetUpload(COURSE_KEY)).result.current;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    mockGetSsoToken.mockReturnValue({ unwrap: () => Promise.resolve({ sso_auth_token: 'tok' }) });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.querySelectorAll('iframe').forEach((frame) => frame.remove());
  });

  it('posts the file to Studio with the session and CSRF token', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ csrfToken: 'csrf-1' }))
      .mockResolvedValueOnce(json({ asset: ASSET, msg: 'Upload completed' }));

    await expect(upload()(image())).resolves.toEqual(ASSET);

    expect(fetchMock).toHaveBeenNthCalledWith(1, 'https://studio.example.com/csrf/api/v1/token', {
      credentials: 'include',
    });
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe('https://studio.example.com/assets/course-v1%3Aorg%2BCS101%2B2026/');
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'include',
      headers: { Accept: 'application/json', 'X-CSRFToken': 'csrf-1' },
    });
    expect((init.body as FormData).get('file')).toBeInstanceOf(File);
    expect(mockGetSsoToken).not.toHaveBeenCalled();
  });

  it('sends no CSRF header when Studio hands out no token', async () => {
    fetchMock.mockResolvedValueOnce(json({})).mockResolvedValueOnce(json(ASSET));
    await upload()(image());
    expect(fetchMock.mock.calls[1][1].headers).toEqual({ Accept: 'application/json' });
  });

  it('rejects anything but JPEG and PNG before calling Studio', async () => {
    await expect(upload()(new File(['x'], 'a.gif', { type: 'image/gif' }))).rejects.toThrow(
      'Only JPEG and PNG images can be uploaded.',
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('signs into Studio through the SSO login and retries once without a session', async () => {
    fetchMock
      .mockResolvedValueOnce(json({ csrfToken: 'a' }))
      .mockResolvedValueOnce(html(500))
      .mockResolvedValueOnce(json({ csrfToken: 'b' }))
      .mockResolvedValueOnce(json(ASSET));
    vi.mocked(getUserName).mockReturnValueOnce(null);

    const pending = upload()(image());
    await vi.waitFor(() => expect(document.querySelector('iframe')).not.toBeNull());
    const frame = document.querySelector('iframe') as HTMLIFrameElement;
    expect(frame.src).toBe(
      'https://lms.example.com/login?code=tok&next=https://studio.example.com/home',
    );
    expect(frame.style.display).toBe('none');
    frame.dispatchEvent(new Event('load'));

    await expect(pending).resolves.toEqual(ASSET);
    expect(mockGetSsoToken).toHaveBeenCalledWith({
      username: '',
      redirect_url: 'https://studio.example.com/home',
    });
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('gives up on the frame after the timeout and still retries', async () => {
    vi.useFakeTimers();
    fetchMock
      .mockResolvedValueOnce(json({}))
      .mockResolvedValueOnce(json({ detail: 'no' }, 403))
      .mockResolvedValueOnce(json({}))
      .mockResolvedValueOnce(json(ASSET));
    const pending = upload()(image());
    await vi.waitFor(() => expect(document.querySelector('iframe')).not.toBeNull());
    await vi.advanceTimersByTimeAsync(15_000);
    await expect(pending).resolves.toEqual(ASSET);
    vi.useRealTimers();
  });

  it('fails when no SSO token comes back', async () => {
    fetchMock.mockResolvedValueOnce(json({})).mockResolvedValueOnce(html(500));
    mockGetSsoToken.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    await expect(upload()(image())).rejects.toThrow('Could not sign you into Studio.');
  });

  it('passes on network errors without trying to sign in', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(upload()(image())).rejects.toThrow('Failed to fetch');
    expect(mockGetSsoToken).not.toHaveBeenCalled();
  });
});
