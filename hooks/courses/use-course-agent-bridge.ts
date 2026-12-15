'use client';

import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { setMentorAgentReady } from '@/features/mentor';

/** The `<agent-ai>` element's host-facing surface the course pages rely on. */
export type CourseAgentElement = HTMLElement & { sendHostInfoToIframe?: () => void };

/** The mentor iframe inside the element's shadow root, once rendered. */
export const getCourseAgentIframe = (element: CourseAgentElement | null) =>
  (element?.shadowRoot?.querySelector('iframe') as HTMLIFrameElement | null) ?? null;

/**
 * Host-side wiring every course-page `<agent-ai>` needs, whichever mentor it
 * embeds: reports the agent ready to the store (the layout's autoplay and
 * New-chat controls key on it) and forwards the layout's autoplay toggle into
 * the agent. Returns the ref for the element.
 */
export function useCourseAgentBridge(mentorInUse: string | null) {
  const mentorElementRef = useRef<CourseAgentElement | null>(null);
  const dispatch = useDispatch();

  // The agent SPA posts `{ ready: true }` to its parent once it can take
  // host messages; controls that drive it (e.g. autoplay) wait for that.
  useEffect(() => {
    if (!mentorInUse) return;
    const handleMessage = (event: MessageEvent) => {
      if (event.data?.ready !== true) return;
      const iframe = getCourseAgentIframe(mentorElementRef.current);
      if (!iframe || event.source !== iframe.contentWindow) return;
      console.log('[Agent Iframe loaded]: ', event?.data);
      dispatch(setMentorAgentReady(true));
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      dispatch(setMentorAgentReady(false));
    };
  }, [mentorInUse, dispatch]);

  useEffect(() => {
    const handleAutoplayChanged = (event: Event) => {
      const enabled = (event as CustomEvent<{ enabled?: boolean }>).detail?.enabled;
      if (typeof enabled !== 'boolean') return;
      getCourseAgentIframe(mentorElementRef.current)?.contentWindow?.postMessage(
        {
          type: enabled
            ? 'MENTOR:ENABLE_AUTOPLAY_LAST_AI_MESSAGE'
            : 'MENTOR:DISABLE_AUTOPLAY_LAST_AI_MESSAGE',
        },
        '*',
      );
    };
    window.addEventListener('mentor:autoplay-changed', handleAutoplayChanged);
    return () => window.removeEventListener('mentor:autoplay-changed', handleAutoplayChanged);
  }, []);

  return mentorElementRef;
}
