import type { StepTarget } from 'react-joyride';

/**
 * DOM hooks for the product tour.
 *
 * Host-owned elements carry a `data-tour` attribute. The sidebar footer cluster
 * is rendered by the `@iblai/iblai-js` shell, which exposes no data-*
 * passthrough, so it is located structurally (see `PlatformSidebarFooter`).
 */
export const TOUR_TARGET = {
  discover: 'discover',
  studio: 'studio',
  certificates: 'certificates',
  discoverFilters: 'discover-filters',
  courseCard: 'course-card',
  courseFacts: 'course-facts',
  courseAbout: 'course-about',
  courseSyllabus: 'course-syllabus',
  courseCta: 'course-cta',
  courseOutline: 'course-outline',
  courseTabsMore: 'course-tabs-more',
} as const;

export type TourTargetId = (typeof TOUR_TARGET)[keyof typeof TOUR_TARGET];

export const tourSelector = (id: TourTargetId): string => `[data-tour="${id}"]`;

/**
 * The SDK sidebar footer cluster (Notifications / Invites / Management /
 * Integrations / Monetization / Advanced / Support): the `border-t` block
 * that closes the sidebar's `<aside>`, in both the expanded sidebar and the
 * collapsed icon rail.
 */
export function findSidebarFooter(root: ParentNode = document): HTMLElement | null {
  const aside = root.querySelector<HTMLElement>('[data-slot="sidebar"] aside[data-state]');
  const footer = aside?.lastElementChild ?? null;
  if (!(footer instanceof HTMLElement) || !footer.classList.contains('border-t')) {
    return null;
  }
  return footer;
}

/**
 * The SDK's Analytics menu trigger, which takes no data-* passthrough: the
 * expanded row shows the label, the collapsed rail button carries it as its
 * accessible name.
 */
export function findSidebarMenu(label: string, root: ParentNode = document): HTMLElement | null {
  const aside = root.querySelector<HTMLElement>('[data-slot="sidebar"] aside[data-state]');
  return (
    Array.from(aside?.querySelectorAll<HTMLElement>('button') ?? []).find(
      (button) =>
        button.getAttribute('aria-label') === label || button.textContent?.trim() === label,
    ) ?? null
  );
}

/** Resolve a joyride step target (selector, element, ref, or getter) to an element. */
export function resolveTourTarget(target: StepTarget): HTMLElement | null {
  if (typeof target === 'string') {
    return document.querySelector<HTMLElement>(target);
  }
  if (typeof target === 'function') {
    return target();
  }
  if (target instanceof HTMLElement) {
    return target;
  }
  return target.current;
}

/**
 * Whether a step target is mounted and laid out (not `display: none`), so a
 * step can be shown for it. Mirrors the check react-joyride applies before
 * it gives up on a step, but ahead of time so the step count is accurate.
 */
export function isTourTargetVisible(target: StepTarget): boolean {
  const element = resolveTourTarget(target);
  return !!element && element.getClientRects().length > 0;
}

export type TourPageId = 'home' | 'discover' | 'about' | 'course';

/**
 * Whether a page has loaded everything its steps depend on. The pages that
 * load their own data set `data-tour-page` once they have it. Home is ready
 * once its courses rail (when it has one) is no longer loading, as a user's
 * tour opens one of its courses.
 */
export function isTourPageReady(page: TourPageId): boolean {
  if (page === 'home') return !document.querySelector('[data-tour-home-rail="loading"]');
  return !!document.querySelector(`[data-tour-page="${page}"]`);
}

/** Whether a modal dialog (a paywall, a disclaimer) is open over the page. */
export function isBlockingDialogOpen(): boolean {
  return !!document.querySelector(
    '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
  );
}

/** The course the tour opens: one the user is enrolled in if any, so it can go inside. */
export function findCourseCard(): HTMLElement | null {
  const card = tourSelector(TOUR_TARGET.courseCard);
  return (
    document.querySelector<HTMLElement>(`${card}[data-enrolled="true"]`) ??
    document.querySelector<HTMLElement>(card)
  );
}

export function canOpenCourse(): boolean {
  return !!document.querySelector(`${tourSelector(TOUR_TARGET.courseCta)}[data-has-access="true"]`);
}

/** Whether pressing the about page's button enrolls the user and opens the course. */
export function canEnrollInCourse(): boolean {
  return !!document.querySelector(`${tourSelector(TOUR_TARGET.courseCta)}[data-enrolls="true"]`);
}

/** Keys of the course's tabs, in order, whether shown or folded into "More". */
export function listCourseTabs(): string[] {
  const keys = document.querySelector<HTMLElement>('[data-tour-tabs]')?.dataset.tourTabs;
  return keys ? keys.split(' ') : [];
}

/** A course tab, or the "More" button while the tab is folded into its menu. */
export function findCourseTab(key: string): HTMLElement | null {
  return (
    document.querySelector<HTMLElement>(`[data-tour="course-tab-${key}"]`) ??
    document.querySelector<HTMLElement>(tourSelector(TOUR_TARGET.courseTabsMore))
  );
}

/** Frames the targets must hold still before the move watch goes idle again. */
export const TARGET_SETTLE_FRAMES = 10;

const boxKey = (target: StepTarget): string => {
  const box = resolveTourTarget(target)?.getBoundingClientRect();
  return box ? `${box.top},${box.left},${box.width},${box.height}` : '';
};

/**
 * Calls `onMove` when content mounting around a target moves it. Joyride
 * re-measures its spotlight only on scroll, window resize or a size change of
 * the target itself, so a target that is merely pushed aside leaves the cutout
 * behind. After a DOM change the boxes are checked every frame until they
 * settle, so a move that animates in is followed to its end.
 */
export function watchTourTargetMoves(targets: StepTarget[], onMove: () => void): () => void {
  const snapshot = () => targets.map(boxKey).join('|');
  let last = snapshot();
  let frame = 0;
  let stillFrames = 0;

  const check = () => {
    const next = snapshot();
    if (next !== last) {
      last = next;
      stillFrames = 0;
      onMove();
    } else {
      stillFrames += 1;
    }
    frame = stillFrames < TARGET_SETTLE_FRAMES ? requestAnimationFrame(check) : 0;
  };

  const observer = new MutationObserver(() => {
    stillFrames = 0;
    if (!frame) frame = requestAnimationFrame(check);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}
