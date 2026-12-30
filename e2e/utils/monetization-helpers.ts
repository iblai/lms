/**
 * Shared monetization E2E helpers.
 *
 * Selectors are derived from the real `@iblai/web-containers` DOM so the
 * journey assertions match what the user sees in the browser.
 *
 * The local app talks to the production backend, so every test that touches
 * monetization registers `blockMonetizationWrites` first and mocks whatever it
 * asserts on (access checks, checkout, Stripe status and onboarding, paywalls,
 * billing analytics) with the route helpers at the bottom of this file.
 */
import { Page, Locator, Request, Route, expect } from '@playwright/test';

// Both Page and Locator expose the by*-style queries we use here, so this
// lets helpers accept either without resorting to `any`.
type Scope = Pick<Locator, 'getByPlaceholder' | 'getByTitle' | 'getByRole' | 'getByText'>;

// ── Profile dropdown / modal navigation ─────────────────────────────────────

/**
 * Open the navbar avatar dropdown. The trigger is rendered by
 * web-containers' UserProfileDropdown with `aria-label="More options"`.
 */
export async function openProfileDropdown(page: Page): Promise<boolean> {
  const trigger = page.getByRole('button', { name: 'More options' }).first();
  if (!(await trigger.isVisible({ timeout: 3_000 }).catch(() => false))) return false;
  await trigger.click();
  return true;
}

/**
 * From an open dropdown, click the menuitem labelled `name` (regex-friendly).
 * Returns false if the item isn't visible — e.g. on skillsai the "Account"
 * entry is suppressed via `showAccountTab={false}`.
 */
export async function clickDropdownItem(page: Page, name: RegExp | string): Promise<boolean> {
  const item = page.getByRole('menuitem', { name }).first();
  if (!(await item.isVisible({ timeout: 3_000 }).catch(() => false))) return false;
  await item.click();
  return true;
}

/**
 * Resolve the profile dialog (announced sr-only as "User Profile" by
 * web-containers' UserProfileModal). Returns null if the modal is closed.
 */
export async function getProfileDialog(page: Page): Promise<Locator | null> {
  const dialog = page.getByRole('dialog', { name: /user profile/i }).first();
  if (!(await dialog.isVisible({ timeout: 5_000 }).catch(() => false))) return null;
  return dialog;
}

/**
 * Switch the open profile dialog to a sidebar section. The sections are
 * `<button>` elements (not `role=tab`) emitted by the Account/Profile shell.
 */
export async function switchProfileSection(
  dialog: Locator,
  label: RegExp | string,
): Promise<boolean> {
  const btn = dialog.getByRole('button', { name: label }).first();
  if (!(await btn.isVisible({ timeout: 3_000 }).catch(() => false))) return false;
  await btn.click();
  return true;
}

/**
 * One-shot helper: dropdown → Profile/Account menuitem → optionally switch to
 * a named section inside the dialog. Returns the dialog locator, or null when
 * any step short-circuits (so a single `test.skip` covers all environments).
 */
export async function openProfileSection(
  page: Page,
  section: RegExp | string,
): Promise<Locator | null> {
  if (!(await openProfileDropdown(page))) return null;
  // skillsai exposes "Profile" only; mentorai may also expose "Account".
  const opened =
    (await clickDropdownItem(page, /^Account$/)) ||
    (await clickDropdownItem(page, /^Profile$/)) ||
    (await clickDropdownItem(page, /profile|account|settings/i));
  if (!opened) return null;
  const dialog = await getProfileDialog(page);
  if (!dialog) return null;
  await switchProfileSection(dialog, section);
  return dialog;
}

// ── Paywall Config wizard (inside Monetization section) ─────────────────────

/**
 * Locate the Paywall Config region. Returns null when Stripe isn't connected
 * (the section is replaced with a "Connect Stripe first" placeholder).
 */
