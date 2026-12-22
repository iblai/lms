import type { Step } from 'react-joyride';

import {
  canEnrollInCourse,
  canOpenCourse,
  findCourseCard,
  findCourseTab,
  findSidebarFooter,
  findSidebarMenu,
  isTourTargetVisible,
  listCourseTabs,
  TOUR_TARGET,
  tourSelector,
  type TourPageId,
  type TourTargetId,
} from './tour-targets';

export type TourStep = Step & { id: string };

export type TourViewer = {
  /** Platform admin (from the department-member check). */
  isAdmin: boolean;
  /** Department admin: like platform admins, they get Studio and Certificates. */
  isDepartmentAdmin: boolean;
  /** Holds the watcher RBAC resource (`/watchedgroups/#list`). */
  isWatcher: boolean;
};

export type BuildTourStepsOptions = {
  page: TourPageId;
  viewer: TourViewer;
  /** Same gate the navbar search box and the sidebar Discover row use. */
  discoverEnabled: boolean;
};

/**
 * Admins get the admin tour, with the tools only they have, and everyone else
 * the user tour. Each is remembered on its own record (see `tourMetadataKey`).
 */
export type TourAudience = 'admin' | 'user';

export function tourAudience(viewer: TourViewer): TourAudience {
  return viewer.isAdmin || viewer.isDepartmentAdmin ? 'admin' : 'user';
}

/** Shown beside the step counter, which counts the steps of the current page. */
export const TOUR_PAGE_LABEL: Record<TourPageId, string> = {
  home: 'Home',
  discover: 'Discover',
  about: 'About',
  course: 'Course',
};

const ADMIN_ACCOUNT_COPY = {
  title: 'Manage your organization',
  content:
    'Invite people, manage members and groups, connect integrations, and change advanced settings from the tools at the bottom of the sidebar.',
};

const WATCHER_ACCOUNT_COPY = {
  title: 'Management',
  content: 'Keep up with the groups you watch from Management, at the bottom of the sidebar.',
};

/** Keyed like the tabs of `CourseContentTabs`; a tab without copy gets no step. */
const COURSE_TAB_COPY: Record<string, { title: string; content: string }> = {
  agent: {
    title: 'Agent',
    content: 'Learn by chatting. The agent teaches you the lesson and answers your questions.',
  },
  course: {
    title: 'Course',
    content: 'Go through the same lesson on your own: read, watch, and do the exercises.',
  },
  progress: {
    title: 'Progress',
    content: 'See how much of the course you have finished and how you scored.',
  },
  dates: {
    title: 'Dates',
    content: 'Check what is due and when.',
  },
  forum: {
    title: 'Discussions',
    content: 'Ask questions and talk with the other people taking this course.',
  },
  'learning-info': {
    title: 'Learning Info',
    content: 'Read what you will be able to do by the end of the course.',
  },
  instructors: {
    title: 'Instructors',
    content: 'Meet the people who teach this course.',
  },
  admin: {
    title: 'Administration',
    content: 'Manage the people in this course, their grades, and the course settings.',
  },
};

/** The admin tools in the sidebar, each a step when the admin has it. */
function adminToolSteps(): TourStep[] {
  const sidebarStep = { placement: 'right', isFixed: true } as const;
  return [
    {
      id: 'studio',
      target: tourSelector(TOUR_TARGET.studio),
      ...sidebarStep,
      title: 'Studio',
      content: 'Create courses and edit what is in them.',
    },
    {
      id: 'certificates',
      target: tourSelector(TOUR_TARGET.certificates),
      ...sidebarStep,
      title: 'Certificates',
      content: 'Create the certificates people receive for finishing a course.',
    },
    {
      id: 'analytics',
      target: () => findSidebarMenu('Analytics'),
      ...sidebarStep,
      title: 'Analytics',
      content: 'See who is learning, how each course is doing, and what people ask.',
    },
  ];
}

/**
 * Where Home leads: users with courses on Home open one there, admins (and
 * anyone without courses on Home) go to the Discover page.
 */
export function homeLeadsTo(
  viewer: TourViewer,
  discoverEnabled: boolean,
): 'about' | 'discover' | null {
  if (tourAudience(viewer) === 'user' && findCourseCard()) return 'about';
  return discoverEnabled ? 'discover' : null;
}

