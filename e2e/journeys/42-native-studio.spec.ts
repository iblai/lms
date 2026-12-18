import { test, expect, type Page } from '@playwright/test';
import { logger } from '@iblai/iblai-js/playwright';
import { getCurrentTenant, gotoTenantPage, waitForAppShell } from '../utils/navigation';

/**
 * Journey 42: Native Studio
 *
 * The sidebar's Studio entry opens Studio inside the LMS instead of the Studio
 * host: the tenant's courses and programs as catalog cards with the catalog's
 * filters and the entry points to create either, and, per course, the details
 * form, the embedded Studio outline and the course administration pages behind
 * one section nav.
 *
 * Nothing here creates, saves or deletes anything: the creation dialogs are
 * cancelled, the details form is edited without saving and the delete endpoint
 * is mocked, so the journey leaves the tenant's catalog as it found it.
 */

const studioHome = (page: Page) => page.getByTestId('studio-home');
const cards = (page: Page) => studioHome(page).getByTestId('discover-content-card');
const courseShell = (page: Page) => page.getByTestId('studio-course-shell');
const sectionNav = (page: Page) => page.getByTestId('course-admin-nav');

/** Opens the Studio home; false when this account has no Studio access. */
async function openStudio(page: Page): Promise<boolean> {
  await gotoTenantPage(page, 'studio', { timeout: 120_000 });
  await waitForAppShell(page);
  return studioHome(page)
    .waitFor({ state: 'visible', timeout: 120_000 })
    .then(() => true)
    .catch(() => false);
}

/** Waits for the card grid to settle; true when at least one card is listed. */
async function waitForCards(page: Page): Promise<boolean> {
  await expect(page.getByTestId('skeleton-multiplier').first()).toBeHidden({ timeout: 120_000 });
  return cards(page)
    .first()
    .waitFor({ state: 'visible', timeout: 60_000 })
    .then(() => true)
    .catch(() => false);
}

/** Opens the first listed course in Studio; false when the tenant has none. */
async function openFirstCourse(page: Page): Promise<boolean> {
  if (!(await openStudio(page))) return false;
  if (!(await waitForCards(page))) return false;
  await cards(page).first().click();
  await expect(courseShell(page)).toBeVisible({ timeout: 120_000 });
  return true;
}

/**
 * Answers every course delete from here, so none reaches DM. Never unroute it:
 * call it again for another answer, the latest one wins.
 */
async function mockCourseDelete(page: Page, status: number, body: object) {
  const requests: { course_key?: string }[] = [];
  await page.route(/\/manage\/course\/delete/, async (route) => {
    const headers = {
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'authorization, content-type',
    };
    if (route.request().method() === 'OPTIONS') {
      await route.fulfill({ status: 204, headers });
      return;
    }
    requests.push(route.request().postDataJSON());
    await route.fulfill({ status, headers, json: body });
  });
  return requests;
}

