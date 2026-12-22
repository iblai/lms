import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockIsVisible = vi.fn();
const mockFindFooter = vi.fn();
vi.mock('../tour-targets', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../tour-targets')>()),
  isTourTargetVisible: (target: unknown) => mockIsVisible(target),
  findSidebarFooter: () => mockFindFooter(),
}));

import {
  buildTourSteps,
  filterVisibleTourSteps,
  tourAudience,
  type BuildTourStepsOptions,
} from '../tour-steps';

const build = (
  page: BuildTourStepsOptions['page'],
  {
    discoverEnabled = true,
    ...viewer
  }: Partial<BuildTourStepsOptions['viewer']> & { discoverEnabled?: boolean } = {},
) =>
  buildTourSteps({
    page,
    discoverEnabled,
    viewer: { isAdmin: false, isDepartmentAdmin: false, isWatcher: false, ...viewer },
  });
const ids = (steps: ReturnType<typeof buildTourSteps>) => steps.map((s) => s.id);

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  document.body.innerHTML = '';
});

describe('buildTourSteps: Home', () => {
  it('points a user at Discover only, without the obvious profile and search', () => {
    const steps = build('home');
    expect(ids(steps)).toEqual(['discover']);
    expect(steps[0]).toMatchObject({
      target: '[data-tour="discover"]',
      placement: 'right',
      isFixed: true,
    });
  });

  it('has nothing for a user without Discover', () => {
    expect(build('home', { discoverEnabled: false })).toEqual([]);
  });

  it('opens a course from Home for a user who has courses there, instead of Discover', () => {
    document.body.innerHTML = '<div data-tour="course-card" id="card"></div>';
    const steps = build('home');
    expect(ids(steps)).toEqual(['home-course']);
    expect(steps[0]).toMatchObject({ title: 'Open a course', skipScroll: false });
    expect((steps[0].target as () => HTMLElement | null)()?.id).toBe('card');
    expect(build('home', { isWatcher: true }).map((s) => s.id)).toEqual(['account', 'home-course']);
  });

  it('keeps the Discover page in the admin tour even with courses on Home', () => {
    document.body.innerHTML = '<div data-tour="course-card"></div>';
    expect(ids(build('home', { isAdmin: true })).at(-1)).toBe('discover');
  });

  it('shows an admin their tools, then Discover, which opens the next page', () => {
    const steps = build('home', { isAdmin: true });
    expect(ids(steps)).toEqual(['studio', 'certificates', 'analytics', 'account', 'discover']);
    expect(steps.slice(0, 3).map((s) => s.title)).toEqual(['Studio', 'Certificates', 'Analytics']);
    expect(steps.slice(0, 2).map((s) => s.target)).toEqual([
      '[data-tour="studio"]',
      '[data-tour="certificates"]',
    ]);
    expect(steps.slice(0, 4).every((s) => s.isFixed)).toBe(true);
    expect(steps[3]).toMatchObject({
      title: 'Manage your organization',
      placement: 'right-end',
      isFixed: true,
    });
    expect(steps[3].content).toMatch(/invite people/i);
  });

  it('shows a department admin their tools, without the organization step', () => {
    expect(ids(build('home', { isDepartmentAdmin: true }))).toEqual([
      'studio',
      'certificates',
      'analytics',
      'discover',
    ]);
  });

  it('finds the Analytics menu, which the SDK draws, by its name', () => {
    document.body.innerHTML = `
      <div data-slot="sidebar"><aside data-state="collapsed">
        <button aria-label="Studio"></button><button aria-label="Analytics" id="a"></button>
      </aside></div>`;
    const analytics = build('home', { isAdmin: true }).find((s) => s.id === 'analytics');
    expect((analytics?.target as () => HTMLElement | null)()?.id).toBe('a');
  });

  it('uses the watcher copy for a watcher who is not an admin', () => {
    const [account] = build('home', { isWatcher: true });
    expect(account.title).toBe('Management');
    expect(account.content).toMatch(/groups you watch/i);
    expect(
      build('home', { isAdmin: true, isWatcher: true }).find((s) => s.id === 'account')?.title,
    ).toBe('Manage your organization');
  });

  it('resolves the account target lazily through the sidebar footer lookup', () => {
    const footer = document.createElement('div');
    mockFindFooter.mockReturnValue(footer);
    const { target } = build('home', { isAdmin: true }).find((s) => s.id === 'account')!;
    expect((target as () => HTMLElement | null)()).toBe(footer);
  });
});