export async function locatePaywallConfig(dialog: Locator): Promise<Locator | null> {
  const configureHeader = dialog.getByText(/configure item for sale/i).first();
  if (!(await configureHeader.isVisible({ timeout: 5_000 }).catch(() => false))) {
    return null;
  }
  // Walk up to the surrounding Card so callers can scope further locators.
  return configureHeader.locator('xpath=ancestor::*[1]');
}

export function paywallSearchInput(scope: Scope): Locator {
  return scope.getByPlaceholder('Search items');
}

export function addCustomItemButton(scope: Scope): Locator {
  return scope.getByTitle('Add custom item');
}

export async function expectWizardSteps(
  scope: Locator,
  steps: ReadonlyArray<string>,
): Promise<void> {
  for (const label of steps) {
    await expect(scope.getByText(label).first()).toBeVisible({ timeout: 5_000 });
  }
}

export async function fillCustomItem(
  scope: Scope,
  args: { type: string; name: string; description?: string },
): Promise<void> {
  await scope.getByPlaceholder(/e\.g\. tool, resource/i).fill(args.type);
  await scope.getByPlaceholder(/e\.g\. Advanced AI Course/i).fill(args.name);
  if (args.description !== undefined) {
    await scope.getByPlaceholder('Describe this item...').fill(args.description);
  }
}

// ── Advanced tab ────────────────────────────────────────────────────────────

export async function locateMonetizationBasePathInput(scope: Scope): Promise<Locator | null> {
  const label = scope.getByText(/public monetization base path/i).first();
  if (!(await label.isVisible({ timeout: 5_000 }).catch(() => false))) return null;
  return label.locator('xpath=ancestor::*[1]//input').first();
}

// ── Safety net and Stripe Checkout stub ─────────────────────────────────────

/**
 * Writes no monetization test may let reach the production backend: billing
 * (paywalls, prices, checkout, subscriptions), Stripe (Connect onboarding, the
 * legacy edX checkout session, plan changes) and the course and program
 * enrollments a purchase button falls back to.
 */
const MONETIZATION_WRITES =
  /\/api\/billing\/|\/stripe\/|\/api\/enrollment\/v1\/enrollment|\/api\/catalog\/enrollment\//;

/**
 * Abort every write to `MONETIZATION_WRITES`; GETs go on to the next route or
 * the network. Register it before any other route in the test: Playwright
 * tries the newest matching route first, so the mocks registered after it
 * still answer, and whatever they pass on with `route.fallback()` lands here.
 */
export async function blockMonetizationWrites(page: Page): Promise<void> {
  await page.route(MONETIZATION_WRITES, async (route) => {
    if (route.request().method() === 'GET') {
      await route.fallback();
      return;
    }
    await route.abort();
  });
}

/** Where the mocked checkout sends the buyer; `stubStripeCheckout` serves it. */
export const STRIPE_CHECKOUT_URL = 'https://checkout.stripe.com/c/pay/cs_test_e2e';

/** The heading of the page standing in for Stripe Checkout. */
export const STRIPE_CHECKOUT_STUB_HEADING = 'Stripe Checkout (e2e stub)';

/** Serve a tiny page for anything on checkout.stripe.com, so no test can open the real one. */
export async function stubStripeCheckout(page: Page): Promise<void> {
  await page.route('https://checkout.stripe.com/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: `<!doctype html><title>${STRIPE_CHECKOUT_STUB_HEADING}</title><h1>${STRIPE_CHECKOUT_STUB_HEADING}</h1>`,
    }),
  );
}

/** Answer GETs to `path` with `reply(request)`; any other method passes on to the safety net. */
async function answerGets(
  page: Page,
  path: RegExp,
  reply: (request: Request) => unknown,
): Promise<void> {
  await page.route(path, async (route) => {
    const request = route.request();
    if (request.method() !== 'GET') {
      await route.fallback();
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(reply(request)),
    });
  });
}

// ── What the app has stored ─────────────────────────────────────────────────

