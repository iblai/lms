import { test, expect } from '@playwright/test';
import { logger } from '@iblai/iblai-js/playwright';
import {
  gotoTenantPage,
  openFirstProfileProgram,
  waitForAppShell,
  waitForProgramPage,
} from '../utils/navigation';

/**
 * Journey 32: Program Detail Page (/programs/[program_id])
 *
 * Validates the new program detail page reached from two entry points:
 *  - Profile > Programs (program-card click)
 *  - Discover (discover-content-card click on a program-type card)
 */
test.describe('Journey 32: Program Detail Page', () => {
  test.setTimeout(200_000);

  test.beforeEach(async ({ page }) => {
    await gotoTenantPage(page, 'home', { timeout: 120_000 });
    await waitForAppShell(page);
  });

  test('CP-1: Opens program page from profile > programs card', async ({ page }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs in profile — skipping');
      return;
    }
    expect(page.url()).toMatch(/\/programs\/[^/]+$/);
    logger.info(`Opened program page from profile: ${page.url()}`);
  });

  test('CP-2: Opens program page from discover program card', async ({ page }) => {
    await gotoTenantPage(page, 'discover', { timeout: 120_000 });
    await waitForAppShell(page);

    const allCards = page.getByTestId('discover-content-card');
    const empty = page.getByText(/no (enrolled |recommended )?content found/i).first();
    await expect(allCards.first().or(empty)).toBeVisible({ timeout: 120_000 });

    // Each card has a small uppercase badge in the bottom-left displaying
    // its contentType (course | pathway | program). Filter to the program badge.
    const programCard = allCards
      .filter({
        has: page.locator('div.uppercase', { hasText: /^program$/i }),
      })
      .first();

    const hasProgramCard = await programCard.isVisible({ timeout: 10_000 }).catch(() => false);
    if (!hasProgramCard) {
      test.skip(true, 'No program-type content cards in discover — skipping');
      return;
    }

    const cardText = await programCard.innerText();
    await programCard.click();
    await page.waitForURL(/\/programs\/[^/]+$/, { timeout: 60_000 });
    await waitForProgramPage(page);
    logger.info(`Opened program page from discover: ${page.url()}`);

    // Discover lists programs the viewer may not be enrolled in, so the navbar
    // must name the program from the catalog rather than echo its URL id.
    await expect
      .poll(
        async () =>
          cardText.includes(
            ((await page.getByTestId('navbar-page-title').textContent()) ?? '').trim(),
          ),
        {
          timeout: 30_000,
        },
      )
      .toBe(true);
  });

  test('CP-3: Program name and card image are visible', async ({ page }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs in profile');
      return;
    }

    const name = page.getByTestId('navbar-page-title');
    await expect(name).toBeVisible();
    const nameText = (await name.textContent())?.trim() ?? '';
    expect(nameText.length).toBeGreaterThan(0);
    await expect(page.getByTestId('program-hero-title')).toHaveText(nameText);

    await expect(page.getByTestId('program-page-card-image')).toBeVisible({
      timeout: 10_000,
    });
  });

  test('CP-4: Admin sees About, Courses, and Settings tabs', async ({ page }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    const settingsTab = page.getByTestId('settings-tab');
    const isAdminView = await settingsTab.isVisible({ timeout: 10_000 }).catch(() => false);
    if (!isAdminView) {
      test.skip(true, 'Settings tab not shown — non-admin or platform_key mismatch');
      return;
    }

    await expect(page.getByTestId('about-tab')).toBeVisible();
    await expect(page.getByTestId('courses-tab')).toBeVisible();
    await expect(page.getByTestId('settings-tab')).toBeVisible();

    // About is the default tab
    await expect(page.getByTestId('about-tab')).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('about-tab-content')).toBeVisible();
  });

  test('CP-5: Tab switching About → Courses → Settings updates content', async ({ page }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    if (
      !(await page
        .getByTestId('settings-tab')
        .isVisible({ timeout: 10_000 })
        .catch(() => false))
    ) {
      test.skip(true, 'Settings tab not shown — non-admin view');
      return;
    }

    const aboutTab = page.getByTestId('about-tab');
    const coursesTab = page.getByTestId('courses-tab');
    const settingsTab = page.getByTestId('settings-tab');

    await expect(aboutTab).toHaveAttribute('aria-selected', 'true');

    await coursesTab.click();
    await expect(coursesTab).toHaveAttribute('aria-selected', 'true');
    await expect(aboutTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByTestId('courses-tab-content')).toBeVisible();

    await settingsTab.click();
    await expect(settingsTab).toHaveAttribute('aria-selected', 'true');
    await expect(coursesTab).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByTestId('settings-tab-content')).toBeVisible({
      timeout: 30_000,
    });
  });

  test('CP-6: Settings form sections render for admin', async ({ page }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    const settingsTab = page.getByTestId('settings-tab');
    if (!(await settingsTab.isVisible({ timeout: 10_000 }).catch(() => false))) {
      test.skip(true, 'Settings tab not visible (non-admin or platform mismatch)');
      return;
    }

    await settingsTab.click();
    await expect(page.getByTestId('settings-tab-content')).toBeVisible({
      timeout: 30_000,
    });

    const sections = [
      'basic-information-section',
      'pricing-dates-section',
      'visibility-access-section',
      'images-section',
      'social-promotion-section',
    ];
    for (const id of sections) {
      await expect(page.getByTestId(id)).toBeVisible({ timeout: 10_000 });
    }
    await expect(page.getByTestId('save-settings-button')).toBeVisible();
  });

  test('CP-7: Every viewer gets About and Courses tabs; the Courses tab lists the courses', async ({
    page,
  }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    await expect(page.getByTestId('about-tab')).toHaveAttribute('aria-selected', 'true');
    await page.getByTestId('courses-tab').click();
    await expect(page.getByTestId('courses-tab-content')).toBeVisible();
    // Admins get the course editor instead of the learner cards.
    const firstCourse = page.getByTestId('course-card-0');
    const emptyCourses = page.getByText('No courses found under this program.');
    const editor = page.getByTestId('program-courses-editor');
    await expect(firstCourse.or(emptyCourses).or(editor)).toBeVisible({ timeout: 30_000 });
  });

  test('CP-8: Course card click navigates to /courses/... (learner list or admin editor)', async ({
    page,
  }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    if (
      await page
        .getByTestId('program-tabs')
        .isVisible({ timeout: 5_000 })
        .catch(() => false)
    ) {
      await page.getByTestId('courses-tab').click();
      await expect(page.getByTestId('courses-tab-content')).toBeVisible();
    }

    const firstCourse = page
      .getByTestId('course-card-0')
      .or(
        page
          .getByRole('list', { name: 'Program courses' })
          .getByTestId('discover-content-card')
          .first(),
      );
    if (!(await firstCourse.isVisible({ timeout: 10_000 }).catch(() => false))) {
      test.skip(true, 'No courses in this program');
      return;
    }

    await firstCourse.click();
    await page.waitForURL(/\/courses\/[^/]+$/, { timeout: 60_000 });
    expect(page.url()).toContain('/courses/');
  });

  test('CP-9: CTA button visible for non-enrolled / paywalled users', async ({ page }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    // CTA only renders when user is not enrolled or lacks monetization access.
    const cta = page.getByTestId('program-page-cta');
    const hasCta = await cta.isVisible({ timeout: 10_000 }).catch(() => false);

    if (!hasCta) {
      logger.info('No CTA — user already enrolled with access');
      return;
    }

    const label = (await cta.textContent())?.trim() ?? '';
    expect(label).toMatch(/Enroll Now|Purchase Now|Enrolling/i);
    await expect(cta).toBeEnabled();
  });

  test('CP-10: Direct navigation to /programs/[id] renders the page', async ({ page }) => {
    // First navigate via profile to discover a real program id we can revisit
    await gotoTenantPage(page, 'profile/programs', { timeout: 120_000 });
    await waitForAppShell(page);

    const card = page.getByTestId('program-card').first();
    if (!(await card.isVisible({ timeout: 60_000 }).catch(() => false))) {
      test.skip(true, 'No programs to derive an id from');
      return;
    }
    await card.click();
    await page.waitForURL(/\/programs\/[^/]+$/, { timeout: 60_000 });
    const url = page.url();
    await waitForProgramPage(page);

    // Now hit the URL directly in a fresh navigation
    await gotoTenantPage(page, 'home', { timeout: 120_000 });
    await waitForAppShell(page);
    await page.goto(url, { timeout: 120_000 });
    await waitForAppShell(page);
    await waitForProgramPage(page);
    expect(page.url()).toBe(url);
  });

  test('CP-12: Admin adds a course to the program from the Courses tab, as in Studio', async ({
    page,
  }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }
    if (
      !(await page
        .getByTestId('settings-tab')
        .isVisible({ timeout: 10_000 })
        .catch(() => false))
    ) {
      test.skip(true, 'Admin view not shown — non-admin or platform mismatch');
      return;
    }

    await page.getByTestId('courses-tab').click();
    const editor = page.getByTestId('program-courses-editor');
    await expect(editor).toBeVisible({ timeout: 60_000 });
    const rows = editor.getByRole('list', { name: 'Program courses' }).getByRole('listitem');
    const before = await rows.count();

    await editor.getByRole('button', { name: 'Add Course' }).click();
    const candidates = page.getByRole('listbox', { name: 'Courses to add' }).getByRole('option');
    if (
      !(await candidates
        .first()
        .isVisible({ timeout: 30_000 })
        .catch(() => false))
    ) {
      test.skip(true, 'No other course to add to this program');
      return;
    }
    await candidates.first().click();
    await expect(rows).toHaveCount(before + 1);
    await expect(editor.getByRole('button', { name: 'Save Changes' })).toBeEnabled();

    // Discarded so the program is left as it was.
    await editor.getByRole('button', { name: 'Discard Changes' }).click();
    await expect(rows).toHaveCount(before);
    await expect(editor.getByRole('button', { name: 'Save Changes' })).toBeHidden();
  });

  test('CP-13: Sellers get a Monetization tab after Settings that sells this program', async ({
    page,
  }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs');
      return;
    }

    const monetizationTab = page.getByTestId('monetization-tab');
    // The tab appears once the platform permissions load, which do not block the page.
    try {
      await expect(monetizationTab).toBeVisible({ timeout: 30_000 });
    } catch {
      test.skip(true, 'Monetization tab not shown — viewer cannot sell or platform mismatch');
      return;
    }

    await monetizationTab.click();
    await expect(monetizationTab).toHaveAttribute('aria-selected', 'true');
    const content = page.getByTestId('monetization-tab-content');
    // The selling wizard and the owner's Stripe setup share this heading; other
    // sellers are told to ask the owner while Stripe is not ready.
    await expect(
      content
        .getByRole('heading', { name: 'Sell Access to this Program' })
        .or(content.getByText(/Stripe isn't connected for this (?:organization|platform)/)),
    ).toBeVisible({ timeout: 60_000 });
  });

  test('CP-11: About section with the description and course overview is shown to every viewer', async ({
    page,
  }) => {
    const opened = await openFirstProfileProgram(page);
    if (!opened) {
      test.skip(true, 'No programs in profile — skipping');
      return;
    }
    const about = page.getByTestId('program-about');
    await expect(about).toBeVisible({ timeout: 60_000 });
    await expect(about.getByRole('heading', { name: 'About this program' })).toBeVisible();

    const series = about.getByTestId('program-course-series');
    await expect(series.getByRole('heading')).toHaveText(
      /Courses in this program|There (is|are) \d+ courses? in this program/,
      { timeout: 60_000 },
    );
    const viewAll = series.getByRole('button', { name: 'View all courses' });
    if (await viewAll.isVisible().catch(() => false)) {
      await viewAll.click();
      await expect(page.getByTestId('courses-tab')).toHaveAttribute('aria-selected', 'true');
    }
  });
});
