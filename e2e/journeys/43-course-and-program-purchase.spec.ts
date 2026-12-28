import { test, expect, type Page } from '@playwright/test';
import {
  gotoCourseContentTab,
  gotoTenantPage,
  openFirstEnrolledCourse,
  openFirstProfileProgram,
  waitForAppShell,
  waitForProgramPage,
} from '../utils/navigation';
import {
  CHECKOUT_STARTED,
  STRIPE_CHECKOUT_STUB_HEADING,
  STRIPE_CHECKOUT_URL,
  billingItem,
  blockMonetizationWrites,
  findPaywallModal,
  isMonetizationEnabled,
  makeAccessDeniedResponse,
  grantAccess,
  mockAccessCheck402,
  mockCheckout,
  mockCourseOnSale,
  paywallModal,
  readOwnEmail,
  stubStripeCheckout,
  toastWith,
  type BillingItem,
} from '../utils/monetization-helpers';

/** What the mocked paywalls call the item they sell. */
const PAID_ITEM = 'E2E Paid Item';
const NOT_FOR_SALE = "This isn't available to buy right now.";
/** What billing's checkout callback adds to the item URL when it sends the buyer back. */
const RETURN_PARAMS = ['email', 'platform_key', 'subscription_id'];
const NO_EMAIL =
  "The signed-in user's email is not stored; a return URL may only carry the user's own email";

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Answer the access checks for `itemType` as a paywall: one $10 one-time plan
 * called Full Access, or `prices`. Each reply names the item the page asked
 * about, which the returned list records.
 */
async function paywall(
  page: Page,
  itemType: 'course' | 'program',
  prices?: unknown[],
): Promise<BillingItem[]> {
  const checked: BillingItem[] = [];
  await mockAccessCheck402(page, (item) => {
    if (item.itemType !== itemType) return null;
    checked.push(item);
    return makeAccessDeniedResponse({ itemType, itemId: item.itemId, itemName: PAID_ITEM, prices });
  });
  return checked;
}

/** Open the first enrolled course's about page, or skip the test when there is none. */
async function openCourse(page: Page): Promise<void> {
  if (!(await openFirstEnrolledCourse(page))) test.skip(true, 'No enrolled course to open');
}

/** Open the first program on Profile › Programs, or skip the test when there is none. */
async function openProgram(page: Page): Promise<void> {
  if (!(await openFirstProfileProgram(page))) test.skip(true, 'No programs in profile');
}

/** The tenant of a /platform/<tenant>/… URL. */
const tenantIn = (url: string) => new URL(url).pathname.split('/')[2] ?? '';

/** The course id of a /platform/<tenant>/courses/<id> URL, as the page reads it. */
const courseIdIn = (url: string) =>
  decodeURIComponent(new URL(url).pathname.split('/')[4] ?? '').replace(/ /g, '+');

/** The Price term of the course hero's Key facts row, and its value. */
const priceTerm = (page: Page) =>
  page.getByTestId('course-page-facts').locator('xpath=.//dt[normalize-space(.)="Price"]');
const priceValue = (page: Page) => priceTerm(page).locator('xpath=following-sibling::dd[1]');

/**
 * The toast confirming a program purchase. The page names the program from the
 * catalog (`program.name`) while the hero can fall back to other names, so the
 * name is optional here.
 */
const purchaseToast = (page: Page, itemName: string) =>
  toastWith(page, new RegExp(`^You now have access(?: to ${escapeRegExp(itemName)})?\\.$`));

/** `url` with the query billing's checkout callback adds when it sends the buyer back. */
function purchaseReturnUrl(url: string, email: string, tenant: string): string {
  const back = new URL(url);
  back.searchParams.set('email', email);
  back.searchParams.set('platform_key', tenant);
  back.searchParams.set('subscription_id', 'sub_e2e');
  return back.toString();
}

