import { test, expect, Browser, Page } from '@playwright/test';
import { logger } from '@iblai/iblai-js/playwright';
import {
  getCourseContentTab,
  gotoTenantPage,
  waitForAppShell,
  waitForLoaderToDisappear,
} from '../utils/navigation';

/**
 * Journey 41: Certificates (admin)
 *
 * Platform / department admins get a Certificates entry in the sidebar that
 * opens `/platform/<tenant>/certificates`: the tenant's certificate
 * definitions (DM credentials), where one is created, attached to a course
 * or program, issued to learners by hand and revoked again. The same
 * issuing lives in a course's Administration area (Certificates section).
 * Each issued copy has a public link (`/certificates/<id>`, alias
 * `/credentials/<id>`) that works without signing in until it is revoked.
 *
 * Every checkpoint that writes data creates its own certificate with a
 * timestamped name and deletes it at the end. Checkpoints skip for accounts
 * without the admin entry.
 */
/** The home courses rail, whichever mode the tenant shows (see Journey 03). */
const HOME_RAIL = /^(explore|my courses|recommended for you)$/i;

test.describe('Journey 41: Certificates (admin)', () => {
  test.setTimeout(300_000);

  const certificateName = () => `E2E certificate ${Date.now()}`;

  async function openSidebarCertificates(page: Page): Promise<boolean> {
    const sidebar = page.getByRole('complementary').first();
    const expandButton = sidebar.getByRole('button', { name: /expand sidebar/i });
    if (await expandButton.isVisible({ timeout: 5_000 }).catch(() => false)) {
      await expandButton.click();
    }
    const entry = sidebar.getByRole('button', { name: 'Certificates' });
    const visible = await entry
      .waitFor({ state: 'visible', timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!visible) return false;
    await entry.click();
    await page.waitForURL(/\/certificates$/, { timeout: 60_000 });
    return true;
  }

  async function gotoCertificates(page: Page): Promise<boolean> {
    await gotoTenantPage(page, 'certificates', { timeout: 120_000 });
    await waitForAppShell(page);
    const list = page.getByTestId('certificates-list');
    const visible = await list
      .waitFor({ state: 'visible', timeout: 60_000 })
      .then(() => true)
      .catch(() => false);
    if (!visible) {
      logger.info('Certificates page not available — expected for non-admin accounts');
    }
    return visible;
  }

  /**
   * Waits for the list to settle on cards or the empty state. A failed list
   * load shows an alert instead of either, so fail on its text rather than
   * timing out without a cause.
   */
  async function waitForCertificateResults(page: Page): Promise<number> {
    const results = page.getByTestId('certificates-results');
    const cards = page.getByTestId('certificate-card');
    const settled = cards
      .first()
      .or(results.getByTestId('empty-box'))
      .or(results.getByRole('alert'));
    await expect(settled).toBeVisible({ timeout: 120_000 });
    const alert = results.getByRole('alert');
    if (await alert.isVisible()) {
      throw new Error(`The certificates list failed to load: ${await alert.innerText()}`);
    }
    return cards.count();
  }

  /** Create a certificate attached to the first course the picker offers; null when the tenant has none. */
  async function createCertificate(page: Page, name: string): Promise<string | null> {
    await page.getByTestId('create-certificate').click();
    const dialog = page.getByTestId('credential-form-dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await dialog.getByLabel(/^Name/).fill(name);
    await dialog.getByLabel('Description').fill('Created by the e2e suite');

    const courseInput = dialog.locator('#courses-picker');
    await courseInput.focus();
    const results = dialog.getByRole('list', { name: 'Courses results' });
    const firstCourse = results.getByRole('button').first();
    // The catalog search can be slow or empty on a cold index; a changed
    // query runs it again.
    let hasCourse = false;
    for (let attempt = 0; attempt < 3 && !hasCourse; attempt += 1) {
      if (attempt > 0) {
        await courseInput.fill('a');
        await courseInput.fill('');
      }
      hasCourse = await firstCourse
        .waitFor({ state: 'visible', timeout: 60_000 })
        .then(() => true)
        .catch(() => false);
    }
    if (!hasCourse) {
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      return null;
    }
    const courseName = (await firstCourse.locator('span span').first().textContent()) ?? '';
    await firstCourse.click();
    await expect(dialog.getByTestId('courses-picker-selected')).toContainText(courseName);

    await dialog.getByTestId('credential-form-submit').click();
    await expect(dialog).toBeHidden({ timeout: 60_000 });
    await expect(page.getByText('Certificate created')).toBeVisible({ timeout: 10_000 });
    return courseName;
  }

  async function openCertificate(page: Page, name: string) {
    const card = page.getByTestId('certificate-card').filter({ hasText: name });
    await expect(card).toBeVisible({ timeout: 60_000 });
    await card.getByRole('link', { name, exact: true }).click();
    await page.waitForURL(/\/certificates\/[^/]+$/, { timeout: 60_000 });
    const detail = page.getByTestId('credential-detail');
    await expect(detail).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('navbar-page-title')).toHaveText(name, { timeout: 60_000 });
    return detail;
  }

  /**
   * Opens a link in a fresh, signed-out browser context. Contexts made in a
   * test inherit the project's saved sign-in, so it is emptied on purpose.
   */
  async function openSignedOut(browser: Browser, url: string) {
    const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const anon = await context.newPage();
    await anon.goto(url, { timeout: 120_000 });
    return { anon, close: () => context.close() };
  }

  async function deleteCertificate(page: Page, name: string) {
    await page.getByRole('button', { name: 'Delete' }).click();
    const dialog = page.getByTestId('delete-credential-dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await dialog.getByTestId('delete-credential-submit').click();
    await page.waitForURL(/\/certificates$/, { timeout: 60_000 });
    await expect(page.getByTestId('certificates-list')).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId('certificate-card').filter({ hasText: name })).toHaveCount(0, {
      timeout: 60_000,
    });
    logger.info(`Deleted ${name}`);
  }

  /**
   * Open a course's content view: the enrolled catalog first, the home rail
   * as a fallback (the catalog search can answer empty for this account
   * while the rail still lists the enrolment).
   */
  async function openCourseContent(page: Page): Promise<boolean> {
    const card = async (scope: Page | ReturnType<Page['getByRole']>) => {
      const first = scope.locator('[data-testid="discover-content-card"]').first();
      return (await first
        .waitFor({ state: 'visible', timeout: 90_000 })
        .then(() => true)
        .catch(() => false))
        ? first
        : null;
    };
    await gotoTenantPage(page, 'discover?content=courses&enrolled=true', { timeout: 120_000 });
    await waitForAppShell(page);
    let target = await card(page);
    if (!target) {
      await gotoTenantPage(page, 'home', { timeout: 120_000 });
      await waitForAppShell(page);
      target = await card(page.getByRole('region', { name: HOME_RAIL }));
    }
    if (!target) return false;
    await target.click();
    await page.waitForURL(/\/(courses|course-content)\//, { timeout: 120_000 });
    if (/\/courses\//.test(page.url())) {
      await waitForLoaderToDisappear(page);
      const access = page.getByRole('button', { name: 'Access Course' });
      if (!(await access.isVisible({ timeout: 120_000 }).catch(() => false))) return false;
      await access.click();
      await page.waitForURL(/\/course-content\//, { timeout: 120_000 });
    }
    await waitForAppShell(page);
    return true;
  }

  test.beforeEach(async ({ page }) => {
    await gotoTenantPage(page, 'home', { timeout: 120_000 });
    await waitForAppShell(page);
  });

  test('admin goes to the sidebar and the Certificates entry opens the certificates page', async ({
    page,
  }) => {
    if (!(await openSidebarCertificates(page))) {
      logger.info('No Certificates entry — expected for non-admin accounts');
      test.skip();
      return;
    }
    await expect(page.getByTestId('navbar-page-title')).toHaveText('Certificates', {
      timeout: 60_000,
    });
    await expect(page.getByTestId('certificates-list')).toBeVisible({ timeout: 60_000 });
  });

  test('admin goes to the certificates page and sees the list or the empty state with a Create button', async ({
    page,
  }) => {
    if (!(await gotoCertificates(page))) {
      test.skip();
      return;
    }
    await expect(page.getByTestId('create-certificate')).toBeVisible();
    await expect(page.getByLabel('Search certificates')).toBeVisible();
    const cards = page.getByTestId('certificate-card');
    // Scoped: the filter sidebar has an empty state of its own.
    const empty = page.getByTestId('certificates-results').getByTestId('empty-box');
    if ((await waitForCertificateResults(page)) > 0) {
      const first = cards.first();
      await expect(first.getByTestId('certificate-thumbnail')).toContainText('Learner name');
      await expect(first.getByRole('link')).toHaveAttribute('href', /\/certificates\/[^/]+$/);
      // Editing and deleting live on the certificate's own page, not the card.
      await expect(first.getByRole('button')).toHaveCount(0);
      logger.info(`${await cards.count()} certificate cards on the first page`);
    } else {
      await expect(empty).toContainText('No certificates yet');
    }
  });

  test('admin filters the certificates by type from the sidebar and clears the filter', async ({
    page,
  }) => {
    if (!(await gotoCertificates(page))) {
      test.skip();
      return;
    }
    const cards = page.getByTestId('certificate-card');
    if ((await waitForCertificateResults(page)) === 0) {
      logger.info('No certificates to filter — skipping');
      test.skip();
      return;
    }
    const total = await cards.count();
    const filters = page.getByTestId('certificate-filters');
    await expect(filters.getByRole('heading', { name: 'Type' })).toBeVisible();
    const term = filters.getByRole('checkbox').first();
    const label = (
      await filters.locator(`label[for="${await term.getAttribute('id')}"]`).innerText()
    )
      .replace(/\s*\(\d+\)$/, '')
      .trim();
    await term.check();
    const chips = page.getByTestId('certificate-filter-chips');
    await expect(chips).toContainText(label, { ignoreCase: true });
    const filteredCount = await cards.count();
    expect(filteredCount).toBeGreaterThan(0);
    expect(filteredCount).toBeLessThanOrEqual(total);
    for (const card of await cards.all()) {
      await expect(card).toContainText(label, { ignoreCase: true });
    }
    await page.getByRole('button', { name: 'Clear Filters' }).click();
    await expect(chips).toBeHidden();
    await expect(cards).toHaveCount(total);
  });

  test('admin opens the Create certificate dialog, sees its fields, and cancels', async ({
    page,
  }) => {
    if (!(await gotoCertificates(page))) {
      test.skip();
      return;
    }
    await page.getByTestId('create-certificate').click();
    const dialog = page.getByTestId('credential-form-dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(dialog.getByLabel(/^Name/)).toBeVisible();
    await expect(dialog.getByLabel('Description')).toBeVisible();
    const type = dialog.getByLabel('Type');
    await expect(type).toHaveValue('COURSE_CERTIFICATE');
    await expect(type.locator('option')).toHaveText(['Course certificate', 'Program certificate']);
    // The tenant is the issuer and the certificate carries its logo, so neither is asked for.
    await expect(dialog.getByLabel(/Issuer/)).toHaveCount(0);
    await expect(dialog.getByLabel('Badge image')).toHaveCount(0);
    await expect(dialog.getByLabel('Issue automatically')).toHaveValue('COURSE_PASSED');
    await expect(dialog.getByTestId('courses-picker')).toBeVisible();
    await expect(dialog.getByTestId('programs-picker')).toHaveCount(0);
    await type.selectOption('PROGRAM_CERTIFICATE');
    await expect(dialog.getByTestId('programs-picker')).toBeVisible();
    await expect(dialog.getByTestId('courses-picker')).toHaveCount(0);
    await type.selectOption('COURSE_CERTIFICATE');
    await expect(dialog.getByTestId('courses-picker')).toBeVisible();
    const submit = dialog.getByTestId('credential-form-submit');
    await expect(submit).toHaveText('Create Certificate');
    await expect(submit).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
  });

  test('admin creates a certificate attached to a course, opens it, and deletes it', async ({
    page,
  }) => {
    if (!(await gotoCertificates(page))) {
      test.skip();
      return;
    }
    const name = certificateName();
    const courseName = await createCertificate(page, name);
    if (courseName === null) {
      logger.info('No course to attach a certificate to — skipping');
      test.skip();
      return;
    }
    const detail = await openCertificate(page, name);
    await expect(detail.getByTestId('credential-summary')).toContainText('Course certificate');
    await expect(detail.getByTestId('credential-attachments')).toContainText(courseName);
    await expect(detail.getByTestId('credential-issued')).toContainText(
      'No certificates issued yet.',
    );
    await expect(detail.getByTestId('issue-certificate')).toBeEnabled();
    await deleteCertificate(page, name);
  });

  test('admin issues a certificate to a learner by hand, then revokes it with a reason', async ({
    page,
    browser,
  }) => {
    if (!(await gotoCertificates(page))) {
      test.skip();
      return;
    }
    const name = certificateName();
    const courseName = await createCertificate(page, name);
    if (courseName === null) {
      test.skip();
      return;
    }
    try {
      const detail = await openCertificate(page, name);
      const username = await page.evaluate(() => {
        try {
          return JSON.parse(localStorage.getItem('userData') ?? '{}').user_nicename ?? '';
        } catch {
          return '';
        }
      });
      expect(username).not.toBe('');

      await detail.getByTestId('issue-certificate').click();
      const issue = page.getByTestId('issue-certificate-dialog');
      await expect(issue).toBeVisible({ timeout: 10_000 });
      // One attachment: the course is pre-selected.
      await expect(issue.getByLabel('Earned for')).toBeDisabled();
      await issue.locator('#user-picker-input').fill(username);
      const match = issue
        .getByRole('list', { name: 'Learner results' })
        .getByRole('button')
        .filter({ hasText: username })
        .first();
      await expect(match).toBeVisible({ timeout: 60_000 });
      await match.click();
      await expect(issue.getByTestId('user-picker-selected')).toBeVisible();
      await issue.getByTestId('issue-certificate-submit').click();
      await expect(issue.getByTestId('issue-result')).toContainText('Issued to', {
        timeout: 60_000,
      });
      await issue.getByRole('button', { name: 'Done' }).click();

      const row = detail
        .getByTestId('issued-certificate-row')
        .filter({ hasText: username })
        .first();
      await expect(row).toBeVisible({ timeout: 60_000 });
      await expect(row).toContainText('Active');
      await expect(row).toContainText(courseName);

      const publicHref = await row
        .getByRole('link', { name: 'View public certificate' })
        .getAttribute('href');
      expect(publicHref).toMatch(/^\/certificates\/[^/]+$/);
      const publicUrl = new URL(publicHref!, page.url()).toString();
      for (const url of [publicUrl, publicUrl.replace('/certificates/', '/credentials/')]) {
        const { anon, close } = await openSignedOut(browser, url);
        try {
          await expect(anon.getByTestId('public-certificate')).toBeVisible({ timeout: 120_000 });
          await expect(
            anon.getByTestId('public-certificate').getByTestId('certificate-face-item'),
          ).toHaveText(courseName);
          await expect(anon.getByTestId('public-certificate-verified')).toHaveText(
            'Verified certificate',
          );
          expect(new URL(anon.url()).pathname).toBe(new URL(url).pathname);

          // What LinkedIn, Facebook and X read when the link is shared.
          const canonical = publicUrl;
          await expect(anon.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
          await expect(anon.locator('meta[property="og:url"]')).toHaveAttribute(
            'content',
            canonical,
          );
          await expect(anon.locator('meta[property="og:title"]')).toHaveAttribute(
            'content',
            /earned/,
          );
          const ogImage = await anon.locator('meta[property="og:image"]').getAttribute('content');
          expect(ogImage).toMatch(/\/opengraph-image/);
          await expect(anon.locator('meta[name="twitter:card"]')).toHaveAttribute(
            'content',
            'summary_large_image',
          );
          // The image renders on first request, which a cold dev server compiles first.
          const image = await anon.request.get(ogImage!, { timeout: 120_000 });
          expect(image.status()).toBe(200);
          expect(image.headers()['content-type']).toContain('image/png');
          await expect(anon.getByRole('link', { name: 'Share on LinkedIn' })).toHaveAttribute(
            'href',
            /linkedin\.com\/sharing/,
          );
          // Adding it to a LinkedIn profile is for people signed in here.
          await expect(anon.getByTestId('add-to-linkedin')).toHaveCount(0);
          await expect(anon.getByTestId('certificate-face-logo')).toBeVisible();
        } finally {
          await close();
        }
      }

      // Signed in here, the same link opens the certificate inside the app.
      const inApp = await page.context().newPage();
      try {
        await inApp.goto(publicUrl, { timeout: 120_000 });
        await inApp.waitForURL(/\/platform\/[^/]+\/credentials\/[^/]+$/, { timeout: 120_000 });
        await expect(inApp.getByTestId('public-certificate')).toBeVisible({ timeout: 120_000 });
        await expect(inApp.getByTestId('navbar-page-title')).toHaveText(
          'Certificate of Achievement',
          {
            timeout: 60_000,
          },
        );
        await expect(inApp.getByTestId('add-to-linkedin')).toHaveAttribute(
          'href',
          /linkedin\.com\/profile\/add/,
        );
        await expect(inApp.getByRole('link', { name: 'Share on LinkedIn' })).toBeVisible();
      } finally {
        await inApp.close();
      }

      await row.getByRole('button', { name: 'Revoke', exact: true }).click();
      const revoke = page.getByTestId('revoke-certificate-dialog');
      await expect(revoke).toBeVisible({ timeout: 10_000 });
      await expect(revoke.getByTestId('revoke-certificate-submit')).toBeDisabled();
      await revoke.locator('#revoke-reason').fill('Issued by the e2e suite');
      await revoke.getByTestId('revoke-certificate-submit').click();
      await expect(revoke).toBeHidden({ timeout: 60_000 });
      await expect(row).toContainText('Revoked', { timeout: 60_000 });
      await row.getByRole('button', { name: 'Why it was revoked' }).click();
      await expect(page.getByTestId('revocation-reason')).toContainText('Issued by the e2e suite');
      await page.keyboard.press('Escape');
      await expect(row.getByRole('button', { name: 'Revoke', exact: true })).toHaveCount(0);

      const { anon, close } = await openSignedOut(browser, publicUrl);
      try {
        await expect(anon.getByTestId('public-certificate-state')).toContainText(
          'Certificate not found',
          { timeout: 120_000 },
        );
      } finally {
        await close();
      }
    } finally {
      // Revoked copies do not block deletion.
      await deleteCertificate(page, name);
    }
  });

  test('admin goes to a course Administration area and the Certificates section lists the course certificates', async ({
    page,
  }) => {
    if (!(await openCourseContent(page))) {
      logger.info('No course to open — skipping');
      test.skip();
      return;
    }

    const overview = await getCourseContentTab(page, 'Overview');
    if (!overview) {
      logger.info('Administration area not available — expected for non-staff viewers');
      test.skip();
      return;
    }
    await overview.click();
    await expect(page).toHaveURL(/\/instructor(\?|$)/, { timeout: 30_000 });
    const nav = page.getByTestId('course-admin-nav');
    await nav.getByRole('link', { name: 'Certificates', exact: true }).click();
    await expect(page).toHaveURL(/section=certificates/, { timeout: 30_000 });
    const section = page.getByTestId('certificates-section');
    await expect(section).toBeVisible({ timeout: 60_000 });
    await expect(section.getByTestId('create-certificate')).toBeVisible();
    await expect(section.getByRole('link', { name: /All certificates/ })).toHaveAttribute(
      'href',
      /\/certificates$/,
    );
    const panels = section.getByTestId('course-certificate');
    const empty = section.getByText('No certificate is attached to this course yet.');
    await expect(panels.first().or(empty)).toBeVisible({ timeout: 60_000 });
    if ((await panels.count()) > 0) {
      await expect(panels.first().getByTestId('issue-course-certificate')).toBeVisible();
      await expect(panels.first().getByTestId('issued-certificates')).toBeVisible();
      logger.info(`${await panels.count()} certificate(s) attached to the course`);
    }
  });
});
