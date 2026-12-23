/**
 * Navigation utilities for SkillsAI E2E tests.
 * Provides resilient navigation helpers that handle cross-browser quirks.
 */
import test, { Page, Locator, expect } from '@playwright/test';

const SKILL_HOST = process.env.SKILLS_HOST || 'http://localhost:3000';

/**
 * Wait for the app shell to be visible, confirming React has mounted.
 * The <header> element is rendered by NavBar on every authenticated page.
 */
export async function waitForAppShell(page: Page, timeout = 120_000): Promise<void> {
  await expect(page.locator('header').first()).toBeVisible({ timeout });
}

/**
 * Wait until no workspace loader is on screen. Several can be mounted at once,
 * and the Agent tab keeps an invisible one over its hidden edX iframe, so only
 * visible ones count.
 */
export async function waitForLoaderToDisappear(page: Page, timeout = 120_000): Promise<void> {
  await expect(page.getByTestId('workspace-loader').filter({ visible: true })).toHaveCount(0, {
    timeout,
  });
}

/**
 * Safe URL wait that handles Firefox NS_BINDING_ABORTED and Safari policy errors.
 */
export async function safeWaitForURL(
  page: Page,
  urlMatcher: string | RegExp | ((url: URL) => boolean),
  options: { timeout?: number } = {},
): Promise<void> {
  const timeout = options.timeout ?? 30_000;
  try {
    await page.waitForURL(urlMatcher, { timeout });
  } catch (error) {
    // Retry once — handles transient NS_BINDING_ABORTED on Firefox
    await page.waitForTimeout(2_000);
    await page.waitForURL(urlMatcher, { timeout: timeout / 2 });
  }
}

/**
 * Resolve the active tenant slug from localStorage.
 *
 * App routes are now scoped as `/platform/<tenant>/<page>` and the slug is
 * persisted under the `tenant` key. localStorage is restored per-origin from
 * the saved storageState, so it is only readable once the page has loaded the
 * app origin. When the slug isn't available yet (e.g. the page is still on
 * about:blank at the start of a test) we visit the root first — which both
 * primes localStorage and redirects to `/platform/<tenant>` — then read it.
 */