describe('buildTourSteps: Discover and the about page', () => {
  it('shows the filters, then the course it opens', () => {
    document.body.innerHTML = '<div data-tour="course-card" id="card"></div>';
    const steps = build('discover');
    expect(ids(steps)).toEqual(['discover-filters', 'course-card']);
    expect((steps[1].target as () => HTMLElement | null)()?.id).toBe('card');
    expect(steps[1].skipScroll).toBe(false);
  });

  it('walks the parts of the about page', () => {
    expect(ids(build('about'))).toEqual([
      'course-facts',
      'course-about',
      'course-syllabus',
      'course-cta',
    ]);
  });

  it('opens the tab each step is about', async () => {
    document.body.innerHTML = `
      <button data-tour="course-about"></button>
      <button data-tour="course-syllabus"></button>`;
    const opened: string[] = [];
    document.body.querySelectorAll('button').forEach((tab) => {
      tab.addEventListener('click', () => opened.push(tab.dataset.tour!));
    });
    const [facts, about, syllabus, cta] = build('about');

    await about.before?.({} as never);
    await syllabus.before?.({} as never);

    expect(opened).toEqual(['course-about', 'course-syllabus']);
    expect(facts.before).toBeUndefined();
    expect(cta.before).toBeUndefined();
  });

  it('offers to enroll from the tooltip only where the button enrolls', () => {
    document.body.innerHTML = '<button data-tour="course-cta" data-enrolls="true"></button>';
    const cta = build('about').at(-1);
    expect(cta?.content).toMatch(/Select Enroll Now/);
    expect(cta?.data).toEqual({ primaryLabel: 'Enroll Now' });

    document.body.innerHTML = '<button data-tour="course-cta" data-enrolls="false"></button>';
    expect(build('about').at(-1)?.data).toBeUndefined();
  });

  it('says what the button does for this user', () => {
    expect(build('about').at(-1)?.title).toBe('Join the course');
    document.body.innerHTML = '<button data-tour="course-cta" data-has-access="true"></button>';
    expect(build('about').at(-1)?.title).toBe('Start learning');
  });
});

describe('buildTourSteps: inside a course', () => {
  const ALL = 'agent course progress dates forum learning-info instructors admin'.split(' ');

  it('names the outline, then every tab the course has', () => {
    document.body.innerHTML = `<nav data-tour-tabs="${ALL.join(' ')}"></nav>`;
    const steps = build('course');
    expect(ids(steps)).toEqual(['course-outline', ...ALL.map((key) => `course-tab-${key}`)]);
    expect(steps.every((step) => !!step.title && !!step.content)).toBe(true);
  });

  it('never mentions a way to learn this course does not have', () => {
    document.body.innerHTML = '<nav data-tour-tabs="course progress"></nav>';
    const steps = build('course');
    expect(ids(steps)).toEqual(['course-outline', 'course-tab-course', 'course-tab-progress']);
    expect(steps.map((s) => `${s.title} ${s.content}`).join(' ')).not.toMatch(/agent|chat/i);
  });

  it('gives a tab it has no words for no step', () => {
    document.body.innerHTML = '<nav data-tour-tabs="course something-new"></nav>';
    expect(ids(build('course'))).toEqual(['course-outline', 'course-tab-course']);
  });
});

describe('filterVisibleTourSteps', () => {
  it('keeps only the steps whose target is on the page', () => {
    mockIsVisible.mockImplementation((target) => target === '[data-tour="course-about"]');
    expect(ids(filterVisibleTourSteps(build('about')))).toEqual(['course-about']);
    expect(mockIsVisible).toHaveBeenCalledTimes(4);
  });
});

describe('tourAudience', () => {
  it('gives platform and department admins the admin tour, and everyone else the user tour', () => {
    const viewer = { isAdmin: false, isDepartmentAdmin: false, isWatcher: false };
    expect(tourAudience({ ...viewer, isAdmin: true })).toBe('admin');
    expect(tourAudience({ ...viewer, isDepartmentAdmin: true })).toBe('admin');
    expect(tourAudience({ ...viewer, isWatcher: true })).toBe('user');
    expect(tourAudience(viewer)).toBe('user');
  });
});
