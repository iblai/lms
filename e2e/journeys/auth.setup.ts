import { test as setup, expect } from '@playwright/test';
import path from 'path';

const SKILL_HOST = process.env.SKILLS_HOST || 'http://localhost:3000';
const AUTH_HOST = process.env.AUTH_HOST || '';
const AUTH_FLOW =
  (process.env.AUTH_FLOW as 'username_password' | 'magic_link' | 'sso' | 'direct_sso') ||
  'username_password';

setup('authenticate', async ({ page }, testInfo) => {
  // Derive browser label from project name (e.g. "setup-chrome" → "chrome")
  // This avoids browserName collisions — Edge reports as "chromium", same as Chrome.
  const browserLabel = testInfo.project.name.replace('setup-', '');
  const storageStatePath = path.join(__dirname, `../playwright/.auth/user-${browserLabel}.json`);

  // Navigate to the skills host
  await page.goto(SKILL_HOST, { timeout: 120_000 });

  // Wait for either the app to load (already logged in) or auth redirect
  const isAlreadyLoggedIn = await page
    .waitForURL((url) => url.href.includes('/home') || url.href.includes('/start'), {
      timeout: 10_000,
    })
    .then(() => true)
    .catch(() => false);

  if (!isAlreadyLoggedIn) {
    // Handle SSO or username/password login
    if (AUTH_FLOW === 'username_password') {
      // Wait for auth page
      await page.waitForURL((url) => url.href.includes(AUTH_HOST) || url.href.includes('/login'), {
        timeout: 60_000,
      });

      // Click "Continue with Password"
      const continueWithPasswordBtn = page.getByRole('button', {
        name: /continue with password/i,
      });
      await expect(continueWithPasswordBtn).toBeVisible({ timeout: 30_000 });
      await continueWithPasswordBtn.click();

      // Fill credentials
      const emailInput = page.locator('input[type="email"]');
      await expect(emailInput).toBeVisible({ timeout: 15_000 });
      await emailInput.fill(process.env.PLAYWRIGHT_USERNAME || '');

      const passwordInput = page.locator('input[type="password"]');
      await expect(passwordInput).toBeVisible({ timeout: 15_000 });
      await passwordInput.fill(process.env.PLAYWRIGHT_PASSWORD || '');

      // Click Continue / Login
      const continueBtn = page.getByRole('button', { name: /continue/i });
      await continueBtn.click();
    } else if (AUTH_FLOW === 'sso' || AUTH_FLOW === 'direct_sso') {
      // SSO flow — wait for redirect back
      // Implementation depends on IDP
    }

    // Wait for redirect back to skills app
    await page.waitForURL((url) => url.href.includes('/home') || url.href.includes('/start'), {
      timeout: 120_000,
    });
  }

  // The auth SPA leaves `edx_jwt_token` out of the handoff that follows a fresh
  // password login and only sends it once it already holds a session, so the
  // direct LMS/Studio calls (e.g. Studio course settings) would go out as
  // `JWT null`. A second pass through the auth SPA brings the token along.
  // The app is still redirecting while these run, and a navigation destroys
  // the evaluate context; expect.poll does not retry a callback that throws.
  const hasStoredKeys = (keys: string[]) =>
    page
      .evaluate((names) => names.every((key) => localStorage.getItem(key)), keys)
      .catch(() => false);
  await page.waitForLoadState('load');
  if (AUTH_HOST && !(await hasStoredKeys(['edx_jwt_token']))) {
    const redirectTo = new URL(SKILL_HOST).origin;
    await page.goto(`${AUTH_HOST}/login?app=skills&redirect-to=${redirectTo}`, {
      timeout: 120_000,
    });
    await page.waitForURL((url) => url.href.startsWith(redirectTo), { timeout: 120_000 });
    // The handoff clears the tenant keys and the app writes them back once its
    // tenant bootstrap finishes, so wait for those too before saving the state.
    await expect
      .poll(() => hasStoredKeys(['edx_jwt_token', 'tenants', 'current_tenant']), {
        timeout: 180_000,
      })
      .toBe(true);
  }

  // TODO: restore `markProductTourSeen` (e2e/utils/product-tour.ts) once it
  // reads user metadata from DM (`/api/core/users/metadata/proxy/`); it still
  // waits for the edX GET and times out. Until then the tour isn't marked seen
  // here, so a test user without the record gets the tour overlay.

  // Save storage state
  await page.context().storageState({ path: storageStatePath });
});