export async function getCurrentTenant(page: Page): Promise<string> {
  let tenant = await page.evaluate(() => localStorage.getItem('tenant')).catch(() => null);
  if (!tenant) {
    await page.goto(SKILL_HOST, { timeout: 120_000 });
    await safeWaitForURL(page, /\/platform\//, { timeout: 120_000 }).catch(() => undefined);
    tenant = await page.evaluate(() => localStorage.getItem('tenant'));
  }
  return tenant ?? '';
}

/**
 * Navigate to a tenant-scoped page. `subpath` is everything after the tenant
 * segment, e.g. `gotoTenantPage(page, 'home')` →
 * `${SKILL_HOST}/platform/<tenant>/home`. Query strings are supported
 * (`gotoTenantPage(page, 'discover?q=python')`). Pass `''` for the tenant root.
 */
export async function gotoTenantPage(
  page: Page,
  subpath = '',
  options: { timeout?: number } = {},
): Promise<void> {
  const tenant = await getCurrentTenant(page);
  const suffix = subpath ? `/${subpath.replace(/^\//, '')}` : '';
  await page.goto(`${SKILL_HOST}/platform/${tenant}${suffix}`, {
    timeout: options.timeout ?? 120_000,
  });
}

/**
 * Navigate to the error page. Error routes live at the root (`/error/<code>`),
 * outside the guarded `/platform/[tenant]` segment, and carry the tenant as a
 * query param.
 */
export async function gotoErrorPage(
  page: Page,
  code: string | number,
  options: { timeout?: number } = {},
): Promise<void> {
  const tenant = await getCurrentTenant(page);
  const query = tenant ? `?tenant=${encodeURIComponent(tenant)}` : '';
  await page.goto(`${SKILL_HOST}/error/${code}${query}`, {
    timeout: options.timeout ?? 120_000,
  });
}

/**
 * Navigate to the skills home page (authenticated).
 */
export async function navigateToHome(page: Page): Promise<void> {
  await gotoTenantPage(page, 'home');
  await waitForAppShell(page);
}

/**
 * Navigate to a course about page via the enrolled catalog view.
 * Returns the course heading text.
 */
export async function navigateToCourseFromHome(page: Page): Promise<string> {
  await gotoTenantPage(page, 'discover?content=courses&enrolled=true', { timeout: 120_000 });
  await waitForAppShell(page);

  const courseCard = page.locator('[data-testid="discover-content-card"]').first();
  await expect(courseCard).toBeVisible({ timeout: 120_000 });
  await courseCard.click();

  await page.waitForURL(/\/courses\/.*/, { timeout: 120_000 });

  const heading = page.getByRole('heading', { level: 1 });
  await expect(heading).toBeVisible({ timeout: 30_000 });
  return (await heading.textContent()) || '';
}

/**
 * Navigate from course about page into course content.
 */
export async function accessCourseContent(page: Page): Promise<void> {
  const accessButton = page.getByRole('button', { name: 'Access Course' });
  await expect(accessButton).toBeVisible({ timeout: 120_000 });
  await accessButton.click();
  await page.waitForURL(/\/course-content\/.*/, { timeout: 120_000 });
}

/**
 * Navigate to the analytics overview page.
 */
export async function navigateToAnalytics(page: Page): Promise<void> {
  const analyticsLink = page.getByRole('link', { name: 'AI Analytics' });
  await expect(analyticsLink).toBeVisible({ timeout: 30_000 });
  await analyticsLink.click();
  await page.waitForURL(/\/analytics/, { timeout: 60_000 });
}

/**
 * Open the user profile dialog via the "More options" dropdown and switch to
 * the named sidebar tab. Throws when the platform_name can't be read from
 * localStorage. Returns the dialog locator scoped to the selected tab.
 */
export async function navigateToAccountComponent(
  page: Page,
  wantedTabName: string,
  skipIfTabNotExists: boolean = false,
): Promise<Locator> {
  const profileBtn = page.getByRole('button', { name: 'More options' });
  await expect(profileBtn).toBeVisible({ timeout: 15_000 });
  await profileBtn.click();

  const menu = page.getByRole('menu', { name: 'More options' });
  await expect(menu).toBeVisible({ timeout: 5_000 });

  const platformName = await page.evaluate(() => {
    const raw = localStorage.getItem('current_tenant');
    const tenant = localStorage.getItem('tenant');
    const tenants = localStorage.getItem('tenants');
    if (!raw) return null;
    try {
      return (
        JSON.parse(raw)?.platform_name ??
        JSON.parse(tenants as string)?.find((t: any) => t.key === tenant)?.platform_name
      );
    } catch {
      return null;
    }
  });

  if (!platformName) {
    throw new Error(
      'Could not retrieve platform_name from localStorage — cannot navigate to account settings',
    );
  }

  const tenantMenuItem = menu.getByText(platformName, { exact: true });
  await expect(tenantMenuItem).toBeVisible({ timeout: 5_000 });
  await tenantMenuItem.click();

  const accountDialog = page.getByRole('dialog', { name: 'User Profile' });
  await expect(accountDialog).toBeVisible({ timeout: 10_000 });

  const wantedTab = accountDialog.getByRole('button', { name: wantedTabName });
  try {
    await expect(wantedTab).toBeVisible({ timeout: 5_000 });
    await wantedTab.click();
    return accountDialog;
  } catch (error) {
    if (skipIfTabNotExists) {
      test.skip(true, `Tab ${wantedTabName} not found`);
    }
    throw error;
  }
}

/**
 * Navigate to advanced settings dialog.
 */
export async function navigateToAdvancedSettings(page: Page): Promise<Locator> {
  const profileBtn = page.getByRole('button', { name: 'More options' });
  await expect(profileBtn).toBeVisible({ timeout: 15_000 });
  await profileBtn.click();

  const menu = page.getByRole('menu', { name: 'More options' });
  await expect(menu).toBeVisible({ timeout: 5_000 });

  // Get platform name from localStorage
  const platformName = await page.evaluate(() => {
    const currentTenant = localStorage.getItem('current_tenant');
    if (currentTenant) {
      try {
        const tenant = JSON.parse(currentTenant);
        return tenant?.platform_name;
      } catch {
        return null;
      }
    }
    return null;
  });

  if (!platformName) throw new Error('Could not retrieve platform_name from localStorage');

  const tenantMenuItem = menu.getByText(platformName, { exact: true });
  await expect(tenantMenuItem).toBeVisible({ timeout: 5_000 });
  await tenantMenuItem.click();

  const accountDialog = page.getByRole('dialog', { name: 'User Profile' });
  await expect(accountDialog).toBeVisible({ timeout: 10_000 });

  const advancedTab = accountDialog.getByRole('button', { name: 'Advanced' });
  await expect(advancedTab).toBeVisible({ timeout: 5_000 });
  await advancedTab.click();

  await expect(accountDialog.getByText('Advanced CSS')).toBeVisible({ timeout: 5_000 });
  return accountDialog;
}

/**
 * Course content tabs collapse into a "More" overflow menu when they don't
 * all fit the tab row, and the staff pages (Overview, Grades, Membership,
 * Cohorts, Extensions, Attempts, Reports, Analytics, Settings, Authoring)
 * share one "Administration" tab that opens the admin area with a section nav.
 * Resolves a tab by name wherever it is (opening the menu or the admin area
 * when needed), or null when it doesn't exist for this course/user.
 *
 * Pass `staffArea: false` for learner tabs that may legitimately be absent
 * (Course, Agent): the lookup then stops at the tab row and its menu instead
 * of opening the Administration area to keep searching.
 */
export async function getCourseContentTab(
  page: Page,
  name: string | RegExp,
  {
    exact = true,
    timeout = 30_000,
    staffArea = true,
  }: { exact?: boolean; timeout?: number; staffArea?: boolean } = {},
): Promise<Locator | null> {
  const tabs = page.getByTestId('course-content-tabs');
  await tabs.waitFor({ state: 'visible', timeout }).catch(() => null);

  // Start from a closed menu so an earlier lookup can't leave it covering the row.
  const openMenu = page.getByRole('menu').first();
  if (await openMenu.isVisible({ timeout: 1_000 }).catch(() => false)) {
    await page.keyboard.press('Escape');
    await openMenu.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => null);
  }

  const inline = tabs.getByRole('link', { name, exact }).first();
  if (await inline.isVisible({ timeout: 10_000 }).catch(() => false)) {
    return inline;
  }

  const overflowTrigger = page.getByTestId('course-tabs-overflow-trigger');
  if (await overflowTrigger.isVisible({ timeout: 5_000 }).catch(() => false)) {
    await overflowTrigger.click();
    // Radix renders the overflowed tab links with role="menuitem".
    const menuItem = page.getByRole('menuitem', { name, exact }).first();
    if (await menuItem.isVisible({ timeout: 10_000 }).catch(() => false)) {
      return menuItem;
    }
    await page.keyboard.press('Escape');
    await openMenu.waitFor({ state: 'hidden', timeout: 5_000 }).catch(() => null);
  }

  if (!staffArea) {
    return null;
  }

  // Staff pages: enter the admin area (its tab may itself sit in the overflow
  // menu) and look the section up in the admin nav.
  const adminNav = page.getByTestId('course-admin-nav');
  if (!(await adminNav.isVisible({ timeout: 1_000 }).catch(() => false))) {
    const adminTab =
      name === 'Administration'
        ? null
        : await getCourseContentTab(page, 'Administration', { timeout });
    if (!adminTab) {
      return null;
    }
    await adminTab.click();
    await adminNav.waitFor({ state: 'visible', timeout: 30_000 }).catch(() => null);
  }
  const section = adminNav.getByRole('link', { name, exact }).first();
  if (await section.isVisible({ timeout: 10_000 }).catch(() => false)) {
    return section;
  }

  return null;
}

