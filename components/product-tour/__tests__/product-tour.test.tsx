import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import React from 'react';

const mockLearnerMode = vi.hoisted(() => ({ isInstructorMode: true, toggleLearnerMode: vi.fn() }));
vi.mock('@/hooks/use-learner-mode', () => ({ useLearnerMode: () => mockLearnerMode }));

const state = vi.hoisted(() => ({
  pathname: '/platform/test-tenant/home',
  search: '',
  isMobile: false,
  metadata: { metadata: {} as Record<string, unknown>, metadataLoaded: true },
  role: {
    data: { is_platform_admin: false } as
      | { is_platform_admin?: boolean; is_department_admin?: boolean }
      | undefined,
    isLoading: false,
  },
  rbac: [] as string[],
  tour: {
    completed: { product: false, course: false },
    isLoading: false,
    isError: false,
    markCompleted: vi.fn(),
  },
  tourUsername: undefined as unknown,
  tourAudience: undefined as unknown,
  push: vi.fn(),
  dialogOpen: false,
  readyPage: 'home' as string | null,
  courseCard: null as HTMLElement | null,
  canOpenCourse: false,
  canEnroll: false,
}));

vi.mock('next/navigation', () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ push: state.push }),
  useSearchParams: () => new URLSearchParams(state.search),
}));

vi.mock('@iblai/iblai-js/web-containers/next', () => ({
  useSidebar: () => ({ isMobile: state.isMobile }),
}));

vi.mock('@iblai/iblai-js/web-utils', () => ({
  useTenantMetadata: () => state.metadata,
}));

vi.mock('@/lib/config', () => ({
  config: { settings: { hideDiscoverTab: vi.fn(() => false) } },
}));

vi.mock('@/lib/hooks', () => ({
  useAppSelector: () => state.rbac,
}));

vi.mock('@/features/rbac', () => ({
  selectRbacPermissions: vi.fn(),
}));

vi.mock('@/hoc', () => ({
  checkRbacPermission: (permissions: string[], resource: string) => permissions.includes(resource),
}));

vi.mock('@/hooks/use-tenant-param', () => ({
  useTenantParam: () => 'test-tenant',
}));

vi.mock('@/services/core', () => ({
  useGetDepartmentMemberCheckQuery: () => state.role,
}));

vi.mock('@/utils/course-content-mode', () => ({
  WATCHER_RBAC_RESOURCE: '/watchedgroups/#list',
}));

vi.mock('@/utils/discover-visibility', () => ({
  isDiscoverEnabled: vi.fn(() => true),
}));

vi.mock('@/utils/helpers', () => ({
  getUserName: vi.fn(() => 'test-user'),
}));

const steps = vi.hoisted(() => ({
  all: [
    { id: 'account', target: '[data-tour="account"]', content: 'Account' },
    { id: 'discover', target: '[data-tour="discover"]', content: 'Discover' },
  ],
  build: vi.fn(),
  filter: vi.fn(),
}));

vi.mock('../tour-targets', () => ({
  isTourPageReady: (page: string) => state.readyPage === page,
  isBlockingDialogOpen: () => state.dialogOpen,
  findCourseCard: () => state.courseCard,
  canOpenCourse: () => state.canOpenCourse,
  canEnrollInCourse: () => state.canEnroll,
  TOUR_TARGET: { courseCta: 'course-cta' },
  tourSelector: (id: string) => `[data-tour="${id}"]`,
}));

vi.mock('../tour-steps', () => ({
  TOUR_PAGE_LABEL: { home: 'Home', discover: 'Discover', about: 'About', course: 'Course' },
  buildTourSteps: (...args: unknown[]) => steps.build(...args),
  tourAudience: (viewer: { isAdmin: boolean; isDepartmentAdmin: boolean }) =>
    viewer.isAdmin || viewer.isDepartmentAdmin ? 'admin' : 'user',
  homeLeadsTo: (viewer: { isAdmin: boolean; isDepartmentAdmin: boolean }, discover: boolean) =>
    !viewer.isAdmin && !viewer.isDepartmentAdmin && state.courseCard
      ? 'about'
      : discover
        ? 'discover'
        : null,
  filterVisibleTourSteps: (list: unknown[]) => steps.filter(list),
}));

vi.mock('../use-tour-completion', () => ({
  useTourCompletion: (username: unknown, audience: unknown) => {
    state.tourUsername = username;
    state.tourAudience = audience;
    return state.tour;
  },
}));

