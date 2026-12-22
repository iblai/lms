import { test, expect, type Locator, type Page } from '@playwright/test';
import { gotoTenantPage, waitForAppShell } from '../utils/navigation';
import { saveTourOutcome, savedTourRecord } from '../utils/product-tour';

/**
 * Journey 38: Product Tour
 *
 * First-visit react-joyride tour that goes from page to page: Home (Studio,
 * Certificates and Analytics for admins, the organization tools for admins
 * and watchers, then a course on Home for users or Discover), the Discover
 * page for admins, the about page of a course it opens and, when the user can
 * open that course (or enrolls from the tour), its outline and every tab. Someone who opens a course directly gets
 * the in-course part alone. Admins get their own version of both. Whether each
 * was seen is stored on the user's metadata; the auth setup marks all there for the test user, so each
 * checkpoint replays with `?tour=1`.
 */

const tooltip = (page: Page) => page.getByTestId('product-tour-tooltip');
const progress = (page: Page) => page.getByTestId('product-tour-progress');

/** Course tabs the tour has words for; a custom Syllabus link has none. */
const COURSE_TABS = [
  'agent',
  'course',
  'progress',
  'dates',
  'forum',
  'learning-info',
  'instructors',
  'admin',
];

const STEP_ORDER = [
  'studio',
  'certificates',
  'analytics',
  'account',
  'home-course',
  'discover',
  'discover-filters',
  'course-card',
  'course-facts',
  'course-about',
  'course-syllabus',
  'course-cta',
  'course-outline',
  ...COURSE_TABS.map((key) => `course-tab-${key}`),
];

async function openTour(page: Page, subpath = 'home'): Promise<Locator> {
  await gotoTenantPage(page, `${subpath}?tour=1`, { timeout: 120_000 });
  await waitForAppShell(page);
  const tip = tooltip(page);
  await expect(tip).toBeVisible({ timeout: 60_000 });
  return tip;
}

const stepId = async (page: Page) => (await tooltip(page).getAttribute('data-step-id')) ?? '';

/** Press Next and wait for the following step, which may be on another page. */
async function next(page: Page): Promise<void> {
  const id = await stepId(page);
  await tooltip(page).getByRole('button', { name: 'Next' }).click();
  await expect(tooltip(page)).not.toHaveAttribute('data-step-id', id, { timeout: 75_000 });
}

/** Press Next until `id` shows. */
async function goToStep(page: Page, id: string): Promise<void> {
  while ((await stepId(page)) !== id) await next(page);
}

/** Press Next until the step that offers Done, and return every step seen. */
async function walkTour(page: Page): Promise<string[]> {
  const ids = [await stepId(page)];
  while (await tooltip(page).getByRole('button', { name: 'Next' }).isVisible()) {
    await next(page);
    const id = await stepId(page);
    ids.push(id);
    if (id === 'course-about' || id === 'course-syllabus') {
      // The step opens the tab it points at.
      await expect(page.locator(`[data-tour="${id}"]`)).toHaveAttribute('aria-pressed', 'true');
    }
  }
  return ids;
}

/** The tab steps the open course should get: one per tab it really has. */
async function expectedTabSteps(page: Page): Promise<string[]> {
  const keys = (await page.locator('[data-tour-tabs]').getAttribute('data-tour-tabs')) ?? '';
  return keys
    .split(' ')
    .filter((key) => COURSE_TABS.includes(key))
    .map((key) => `course-tab-${key}`);
}

