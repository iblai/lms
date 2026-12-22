import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

import {
  canEnrollInCourse,
  canOpenCourse,
  findCourseCard,
  findCourseTab,
  findSidebarFooter,
  findSidebarMenu,
  isBlockingDialogOpen,
  isTourPageReady,
  isTourTargetVisible,
  listCourseTabs,
  resolveTourTarget,
  TARGET_SETTLE_FRAMES,
  TOUR_TARGET,
  tourSelector,
  watchTourTargetMoves,
} from '../tour-targets';

const SIDEBAR_HTML = `
  <div data-slot="sidebar">
    <aside data-state="collapsed">
      <div class="shrink-0" id="header"></div>
      <nav id="nav"></nav>
      <div class="shrink-0 space-y-0.5 border-t border-[#e2e8f0] px-2 py-2" id="footer">
        <button type="button" aria-label="Management">M</button>
      </div>
    </aside>
  </div>
`;

describe('tour targets', () => {
  afterEach(() => {
    document.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('builds data-tour selectors for the host-owned hooks', () => {
    expect(tourSelector(TOUR_TARGET.discover)).toBe('[data-tour="discover"]');
    expect(tourSelector(TOUR_TARGET.studio)).toBe('[data-tour="studio"]');
    expect(tourSelector(TOUR_TARGET.certificates)).toBe('[data-tour="certificates"]');
  });

  describe('isTourPageReady', () => {
    it('is ready on Home once its courses rail has loaded, and elsewhere once the page says so', () => {
      expect(isTourPageReady('home')).toBe(true);
      document.body.innerHTML = '<section data-tour-home-rail="loading"></section>';
      expect(isTourPageReady('home')).toBe(false);
      document.body.innerHTML = '<section data-tour-home-rail="ready"></section>';
      expect(isTourPageReady('home')).toBe(true);
      document.body.innerHTML = '';
      expect(isTourPageReady('discover')).toBe(false);
      document.body.innerHTML = '<main data-tour-page="discover"></main>';
      expect(isTourPageReady('discover')).toBe(true);
      expect(isTourPageReady('about')).toBe(false);
    });
  });

  describe('isBlockingDialogOpen', () => {
    it.each([
      ['<div role="dialog" data-state="open"></div>', true],
      ['<div role="alertdialog" data-state="open"></div>', true],
      ['<div role="dialog" data-state="closed"></div>', false],
      ['', false],
    ])('%s → %s', (html, open) => {
      document.body.innerHTML = html;
      expect(isBlockingDialogOpen()).toBe(open);
    });
  });

  describe('findCourseCard', () => {
    it('prefers a course the user is enrolled in, then the first one', () => {
      document.body.innerHTML = `
        <div data-tour="course-card" data-enrolled="false" id="first"></div>
        <div data-tour="course-card" data-enrolled="true" id="enrolled"></div>`;
      expect(findCourseCard()?.id).toBe('enrolled');
      document.getElementById('enrolled')!.remove();
      expect(findCourseCard()?.id).toBe('first');
      document.body.innerHTML = '';
      expect(findCourseCard()).toBeNull();
    });
  });

  it('reads off the about page button whether pressing it enrolls', () => {
    document.body.innerHTML = '<button data-tour="course-cta" data-enrolls="false"></button>';
    expect(canEnrollInCourse()).toBe(false);
    document.body.innerHTML = '<button data-tour="course-cta" data-enrolls="true"></button>';
    expect(canEnrollInCourse()).toBe(true);
  });

  it('reads course access off the about page button', () => {
    document.body.innerHTML = '<button data-tour="course-cta" data-has-access="false"></button>';
    expect(canOpenCourse()).toBe(false);
    document.body.innerHTML = '<button data-tour="course-cta" data-has-access="true"></button>';
    expect(canOpenCourse()).toBe(true);
  });

  describe('course tabs', () => {
    it('lists the tabs the course has, in order', () => {
      expect(listCourseTabs()).toEqual([]);
      document.body.innerHTML = '<nav data-tour-tabs="agent course progress"></nav>';
      expect(listCourseTabs()).toEqual(['agent', 'course', 'progress']);
    });

    it('finds a tab, or the More button while the tab is folded into its menu', () => {
      document.body.innerHTML = `
        <a data-tour="course-tab-agent" id="agent"></a>
        <button data-tour="course-tabs-more" id="more"></button>`;
      expect(findCourseTab('agent')?.id).toBe('agent');
      expect(findCourseTab('dates')?.id).toBe('more');
    });
  });

  describe('findSidebarMenu', () => {
    const sidebar = (inner: string) =>
      `<div data-slot="sidebar"><aside data-state="expanded">${inner}</aside></div>`;

    it('finds a menu by its label in the expanded sidebar or its name in the rail', () => {
      document.body.innerHTML = sidebar('<button id="row"><span>Analytics</span></button>');
      expect(findSidebarMenu('Analytics')?.id).toBe('row');
      document.body.innerHTML = sidebar('<button aria-label="Analytics" id="icon"></button>');
      expect(findSidebarMenu('Analytics')?.id).toBe('icon');
    });

    it('ignores buttons outside the sidebar and other labels', () => {
      document.body.innerHTML = `<button>Analytics</button>${sidebar('<button>Analytics Pro</button>')}`;
      expect(findSidebarMenu('Analytics')).toBeNull();
    });
  });

  describe('findSidebarFooter', () => {
    it('returns the border-t block that closes the sidebar aside', () => {
      document.body.innerHTML = SIDEBAR_HTML;
      expect(findSidebarFooter()?.id).toBe('footer');
    });

    it('returns null when no sidebar is mounted', () => {
      document.body.innerHTML = '<div>no sidebar here</div>';
      expect(findSidebarFooter()).toBeNull();
    });

    it('returns null when the aside does not end with the footer block', () => {
      document.body.innerHTML = `
        <div data-slot="sidebar"><aside data-state="expanded"><nav></nav><div class="px-2"></div></aside></div>`;
      expect(findSidebarFooter()).toBeNull();
    });

    it('returns null for an empty aside', () => {
      document.body.innerHTML =
        '<div data-slot="sidebar"><aside data-state="expanded"></aside></div>';
      expect(findSidebarFooter()).toBeNull();
    });

    it('searches from a custom root', () => {
      const root = document.createElement('div');
      root.innerHTML = SIDEBAR_HTML;
      expect(findSidebarFooter(root)?.id).toBe('footer');
      expect(findSidebarFooter()).toBeNull();
    });
  });

  describe('resolveTourTarget', () => {
    it('resolves a selector', () => {
      document.body.innerHTML = '<div data-tour="discover" id="p"></div>';
      expect(resolveTourTarget('[data-tour="discover"]')?.id).toBe('p');
    });

    it('calls a getter', () => {
      const el = document.createElement('div');
      expect(resolveTourTarget(() => el)).toBe(el);
      expect(resolveTourTarget(() => null)).toBeNull();
    });

    it('passes an element through', () => {
      const el = document.createElement('span');
      expect(resolveTourTarget(el)).toBe(el);
    });

    it('unwraps a ref', () => {
      const el = document.createElement('span');
      expect(resolveTourTarget({ current: el })).toBe(el);
      expect(resolveTourTarget({ current: null })).toBeNull();
    });
  });

  describe('isTourTargetVisible', () => {
    it('is false when the target is missing', () => {
      expect(isTourTargetVisible('[data-tour="nope"]')).toBe(false);
    });

    it('is false when the element has no layout boxes (display: none)', () => {
      const el = document.createElement('div');
      document.body.appendChild(el);
      // jsdom reports no client rects for anything, which mirrors display:none.
      expect(isTourTargetVisible(el)).toBe(false);
    });

    it('is true when the element is laid out', () => {
      const el = document.createElement('div');
      document.body.appendChild(el);
      vi.spyOn(el, 'getClientRects').mockReturnValue([{}] as unknown as DOMRectList);
      expect(isTourTargetVisible(el)).toBe(true);
    });
  });

  describe('watchTourTargetMoves', () => {
    let frames: Map<number, FrameRequestCallback>;
    let nextFrameId: number;
    let top: number;

    const flushMutations = () => new Promise((resolve) => setTimeout(resolve));
    const runFrame = () => {
      const [id, callback] = frames.entries().next().value ?? [];
      if (id === undefined || !callback) return false;
      frames.delete(id);
      callback(0);
      return true;
    };
    const runAllFrames = () => {
      while (runFrame());
    };

    beforeEach(() => {
      frames = new Map();
      nextFrameId = 1;
      top = 580;
      vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
        frames.set(nextFrameId, cb);
        return nextFrameId++;
      });
      vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
      document.body.innerHTML = '<div id="page"><div id="input"></div></div>';
      vi.spyOn(document.getElementById('input')!, 'getBoundingClientRect').mockImplementation(
        () => ({ top, left: 670, width: 650, height: 110 }) as DOMRect,
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const startersLoad = () => {
      const starters = document.createElement('div');
      starters.id = 'starters';
      document.getElementById('page')!.appendChild(starters);
    };

    it('reports a target pushed aside, without resizing, by content mounting next to it', async () => {
      const onMove = vi.fn();
      const stop = watchTourTargetMoves(['#input'], onMove);

      top = 510;
      startersLoad();
      await flushMutations();
      runAllFrames();

      expect(onMove).toHaveBeenCalledTimes(1);
      stop();
    });

    it('stays quiet when the DOM changes but no target moves', async () => {
      const onMove = vi.fn();
      const stop = watchTourTargetMoves(['#input'], onMove);

      startersLoad();
      await flushMutations();
      runAllFrames();

      expect(onMove).not.toHaveBeenCalled();
      stop();
    });

    it('follows a move that animates in, then goes idle once it settles', async () => {
      const onMove = vi.fn();
      const stop = watchTourTargetMoves(['#input'], onMove);

      startersLoad();
      await flushMutations();
      for (const step of [560, 540, 520, 510]) {
        top = step;
        runFrame();
      }
      expect(onMove).toHaveBeenCalledTimes(4);

      for (let i = 0; i < TARGET_SETTLE_FRAMES; i += 1) runFrame();
      expect(frames.size).toBe(0);
      stop();
    });

    it('stops watching once cleaned up', async () => {
      const onMove = vi.fn();
      const stop = watchTourTargetMoves(['#input'], onMove);
      stop();

      top = 510;
      startersLoad();
      await flushMutations();
      runAllFrames();

      expect(onMove).not.toHaveBeenCalled();
    });
  });
});
