import { EdxIframeContext } from '@/hooks/courses/edx-iframe-context';
import { useContext, useEffect, useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import isEmpty from 'lodash/isEmpty';
import { useEdxIframe } from '@/hooks/courses/use-edx-iframe';
import { useDebouncedCallback } from 'use-debounce';
import useCourseNavigator from '@/hooks/courses/useCourseNavigator';
import { CourseOutlineContext } from '@/contexts/course-outline-context';
// @ts-ignore
import { useLazyGetExamInfoQuery } from '@iblai/iblai-js/data-layer';
import { LOCALSTORAGE_KEYS } from '@/constants/storage';
import {
  EDX_CONTENT_STATUS_GRACE_MS,
  EDX_IFRAME_ID,
  EDX_IFRAME_LOAD_FALLBACK_MS,
  EDX_UNIT_LOADED_GRACE_MS,
  getLoadedEdxUnitId,
  isEdxContentStatusMessage,
  isEdxUnitLoadedMessage,
  markEdxIframeLoaded,
  markEdxIframeUnloaded,
  markEdxUnitLoaded,
} from '@/hooks/courses/use-edx-iframe-loaded';
import { cn } from '@/lib/utils';
import { AppLoader } from '@/components/app-loader';

// Only mounted inside a timed/special-exam subsection (examInfo set); defer its chunk.
const TimedExam = dynamic(() => import('./timed-exam').then((m) => m.TimedExam), { ssr: false });

const SESSION_KEYS = [
  LOCALSTORAGE_KEYS.DM_TOKEN_KEY,
  LOCALSTORAGE_KEYS.DM_TOKEN_EXPIRY,
  // The embed's relay only passes an answer down when it carries an axd_token.
  LOCALSTORAGE_KEYS.AXD_TOKEN_KEY,
  LOCALSTORAGE_KEYS.TOKEN_EXPIRY,
  LOCALSTORAGE_KEYS.EDX_TOKEN_KEY,
  LOCALSTORAGE_KEYS.TENANTS,
  LOCALSTORAGE_KEYS.TENANT,
  LOCALSTORAGE_KEYS.CURRENT_TENANT,
  LOCALSTORAGE_KEYS.USER_DATA,
];

/** The signed-in session, or null when there is none worth handing over. */
const readSession = () => {
  const session: Record<string, string> = {};
  for (const key of SESSION_KEYS) {
    const value = localStorage.getItem(key);
    if (value) session[key] = value;
  }
  if (!session[LOCALSTORAGE_KEYS.DM_TOKEN_KEY] && !session[LOCALSTORAGE_KEYS.AXD_TOKEN_KEY]) {
    return null;
  }
  // Answering with a dead token would only have the mentor ask again; unanswered,
  // it prompts the learner to sign in.
  const expiry = Date.parse(session[LOCALSTORAGE_KEYS.DM_TOKEN_EXPIRY] ?? '');
  return expiry <= Date.now() ? null : session;
};

export const EdxIframe = () => {
  const {
    courseOutline,
    activeTab,
    courseID,
    setCurrentlyInExamSubsection,
    setExamInfo,
    examInfo,
    iframeUrl,
    setIframeUrl,
    refresher,
    agentMode,
    agentFullscreen,
    disableUnitAutoCompletion,
  } = useContext(EdxIframeContext);
  const isAssessmentMode = agentMode === 'assessment';
  const isAssessmentFullscreen = isAssessmentMode && agentFullscreen;
  const { currentUnitID, refetchCourseOutline } = useContext(CourseOutlineContext);

  const searchParams = useSearchParams();
  const [fetchingIframeData, setFetchingIframeData] = useState(true);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [contentStatus, setContentStatus] = useState<'pending' | 'loading' | 'ready'>('pending');
  const { getIframeURL, getUnitToIframe, findSequentialParent } = useEdxIframe();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // The unit this iframe was mounted for, so the element's load event can stand
  // in for a `unit.loaded` frame the edX page never sends.
  const loadingUnitIdRef = useRef<string | null>(null);
  const unitLoadedGraceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelUnitLoadedGrace = useCallback(() => {
    if (unitLoadedGraceRef.current) clearTimeout(unitLoadedGraceRef.current);
    unitLoadedGraceRef.current = null;
  }, []);
  const { navigator } = useCourseNavigator(courseOutline, currentUnitID || courseID);

  const [getExamInfo] = useLazyGetExamInfoQuery();

  const handleLoadCourse = useDebouncedCallback(() => {
    if (!isEmpty(courseOutline)) {
      setExamInfo(null);
      setCurrentlyInExamSubsection(false);
      setFetchingIframeData(true);
      setIframeLoaded(false);
      setContentStatus('pending');
      // The iframe is torn down here, not when the URL lands after the SSO
      // round-trip, so nothing reads a stale loaded state in between.
      cancelUnitLoadedGrace();
      markEdxIframeUnloaded();
      if (activeTab === 'course' || activeTab === 'agent') {
        loadingUnitIdRef.current = getUnitToIframe(courseOutline)?.id ?? null;
        getIframeURL(courseID, courseOutline, async (url) => {
          try {
            const courseOutlineData = Array.isArray(courseOutline?.children)
              ? courseOutline.children[
                  navigator?.thirdLevelChildren[navigator?.currentIndex]?.chapterIndex
                ]
              : courseOutline;
            const sequentialParentID = findSequentialParent(
              courseOutlineData,
              currentUnitID || courseID,
            );
            const sequentialParent = courseOutlineData?.children?.find(
              (block) => block.id === sequentialParentID,
            );
            setCurrentlyInExamSubsection(sequentialParent?.special_exam_info || false);
            if (sequentialParent?.special_exam_info) {
              const _examInfo = await getExamInfo(
                {
                  course_id: courseID,
                  content_id: sequentialParent.id,
                  is_learning_mfe: true,
                },
                false,
              );
              setExamInfo(_examInfo?.data || null);
            }
          } catch (error) {
            console.error('Failed to fetch exam info for subsection:', error);
            setCurrentlyInExamSubsection(false);
          }
          //setIsExamSubsection(url.includes('exam'));
          setIframeUrl(url);
          setFetchingIframeData(false);
        });
      } else {
        loadingUnitIdRef.current = null;
        getIframeURL(courseID, activeTab, (url) => {
          setIframeUrl(url);
          setFetchingIframeData(false);
        });
      }
    }
  }, 300);

  // The MFE only honours the auto-completion config once it has loaded, so the
  // send is gated on the load event and re-runs whenever the flag or the loaded
  // document changes (settings can flip without a reload).
  useEffect(() => {
    setIframeLoaded(false);
  }, [iframeUrl]);

  useEffect(
    () => () => {
      cancelUnitLoadedGrace();
      markEdxIframeUnloaded();
    },
    [cancelUnitLoadedGrace],
  );

  // The agent decides when a unit is complete (see `useUnitAutoCompletion`,
  // which resolves this flag), so tell the edX MFE to stop auto-completing
  // units on view.
  const sendUnitAutoCompletionConfig = useCallback(() => {
    if (!disableUnitAutoCompletion) return;
    if (!iframeLoaded || !iframeRef.current || !iframeUrl) return;
    //TODO comment out console
    console.log(
      'sendUnitAutoCompletionConfig: ',
      disableUnitAutoCompletion,
      activeTab,
      iframeLoaded,
      iframeUrl,
    );
    try {
      const iframeOrigin = new URL(iframeUrl).origin;
      iframeRef.current.contentWindow?.postMessage(
        { type: 'unit.completion.config', disable_unit_auto_completion: true },
        iframeOrigin,
      );
    } catch (error) {
      console.error('[Unit Completion PostMessage] Failed to send config:', {
        error: error instanceof Error ? error.message : String(error),
        iframeUrl,
      });
    }
  }, [disableUnitAutoCompletion, iframeLoaded, iframeUrl]);

  useEffect(() => {
    sendUnitAutoCompletionConfig();
  }, [sendUnitAutoCompletionConfig]);

  // Store iframeUrl in a ref so we can access it in the message handler
  const iframeUrlRef = useRef(iframeUrl);
  useEffect(() => {
    iframeUrlRef.current = iframeUrl;
  }, [iframeUrl]);

  // Store activeTab in a ref so we can access it in the message handler
  const activeTabRef = useRef(activeTab);
  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  // Listen for ready message from MFE - set up once and always active
  // Accept messages from any origin, then validate inside the handler
  // This listener is stable and doesn't depend on changing values
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // Type guard for message data
      if (!event.data || typeof event.data !== 'object') {
        return;
      }

      if (isEdxContentStatusMessage(event.data)) {
        if (event.source !== iframeRef.current?.contentWindow) return;
        const { status } = event.data;
        // Once revealed, a link followed inside the iframe must not bring the
        // loader back over the page.
        setContentStatus((current) => (current === 'ready' ? current : status));
        return;
      }

      if (isEdxUnitLoadedMessage(event.data)) {
        // Only the course iframe's own window may announce its unit.
        if (event.source !== iframeRef.current?.contentWindow) return;
        cancelUnitLoadedGrace();
        markEdxUnitLoaded(event.data.usageId);
        return;
      }

      // A mentor embedded in the unit lost its session; its `<agent-ai>` relays
      // the request here. The answer carries tokens, so it goes only to the course
      // iframe's own window, and only while that still shows the edX origin.
      if (event.data.authExpired) {
        const iframeWindow = iframeRef.current?.contentWindow;
        if (!iframeWindow || event.source !== iframeWindow || !iframeUrlRef.current) return;
        const edxOrigin = new URL(iframeUrlRef.current, window.location.href).origin;
        if (event.origin !== edxOrigin) return;
        const session = readSession();
        if (session) iframeWindow.postMessage(session, edxOrigin);
        return;
      }

      // Check if this is a ready message from the MFE
      if (event.data?.type === 'auth.jwt.ready') {
        const currentIframeUrl = iframeUrlRef.current;
        const currentActiveTab = activeTabRef.current;

        if (currentIframeUrl) {
          try {
            const iframeOrigin = new URL(currentIframeUrl).origin;
            if (event.origin !== iframeOrigin) {
              console.error('[JWT PostMessage] Origin mismatch - rejecting message', {
                expected: iframeOrigin,
                received: event.origin,
              });
              return;
            }
          } catch (error) {
            console.error('[JWT PostMessage] Failed to validate origin:', {
              error: error instanceof Error ? error.message : String(error),
              iframeUrl: currentIframeUrl,
            });
            return;
          }
        }

        // Send JWT token now that MFE is ready - inline to avoid dependency
        const isMFETab =
          currentActiveTab === 'progress' ||
          currentActiveTab === 'gradebook' ||
          currentActiveTab === 'dates' ||
          currentActiveTab === 'forum';
        if (!isMFETab || !iframeRef.current || !currentIframeUrl) return;

        try {
          const jwtToken = localStorage.getItem(LOCALSTORAGE_KEYS.EDX_TOKEN_KEY);
          if (!jwtToken) return;

          const iframeOrigin = new URL(currentIframeUrl).origin;
          const message = { type: 'auth.jwt.token', edx_jwt_token: jwtToken };
          iframeRef.current.contentWindow?.postMessage(message, iframeOrigin);
        } catch (error) {
          console.error('[JWT PostMessage] Failed to send token in response to ready message:', {
            error: error instanceof Error ? error.message : String(error),
            iframeUrl: currentIframeUrl,
          });
        }
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [cancelUnitLoadedGrace]); // Stable deps - listener never recreated, reads from refs

  useEffect(() => {
    handleLoadCourse();
  }, [courseOutline?.id, searchParams, courseID, activeTab, refresher]);

  // The mentor's unit notifications wait on the edX page's own `unit.loaded`
  // frame, posted right after its load event. Deployments without that script
  // never send one, so the element's load event stands in after a short grace,
  // tagged with the unit this iframe was mounted for.
  const scheduleUnitLoadedFallback = () => {
    const unitId = loadingUnitIdRef.current;
    if (!unitId || getLoadedEdxUnitId() === unitId) return;
    cancelUnitLoadedGrace();
    unitLoadedGraceRef.current = setTimeout(() => {
      unitLoadedGraceRef.current = null;
      if (getLoadedEdxUnitId() !== unitId) markEdxUnitLoaded(unitId);
    }, EDX_UNIT_LOADED_GRACE_MS);
  };

  const showIframe =
    !fetchingIframeData && (!examInfo || (examInfo?.exam && !isEmpty(examInfo?.exam?.attempt)));
  const awaitingContent = showIframe && contentStatus !== 'ready';

  // The page normally says when it is ready. This reveals it anyway when it
  // never does: soon after load if it has not announced its stylesheet at all,
  // and after the long fallback if a request hangs.
  useEffect(() => {
    if (!awaitingContent) return;
    const revealAfterMs =
      iframeLoaded && contentStatus === 'pending'
        ? EDX_CONTENT_STATUS_GRACE_MS
        : EDX_IFRAME_LOAD_FALLBACK_MS;
    const timer = setTimeout(() => setContentStatus('ready'), revealAfterMs);
    return () => clearTimeout(timer);
  }, [awaitingContent, iframeLoaded, contentStatus]);

  return (
    <div className="relative flex min-h-0 w-full flex-1 flex-col">
      {!fetchingIframeData && (
        // Flex column filling whatever the layout hands it, so the iframe ends
        // exactly at the footer instead of guessing the header height.
        <div
          className={cn(
            'flex min-h-0 w-full flex-1 flex-col',
            // Horizontal padding mirrors the course header so the iframe lines
            // up with the tab track and the Manage button.
            isAssessmentMode ? 'p-0' : 'px-3 py-4 md:px-4',
            isAssessmentFullscreen && 'h-full',
            `active-tab-${activeTab} course-edx-iframe-container`,
          )}
        >
          {examInfo && <TimedExam />}
          {showIframe && (
            <iframe
              ref={iframeRef}
              src={iframeUrl}
              onLoad={() => {
                setFetchingIframeData(false);
                setIframeLoaded(true);
                refetchCourseOutline(false);
                // The agent tab keeps this iframe hidden and defers the mentor's
                // mount until the iframe has actually loaded.
                markEdxIframeLoaded();
                scheduleUnitLoadedFallback();
              }}
              id={EDX_IFRAME_ID}
              title="Forum InnerWare"
              sandbox="allow-modals allow-same-origin allow-scripts allow-popups allow-forms allow-popups-to-escape-sandbox allow-downloads"
              frameBorder={0}
              className={isAssessmentFullscreen ? 'h-full w-full' : 'min-h-0 w-full flex-1'}
              style={isAssessmentFullscreen ? { width: '100%', height: '100%' } : { width: '100%' }}
              allowFullScreen={true}
              allow="microphone *; camera *; midi *; geolocation *; encrypted-media *"
            />
          )}
        </div>
      )}
      {/* Covers the iframe instead of hiding it, so the page lays out at its real size. */}
      {(fetchingIframeData || awaitingContent) && (
        <div className="absolute inset-0 z-10 bg-white">
          <AppLoader className="h-full" />
        </div>
      )}
    </div>
  );
};