/**
 * Whether the tenant sells items, read the way the app's `canMonetize`
 * (utils/localstorage.ts) reads it: `current_tenant.enable_monetization`, else
 * the entry with the same key in `tenants`. Call it once the app shell is up,
 * so the TenantProvider has refreshed what the saved sign-in carried.
 */
export async function isMonetizationEnabled(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const read = (key: string) => {
      try {
        return JSON.parse(localStorage.getItem(key) || 'null');
      } catch {
        return null;
      }
    };
    const current = read('current_tenant');
    if (!current) return false;
    if (current.enable_monetization) return true;
    const tenants = read('tenants');
    return (
      Array.isArray(tenants) &&
      !!tenants.find((tenant) => tenant?.key === current.key)?.enable_monetization
    );
  });
}

/** The signed-in user's email as the app stores it (`userData.user_email`), or null. */
export async function readOwnEmail(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    try {
      const email = JSON.parse(localStorage.getItem('userData') || 'null')?.user_email;
      return typeof email === 'string' && email ? email : null;
    } catch {
      return null;
    }
  });
}

// ── Buyer: access checks and the plan picker ────────────────────────────────

/** The item a billing request is about. */
export type BillingItem = { platformKey: string; itemType: string; itemId: string };

const decodeSegment = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/**
 * Read the item off a billing URL, `/api/billing/platforms/<key>/items/<type>/<id>/…`
 * or the unscoped `/api/billing/access-check/<type>/<id>/?platform_key=<key>`.
 * Course and program ids hold `:` and `+` and may arrive encoded, so every
 * segment is matched with `[^/]+` and decoded.
 */
export function billingItem(url: string): BillingItem {
  const { pathname, searchParams } = new URL(url);
  const scoped = pathname.match(/\/platforms\/([^/]+)\/items\/([^/]+)\/([^/]+)\//);
  if (scoped) {
    return {
      platformKey: decodeSegment(scoped[1]),
      itemType: decodeSegment(scoped[2]),
      itemId: decodeSegment(scoped[3]),
    };
  }
  const unscoped = pathname.match(/\/access-check\/([^/]+)\/([^/]+)/);
  return {
    platformKey: searchParams.get('platform_key') ?? '',
    itemType: unscoped ? decodeSegment(unscoped[1]) : '',
    itemId: unscoped ? decodeSegment(unscoped[2]) : '',
  };
}

/**
 * Build a canonical 402 AccessCheckResponse for a `program` / `course` / `mentor`
 * item, with a single one-time price. Shape matches what the data-layer slice
 * now surfaces directly because of `validateStatus` accepting 402.
 */
export function makeAccessDeniedResponse(args: {
  itemType: 'program' | 'course' | 'mentor';
  itemId: string;
  itemName?: string;
  priceAmount?: string;
  currency?: string;
  /** Replaces the single one-time price; `[]` is a paywall with nothing to buy. */
  prices?: unknown[];
}) {
  const prices = args.prices ?? [
    {
      id: 'price-test',
      name: 'Full Access',
      description: null,
      amount: args.priceAmount ?? '10.00',
      currency: args.currency ?? 'usd',
      interval: 'one_time',
      features: ['Test feature'],
      remark: '',
      sort_order: 0,
    },
  ];
  return {
    has_access: false,
    item_type: args.itemType,
    item_id: args.itemId,
    reason: 'no_subscription',
    requires_payment: true,
    pricing_available: prices.length > 0,
    pricing: {
      item_name: args.itemName ?? 'Premium Item',
      item_id: args.itemId,
      item_type: args.itemType,
      description: '',
      is_paywalled: true,
      allow_free_tier: false,
      trial_period_days: 0,
      prices,
    },
    subscription: null,
  };
}

/** A 200 AccessCheckResponse: the viewer may use the item (`reason` as billing words it). */
export function makeAccessGrantedResponse(args: {
  itemType: string;
  itemId: string;
  reason?: string;
}) {
  return {
    has_access: true,
    item_type: args.itemType,
    item_id: args.itemId,
    reason: args.reason ?? 'creator',
    requires_payment: false,
    pricing_available: false,
    pricing: null,
    subscription: null,
  };
}

/**
 * A fixed body, or one built from the item the request asks about, so the
 * reply names the real course or program (the plan picker checks out the
 * `item_id` it is given). A builder returns null to pass the request on.
 */
export type ItemReply<T> = T | ((item: BillingItem) => T | null);

const isBuilder = <T>(reply: ItemReply<T>): reply is (item: BillingItem) => T | null =>
  typeof reply === 'function';

// Covers both scoped (`/api/billing/platforms/<key>/items/.../access-check/`)
// and unscoped (`/api/billing/access-check/<type>/<id>/`) endpoints.
const ACCESS_CHECK_PATTERN =
  /\/api\/billing\/(platforms\/[^/]+\/items\/[^/]+\/[^/]+\/access-check\/?|access-check\/[^/]+\/[^/]+\/?)/;

async function mockAccessCheck(
  page: Page,
  status: number,
  body: ItemReply<object>,
): Promise<() => Promise<void>> {
  const handler = async (route: Route) => {
    const request = route.request();
    const reply =
      request.method() !== 'GET' ? null : isBuilder(body) ? body(billingItem(request.url())) : body;
    if (!reply) {
      await route.fallback();
      return;
    }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(reply) });
  };
  await page.route(ACCESS_CHECK_PATTERN, handler);
  return async () => {
    await page.unroute(ACCESS_CHECK_PATTERN, handler);
  };
}