/**
 * Journey 43: Course and Program Purchase
 *
 * A buyer meets a paywalled course or program: the hero offers Purchase Now
 * with the paywall's price, the plan picker starts a Stripe checkout, and
 * Stripe's return confirms the purchase. The signed-in account is the buyer
 * (billing paywalls admins too; only an item's creator is exempt) and every
 * access check, checkout and Stripe page is mocked, so nothing is bought.
 * Skipped when the tenant does not monetize: the app then runs no access check.
 */
test.describe('Journey 43: Course and Program Purchase', () => {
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

  test('CP-1: A paywalled course offers Purchase Now and shows the paywall price in its facts', async ({
    page,
  }) => {
    const checked = await paywall(page, 'course');
    await openCourse(page);

    await expect(page.getByTestId('course-page-cta')).toHaveText('Purchase Now', {
      timeout: 60_000,
    });
    await expect(priceValue(page)).toHaveText('$10');
    expect(checked).toContainEqual(
      expect.objectContaining({ itemType: 'course', itemId: courseIdIn(page.url()) }),
    );
  });

  test('CP-2: Purchase Now opens the plan picker; Pay starts the checkout for this course and leaves for Stripe', async ({
    page,
  }) => {
    await paywall(page, 'course');
    const checkouts = await mockCheckout(page, [CHECKOUT_STARTED]);
    await openCourse(page);

    const cta = page.getByTestId('course-page-cta');
    await expect(cta).toHaveText('Purchase Now', { timeout: 60_000 });
    await cta.click();

    const picker = await findPaywallModal(page);
    await expect(picker).toHaveAccessibleName('Full Access');
    await expect(picker).toHaveAccessibleDescription(
      new RegExp(`(?:Subscribe to get|Get) access to ${escapeRegExp(PAID_ITEM)}`),
    );

    const coursePage = page.url();
    await picker.getByRole('button', { name: 'Pay', exact: true }).click();
    await expect(page).toHaveURL(STRIPE_CHECKOUT_URL, { timeout: 30_000 });
    await expect(page.getByRole('heading', { name: STRIPE_CHECKOUT_STUB_HEADING })).toBeVisible();

    expect(checkouts).toHaveLength(1);
    expect(billingItem(checkouts[0].url())).toMatchObject({
      itemType: 'course',
      itemId: courseIdIn(coursePage),
    });
    expect(checkouts[0].postDataJSON()).toMatchObject({
      price_id: 'price-test',
      success_url: coursePage,
      cancel_url: coursePage,
    });
  });

  test("CP-3: A refused checkout keeps the buyer on the course with a plain message, never the backend's own words", async ({
    page,
  }) => {
    await paywall(page, 'course');
    // A 400: the data layer retries a 5xx three times before the page hears of it.
    const checkouts = await mockCheckout(page, [
      { status: 400, body: { detail: 'Price price-test is not active' } },
    ]);
    await openCourse(page);

    const cta = page.getByTestId('course-page-cta');
    await expect(cta).toHaveText('Purchase Now', { timeout: 60_000 });
    await cta.click();
    const picker = await findPaywallModal(page);
    const pay = picker.getByRole('button', { name: 'Pay', exact: true });

    await pay.click();
    await expect(toastWith(page, "Couldn't start checkout. Try again.")).toBeVisible();
    await expect(toastWith(page, /is not active/)).toHaveCount(0);
    await expect(picker).toBeVisible();
    await expect(pay).toBeEnabled();
    await expect(page).toHaveURL(/\/courses\//);
    expect(checkouts).toHaveLength(1);
  });

  test('CP-4: A paywalled course without a plan says it is not for sale and opens no plan picker', async ({
    page,
  }) => {
    await paywall(page, 'course', []);
    await openCourse(page);

    const cta = page.getByTestId('course-page-cta');
    await expect(cta).toHaveText('Purchase Now', { timeout: 60_000 });
    await cta.click();
    await expect(toastWith(page, NOT_FOR_SALE)).toBeVisible();
    await expect(paywallModal(page)).toHaveCount(0);
    await expect(priceTerm(page)).toHaveCount(0);
  });

  test('CP-5: Back from signing in with ?trigger_cta=1, a paywalled course opens the plan picker by itself and drops the parameter', async ({
    page,
  }) => {
    await paywall(page, 'course');
    await openCourse(page);

    const url = new URL(page.url());
    url.searchParams.set('trigger_cta', '1');
    await page.goto(url.toString(), { timeout: 120_000 });

    await findPaywallModal(page, 120_000);
    await expect(page).toHaveURL((current) => !current.searchParams.has('trigger_cta'));
  });

  test('CP-6: Back from Stripe, the course confirms the purchase and drops the checkout parameters from the address', async ({
    page,
  }) => {
    const email = await readOwnEmail(page);
    if (!email) {
      test.skip(true, NO_EMAIL);
      return;
    }
    await grantAccess(page, 'course');
    await openCourse(page);

    const title = (await page.getByTestId('course-hero-title').innerText()).trim();
    await page.goto(purchaseReturnUrl(page.url(), email, tenantIn(page.url())), {
      timeout: 120_000,
    });

    // The course page names the course in the toast whenever its hero has a title.
    await expect(
      toastWith(
        page,
        title
          ? new RegExp(`^You now have access to ${escapeRegExp(title)}\\.$`)
          : /^You now have access\.$/,
      ),
    ).toBeVisible({ timeout: 90_000 });
    await expect(page).toHaveURL((url) => RETURN_PARAMS.every((key) => !url.searchParams.has(key)));
  });

  test('CP-7: A paywalled program offers Purchase Now; Pay checks the program out by its key and leaves for Stripe', async ({
    page,
  }) => {
    const checked = await paywall(page, 'program');
    const checkouts = await mockCheckout(page, [CHECKOUT_STARTED]);
    await openProgram(page);

    const cta = page.getByTestId('program-page-cta');
    await expect(cta).toHaveText('Purchase Now', { timeout: 60_000 });
    const programKey = checked[0]?.itemId ?? '';
    expect(programKey, 'billing names the program by its key').toMatch(/^program-v1:/);

    await cta.click();
    const picker = await findPaywallModal(page);
    await expect(picker).toHaveAccessibleName('Full Access');
    const programPage = page.url();
    await picker.getByRole('button', { name: 'Pay', exact: true }).click();
    await expect(page).toHaveURL(STRIPE_CHECKOUT_URL, { timeout: 30_000 });

    expect(checkouts).toHaveLength(1);
    expect(billingItem(checkouts[0].url())).toMatchObject({
      itemType: 'program',
      itemId: programKey,
    });
    expect(checkouts[0].postDataJSON()).toMatchObject({
      price_id: 'price-test',
      success_url: programPage,
      cancel_url: programPage,
    });
  });

  test('CP-8: A paywalled program without a plan says it is not for sale and opens no plan picker', async ({
    page,
  }) => {
    await paywall(page, 'program', []);
    await openProgram(page);

    const cta = page.getByTestId('program-page-cta');
    await expect(cta).toHaveText('Purchase Now', { timeout: 60_000 });
    await cta.click();
    await expect(toastWith(page, NOT_FOR_SALE)).toBeVisible();
    await expect(paywallModal(page)).toHaveCount(0);
  });

  test('CP-9: Back from signing in with ?trigger_cta=1, a paywalled program opens the plan picker by itself and drops the parameter', async ({
    page,
  }) => {
    await paywall(page, 'program');
    await openProgram(page);

    const url = new URL(page.url());
    url.searchParams.set('trigger_cta', '1');
    await page.goto(url.toString(), { timeout: 120_000 });

    await findPaywallModal(page, 120_000);
    await expect(page).toHaveURL((current) => !current.searchParams.has('trigger_cta'));
  });

  test("CP-10: Stripe's return to a program key URL lands on the program's own URL, confirms the purchase and drops the checkout parameters", async ({
    page,
  }) => {
    const email = await readOwnEmail(page);
    if (!email) {
      test.skip(true, NO_EMAIL);
      return;
    }
    const checked = await grantAccess(page, 'program');
    await openProgram(page);

    // Billing names the program by its key, `program-v1:<org>+<program id>`.
    await expect.poll(() => checked[0]?.itemId ?? '', { timeout: 60_000 }).toMatch(/^program-v1:/);
    const programKey = checked[0].itemId;
    const programId = programKey.match(/^program-v1:[^+\s]+[+\s](.+)$/)?.[1] ?? '';
    expect(programId, 'the program key ends with the program id').not.toBe('');
    const name = (await page.getByTestId('program-hero-title').innerText()).trim();
    const tenant = tenantIn(page.url());
    const keyUrl = new URL(
      `/platform/${tenant}/programs/${encodeURIComponent(programKey)}`,
      page.url(),
    );

    await page.goto(purchaseReturnUrl(keyUrl.toString(), email, tenant), { timeout: 120_000 });

    // The confirmation needs `subscription_id`, so it also shows the query survived the redirect.
    await expect(purchaseToast(page, name)).toBeVisible({ timeout: 90_000 });
    await expect(page).toHaveURL(
      (url) =>
        url.pathname === `/platform/${tenant}/programs/${encodeURIComponent(programId)}` &&
        RETURN_PARAMS.every((key) => !url.searchParams.has(key)),
    );
    await waitForProgramPage(page);
  });

  test("CP-11: A paywalled course's content opens behind a closable plan picker; closing it lands on Payment Required", async ({
    page,
  }) => {
    await paywall(page, 'course');
    await openCourse(page);
    const tenant = tenantIn(page.url());
    await gotoCourseContentTab(page, 'progress');

    const picker = await findPaywallModal(page, 120_000);
    await picker.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page).toHaveURL(
      (url) => url.pathname === '/error/402' && url.searchParams.get('tenant') === tenant,
      { timeout: 60_000 },
    );
    await expect(page.getByRole('heading', { level: 1, name: 'Payment Required' })).toBeVisible({
      timeout: 30_000,
    });
  });

  // Needs @iblai/iblai-js 4.7.0+: older data-layer threw the 400, so unwrap() rejected with {}
  // and the subscription_id that names the buyer's access was lost.
  test('CP-12: A checkout refused because the buyer already has access says so and keeps the picker open', async ({
    page,
  }) => {
    await paywall(page, 'course');
    const checkouts = await mockCheckout(page, [
      { status: 400, body: { detail: 'Already subscribed', subscription_id: 'sub_e2e' } },
    ]);
    await openCourse(page);

    const cta = page.getByTestId('course-page-cta');
    await expect(cta).toHaveText('Purchase Now', { timeout: 60_000 });
    await cta.click();
    const picker = await findPaywallModal(page);
    const pay = picker.getByRole('button', { name: 'Pay', exact: true });

    await pay.click();
    await expect(toastWith(page, 'You already have access to this course.')).toBeVisible();
    await expect(toastWith(page, /Already subscribed/)).toHaveCount(0);
    await expect(pay).toBeEnabled();
    expect(checkouts).toHaveLength(1);
  });

  test('CP-13: A course on sale in its metadata offers Enroll Now to someone the access check lets in', async ({
    page,
  }) => {
    await mockCourseOnSale(page);
    const checked = await grantAccess(page, 'course');
    await openCourse(page);

    await expect(page.getByTestId('course-page-cta')).toHaveText('Enroll Now', {
      timeout: 60_000,
    });
    expect(checked).toContainEqual(
      expect.objectContaining({ itemType: 'course', itemId: courseIdIn(page.url()) }),
    );
  });
});