vi.mock('../tour-runner', () => ({
  TourRunner: ({ steps: list, run, stepData, onEnd }: any) => (
    <div
      data-testid="tour-runner"
      data-run={String(run)}
      data-page={stepData.pageLabel}
      data-continues={String(stepData.continues)}
      data-steps={list.map((s: { id: string }) => s.id).join(',')}
    >
      <button onClick={() => onEnd('finished')}>finish</button>
      <button onClick={() => onEnd('skipped')}>skip</button>
    </div>
  ),
}));

import {
  ProductTour,
  tourPageOf,
  TOUR_START_DELAY_MS,
  TOUR_START_MAX_ATTEMPTS,
  TOUR_START_RETRY_MS,
} from '../product-tour';
import { isDiscoverEnabled } from '@/utils/discover-visibility';
import { getUserName } from '@/utils/helpers';

async function advance(ms: number) {
  await act(async () => {
    vi.advanceTimersByTime(ms);
  });
}

/** Advance past the grace period, then wait (real timers) for the lazy runner. */
async function startTour() {
  await advance(TOUR_START_DELAY_MS);
  vi.useRealTimers();
  return screen.findByTestId('tour-runner');
}

const settleTime = TOUR_START_DELAY_MS + TOUR_START_RETRY_MS * TOUR_START_MAX_ATTEMPTS * 2;

describe('tourPageOf', () => {
  it.each([
    ['/platform/t/home', 'home'],
    ['/platform/t/home?tour=1', 'home'],
    ['/platform/t/discover/', 'discover'],
    ['/platform/t/courses/course-v1:a+b+c', 'about'],
    ['/platform/t/course-content/course-v1:a+b+c/progress', 'course'],
    ['/platform/t/course-content/course-v1:a+b+c/course?unit_id=1', 'course'],
  ])('maps %s to %s', (pathname, page) => {
    expect(tourPageOf(pathname)).toBe(page);
  });

  it.each([
    '/platform/t/onboarding',
    '/platform/t/start',
    '/platform/t/profile',
    '/platform/t/programs/program-1',
    '',
    null,
    undefined,
  ])('has no tour page for %s', (pathname) => {
    expect(tourPageOf(pathname)).toBeNull();
  });
});

