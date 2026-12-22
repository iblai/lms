'use client';

import dynamic from 'next/dynamic';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSidebar } from '@iblai/iblai-js/web-containers/next';
import { useTenantMetadata } from '@iblai/iblai-js/web-utils';

import { config } from '@/lib/config';
import { useAppSelector } from '@/lib/hooks';
import { selectRbacPermissions } from '@/features/rbac';
import { checkRbacPermission } from '@/hoc';
import { useTenantParam } from '@/hooks/use-tenant-param';
import { useGetDepartmentMemberCheckQuery } from '@/services/core';
import { useLearnerMode } from '@/hooks/use-learner-mode';
import { WATCHER_RBAC_RESOURCE } from '@/utils/course-content-mode';
import { isDiscoverEnabled } from '@/utils/discover-visibility';
import { getUserName } from '@/utils/helpers';

import {
  buildTourSteps,
  filterVisibleTourSteps,
  homeLeadsTo,
  TOUR_PAGE_LABEL,
  tourAudience,
  type TourStep,
  type TourViewer,
} from './tour-steps';
import {
  canEnrollInCourse,
  canOpenCourse,
  findCourseCard,
  isBlockingDialogOpen,
  isTourPageReady,
  TOUR_TARGET,
  tourSelector,
  type TourPageId,
} from './tour-targets';
import { useTourCompletion, type TourId, type TourOutcome } from './use-tour-completion';

// react-joyride only loads when a tour is actually going to run.
const TourRunner = dynamic(() => import('./tour-runner').then((m) => m.TourRunner), {
  ssr: false,
  loading: () => null,
});

/** `?tour=1` replays the tour even after it was completed (support, QA, e2e). */
export const TOUR_QUERY_PARAM = 'tour';

/** Grace period for the page to settle before targets are resolved. */
export const TOUR_START_DELAY_MS = 1000;
export const TOUR_START_RETRY_MS = 500;
/** A minute: opening and loading the next page can be slow. */
export const TOUR_START_MAX_ATTEMPTS = 120;