test.describe('Journey 38: Product Tour', () => {
  test.setTimeout(300_000);

  test('CP-1: user opens the app with ?tour=1 and the tour starts on Home, past the obvious parts', async ({
    page,
  }) => {
    const tip = await openTour(page);
    expect(['studio', 'certificates', 'analytics', 'account', 'home-course', 'discover']).toContain(
      await stepId(page),
    );
    await expect(progress(page)).toHaveText(/^Home · 1 of \d+$/);
    await expect(tip.getByRole('button', { name: 'Back' })).toHaveCount(0);
    await expect(tip.getByRole('button', { name: 'Skip tour' })).toBeVisible();
    await expect(tip.getByRole('button', { name: 'Next' })).toBeVisible();
  });

  test('CP-2: user clicks Next on the last Home step and the tour opens the next page: a course on Home for a user, the Discover page for an admin', async ({
    page,
  }) => {
    const tip = await openTour(page);
    while (!['discover', 'home-course'].includes(await stepId(page))) await next(page);
    await expect(tip.getByRole('button', { name: 'Skip tour' })).toBeVisible();

    if ((await stepId(page)) === 'home-course') {
      await next(page);
      await expect(page).toHaveURL(/\/courses\//);
      await expect(progress(page)).toHaveText(/^About · 1 of \d+$/);
      return;
    }
    await next(page);
    await expect(page).toHaveURL(/\/discover$/);
    await expect(progress(page)).toHaveText(/^Discover · 1 of \d+$/);
  });

  test('CP-3: user clicks Back and returns to the previous step', async ({ page }) => {
    const tip = await openTour(page, 'discover');
    const first = await stepId(page);
    await next(page);

    await tip.getByRole('button', { name: 'Back' }).click();
    await expect(tip).toHaveAttribute('data-step-id', first);
    await expect(progress(page)).toHaveText(/ 1 of \d+$/);
  });

  test('CP-4: admin starts on their tools (Studio, …) and reaches the organization tools; a watcher gets the organization tools (skips for a learner)', async ({
    page,
  }) => {
    const tip = await openTour(page);
    const sidebar = page.getByRole('complementary').first();

    // The admin cluster (Management, …) sits in the sidebar footer and only
    // renders for admins and watchers; a learner has no account step.
    const management = sidebar.getByRole('button', { name: 'Management' });
    if (!(await management.isVisible({ timeout: 5_000 }).catch(() => false))) {
      test.skip();
      return;
    }

    // Studio is the first admin tool; only admins have it.
    if (await sidebar.locator('[data-tour="studio"]').isVisible()) {
      await expect(tip).toHaveAttribute('data-step-id', 'studio');
      await expect(tip).toContainText('Studio');
    }
    await goToStep(page, 'account');
    await expect(tip).toContainText(/Manage your organization|Management/);
  });

  test('CP-5: user walks from Home into a course, finishes the tour, and it stays dismissed on the next visit', async ({
    page,
  }) => {
    const tip = await openTour(page);
    const ids = await walkTour(page);

    expect(ids).toEqual(STEP_ORDER.filter((id) => ids.includes(id)));
    // Users open a course on Home; admins, and users without any there, go through Discover.
    expect(ids.includes('home-course') || ids.includes('discover')).toBe(true);
    // Never enroll the test user: a tour that offers to stops being checked here.
    if (await tip.getByRole('button', { name: 'Enroll Now' }).isVisible()) {
      test.skip(true, 'the course the tour opened would enroll the test user');
      return;
    }
    if (ids.includes('course-card') || ids.includes('home-course')) {
      expect(ids).toContain('course-about');
      expect(ids).toContain('course-cta');
    }
    const wentInside = ids.includes('course-outline');
    if (wentInside) {
      await expect(page).toHaveURL(/\/course-content\//);
      expect(ids.filter((id) => id.startsWith('course-tab-'))).toEqual(
        await expectedTabSteps(page),
      );
    }
    await expect(tip.getByRole('button', { name: 'Skip tour' })).toHaveCount(0);

    const saved = await saveTourOutcome(page, () =>
      tip.getByRole('button', { name: 'Done' }).click(),
    );
    await expect(tip).toHaveCount(0);
    expect(savedTourRecord(saved, 'product')?.status).toBe('finished');
    if (wentInside) expect(savedTourRecord(saved, 'course')?.status).toBe('finished');

    // Without ?tour=1 the finished tour must not come back.
    await gotoTenantPage(page, 'home', { timeout: 120_000 });
    await waitForAppShell(page);
    await page.waitForTimeout(4_000); // past the tour's start grace period
    await expect(tooltip(page)).toHaveCount(0);
  });

  test('CP-6: user closes the tour with the X and it is saved to the user metadata as skipped', async ({
    page,
  }) => {
    const tip = await openTour(page);

    const saved = await saveTourOutcome(page, () =>
      tip.getByRole('button', { name: 'Close tour' }).click(),
    );
    await expect(tip).toHaveCount(0);
    expect(savedTourRecord(saved, 'product')?.status).toBe('skipped');
  });

  test('CP-7: user opens a course directly and gets the in-course part alone: the outline, then the tabs the course has', async ({
    page,
  }) => {
    await gotoTenantPage(page, 'discover', { timeout: 120_000 });
    await expect(page.locator('[data-tour-page="discover"]')).toBeVisible({ timeout: 120_000 });
    const enrolled = page.locator('[data-tour="course-card"][data-enrolled="true"]').first();
    if (!(await enrolled.isVisible())) {
      test.skip(true, 'the test user is not enrolled in a course on the first Discover page');
      return;
    }
    await enrolled.click();
    await page.waitForURL(/\/courses\//, { timeout: 60_000 });
    const courseId = new URL(page.url()).pathname.split('/courses/')[1];

    const tip = await openTour(page, `course-content/${courseId}/progress`);
    await expect(progress(page)).toHaveText(/^Course · 1 of \d+$/);
    expect(await walkTour(page)).toEqual(['course-outline', ...(await expectedTabSteps(page))]);

    const saved = await saveTourOutcome(page, () =>
      tip.getByRole('button', { name: 'Done' }).click(),
    );
    expect(savedTourRecord(saved, 'course')?.status).toBe('finished');
    await expect(tip).toHaveCount(0);
  });
});