/**
 * Open the about page (/platform/<tenant>/courses/<id>) of the first course on
 * the enrolled catalog view. Returns false when the user is enrolled in none.
 */
export async function openFirstEnrolledCourse(page: Page): Promise<boolean> {
  await gotoTenantPage(page, 'discover?content=courses&enrolled=true', { timeout: 120_000 });
  await waitForAppShell(page);

  const card = page.getByTestId('discover-content-card').first();
  // Once the search answers, the catalog shows either cards or an empty state
  // (the enrolled view's, or the one for a tenant without any course).
  const empty = page
    .getByTestId('empty-box')
    .or(page.getByText(/^No courses (?:available|have been created)/));
  await expect(card.or(empty).first()).toBeVisible({ timeout: 120_000 });
  if (await empty.first().isVisible()) return false;

  await card.click();
  await page.waitForURL(/\/courses\/[^/?#]+/, { timeout: 120_000 });
  await expect(page.getByTestId('course-hero-title')).toBeVisible({ timeout: 120_000 });
  return true;
}

/**
 * From a course about page (/platform/<tenant>/courses/<id>), load one of the
 * course's content pages directly, e.g. `gotoCourseContentTab(page, 'progress')`.
 */
export async function gotoCourseContentTab(page: Page, tab: string): Promise<void> {
  const url = new URL(page.url());
  const match = url.pathname.match(/^\/platform\/([^/]+)\/courses\/([^/]+)/);
  if (!match) throw new Error(`Not on a course about page: ${url.pathname}`);
  await page.goto(`${url.origin}/platform/${match[1]}/course-content/${match[2]}/${tab}`, {
    timeout: 120_000,
  });
}

/**
 * Wait for /programs/[program_id] to finish loading. The page renders
 * <program-page-loading> until both metadata and program search results land,
 * then swaps in <program-detail-content>.
 */
export async function waitForProgramPage(page: Page): Promise<void> {
  await expect(page.getByTestId('program-detail-content')).toBeVisible({
    timeout: 120_000,
  });
  await expect(page.getByTestId('navbar-page-title')).toBeVisible({
    timeout: 10_000,
  });
}

/**
 * Open the first program on Profile › Programs and wait for its page.
 * Returns false only when the profile shows its "No programs found." state,
 * so a slow list is waited for rather than read as empty.
 */
export async function openFirstProfileProgram(page: Page): Promise<boolean> {
  await gotoTenantPage(page, 'profile/programs', { timeout: 120_000 });
  await waitForAppShell(page);

  const card = page.getByTestId('program-card').first();
  const empty = page.getByTestId('empty-box');
  await expect(card.or(empty).first()).toBeVisible({ timeout: 120_000 });
  if (await empty.first().isVisible()) return false;
  await card.click();
  await page.waitForURL(/\/programs\/[^/]+$/, { timeout: 60_000 });
  await waitForProgramPage(page);
  return true;
}