const TOUR_PAGES: [RegExp, TourPageId][] = [
  [/^\/platform\/[^/]+\/home\/?$/, 'home'],
  [/^\/platform\/[^/]+\/discover\/?$/, 'discover'],
  [/^\/platform\/[^/]+\/courses\/[^/]+\/?$/, 'about'],
  [/^\/platform\/[^/]+\/course-content\/[^/]+\//, 'course'],
];

/** The tour page a path is, or null where no part of the tour belongs. */
export function tourPageOf(pathname: string | null | undefined): TourPageId | null {
  const path = pathname?.split('?')[0] ?? '';
  return TOUR_PAGES.find(([pattern]) => pattern.test(path))?.[1] ?? null;
}

type TourSession = {
  tour: TourId;
  page: TourPageId;
  /** Null while the page is being opened. */
  steps: TourStep[] | null;
  next: TourPageId | null;
};

/** Where the tour goes after `page`, given what is on it right now. */
function pageAfter(
  page: TourPageId,
  viewer: TourViewer,
  discoverEnabled: boolean,
): TourPageId | null {
  if (page === 'home') return homeLeadsTo(viewer, discoverEnabled);
  if (page === 'discover' && findCourseCard()) return 'about';
  if (page === 'about' && (canOpenCourse() || canEnrollInCourse())) return 'course';
  return null;
}

/**
 * First-visit product tour. It walks from Home to a course's about page (users
 * open one of the courses on Home; admins, and users without any there, go
 * through the Discover page) and, when the user has access or enrolls from the
 * tour, goes inside the course to its outline and tabs. Each page is a joyride run of its own, as the steps of
 * the next one are only known once it has loaded.
 *
 * Someone who opens a course without having been inside one on the tour gets
 * that last part alone (`course`). Admins get the admin version of both, with
 * their tools on Home (see `buildTourSteps`). Each runs once per user — the outcome is
 * stored on the user's metadata, so it follows the account — on tablet and
 * desktop only, as the sidebar rail and the outline are hidden on mobile.
 *
 * Mounted inside the SDK `SidebarProvider` (see `AppLayout`) so it can read
 * the sidebar's own mobile state.
 */
export function ProductTour() {
  const tenant = useTenantParam();
  const username = getUserName();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { isMobile } = useSidebar();
  const { metadata, metadataLoaded } = useTenantMetadata({ org: tenant });
  const { data: departmentMemberCheck, isLoading: isRoleLoading } =
    useGetDepartmentMemberCheckQuery({ platform_key: tenant }, { skip: !tenant });
  const rbacPermissions = useAppSelector(selectRbacPermissions);

  const [session, setSession] = useState<TourSession | null>(null);
  const [ended, setEnded] = useState<TourId[]>([]);

  const { isInstructorMode } = useLearnerMode();
  const isAdmin = departmentMemberCheck?.is_platform_admin === true && isInstructorMode;
  const isWatcher = isInstructorMode && checkRbacPermission(rbacPermissions, WATCHER_RBAC_RESOURCE);
  const isDepartmentAdmin = departmentMemberCheck?.is_department_admin === true && isInstructorMode;
  const viewer = useMemo<TourViewer>(
    () => ({ isAdmin, isDepartmentAdmin, isWatcher }),
    [isAdmin, isDepartmentAdmin, isWatcher],
  );
  // Each audience's tours are remembered on their own records.
  const {
    completed,
    isLoading: isTourStateLoading,
    isError: isTourStateUnknown,
    markCompleted,
  } = useTourCompletion(username, tourAudience(viewer));
  const discoverEnabled = isDiscoverEnabled({
    hideDiscoverTab: config.settings.hideDiscoverTab(),
    enableDiscoverPage: metadata?.enable_discover_page,
  });
  const forced = searchParams?.get(TOUR_QUERY_PARAM) === '1';

  const currentPage = tourPageOf(pathname);
  const startTour: TourId = currentPage === 'course' ? 'course' : 'product';

  // Without a username there is nobody to remember the tour for; when the
  // metadata can't be read, don't guess — only an explicit replay runs.
  const eligible =
    !session &&
    !ended.includes(startTour) &&
    !!username &&
    metadataLoaded &&
    !isRoleLoading &&
    !isTourStateLoading &&
    !isMobile &&
    (forced || (!isTourStateUnknown && !completed[startTour]));

  const isOpeningPage = !!session && !session.steps;
  const tour = session?.tour ?? startTour;
  const pageToShow = isOpeningPage ? session.page : eligible ? currentPage : null;

  const endTour = useCallback(
    (endedTour: TourId, page: TourPageId, outcome: TourOutcome) => {
      // Having been inside a course on the product tour covers the course one.
      const tours: TourId[] =
        page === 'course' ? [...new Set([endedTour, 'course' as const])] : [endedTour];
      void markCompleted(tours, outcome);
      setEnded((previous) => [...previous, ...tours]);
      setSession(null);
    },
    [markCompleted],
  );
  const endTourRef = useRef(endTour);
  endTourRef.current = endTour;

  // Show a page's steps once it has loaded. Its step list is built once and
  // frozen until the tour leaves the page.
  useEffect(() => {
    if (!pageToShow) return;

    let attempts = 0;
    let timer: number;

    const tryShow = () => {
      // A paywall or another dialog comes first; waiting on one doesn't use up
      // the retry budget.
      if (!isBlockingDialogOpen()) {
        const steps = isTourPageReady(pageToShow)
          ? filterVisibleTourSteps(
              buildTourSteps({
                page: pageToShow,
                viewer,
                discoverEnabled,
              }),
            )
          : [];
        if (steps.length > 0) {
          setSession({
            tour,
            page: pageToShow,
            steps,
            next: pageAfter(pageToShow, viewer, discoverEnabled),
          });
          return;
        }
        attempts += 1;
        if (attempts >= TOUR_START_MAX_ATTEMPTS) {
          // The next page never loaded: what was shown so far is the tour.
          if (isOpeningPage) endTourRef.current(tour, 'home', 'finished');
          return;
        }
      }
      timer = window.setTimeout(tryShow, TOUR_START_RETRY_MS);
    };

    timer = window.setTimeout(tryShow, TOUR_START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [pageToShow, isOpeningPage, tour, viewer, discoverEnabled]);

  // The browser's Back button can leave the page under a running tour.
  const hasLeftPage = !!session?.steps && currentPage !== session.page;
  useEffect(() => {
    if (hasLeftPage && session) endTourRef.current(session.tour, session.page, 'skipped');
  }, [hasLeftPage, session]);

  const handlePageEnd = (outcome: TourOutcome) => {
    if (!session) return;
    const { next } = session;
    if (outcome === 'skipped' || !next) {
      endTour(session.tour, session.page, outcome);
      return;
    }
    if (next === 'discover') router.push(`/platform/${tenant}/discover`);
    if (next === 'about') findCourseCard()?.click();
    if (next === 'course') {
      if (canOpenCourse()) {
        // Not through the Access Course button: the Course tab marks the open
        // unit as complete and the Agent tab starts a chat.
        const aboutPath = pathname.replace(/\/$/, '');
        router.push(`${aboutPath.replace('/courses/', '/course-content/')}/progress`);
      } else {
        // The user chose Enroll Now in the tooltip: press the page's button,
        // which enrolls them and opens the course.
        document.querySelector<HTMLElement>(tourSelector(TOUR_TARGET.courseCta))?.click();
      }
    }
    setSession({ tour: session.tour, page: next, steps: null, next: null });
  };

  if (!session?.steps || hasLeftPage) return null;

  return (
    <TourRunner
      key={session.page}
      steps={session.steps}
      run
      stepData={{ pageLabel: TOUR_PAGE_LABEL[session.page], continues: !!session.next }}
      onEnd={handlePageEnd}
    />
  );
}