/**
 * Mock every monetization access-check call to return a 402 with the supplied
 * response body. The data-layer's `validateStatus` change means the body flows
 * through as `data` and the consumer's MonetizationWrapper mounts the modal.
 *
 * Returns a teardown function that removes the route.
 */
export async function mockAccessCheck402(
  page: Page,
  body: ItemReply<ReturnType<typeof makeAccessDeniedResponse>>,
): Promise<() => Promise<void>> {
  return mockAccessCheck(page, 402, body);
}

/** Mock the access checks as granted (200). Returns a teardown function that removes the route. */
export async function mockAccessCheck200(
  page: Page,
  body: ItemReply<ReturnType<typeof makeAccessGrantedResponse>>,
): Promise<void> {
  await mockAccessCheck(page, 200, body);
}

/**
 * Answer the access checks as a subscriber's, for `itemType` only when given,
 * so no plan picker covers the page. The returned list records each item checked.
 */
export async function grantAccess(page: Page, itemType?: string): Promise<BillingItem[]> {
  const checked: BillingItem[] = [];
  await mockAccessCheck200(page, (item) => {
    if (itemType && item.itemType !== itemType) return null;
    checked.push(item);
    return makeAccessGrantedResponse({
      itemType: item.itemType,
      itemId: item.itemId,
      reason: 'active',
    });
  });
  return checked;
}

const COURSE_METADATA_PATTERN = /\/v1\/courses\/metadata\/?\?/;
const COURSE_ELIGIBILITY_PATTERN = /\/api\/catalog\/eligibility\/courses\/check\/?\?/;

async function patchJson(page: Page, pattern: RegExp, patch: object): Promise<void> {
  await page.route(pattern, async (route) => {
    const response = await route.fetch();
    const body = await response.json().catch(() => null);
    await route.fulfill(body ? { response, json: { ...body, ...patch } } : { response });
  });
}

/** Put every course on sale at $10 in its metadata, for a caller who is not enrolled. */
export async function mockCourseOnSale(page: Page): Promise<void> {
  await patchJson(page, COURSE_METADATA_PATTERN, {
    course_price: '$10.00',
    sale_prices: [{ amount: '10.00', currency: 'usd', interval: 'one_time' }],
  });
  await patchJson(page, COURSE_ELIGIBILITY_PATTERN, {
    is_enrolled: false,
    can_enroll: true,
    invitation_only: false,
  });
}