function homeSteps({ viewer, discoverEnabled }: BuildTourStepsOptions): TourStep[] {
  const steps: TourStep[] = tourAudience(viewer) === 'admin' ? adminToolSteps() : [];
  if (viewer.isAdmin || viewer.isWatcher) {
    steps.push({
      id: 'account',
      target: () => findSidebarFooter(),
      placement: 'right-end',
      isFixed: true,
      ...(viewer.isAdmin ? ADMIN_ACCOUNT_COPY : WATCHER_ACCOUNT_COPY),
    });
  }
  // Last: its Next button opens the course, or the Discover page.
  const leadsTo = homeLeadsTo(viewer, discoverEnabled);
  if (leadsTo === 'about') {
    steps.push({
      id: 'home-course',
      target: () => findCourseCard(),
      placement: 'auto',
      skipScroll: false,
      title: 'Open a course',
      content: 'Your courses are here. Select one to read about it. Let’s open this one.',
    });
  } else if (leadsTo === 'discover') {
    steps.push({
      id: 'discover',
      target: tourSelector(TOUR_TARGET.discover),
      placement: 'right',
      // The sidebar rail is position: fixed.
      isFixed: true,
      title: 'Discover',
      content: 'Every course, program, and pathway open to you is in here. Let’s take a look.',
    });
  }
  return steps;
}

function discoverSteps(): TourStep[] {
  return [
    {
      id: 'discover-filters',
      target: tourSelector(TOUR_TARGET.discoverFilters),
      placement: 'right-start',
      title: 'Find what fits you',
      content: 'Narrow the list by type, topic, or level, or show only what you are enrolled in.',
    },
    {
      id: 'course-card',
      target: () => findCourseCard(),
      placement: 'auto',
      skipScroll: false,
      title: 'Open a course',
      content: 'Select a card to read about the course before you join. Let’s open this one.',
    },
  ];
}

/** Opens the about-page tab a step points at, so its content shows behind the step. */
const openTab = (id: TourTargetId) => async () => {
  document.querySelector<HTMLElement>(tourSelector(id))?.click();
};

function aboutSteps(): TourStep[] {
  return [
    {
      id: 'course-facts',
      target: tourSelector(TOUR_TARGET.courseFacts),
      placement: 'auto',
      skipScroll: false,
      title: 'Key facts',
      content: 'Check the essentials first, such as the price, the pace, and the dates.',
    },
    {
      id: 'course-about',
      target: tourSelector(TOUR_TARGET.courseAbout),
      before: openTab(TOUR_TARGET.courseAbout),
      placement: 'auto',
      skipScroll: false,
      title: 'About',
      content: 'Read what the course covers, what you will learn, and who teaches it.',
    },
    {
      id: 'course-syllabus',
      target: tourSelector(TOUR_TARGET.courseSyllabus),
      before: openTab(TOUR_TARGET.courseSyllabus),
      placement: 'auto',
      skipScroll: false,
      title: 'Syllabus',
      content: 'See every section and lesson before you start.',
    },
    {
      id: 'course-cta',
      target: tourSelector(TOUR_TARGET.courseCta),
      placement: 'auto',
      skipScroll: false,
      ...(canOpenCourse()
        ? {
            title: 'Start learning',
            content: 'You already have access, so this button opens the course. Let’s look inside.',
          }
        : canEnrollInCourse()
          ? {
              title: 'Join the course',
              content:
                'Enroll to get in. Select Enroll Now to join, and the tour carries on inside the course.',
              data: { primaryLabel: 'Enroll Now' },
            }
          : {
              title: 'Join the course',
              content:
                'This button shows how to get in. Once you have access, it opens the course.',
            }),
    },
  ];
}

function courseSteps(): TourStep[] {
  return [
    {
      id: 'course-outline',
      target: tourSelector(TOUR_TARGET.courseOutline),
      placement: 'right-start',
      title: 'Course outline',
      content:
        'Every section and lesson, with a check on what you have finished. Pick any to open it.',
    },
    ...listCourseTabs()
      .filter((key) => key in COURSE_TAB_COPY)
      .map(
        (key): TourStep => ({
          id: `course-tab-${key}`,
          target: () => findCourseTab(key),
          placement: 'bottom',
          ...COURSE_TAB_COPY[key],
        }),
      ),
  ];
}

/** The steps of one page. The tour walks the pages in order: see `ProductTour`. */
export function buildTourSteps(options: BuildTourStepsOptions): TourStep[] {
  switch (options.page) {
    case 'home':
      return homeSteps(options);
    case 'discover':
      return discoverSteps();
    case 'about':
      return aboutSteps();
    case 'course':
      return courseSteps();
  }
}

/** Drop steps whose target isn't on the page, so "n of N" counts only real steps. */
export function filterVisibleTourSteps(steps: TourStep[]): TourStep[] {
  return steps.filter((step) => isTourTargetVisible(step.target));
}
