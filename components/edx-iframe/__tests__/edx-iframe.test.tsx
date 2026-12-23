import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, waitFor, act, fireEvent } from '@testing-library/react';
import { EdxIframe } from '../edx-iframe';
import { EdxIframeContext } from '@/hooks/courses/edx-iframe-context';
import { CourseOutlineContext } from '@/contexts/course-outline-context';
import { LOCALSTORAGE_KEYS } from '@/constants/storage';
import {
  EDX_CONTENT_STATUS_GRACE_MS,
  EDX_IFRAME_LOAD_FALLBACK_MS,
  EDX_UNIT_LOADED_EVENT,
  EDX_UNIT_LOADED_GRACE_MS,
  getLoadedEdxUnitId,
  markEdxIframeUnloaded,
  markEdxUnitLoaded,
} from '@/hooks/courses/use-edx-iframe-loaded';
import '@testing-library/jest-dom';

// Mock dependencies
// Stable across renders, as Next's hook is between navigations: a fresh
// instance per render would re-run the course loader on every state update.
const { mockSearchParams } = vi.hoisted(() => ({ mockSearchParams: new URLSearchParams() }));

vi.mock('next/navigation', () => ({
  useParams: () => ({ tenant: 'test-tenant' }),
  useSearchParams: () => mockSearchParams,
}));

const { mockGetIframeURL, mockGetUnitToIframe, mockFindSequentialParent } = vi.hoisted(() => ({
  mockGetIframeURL: vi.fn(
    (_courseId: string, _courseInfo: unknown, callback: (url: string) => void) => {
      callback('https://apps.learn.example.com/discussions/course-v1:test+course/posts');
    },
  ),
  mockGetUnitToIframe: vi.fn(() => ({ id: 'unit-1', display_name: 'Unit 1' })),
  mockFindSequentialParent: vi.fn(() => null),
}));

vi.mock('@/hooks/courses/use-edx-iframe', () => ({
  useEdxIframe: () => ({
    getIframeURL: mockGetIframeURL,
    getUnitToIframe: mockGetUnitToIframe,
    findSequentialParent: mockFindSequentialParent,
  }),
}));

vi.mock('@/hooks/courses/useCourseNavigator', () => ({
  default: () => ({
    navigator: {
      moveToPrevious: vi.fn(() => null),
      moveToNext: vi.fn(() => null),
      isPreviousHidden: vi.fn(() => true),
      isNextHidden: vi.fn(() => true),
      thirdLevelChildren: [],
      currentIndex: 0,
    },
  }),
}));

vi.mock('@iblai/iblai-js/data-layer', () => ({
  useLazyGetExamInfoQuery: () => [vi.fn()],
}));

vi.mock('use-debounce', () => ({
  useDebouncedCallback: (fn: any) => fn,
}));

vi.mock('../timed-exam', () => ({
  TimedExam: () => <div data-testid="timed-exam">Timed Exam</div>,
}));

vi.mock('@iblai/iblai-js/web-containers', () => ({
  WorkspaceLoader: ({ className }: { className?: string }) => (
    <div data-testid="workspace-loader" className={className} />
  ),
}));