/** The buyer's plan picker (the SDK's PaywallModal): the dialog with a Pay button. */
export function paywallModal(page: Page): Locator {
  return page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: /^(?:Pay|Redirecting\.\.\.)$/ }) });
}

/** Wait for the plan picker to open and return it. */
export async function findPaywallModal(page: Page, timeout = 30_000): Promise<Locator> {
  const modal = paywallModal(page);
  await expect(modal, 'the plan picker opens').toBeVisible({ timeout });
  return modal;
}

// ── Buyer: checkout ─────────────────────────────────────────────────────────

/** An item's checkout (the guest `checkout-guest/` excluded). */
const CHECKOUT_PATH = /\/api\/billing\/platforms\/[^/]+\/items\/[^/]+\/[^/]+\/checkout\/?(?:\?|$)/;

export type MockReply = { status: number; body: unknown };

/** Billing's answer to a started checkout, pointing at the stubbed Stripe page. */
export const CHECKOUT_STARTED: MockReply = {
  status: 200,
  body: { checkout_url: STRIPE_CHECKOUT_URL, session_id: 'cs_test_e2e' },
};

/**
 * Answer item checkout POSTs with `replies` in turn (the last one repeats) and
 * collect the requests the page sent, oldest first.
 */
export async function mockCheckout(page: Page, replies: MockReply[]): Promise<Request[]> {
  const requests: Request[] = [];
  await page.route(CHECKOUT_PATH, async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') {
      await route.fallback();
      return;
    }
    requests.push(request);
    const { status, body } = replies[Math.min(requests.length, replies.length) - 1];
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return requests;
}

// ── Seller: Stripe Connect, paywall and prices ──────────────────────────────

const STRIPE_STATUS_PATH = /\/stripe\/connect\/status\/?(?:\?|$)/;
export const STRIPE_ONBOARD_PATH = /\/stripe\/connect\/onboard\/?(?:\?|$)/;

/** The organization's Stripe Connect status, as `…/stripe/connect/status/` reports it. */
export type StripeStatus = {
  has_account: boolean;
  account_id: string;
  onboarding_complete: boolean;
  charges_enabled: boolean;
  payouts_enabled: boolean;
  is_ready_for_payments: boolean;
  is_owner: boolean;
  commission_percent: { mentor: number; course: number };
};

/** No Stripe account yet, seen by the organization's owner (`is_owner: false` for another seller). */
export const STRIPE_NOT_CONNECTED: StripeStatus = {
  has_account: false,
  account_id: '',
  onboarding_complete: false,
  charges_enabled: false,
  payouts_enabled: false,
  is_ready_for_payments: false,
  is_owner: true,
  commission_percent: { mentor: 0, course: 0 },
};

/** A Stripe account that takes payments. */
export const STRIPE_READY: StripeStatus = {
  ...STRIPE_NOT_CONNECTED,
  has_account: true,
  account_id: 'acct_e2e',
  onboarding_complete: true,
  charges_enabled: true,
  payouts_enabled: true,
  is_ready_for_payments: true,
};

/** Answer the status GET with `status`, or with what `status()` returns at that moment. */
export async function mockStripeStatus(
  page: Page,
  status: StripeStatus | (() => StripeStatus),
): Promise<void> {
  await answerGets(page, STRIPE_STATUS_PATH, () =>
    typeof status === 'function' ? status() : status,
  );
}

/**
 * Answer the onboarding POST the way a finished Stripe onboarding ends: straight
 * back at the `return_url` the page sent. Returns the requests, oldest first.
 */
export async function mockStripeOnboarding(page: Page): Promise<Request[]> {
  const requests: Request[] = [];
  await page.route(STRIPE_ONBOARD_PATH, async (route) => {
    const request = route.request();
    if (request.method() !== 'POST') {
      await route.fallback();
      return;
    }
    requests.push(request);
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        account_id: 'acct_e2e',
        onboarding_url: request.postDataJSON()?.return_url,
      }),
    });
  });
  return requests;
}