test.describe('Journey 42: Native Studio', () => {
  test.setTimeout(300_000);

  test('CP-1: admin opens Studio from the sidebar and stays inside the LMS', async ({ page }) => {
    const tenant = await getCurrentTenant(page);
    await gotoTenantPage(page, 'home', { timeout: 120_000 });
    await waitForAppShell(page);

    const studioEntry = page.getByRole('button', { name: 'Studio', exact: true }).first();
    const available = await studioEntry
      .waitFor({ state: 'visible', timeout: 120_000 })
      .then(() => true)
      .catch(() => false);
    if (!available) {
      logger.info('No Studio entry in the sidebar for this account — skipping');
      test.skip();
      return;
    }

    const pagesBefore = page.context().pages().length;
    await studioEntry.click();
    await expect(page).toHaveURL(new RegExp(`/platform/${tenant}/studio$`), { timeout: 60_000 });
    await expect(studioHome(page)).toBeVisible({ timeout: 120_000 });
    await expect(page.getByTestId('navbar-page-title')).toHaveText('Studio');
    expect(page.context().pages()).toHaveLength(pagesBefore);
  });

  test('CP-2/CP-3: admin browses the course cards with the catalog filters and opens the create-course dialog', async ({
    page,
  }) => {
    if (!(await openStudio(page))) {
      logger.info('Studio is not available to this account — skipping');
      test.skip();
      return;
    }

    const filters = page.getByTestId('studio-filters');
    await expect(filters).toBeVisible();
    await expect(filters.getByRole('checkbox', { name: 'Courses' })).toBeChecked();
    if (await waitForCards(page)) {
      await expect(cards(page).first()).toContainText(/course/i);
      await expect(
        page.getByTestId('studio-filters').getByTestId('facet-filter').first(),
      ).toBeVisible({ timeout: 60_000 });
      await page.getByLabel('Search courses').fill('zzz-no-such-course-zzz');
      await expect(page.getByText('No courses match your filters.')).toBeVisible({
        timeout: 60_000,
      });
      await page.getByLabel('Search courses').fill('');
      await expect(cards(page).first()).toBeVisible({ timeout: 60_000 });
    } else {
      await expect(page.getByText('No courses yet.')).toBeVisible();
    }

    await page.getByRole('button', { name: 'Create Course' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Course name *')).toBeVisible();
    await expect(dialog.getByLabel('Description *')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test('CP-4: admin narrows the Content filter to Programs and opens the create-program dialog', async ({
    page,
  }) => {
    if (!(await openStudio(page))) {
      logger.info('Studio is not available to this account — skipping');
      test.skip();
      return;
    }

    const filters = page.getByTestId('studio-filters');
    // The boxes mirror the `content` query param, which only flips once the
    // router has replaced the URL, so check()/uncheck() (which assert the state
    // right after the click) would fail; click and wait for the URL instead.
    await filters.getByRole('checkbox', { name: 'Programs' }).click();
    await expect(page).toHaveURL(/\/studio\?content=courses,programs$/, { timeout: 60_000 });
    await filters.getByRole('checkbox', { name: 'Courses' }).click();
    await expect(page).toHaveURL(/\/studio\?content=programs$/, { timeout: 60_000 });
    await expect(filters.getByRole('checkbox', { name: 'Courses' })).not.toBeChecked();
    await expect(filters.getByRole('checkbox', { name: 'Programs' })).toBeChecked();
    await expect(filters.getByRole('checkbox', { name: 'Programs' })).toBeDisabled();
    // The grid keeps showing the course cards, with no skeleton, until the
    // programs search answers, so wait for the switch itself, not for any card.
    await expect(
      cards(page)
        .filter({ hasText: /^program/i })
        .first()
        .or(page.getByText('No programs yet.')),
    ).toBeVisible({ timeout: 120_000 });
    await expect(cards(page).filter({ hasText: /^course/i })).toHaveCount(0);

    await page.getByRole('button', { name: 'Create Program' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Program name *').fill('E2E Sample Program');
    await expect(dialog.getByLabel('Program ID *')).toHaveValue('e2e-sample-program');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test('CP-5/CP-6: admin opens a course in Studio and edits its details form', async ({ page }) => {
    if (!(await openFirstCourse(page))) {
      logger.info('No course available in Studio for this account — skipping');
      test.skip();
      return;
    }

    await expect(page).toHaveURL(/\/studio\/courses\/[^/]+\/details$/);
    await expect(
      courseShell(page).getByRole('link', { name: 'Studio', exact: true }),
    ).toBeVisible();
    for (const section of ['Details', 'Outline', 'Grades', 'Settings']) {
      await expect(
        sectionNav(page).getByRole('link', { name: section, exact: true }),
      ).toBeVisible();
    }
    await expect(
      sectionNav(page).getByRole('link', { name: 'Details', exact: true }),
    ).toHaveAttribute('aria-current', 'page');

    const form = page.getByTestId('course-details-form');
    await expect(form).toBeVisible({ timeout: 120_000 });
    for (const section of [
      'basic',
      'schedule',
      'pacing',
      'details',
      'metadata',
      'marketing',
      'learning-outcomes',
      'instructors',
      'requirements',
      'agent',
    ]) {
      await expect(page.getByTestId(`course-details-${section}`)).toBeVisible();
    }
    const save = form.getByRole('button', { name: 'Save Changes' });
    await expect(save).toBeDisabled();
    const subtitle = form.getByLabel('Course Subtitle');
    const original = await subtitle.inputValue();
    await subtitle.fill(`${original} (edited)`);
    await expect(save).toBeEnabled();
    await form.getByRole('button', { name: 'Discard Changes' }).click();
    await expect(subtitle).toHaveValue(original);
    await expect(save).toBeDisabled();
  });

  test('CP-7: the Outline section embeds the Studio course page through the edX SSO login', async ({
    page,
  }) => {
    if (!(await openFirstCourse(page))) {
      logger.info('No course available in Studio for this account — skipping');
      test.skip();
      return;
    }

    await sectionNav(page).getByRole('link', { name: 'Outline', exact: true }).click();
    await expect(page).toHaveURL(/\/studio\/courses\/[^/]+\/outline$/, { timeout: 60_000 });

    const frame = page.getByTestId('studio-frame');
    await expect(frame).toBeVisible({ timeout: 120_000 });
    await expect(frame.locator('iframe')).toHaveAttribute(
      'src',
      /\/ibl\/ai\/sso\/backend\/edx\/login\?code=[^&]+&redirect_url=[^&]*%2Fcourse%2Fcourse-v1/,
      { timeout: 60_000 },
    );
  });

  test('CP-8: the Settings section shows the course configuration and the breadcrumb returns to Studio', async ({
    page,
  }) => {
    if (!(await openFirstCourse(page))) {
      logger.info('No course available in Studio for this account — skipping');
      test.skip();
      return;
    }

    await sectionNav(page).getByRole('link', { name: 'Settings', exact: true }).click();
    await expect(page).toHaveURL(/\/studio\/courses\/[^/]+\/configuration$/, { timeout: 60_000 });
    await expect(page.getByTestId('configuration-tab')).toBeVisible({ timeout: 120_000 });
    await expect(courseShell(page)).toBeVisible();

    await courseShell(page).getByRole('link', { name: 'Studio', exact: true }).click();
    await expect(page).toHaveURL(/\/studio$/, { timeout: 60_000 });
    await expect(studioHome(page)).toBeVisible({ timeout: 60_000 });
  });

  test('CP-9/CP-10: admin deletes a course from its Studio page only after confirming, and a refused delete stays there', async ({
    page,
  }) => {
    if (!(await openStudio(page)) || !(await waitForCards(page))) {
      logger.info('No course available in Studio for this account — skipping');
      test.skip();
      return;
    }
    await expect(studioHome(page).getByRole('button', { name: /^Delete/ })).toHaveCount(0);
    const listed = await cards(page).count();

    await cards(page).first().click();
    await expect(courseShell(page)).toBeVisible({ timeout: 120_000 });
    const deleteCourse = courseShell(page).getByRole('button', { name: 'Delete Course' });
    if (!(await deleteCourse.isVisible())) {
      logger.info('This account may not delete this course — skipping');
      test.skip();
      return;
    }

    const dialog = page.getByTestId('delete-course-dialog');
    const refused = await mockCourseDelete(page, 403, {
      detail: 'You do not have permission to perform this action.',
    });

    await deleteCourse.click();
    await expect(dialog).toContainText('This permanently deletes the course');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    expect(refused).toHaveLength(0);

    await deleteCourse.click();
    await dialog.getByRole('button', { name: 'Delete Course' }).click();
    await expect(dialog.getByRole('alert')).toContainText('You do not have permission');
    expect(refused).toHaveLength(1);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(courseShell(page)).toBeVisible();

    const accepted = await mockCourseDelete(page, 200, { message: 'deleted' });
    await deleteCourse.click();
    await dialog.getByRole('button', { name: 'Delete Course' }).click();
    await expect(page.getByText('Course deleted')).toBeVisible();
    await expect(page).toHaveURL(/\/studio$/, { timeout: 60_000 });
    await expect(studioHome(page)).toBeVisible({ timeout: 60_000 });
    await expect(cards(page)).toHaveCount(listed - 1, { timeout: 60_000 });
    expect(accepted).toHaveLength(1);
    expect(accepted[0].course_key).toMatch(/^course-v1:/);
  });
});