describe('EdxIframe - JWT PostMessage', () => {
  const mockSetIframeUrl = vi.fn();
  const mockSetCurrentlyInExamSubsection = vi.fn();
  const mockSetExamInfo = vi.fn();
  const mockSelectLesson = vi.fn();
  const mockRefetchCourseOutline = vi.fn();

  const defaultContextValue = {
    iframeUrl: 'https://apps.learn.example.com/discussions/course-v1:test+course/posts',
    setIframeUrl: mockSetIframeUrl,
    courseOutline: {
      id: 'root',
      block_id: 'root-block',
      type: 'course',
      display_name: 'Test Course',
      children: [
        {
          id: 'test',
          block_id: 'test-block',
          type: 'chapter',
          display_name: 'Test Chapter',
          children: [],
        },
      ],
    }, // Non-empty to trigger course load
    activeTab: 'forum',
    courseID: 'course-v1:test+course',
    currentlyInExamSubsection: false,
    setCurrentlyInExamSubsection: mockSetCurrentlyInExamSubsection,
    examInfo: null,
    setExamInfo: mockSetExamInfo,
    refresher: null,
    setRefresher: vi.fn(),
    agentMode: 'learning' as const,
    setAgentMode: vi.fn(),
    agentFullscreen: false,
    setAgentFullscreen: vi.fn(),
    disableUnitAutoCompletion: false,
    assessmentMentor: null,
  };

  const defaultCourseOutlineValue = {
    courseOutline: {} as any,
    courseOutlineLoading: false,
    expandedModule: '',
    expandedLessons: [],
    selectLesson: mockSelectLesson,
    toggleModule: vi.fn(),
    toggleLesson: vi.fn(),
    currentChapter: '',
    currentLesson: '',
    course: null,
    courseOutlineDrawerOpen: false,
    setCourseOutlineDrawerOpen: vi.fn(),
    currentUnitID: null,
    refetchCourseOutline: mockRefetchCourseOutline,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const renderEdxIframe = (
    contextValue = defaultContextValue,
    courseOutlineValue = defaultCourseOutlineValue,
  ) => {
    return render(
      <EdxIframeContext.Provider value={contextValue}>
        <CourseOutlineContext.Provider value={courseOutlineValue}>
          <EdxIframe />
        </CourseOutlineContext.Provider>
      </EdxIframeContext.Provider>,
    );
  };

  it('renders loading state initially', () => {
    const { container } = renderEdxIframe();

    // Component should render something (either loading or iframe)
    expect(container.firstChild).toBeTruthy();
  });

  it('renders iframe after loading completes', async () => {
    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      },
      { timeout: 1000 },
    );
  });

  it('sets iframe src from context', async () => {
    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
        expect(iframe?.getAttribute('src')).toBe(defaultContextValue.iframeUrl);
      },
      { timeout: 1000 },
    );
  });

  it('responds to JWT ready message from iframe', async () => {
    const testToken = 'test-jwt-token-12345';
    localStorage.setItem(LOCALSTORAGE_KEYS.EDX_TOKEN_KEY, testToken);

    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    const iframe = container.querySelector('iframe');
    const mockPostMessage = vi.fn();

    // Mock contentWindow
    Object.defineProperty(iframe, 'contentWindow', {
      value: { postMessage: mockPostMessage },
      writable: true,
      configurable: true,
    });

    // Simulate the MFE sending a ready message
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'auth.jwt.ready' },
          origin: 'https://apps.learn.example.com',
        }),
      );
    });

    await waitFor(() => {
      expect(mockPostMessage).toHaveBeenCalledWith(
        {
          type: 'auth.jwt.token',
          edx_jwt_token: testToken,
        },
        'https://apps.learn.example.com',
      );
    });
  });

  it('sends the JWT token to the gradebook MFE on the gradebook tab', async () => {
    const testToken = 'test-jwt-token-12345';
    localStorage.setItem(LOCALSTORAGE_KEYS.EDX_TOKEN_KEY, testToken);

    const { container } = renderEdxIframe({
      ...defaultContextValue,
      activeTab: 'gradebook',
      iframeUrl: 'https://apps.learn.example.com/gradebook/course-v1:test+course',
    });

    await waitFor(() => {
      expect(container.querySelector('iframe')).toBeInTheDocument();
    });

    const iframe = container.querySelector('iframe');
    const mockPostMessage = vi.fn();
    Object.defineProperty(iframe, 'contentWindow', {
      value: { postMessage: mockPostMessage },
      writable: true,
      configurable: true,
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'auth.jwt.ready' },
          origin: 'https://apps.learn.example.com',
        }),
      );
    });

    await waitFor(() => {
      expect(mockPostMessage).toHaveBeenCalledWith(
        { type: 'auth.jwt.token', edx_jwt_token: testToken },
        'https://apps.learn.example.com',
      );
    });
  });

  it('does not send JWT token if not in localStorage', async () => {
    // Don't set any token in localStorage
    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    const iframe = container.querySelector('iframe');
    const mockPostMessage = vi.fn();

    Object.defineProperty(iframe, 'contentWindow', {
      value: { postMessage: mockPostMessage },
      writable: true,
      configurable: true,
    });

    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'auth.jwt.ready' },
          origin: 'https://apps.learn.example.com',
        }),
      );
    });

    // Should not have been called since no token
    expect(mockPostMessage).not.toHaveBeenCalled();
  });

  it('calls refetchCourseOutline when iframe loads', async () => {
    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    const iframe = container.querySelector('iframe');
    expect(iframe).toBeTruthy();

    await act(async () => {
      fireEvent.load(iframe!);
    });

    expect(mockRefetchCourseOutline).toHaveBeenCalledWith(false);
  });

  it('dispatches edx-iframe:loaded on window when the iframe loads', async () => {
    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    const loadedListener = vi.fn();
    window.addEventListener('edx-iframe:loaded', loadedListener);
    try {
      await act(async () => {
        fireEvent.load(container.querySelector('iframe')!);
      });
      expect(loadedListener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('edx-iframe:loaded', loadedListener);
    }
  });

  it('rejects messages from wrong origin', async () => {
    const testToken = 'test-jwt-token-12345';
    localStorage.setItem(LOCALSTORAGE_KEYS.EDX_TOKEN_KEY, testToken);
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { container } = renderEdxIframe();

    await waitFor(
      () => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      },
      { timeout: 1000 },
    );

    const iframe = container.querySelector('iframe');
    const mockPostMessage = vi.fn();

    Object.defineProperty(iframe, 'contentWindow', {
      value: { postMessage: mockPostMessage },
      writable: true,
      configurable: true,
    });

    // Simulate message from wrong origin
    await act(async () => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { type: 'auth.jwt.ready' },
          origin: 'https://malicious-site.com',
        }),
      );
    });

    // Should not have been called due to origin mismatch
    expect(mockPostMessage).not.toHaveBeenCalled();
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      expect.stringContaining('Origin mismatch'),
      expect.any(Object),
    );

    consoleErrorSpy.mockRestore();
  });

  describe('active tab routing to getIframeURL', () => {
    it("passes the courseOutline object when activeTab is 'course'", async () => {
      renderEdxIframe({ ...defaultContextValue, activeTab: 'course' });

      await waitFor(() => {
        expect(mockGetIframeURL).toHaveBeenCalled();
      });

      const [courseIdArg, courseInfoArg] = mockGetIframeURL.mock.calls[0];
      expect(courseIdArg).toBe(defaultContextValue.courseID);
      expect(courseInfoArg).toBe(defaultContextValue.courseOutline);
    });

    it("passes the courseOutline object when activeTab is 'agent' (not the literal 'agent' string)", async () => {
      // Regression test: previously 'agent' was passed as xblockID, producing a
      // bogus /xblock/agent SSO redirect. The agent tab must route through the
      // same course-unit path as the course tab.
      renderEdxIframe({ ...defaultContextValue, activeTab: 'agent' });

      await waitFor(() => {
        expect(mockGetIframeURL).toHaveBeenCalled();
      });

      const [, courseInfoArg] = mockGetIframeURL.mock.calls[0];
      expect(courseInfoArg).toBe(defaultContextValue.courseOutline);
      expect(courseInfoArg).not.toBe('agent');
    });

    it.each(['forum', 'notes', 'progress', 'gradebook', 'dates', 'bookmarks'])(
      "passes the activeTab string when activeTab is '%s'",
      async (tab) => {
        renderEdxIframe({ ...defaultContextValue, activeTab: tab });

        await waitFor(() => {
          expect(mockGetIframeURL).toHaveBeenCalled();
        });

        const [, courseInfoArg] = mockGetIframeURL.mock.calls[0];
        expect(courseInfoArg).toBe(tab);
      },
    );
  });

  describe('agent mode styling', () => {
    it('applies the header-aligned padding and lets the iframe fill the wrapper in learning mode', async () => {
      const { container } = renderEdxIframe({ ...defaultContextValue, agentMode: 'learning' });

      await waitFor(() => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      });

      // The wrapper is a flex column filling the layout's content area, so
      // the iframe's height follows the layout instead of viewport math.
      const wrapper = container.querySelector('.course-edx-iframe-container') as HTMLElement;
      expect(wrapper.className).toContain('px-3');
      expect(wrapper.className).toContain('md:px-4');
      expect(wrapper.className).not.toContain('p-0');
      expect(wrapper.className).toContain('flex-col');
      expect(wrapper.className).toContain('flex-1');

      const iframe = container.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe.style.height).toBe('');
      expect(iframe.className).toContain('flex-1');
      expect(iframe.className).not.toMatch(/calc\(100vh/);
    });

    it('drops mobile padding but keeps the iframe filling the wrapper in assessment mode', async () => {
      const { container } = renderEdxIframe({
        ...defaultContextValue,
        agentMode: 'assessment',
      } as any);

      await waitFor(() => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      });

      const wrapper = container.querySelector('.course-edx-iframe-container') as HTMLElement;
      expect(wrapper.className).toContain('p-0');
      expect(wrapper.className).not.toContain('py-4');

      const iframe = container.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe.style.height).toBe('');
      expect(iframe.className).toContain('flex-1');
      expect(iframe.className).not.toMatch(/calc\(100vh/);
    });

    it('stretches the wrapper and iframe to full height in assessment fullscreen mode', async () => {
      const { container } = renderEdxIframe({
        ...defaultContextValue,
        agentMode: 'assessment',
        agentFullscreen: true,
      } as any);

      await waitFor(() => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      });

      // Wrapper gets h-full so the iframe can fill the freed vertical space.
      const wrapper = container.querySelector('.course-edx-iframe-container') as HTMLElement;
      expect(wrapper.className).toContain('p-0');
      expect(wrapper.className).toContain('h-full');

      const iframe = container.querySelector('iframe') as HTMLIFrameElement;
      // Fullscreen wins over the responsive assessment heights: h-full + 100% inline.
      expect(iframe.className).toContain('h-full');
      expect(iframe.className).toContain('w-full');
      expect(iframe.className).not.toContain('flex-1');
      expect(iframe.style.height).toBe('100%');
      expect(iframe.style.width).toBe('100%');
    });

    it('does not apply fullscreen sizing when agentFullscreen is set but mode is learning', async () => {
      // Fullscreen only takes effect in assessment mode; a stray flag in learning
      // mode must not collapse the iframe to h-full.
      const { container } = renderEdxIframe({
        ...defaultContextValue,
        agentMode: 'learning',
        agentFullscreen: true,
      } as any);

      await waitFor(() => {
        const iframe = container.querySelector('iframe');
        expect(iframe).toBeInTheDocument();
      });

      const wrapper = container.querySelector('.course-edx-iframe-container') as HTMLElement;
      expect(wrapper.className).toContain('py-4');
      expect(wrapper.className).not.toContain('h-full');

      const iframe = container.querySelector('iframe') as HTMLIFrameElement;
      expect(iframe.className).toContain('flex-1');
      expect(iframe.className).not.toContain('h-full');
      expect(iframe.style.height).toBe('');
    });
  });
  describe('unit auto-completion postMessage', () => {
    const mountAgentIframe = async (contextOverrides: Record<string, unknown>) => {
      const { container } = renderEdxIframe({
        ...defaultContextValue,
        activeTab: 'agent',
        ...contextOverrides,
      } as any);

      await waitFor(() => {
        expect(container.querySelector('iframe')).toBeInTheDocument();
      });

      const iframe = container.querySelector('iframe') as HTMLIFrameElement;
      const mockPostMessage = vi.fn();
      Object.defineProperty(iframe, 'contentWindow', {
        value: { postMessage: mockPostMessage },
        writable: true,
        configurable: true,
      });

      return { container, iframe, mockPostMessage };
    };

    it('tells the MFE to disable unit auto-completion once the agent-tab iframe loads', async () => {
      const { iframe, mockPostMessage } = await mountAgentIframe({
        disableUnitAutoCompletion: true,
      });

      // Nothing is sent before the MFE document is ready.
      expect(mockPostMessage).not.toHaveBeenCalled();

      await act(async () => {
        fireEvent.load(iframe);
      });

      expect(mockPostMessage).toHaveBeenCalledWith(
        { type: 'unit.completion.config', disable_unit_auto_completion: true },
        'https://apps.learn.example.com',
      );
    });

    it('does not send the config when agent-based completion is off', async () => {
      const { iframe, mockPostMessage } = await mountAgentIframe({
        disableUnitAutoCompletion: false,
      });

      await act(async () => {
        fireEvent.load(iframe);
      });

      expect(mockPostMessage).not.toHaveBeenCalled();
    });

    it('sends the config when the flag flips on after the iframe has loaded', async () => {
      // Tenant/course settings can change live — no reload should be required.
      const { container, rerender } = renderEdxIframe({
        ...defaultContextValue,
        activeTab: 'agent',
        disableUnitAutoCompletion: false,
      } as any);

      await waitFor(() => {
        expect(container.querySelector('iframe')).toBeInTheDocument();
      });

      const iframe = container.querySelector('iframe') as HTMLIFrameElement;
      const mockPostMessage = vi.fn();
      Object.defineProperty(iframe, 'contentWindow', {
        value: { postMessage: mockPostMessage },
        writable: true,
        configurable: true,
      });

      await act(async () => {
        fireEvent.load(iframe);
      });
      expect(mockPostMessage).not.toHaveBeenCalled();

      rerender(
        <EdxIframeContext.Provider
          value={
            {
              ...defaultContextValue,
              activeTab: 'agent',
              disableUnitAutoCompletion: true,
            } as any
          }
        >
          <CourseOutlineContext.Provider value={defaultCourseOutlineValue}>
            <EdxIframe />
          </CourseOutlineContext.Provider>
        </EdxIframeContext.Provider>,
      );

      await waitFor(() => {
        expect(mockPostMessage).toHaveBeenCalledWith(
          { type: 'unit.completion.config', disable_unit_auto_completion: true },
          'https://apps.learn.example.com',
        );
      });
    });
  });

  describe('error reporting', () => {
    let errorSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(() => {
      errorSpy.mockRestore();
    });

    // Previously logged as JSON.stringify(error), which reaches Sentry as "{}".
    it('reports a failed exam-info lookup with the error object', async () => {
      mockFindSequentialParent.mockImplementation(() => {
        throw new Error('outline walk failed');
      });

      // The exam-info lookup only runs on the course/agent tabs.
      renderEdxIframe({ ...defaultContextValue, activeTab: 'course' });

      await waitFor(() => {
        expect(errorSpy).toHaveBeenCalledWith(
          'Failed to fetch exam info for subsection:',
          expect.any(Error),
        );
      });
      // The iframe still loads; only the exam banner is dropped.
      expect(mockSetCurrentlyInExamSubsection).toHaveBeenCalledWith(false);
    });
  });

  describe('unit.loaded from the edX page', () => {
    const unitLoadedFrame = (source: MessageEventSource | null) =>
      new MessageEvent('message', {
        data: { type: 'unit.loaded', usageId: 'unit-1', courseId: 'course-v1:test+course' },
        origin: 'https://learn.example.com',
        source,
      });

    const renderMountedIframe = async (activeTab = 'agent') => {
      const { container } = renderEdxIframe({ ...defaultContextValue, activeTab });
      await waitFor(() => {
        expect(container.querySelector('iframe')).toBeInTheDocument();
      });
      return container.querySelector('iframe')!;
    };

    const listenForUnitLoaded = () => {
      const listener = vi.fn();
      window.addEventListener(EDX_UNIT_LOADED_EVENT, listener);
      return {
        listener,
        usageIds: () => listener.mock.calls.map(([e]) => (e as CustomEvent).detail.usageId),
        stop: () => window.removeEventListener(EDX_UNIT_LOADED_EVENT, listener),
      };
    };

    afterEach(() => {
      markEdxIframeUnloaded();
      vi.useRealTimers();
    });

    it('forgets any previously loaded unit as soon as it starts loading the course', async () => {
      markEdxUnitLoaded('stale-unit');

      await renderMountedIframe();

      expect(getLoadedEdxUnitId()).toBeNull();
    });

    it("marks the unit loaded from the page's own frame", async () => {
      const iframe = await renderMountedIframe();
      const unitLoaded = listenForUnitLoaded();
      try {
        await act(async () => {
          window.dispatchEvent(unitLoadedFrame(iframe.contentWindow));
        });

        expect(unitLoaded.usageIds()).toEqual(['unit-1']);
        expect(getLoadedEdxUnitId()).toBe('unit-1');
      } finally {
        unitLoaded.stop();
      }
    });

    it('ignores a frame that did not come from the course iframe', async () => {
      await renderMountedIframe();
      const unitLoaded = listenForUnitLoaded();
      try {
        await act(async () => {
          window.dispatchEvent(unitLoadedFrame(window));
        });

        expect(unitLoaded.listener).not.toHaveBeenCalled();
        expect(getLoadedEdxUnitId()).toBeNull();
      } finally {
        unitLoaded.stop();
      }
    });

    it('lets the element load stand in for the frame once the grace period passes', async () => {
      const iframe = await renderMountedIframe();
      vi.useFakeTimers();
      const unitLoaded = listenForUnitLoaded();
      try {
        await act(async () => {
          fireEvent.load(iframe);
        });
        expect(unitLoaded.listener).not.toHaveBeenCalled();

        await act(async () => {
          vi.advanceTimersByTime(EDX_UNIT_LOADED_GRACE_MS);
        });

        // Tagged with the unit the iframe was mounted for.
        expect(unitLoaded.usageIds()).toEqual(['unit-1']);
      } finally {
        unitLoaded.stop();
      }
    });

    it('does not double up when the frame lands inside the grace period', async () => {
      const iframe = await renderMountedIframe();
      vi.useFakeTimers();
      const unitLoaded = listenForUnitLoaded();
      try {
        await act(async () => {
          fireEvent.load(iframe);
        });
        await act(async () => {
          window.dispatchEvent(unitLoadedFrame(iframe.contentWindow));
        });
        await act(async () => {
          vi.advanceTimersByTime(EDX_UNIT_LOADED_GRACE_MS);
        });

        expect(unitLoaded.usageIds()).toEqual(['unit-1']);
      } finally {
        unitLoaded.stop();
      }
    });

    it('never stands in for a unit on tabs that do not render one', async () => {
      const iframe = await renderMountedIframe('progress');
      vi.useFakeTimers();
      const unitLoaded = listenForUnitLoaded();
      try {
        await act(async () => {
          fireEvent.load(iframe);
        });
        await act(async () => {
          vi.advanceTimersByTime(EDX_UNIT_LOADED_GRACE_MS);
        });

        expect(unitLoaded.listener).not.toHaveBeenCalled();
      } finally {
        unitLoaded.stop();
      }
    });
  });

  describe('workspace loader over the course iframe', () => {
    const postStatus = async (status: unknown, source: MessageEventSource | null) => {
      await act(async () => {
        window.dispatchEvent(
          new MessageEvent('message', { data: { type: 'content.status', status }, source }),
        );
      });
    };
    const advance = async (ms: number) => {
      await act(async () => {
        vi.advanceTimersByTime(ms);
      });
    };
    const renderCourseTab = (contextOverrides: Record<string, unknown> = {}) => {
      const view = renderEdxIframe({
        ...defaultContextValue,
        activeTab: 'course',
        ...contextOverrides,
      } as any);
      const iframe = view.container.querySelector('iframe') as HTMLIFrameElement;
      return { ...view, iframe };
    };

    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('shows the loader while the iframe URL is still being fetched', () => {
      mockGetIframeURL.mockImplementationOnce(() => {});
      const { iframe, getByTestId } = renderCourseTab();

      expect(iframe).toBeNull();
      expect(getByTestId('workspace-loader')).toHaveClass('h-full');
    });

    it('stays past the iframe load event until the page reports ready', async () => {
      const { iframe, getByTestId, queryByTestId } = renderCourseTab();
      await postStatus('loading', iframe.contentWindow);
      await act(async () => {
        fireEvent.load(iframe);
      });
      await advance(EDX_CONTENT_STATUS_GRACE_MS * 5);
      expect(getByTestId('workspace-loader')).toBeInTheDocument();

      await postStatus('ready', iframe.contentWindow);
      expect(queryByTestId('workspace-loader')).toBeNull();
    });

    it('ignores frames from other windows and with unknown statuses', async () => {
      const { iframe, getByTestId } = renderCourseTab();
      await postStatus('ready', window);
      await postStatus('done', iframe.contentWindow);

      expect(getByTestId('workspace-loader')).toBeInTheDocument();
    });

    it('reveals a page that never reports a status shortly after it loads', async () => {
      const { iframe, getByTestId, queryByTestId } = renderCourseTab();
      await act(async () => {
        fireEvent.load(iframe);
      });
      await advance(EDX_CONTENT_STATUS_GRACE_MS - 1);
      expect(getByTestId('workspace-loader')).toBeInTheDocument();

      await advance(1);
      expect(queryByTestId('workspace-loader')).toBeNull();
    });

    it('gives up on a stylesheet that never settles', async () => {
      const { iframe, getByTestId, queryByTestId } = renderCourseTab();
      await postStatus('loading', iframe.contentWindow);
      await advance(EDX_IFRAME_LOAD_FALLBACK_MS - 1);
      expect(getByTestId('workspace-loader')).toBeInTheDocument();

      await advance(1);
      expect(queryByTestId('workspace-loader')).toBeNull();
    });

    it('does not come back for a page navigated to inside the iframe', async () => {
      const { iframe, queryByTestId } = renderCourseTab();
      await postStatus('ready', iframe.contentWindow);
      await postStatus('loading', iframe.contentWindow);

      expect(queryByTestId('workspace-loader')).toBeNull();
    });

    it('covers the next unit afresh', async () => {
      const { iframe, container, rerender, getByTestId, queryByTestId } = renderCourseTab();
      await postStatus('ready', iframe.contentWindow);
      expect(queryByTestId('workspace-loader')).toBeNull();

      await act(async () => {
        rerender(
          <EdxIframeContext.Provider
            value={{ ...defaultContextValue, activeTab: 'course', refresher: new Date() } as any}
          >
            <CourseOutlineContext.Provider value={defaultCourseOutlineValue}>
              <EdxIframe />
            </CourseOutlineContext.Provider>
          </EdxIframeContext.Provider>,
        );
      });

      expect(container.querySelector('iframe')).toBeInTheDocument();
      expect(getByTestId('workspace-loader')).toBeInTheDocument();
    });

    it('never covers an exam gate, which mounts no iframe', () => {
      const { iframe, queryByTestId } = renderCourseTab({ examInfo: { exam: { attempt: {} } } });

      expect(iframe).toBeNull();
      expect(queryByTestId('workspace-loader')).toBeNull();
    });
  });

  describe('session requests from a mentor inside the unit', () => {
    const EDX_ORIGIN = new URL(defaultContextValue.iframeUrl).origin;
    const session = {
      dm_token: 'dm',
      dm_token_expires: '2999-01-01T00:00:00Z',
      axd_token: 'axd',
      tenant: 'acme',
    };
    const store = (values: Record<string, string>) =>
      Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value));

    const ask = (overrides: { origin?: string; source?: MessageEventSource } = {}) => {
      const { container } = renderEdxIframe({ ...defaultContextValue, activeTab: 'course' });
      const iframeWindow = container.querySelector('iframe')!.contentWindow!;
      const post = vi.spyOn(iframeWindow, 'postMessage').mockImplementation(() => {});
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { authExpired: true },
          origin: EDX_ORIGIN,
          source: iframeWindow,
          ...overrides,
        }),
      );
      return post;
    };

    it('answers the course iframe with the stored session, on its origin only', () => {
      store(session);
      const post = ask();

      expect(post).toHaveBeenCalledTimes(1);
      expect(post).toHaveBeenCalledWith(session, EDX_ORIGIN);
    });

    it('never answers another window', () => {
      store(session);
      const windowPost = vi.spyOn(window, 'postMessage').mockImplementation(() => {});

      expect(ask({ source: window })).not.toHaveBeenCalled();
      expect(windowPost).not.toHaveBeenCalled();
    });

    it('never answers once the iframe has moved to another origin', () => {
      store(session);
      expect(ask({ origin: 'https://elsewhere.example' })).not.toHaveBeenCalled();
    });

    it('stays silent without a token', () => {
      store({ tenant: 'acme' });
      expect(ask()).not.toHaveBeenCalled();
    });

    it('stays silent when the stored session has expired', () => {
      store({ ...session, dm_token_expires: '2020-01-01T00:00:00Z' });
      expect(ask()).not.toHaveBeenCalled();
    });
  });
});