/**
 * An item nobody has priced: its paywall GET answers the empty configuration
 * billing returns for an unconfigured item (named from the URL) and its price
 * list is empty. Saving anything still falls to the safety net.
 */
export async function mockUnpricedPaywall(page: Page): Promise<void> {
  await answerGets(
    page,
    /\/api\/billing\/platforms\/[^/]+\/items\/[^/]+\/[^/]+\/paywall\/?(?:\?|$)/,
    (request) => {
      const { itemType, itemId } = billingItem(request.url());
      return {
        unique_id: '',
        item_type: itemType,
        item_id: itemId,
        item_name: '',
        is_enabled: false,
        allow_free_tier: false,
        trial_period_days: 0,
        grandfathering_strategy: '',
        stripe_product_id: null,
        paywall_enabled_at: null,
        prices: [],
      };
    },
  );
  await answerGets(
    page,
    /\/api\/billing\/platforms\/[^/]+\/items\/[^/]+\/[^/]+\/paywall\/prices\/?(?:\?|$)/,
    () => [],
  );
}

// ── Seller: billing analytics ───────────────────────────────────────────────

/** The item the mocked billing analytics report on. */
export const ANALYTICS_ITEM_NAME = 'E2E Monetization Course';

/**
 * Billing figures for Analytics › Monetization: $120.50 from 3 sales, one
 * paywall with an active $10 price and one active subscriber, both on
 * `ANALYTICS_ITEM_NAME`.
 */
export async function mockMonetizationAnalytics(page: Page): Promise<void> {
  const item = {
    item_type: 'course',
    item_id: 'course-v1:e2e+monetization+2026',
    item_name: ANALYTICS_ITEM_NAME,
  };
  const onePage = (results: unknown[]) => ({
    count: results.length,
    next_page: null,
    previous_page: null,
    results,
  });
  await answerGets(page, /\/api\/billing\/platforms\/[^/]+\/revenue\/?(?:\?|$)/, () => ({
    sales_volume: 120.5,
    sales_count: 3,
    currency: 'usd',
  }));
  await answerGets(page, /\/api\/billing\/platforms\/[^/]+\/paywalls\/?(?:\?|$)/, () =>
    onePage([
      {
        unique_id: 'paywall_e2e',
        ...item,
        is_enabled: true,
        allow_free_tier: false,
        trial_period_days: 0,
        grandfathering_strategy: 'require_subscription',
        stripe_product_id: null,
        paywall_enabled_at: '2026-12-01T10:00:00Z',
        prices: [
          {
            id: 'price_e2e',
            name: 'Full Access',
            description: '',
            amount: 10,
            currency: 'usd',
            interval: 'one_time',
            is_active: true,
            features: [],
            sort_order: 0,
            stripe_price_id: 'price_e2e',
          },
        ],
      },
    ]),
  );
  await answerGets(page, /\/api\/billing\/platforms\/[^/]+\/subscribers\/?(?:\?|$)/, () =>
    onePage([
      {
        unique_id: 'sub_e2e',
        username: 'e2e-buyer',
        email: 'buyer@example.com',
        ...item,
        status: 'active',
        price: {
          id: 'price_e2e',
          name: 'Full Access',
          description: '',
          amount: '10.00',
          currency: 'usd',
          interval: 'one_time',
          stripe_price_id: 'price_e2e',
          is_active: true,
        },
        current_period_end: null,
        cancel_at_period_end: false,
        is_grandfathered: false,
        created_at: '2026-12-01T10:00:00Z',
        user: null,
      },
    ]),
  );
}

// ── Toasts ──────────────────────────────────────────────────────────────────

/** A sonner toast holding `text`. */
export function toastWith(page: Page, text: string | RegExp): Locator {
  return page.locator('[data-sonner-toast]').filter({ hasText: text });
}
