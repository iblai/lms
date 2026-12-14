import { test, expect, type Locator, type Page } from '@playwright/test';
import {
  gotoCourseContentTab,
  gotoTenantPage,
  openFirstEnrolledCourse,
  openFirstProfileProgram,
  waitForAppShell,
} from '../utils/navigation';
import {
  ANALYTICS_ITEM_NAME,
  STRIPE_NOT_CONNECTED,
  STRIPE_ONBOARD_PATH,
  STRIPE_READY,
  blockMonetizationWrites,
  isMonetizationEnabled,
  grantAccess,
  mockMonetizationAnalytics,
  mockStripeOnboarding,
  mockStripeStatus,
  mockUnpricedPaywall,
  stubStripeCheckout,
  toastWith,
} from '../utils/monetization-helpers';

const STRIPE_CONNECTED_TOAST = 'Stripe is connected. Set a price to start selling.';

/**
 * Open the first enrolled course's Monetization page from its admin nav. The
 * nav is reached on the course's Settings page and Monetization is opened with
 * a click, so the page never loads before the platform permissions do.
 * Skips the test when there is no course or the viewer is not offered it.
 */
async function openCourseMonetization(page: Page): Promise<void> {
  if (!(await openFirstEnrolledCourse(page))) {
    test.skip(true, 'No enrolled course to open');
    return;
  }
  await gotoCourseContentTab(page, 'configuration');
  const monetization = page
    .getByTestId('course-admin-nav')
    .getByRole('link', { name: 'Monetization', exact: true });
  try {
    await expect(monetization).toBeVisible({ timeout: 60_000 });
  } catch {
    test.skip(
      true,
      'Course Monetization is not offered: the viewer is not staff or an admin in instructor mode, or cannot sell on this tenant',
    );
    return;
  }
  await monetization.click();
  await expect(page).toHaveURL(/\/course-content\/[^/]+\/monetization(?:[?#]|$)/, {
    timeout: 30_000,
  });
}

/** Open the first profile program and return its Monetization tab; skips when there is none. */
async function openProgramMonetizationTab(page: Page): Promise<Locator> {
  if (!(await openFirstProfileProgram(page))) test.skip(true, 'No programs in profile');
  const tab = page.getByTestId('monetization-tab');
  try {
    await expect(tab).toBeVisible({ timeout: 30_000 });
  } catch {
    test.skip(
      true,
      "Program Monetization tab not offered: the viewer is not an admin of the program's tenant in instructor mode, or cannot sell",
    );
  }
  return tab;
}

/** The Analytics › Monetization tab; skips when the viewer is not offered it. */
async function monetizationAnalyticsTab(page: Page): Promise<Locator> {
  const tab = page.getByRole('tab', { name: 'Monetization', exact: true });
  try {
    await expect(tab).toBeVisible({ timeout: 60_000 });
  } catch {
    test.skip(
      true,
      'Analytics › Monetization is not offered: the viewer cannot sell on this tenant',
    );
  }
  return tab;
}

/** Selling is locked until the item has a price: the switch is off, disabled and says why. */
async function expectSellingLocked(page: Page): Promise<void> {
  const sellAccess = page.getByRole('switch', { name: 'Add a price to start selling.' });
  await expect(sellAccess).toBeDisabled();
  await expect(sellAccess).not.toBeChecked();
  await expect(page.getByTestId('sell-locked')).toBeVisible();
}

/** The figures `mockMonetizationAnalytics` serves, as the Monetization tab shows them. */
async function expectMockedBillingFigures(page: Page): Promise<void> {
  const card = (title: string) => page.getByLabel(`${title} mini card value`, { exact: true });
  await expect(card('Total Revenue')).toHaveText('$120.50', { timeout: 60_000 });
  await expect(card('Total Sales')).toHaveText('3');
  await expect(card('Active Paywalls')).toHaveText('1');
  await expect(card('Total Subscribers')).toHaveText('1');
  await expect(
    page.getByRole('heading', { name: 'Configured Paywalls (1)', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Subscribers (1)', exact: true })).toBeVisible();
  await expect(page.getByText(ANALYTICS_ITEM_NAME).first()).toBeVisible();
}

/**
 * Journey 44: Selling Courses and Programs
 *
 * A seller puts a course or a program up for sale: until the organization's
 * Stripe account can take payments its owner is offered the Stripe setup and
 * other sellers are told to ask the owner; once Stripe is ready, selling waits
 * for a price. Analytics › Monetization reports the sales. Stripe's status,
 * onboarding, the paywall and the billing figures are all mocked.
 * Skipped when the tenant does not monetize, and per test when the viewer is
 * not offered the page.
 */
test.describe('Journey 44: Selling Courses and Programs', () => {
  test.setTimeout(200_000);

  test.beforeEach(async ({ page }) => {
    // First, so no write to billing, Stripe or an enrollment reaches production.
    await blockMonetizationWrites(page);
    await stubStripeCheckout(page);
    await gotoTenantPage(page, 'home', { timeout: 120_000 });
    await waitForAppShell(page);
    test.skip(
      !(await isMonetizationEnabled(page)),
      'Monetization is not activated for this tenant (enable_monetization is off)',
    );
  });

  test("CP-1: While Stripe is not connected, the organization's owner gets Sell Access to this Course with Configure Stripe", async ({
    page,
  }) => {
    await grantAccess(page);
    await mockStripeStatus(page, STRIPE_NOT_CONNECTED);
    await openCourseMonetization(page);

    const connect = page.getByTestId('item-monetization-connect-stripe');
    await expect(connect).toBeVisible({ timeout: 60_000 });
    await expect(
      connect.getByRole('heading', { name: 'Sell Access to this Course' }),
    ).toBeVisible();
    await expect(connect.getByRole('button', { name: 'Configure Stripe' })).toBeEnabled();
  });

  test("CP-2: While Stripe is not connected, another seller is told to ask the organization's owner, with no Stripe setup", async ({
    page,
  }) => {
    await grantAccess(page);
    await mockStripeStatus(page, { ...STRIPE_NOT_CONNECTED, is_owner: false });
    await openCourseMonetization(page);

    await expect(
      page.getByText(/Stripe isn't connected for this (?:organization|platform)/),
    ).toBeVisible({
      timeout: 60_000,
    });
    await expect(page.getByRole('button', { name: 'Configure Stripe' })).toHaveCount(0);
  });

  test('CP-3: Once Stripe is ready, an unpriced course opens on the price form with Sell Access locked until a price exists', async ({
    page,
  }) => {
    await grantAccess(page);
    await mockStripeStatus(page, STRIPE_READY);
    await mockUnpricedPaywall(page);
    await openCourseMonetization(page);

    const intro = page.getByTestId('sell-intro');
    await expect(intro).toBeVisible({ timeout: 60_000 });
    await expect(intro.getByRole('heading', { name: 'Sell Access to this Course' })).toBeVisible();
    await expect(page.getByTestId('price-form')).toBeVisible();
    await expectSellingLocked(page);
  });

  test('CP-4: Sellers get a Monetization tab on the program; while Stripe is not connected the owner gets Sell Access to this Program with Configure Stripe', async ({
    page,
  }) => {
    await grantAccess(page);
    await mockStripeStatus(page, STRIPE_NOT_CONNECTED);
    const tab = await openProgramMonetizationTab(page);

    await tab.click();
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    const connect = page
      .getByTestId('monetization-tab-content')
      .getByTestId('item-monetization-connect-stripe');
    await expect(connect).toBeVisible({ timeout: 60_000 });
    await expect(
      connect.getByRole('heading', { name: 'Sell Access to this Program' }),
    ).toBeVisible();
    await expect(connect.getByRole('button', { name: 'Configure Stripe' })).toBeEnabled();
  });

  test("CP-5: Configure Stripe starts the onboarding with a return to this program; Stripe's return reopens the Monetization tab, confirms the connection and offers the price form", async ({
    page,
  }) => {
    await grantAccess(page);
    const onboarding = await mockStripeOnboarding(page);
    await mockStripeStatus(page, () =>
      onboarding.length > 0 ? STRIPE_READY : STRIPE_NOT_CONNECTED,
    );
    await mockUnpricedPaywall(page);
    const tab = await openProgramMonetizationTab(page);

    await tab.click();
    const content = page.getByTestId('monetization-tab-content');
    const configure = content.getByRole('button', { name: 'Configure Stripe' });
    await expect(configure).toBeEnabled({ timeout: 60_000 });

    const programPage = new URL(page.url());
    const returnUrl = new URL(programPage);
    returnUrl.searchParams.set('stripe_return', '1');
    const [onboard] = await Promise.all([
      page.waitForRequest(
        (request) => STRIPE_ONBOARD_PATH.test(request.url()) && request.method() === 'POST',
      ),
      configure.click(),
    ]);
    expect(onboard.postDataJSON()).toMatchObject({
      return_url: returnUrl.toString(),
      refresh_url: returnUrl.toString(),
      business_type: 'company',
    });

    // The mocked Stripe sends the seller straight back: a fresh load of the return URL.
    await expect(toastWith(page, STRIPE_CONNECTED_TOAST)).toBeVisible({ timeout: 120_000 });
    await expect(page.getByTestId('monetization-tab')).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(
      (url) => url.pathname === programPage.pathname && !url.searchParams.has('stripe_return'),
    );
    await expect(content.getByTestId('sell-intro')).toBeVisible({ timeout: 60_000 });
    await expect(content.getByTestId('price-form')).toBeVisible();
    await expectSellingLocked(page);
  });

  test('CP-6: A fresh load of Analytics › Monetization stays there and shows the billing figures without the filter bar', async ({
    page,
  }) => {
    await mockMonetizationAnalytics(page);
    // Hold the (read-only) permissions answer so the tab is still unknown for a
    // while: a page that bounced to Overview before it arrived would show here.
    await page.route('**/api/core/rbac/permissions/check/**', async (route) => {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 5_000));
      await route.fulfill({ response });
    });
    await gotoTenantPage(page, 'analytics/monetization', { timeout: 120_000 });
    await waitForAppShell(page);
    const tab = await monetizationAnalyticsTab(page);

    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(page).toHaveURL(/\/analytics\/monetization(?:[?#]|$)/);
    await expectMockedBillingFigures(page);
    await expect(page.getByLabel('Analytics filters', { exact: true })).toHaveCount(0);
    await expect(page).toHaveURL(/\/analytics\/monetization(?:[?#]|$)/);
  });

  test('CP-7: Analytics Overview shows the filter bar; switching to Monetization hides it and shows the billing figures', async ({
    page,
  }) => {
    await mockMonetizationAnalytics(page);
    await gotoTenantPage(page, 'analytics', { timeout: 120_000 });
    await waitForAppShell(page);
    const tab = await monetizationAnalyticsTab(page);

    await expect(page.getByRole('tab', { name: 'Overview', exact: true })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const filters = page.getByLabel('Analytics filters', { exact: true });
    await expect(filters).toBeVisible();

    await tab.click();
    await expect(page).toHaveURL(/\/analytics\/monetization(?:[?#]|$)/, { timeout: 60_000 });
    await expect(tab).toHaveAttribute('aria-selected', 'true');
    await expect(filters).toHaveCount(0);
    await expectMockedBillingFigures(page);
  });

  test("CP-8: Stripe's return to the course Monetization page (a fresh load) stays there, confirms the connection and drops the marker", async ({
    page,
  }) => {
    await grantAccess(page);
    await mockStripeStatus(page, STRIPE_READY);
    await mockUnpricedPaywall(page);
    await openCourseMonetization(page);

    const monetizationPage = new URL(page.url());
    const returnUrl = new URL(monetizationPage);
    returnUrl.searchParams.set('stripe_return', '1');
    // Hold the (read-only) permissions answer: a page that sent sellers away
    // before it arrived would leave the course here.
    await page.route('**/api/core/rbac/permissions/check/**', async (route) => {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 5_000));
      await route.fulfill({ response });
    });
    await page.goto(returnUrl.toString(), { timeout: 120_000 });

    await expect(toastWith(page, STRIPE_CONNECTED_TOAST)).toBeVisible({ timeout: 120_000 });
    await expect(page).toHaveURL(
      (url) => url.pathname === monetizationPage.pathname && !url.searchParams.has('stripe_return'),
    );
    await expect(page.getByTestId('price-form')).toBeVisible({ timeout: 60_000 });
    await expectSellingLocked(page);
  });
});