describe('ProductTour', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockLearnerMode.isInstructorMode = true;
    state.pathname = '/platform/test-tenant/home';
    state.search = '';
    state.isMobile = false;
    state.metadata = { metadata: {}, metadataLoaded: true };
    state.role = { data: { is_platform_admin: false }, isLoading: false };
    state.rbac = [];
    state.tour = {
      completed: { product: false, course: false },
      isLoading: false,
      isError: false,
      markCompleted: vi.fn(),
    };
    vi.mocked(getUserName).mockReturnValue('test-user');
    steps.build.mockReset().mockReturnValue(steps.all);
    steps.filter.mockReset().mockImplementation((list) => list);
    vi.mocked(isDiscoverEnabled).mockReturnValue(true);
    state.push.mockReset();
    state.dialogOpen = false;
    state.readyPage = 'home';
    state.courseCard = null;
    state.canOpenCourse = false;
    state.canEnroll = false;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('starts after the shell grace period with the steps that are on the page', async () => {
    render(<ProductTour />);
    expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
    expect(steps.build).not.toHaveBeenCalled();

    const runner = await startTour();

    expect(runner).toHaveAttribute('data-run', 'true');
    expect(runner).toHaveAttribute('data-steps', 'account,discover');
    expect(steps.build).toHaveBeenCalledTimes(1);
    expect(steps.build).toHaveBeenCalledWith({
      page: 'home',
      viewer: { isAdmin: false, isDepartmentAdmin: false, isWatcher: false },
      discoverEnabled: true,
    });
    expect(state.tourUsername).toBe('test-user');
    expect(state.tourAudience).toBe('user');
  });

  it('hands the admin, watcher, and Discover signals to the step builder', async () => {
    state.role = { data: { is_platform_admin: true }, isLoading: false };
    state.rbac = ['/watchedgroups/#list'];
    vi.mocked(isDiscoverEnabled).mockReturnValue(false);

    render(<ProductTour />);
    await startTour();

    expect(steps.build).toHaveBeenCalledWith({
      page: 'home',
      viewer: { isAdmin: true, isDepartmentAdmin: false, isWatcher: true },
      discoverEnabled: false,
    });
    expect(state.tourAudience).toBe('admin');
  });

  it('gives a department admin the admin tour', async () => {
    state.role = { data: { is_department_admin: true }, isLoading: false };

    render(<ProductTour />);
    await startTour();

    expect(steps.build).toHaveBeenCalledWith(
      expect.objectContaining({
        viewer: { isAdmin: false, isDepartmentAdmin: true, isWatcher: false },
      }),
    );
    expect(state.tourAudience).toBe('admin');
  });

  it('gives an admin previewing the learner view the learner tour', async () => {
    state.role = { data: { is_platform_admin: true }, isLoading: false };
    state.rbac = ['/watchedgroups/#list'];
    mockLearnerMode.isInstructorMode = false;

    render(<ProductTour />);
    await startTour();

    expect(steps.build).toHaveBeenCalledWith(
      expect.objectContaining({
        viewer: { isAdmin: false, isDepartmentAdmin: false, isWatcher: false },
      }),
    );
    expect(state.tourAudience).toBe('user');
  });

  it('retries until the targets are mounted', async () => {
    steps.filter.mockReturnValueOnce([]).mockReturnValueOnce([]);
    render(<ProductTour />);

    await advance(TOUR_START_DELAY_MS);
    expect(steps.build).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();

    await advance(TOUR_START_RETRY_MS);
    expect(steps.build).toHaveBeenCalledTimes(2);

    await advance(TOUR_START_RETRY_MS);
    expect(steps.build).toHaveBeenCalledTimes(3);

    vi.useRealTimers();
    expect(await screen.findByTestId('tour-runner')).toHaveAttribute(
      'data-steps',
      'account,discover',
    );
  });

  it('gives up after the retry budget when nothing mounts', async () => {
    steps.filter.mockReturnValue([]);
    render(<ProductTour />);

    await advance(settleTime);

    expect(steps.build).toHaveBeenCalledTimes(TOUR_START_MAX_ATTEMPTS);
    expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
  });

  it('does not run again once the user has been through it', async () => {
    state.tour.completed.product = true;
    render(<ProductTour />);

    await advance(settleTime);

    expect(steps.build).not.toHaveBeenCalled();
    expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
  });

  it('waits for an open dialog to close without using up the retry budget', async () => {
    state.dialogOpen = true;
    render(<ProductTour />);
    await advance(settleTime * 2);
    expect(steps.build).not.toHaveBeenCalled();

    state.dialogOpen = false;
    await advance(TOUR_START_RETRY_MS);
    expect(steps.build).toHaveBeenCalledTimes(1);
  });

  it('replays with ?tour=1 even after it was completed', async () => {
    state.tour.completed.product = true;
    state.search = 'tour=1';
    render(<ProductTour />);

    expect(await startTour()).toBeInTheDocument();
  });

  it('ignores other values of the tour param', async () => {
    state.tour.completed.product = true;
    state.search = 'tour=0';
    render(<ProductTour />);

    await advance(settleTime);

    expect(steps.build).not.toHaveBeenCalled();
  });

  it('stays quiet on mobile, where the sidebar rail is hidden', async () => {
    state.isMobile = true;
    render(<ProductTour />);

    await advance(settleTime);

    expect(steps.build).not.toHaveBeenCalled();
  });

  it.each([
    '/platform/test-tenant/onboarding',
    '/platform/test-tenant/profile',
    '/platform/test-tenant/start',
  ])('stays quiet on %s', async (pathname) => {
    state.pathname = pathname;
    render(<ProductTour />);

    await advance(settleTime);

    expect(steps.build).not.toHaveBeenCalled();
  });

  it('waits for the tenant metadata and the role check before starting', async () => {
    state.metadata = { metadata: {}, metadataLoaded: false };
    const { rerender } = render(<ProductTour />);
    await advance(settleTime);
    expect(steps.build).not.toHaveBeenCalled();

    state.metadata = { metadata: {}, metadataLoaded: true };
    state.role = { data: undefined, isLoading: true };
    rerender(<ProductTour />);
    await advance(settleTime);
    expect(steps.build).not.toHaveBeenCalled();

    state.role = { data: { is_platform_admin: false }, isLoading: false };
    rerender(<ProductTour />);
    expect(await startTour()).toBeInTheDocument();
  });

  it('waits for the user metadata (tour state) before starting', async () => {
    state.tour.isLoading = true;
    const { rerender } = render(<ProductTour />);
    await advance(settleTime);
    expect(steps.build).not.toHaveBeenCalled();

    state.tour = { ...state.tour, isLoading: false };
    rerender(<ProductTour />);
    expect(await startTour()).toBeInTheDocument();
  });

  it('stays quiet when the metadata could not be read, unless a replay is forced', async () => {
    state.tour.isError = true;
    const { rerender } = render(<ProductTour />);
    await advance(settleTime);
    expect(steps.build).not.toHaveBeenCalled();

    state.search = 'tour=1';
    rerender(<ProductTour />);
    expect(await startTour()).toBeInTheDocument();
  });

  it('stays quiet without a logged-in username', async () => {
    vi.mocked(getUserName).mockReturnValue(null);
    render(<ProductTour />);
    await advance(settleTime);
    expect(steps.build).not.toHaveBeenCalled();
  });

  it('cancels a pending start when the page becomes ineligible', async () => {
    const { rerender } = render(<ProductTour />);
    await advance(TOUR_START_DELAY_MS / 2);

    state.pathname = '/platform/test-tenant/onboarding';
    rerender(<ProductTour />);
    await advance(settleTime);

    expect(steps.build).not.toHaveBeenCalled();
  });

  it('skips the whole tour from any page', async () => {
    render(<ProductTour />);
    await startTour();

    fireEvent.click(screen.getByText('skip'));

    expect(state.tour.markCompleted).toHaveBeenCalledWith(['product'], 'skipped');
    expect(state.push).not.toHaveBeenCalled();
    expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
  });

  it('does not restart in the same session after ending, even with ?tour=1', async () => {
    state.search = 'tour=1';
    render(<ProductTour />);
    await startTour();
    fireEvent.click(screen.getByText('skip'));

    vi.useFakeTimers();
    await advance(settleTime);

    expect(steps.build).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
  });

  describe('from page to page', () => {
    const COURSE = 'course-v1:a+b+c';
    const PATHS = {
      home: '/platform/test-tenant/home',
      discover: '/platform/test-tenant/discover',
      about: `/platform/test-tenant/courses/${COURSE}`,
      course: `/platform/test-tenant/course-content/${COURSE}/progress`,
    };

    const open = (page: keyof typeof PATHS) => {
      state.pathname = PATHS[page];
      state.readyPage = page;
    };

    /** Press the page's last button, land on the next page, and wait for its steps. */
    const goOn = async (rerender: (ui: React.ReactElement) => void, page: keyof typeof PATHS) => {
      vi.useFakeTimers();
      fireEvent.click(screen.getByText('finish'));
      expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
      open(page);
      rerender(<ProductTour />);
      return startTour();
    };

    it('walks a user from a course on Home to its about page and into the course', async () => {
      const onCardClick = vi.fn();
      state.courseCard = document.createElement('div');
      state.courseCard.addEventListener('click', onCardClick);
      state.canOpenCourse = true;

      const { rerender } = render(<ProductTour />);
      let runner = await startTour();
      expect(runner).toHaveAttribute('data-page', 'Home');
      expect(runner).toHaveAttribute('data-continues', 'true');

      runner = await goOn(rerender, 'about');
      expect(onCardClick).toHaveBeenCalledTimes(1);
      expect(state.push).not.toHaveBeenCalled();
      expect(runner).toHaveAttribute('data-page', 'About');

      runner = await goOn(rerender, 'course');
      expect(state.push).toHaveBeenLastCalledWith(PATHS.course);
      expect(runner).toHaveAttribute('data-page', 'Course');
    });

    it('enrolls through the page button when the user chose Enroll Now, then goes on inside', async () => {
      const onEnroll = vi.fn();
      const cta = document.createElement('button');
      cta.dataset.tour = 'course-cta';
      cta.addEventListener('click', onEnroll);
      document.body.appendChild(cta);
      state.canEnroll = true;
      open('about');

      const { rerender } = render(<ProductTour />);
      const runner = await startTour();
      expect(runner).toHaveAttribute('data-continues', 'true');

      const inside = await goOn(rerender, 'course');
      expect(onEnroll).toHaveBeenCalledTimes(1);
      expect(state.push).not.toHaveBeenCalled();
      expect(inside).toHaveAttribute('data-page', 'Course');
      cta.remove();
    });

    it('walks an admin through Home, Discover, the about page, and the course as one tour', async () => {
      state.role = { data: { is_platform_admin: true }, isLoading: false };
      const onCardClick = vi.fn();
      state.courseCard = document.createElement('div');
      state.courseCard.addEventListener('click', onCardClick);
      state.canOpenCourse = true;

      const { rerender } = render(<ProductTour />);
      let runner = await startTour();
      expect(runner).toHaveAttribute('data-page', 'Home');
      expect(runner).toHaveAttribute('data-continues', 'true');

      runner = await goOn(rerender, 'discover');
      expect(state.push).toHaveBeenLastCalledWith(PATHS.discover);
      expect(runner).toHaveAttribute('data-page', 'Discover');

      runner = await goOn(rerender, 'about');
      expect(onCardClick).toHaveBeenCalledTimes(1);
      expect(runner).toHaveAttribute('data-page', 'About');

      runner = await goOn(rerender, 'course');
      expect(state.push).toHaveBeenLastCalledWith(PATHS.course);
      expect(runner).toHaveAttribute('data-page', 'Course');
      expect(runner).toHaveAttribute('data-continues', 'false');
      expect(state.tour.markCompleted).not.toHaveBeenCalled();

      fireEvent.click(screen.getByText('finish'));
      expect(state.tour.markCompleted).toHaveBeenCalledTimes(1);
      expect(state.tour.markCompleted).toHaveBeenCalledWith(['product', 'course'], 'finished');
    });

    it('ends on Discover when there is no course to open', async () => {
      open('discover');
      render(<ProductTour />);
      expect(await startTour()).toHaveAttribute('data-continues', 'false');

      fireEvent.click(screen.getByText('finish'));
      expect(state.tour.markCompleted).toHaveBeenCalledWith(['product'], 'finished');
    });

    it('ends on the about page when the user cannot open the course', async () => {
      open('about');
      render(<ProductTour />);
      expect(await startTour()).toHaveAttribute('data-continues', 'false');

      fireEvent.click(screen.getByText('finish'));
      expect(state.push).not.toHaveBeenCalled();
      expect(state.tour.markCompleted).toHaveBeenCalledWith(['product'], 'finished');
    });

    it('ends on Home when Discover is turned off', async () => {
      vi.mocked(isDiscoverEnabled).mockReturnValue(false);
      render(<ProductTour />);
      expect(await startTour()).toHaveAttribute('data-continues', 'false');
    });

    it('waits for the next page to load its content', async () => {
      const { rerender } = render(<ProductTour />);
      await startTour();
      vi.useFakeTimers();
      fireEvent.click(screen.getByText('finish'));
      state.pathname = PATHS.discover;
      state.readyPage = null;
      rerender(<ProductTour />);

      await advance(TOUR_START_DELAY_MS + TOUR_START_RETRY_MS * 5);
      expect(steps.build).toHaveBeenCalledTimes(1);

      state.readyPage = 'discover';
      await advance(TOUR_START_RETRY_MS);
      expect(steps.build).toHaveBeenLastCalledWith(expect.objectContaining({ page: 'discover' }));
    });

    it('counts as finished when the next page never loads', async () => {
      render(<ProductTour />);
      await startTour();
      vi.useFakeTimers();
      fireEvent.click(screen.getByText('finish'));

      await advance(settleTime);

      expect(state.tour.markCompleted).toHaveBeenCalledTimes(1);
      expect(state.tour.markCompleted).toHaveBeenCalledWith(['product'], 'finished');
    });

    it('ends when the user leaves the page under it', async () => {
      const { rerender } = render(<ProductTour />);
      await startTour();

      state.pathname = '/platform/test-tenant/profile';
      rerender(<ProductTour />);

      expect(screen.queryByTestId('tour-runner')).not.toBeInTheDocument();
      expect(state.tour.markCompleted).toHaveBeenCalledWith(['product'], 'skipped');
    });

    it('shows the course part alone, once, to someone who opens a course directly', async () => {
      state.tour.completed.product = true;
      open('course');
      render(<ProductTour />);
      expect(await startTour()).toHaveAttribute('data-page', 'Course');

      fireEvent.click(screen.getByText('finish'));
      expect(state.tour.markCompleted).toHaveBeenCalledWith(['course'], 'finished');
    });

    it('stays quiet in a course once that part was seen', async () => {
      state.tour.completed.course = true;
      open('course');
      render(<ProductTour />);
      await advance(settleTime);
      expect(steps.build).not.toHaveBeenCalled();
    });
  });
});
