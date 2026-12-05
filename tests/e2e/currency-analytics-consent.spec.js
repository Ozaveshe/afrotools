'use strict';
const { test, expect } = require('@playwright/test');

test.use({ storageState: { cookies: [], origins: [] }, trace: 'off', video: 'off', screenshot: 'off' });
const locales = [
  ['en', '/tools/currency-converter/', 'Analytics is off on this page.'],
  ['fr', '/fr/tools/convertisseur-devises/', 'La mesure d’audience est désactivée sur cette page.'],
  ['sw', '/sw/zana/kibadilishaji-sarafu/', 'Uchanganuzi umezimwa kwenye ukurasa huu.'],
  ['ha', '/ha/kayan-aiki/canja-kudi/', 'An kashe nazari a wannan shafin.']
];

for (const [locale, route, message] of locales) {
  test(`${locale} currency measurement stays off through site-wide consent changes`, async ({ page, context, baseURL }) => {
    test.setTimeout(90000);
    expect(process.env.AFROTOOLS_TEST_DISABLE_ANALYTICS).not.toBe('1');
    const errors = [], measurementAttempts = [], writes = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
      const { hostname } = new URL(request.url());
      if (/(^|\.)(googletagmanager\.com|google-analytics\.com|clarity\.ms)$/.test(hostname)) {
        measurementAttempts.push(hostname);
      }
      if (request.method() !== 'GET') writes.push(request.url());
    });
    await context.route('**/*', route => new URL(route.request().url()).origin === new URL(baseURL).origin ? route.continue() : route.abort());
    await page.setViewportSize({ width: 320, height: 850 });
    await page.goto(route);
    const banner = page.locator('#afro-cookie-consent');
    await expect(banner).toBeVisible();
    await expect(banner.locator('.afro-cc-message')).toContainText(message);
    await page.waitForTimeout(400);
    expect(measurementAttempts).toEqual([]);
    expect(writes).toEqual([]);
    expect(await page.evaluate(() => window['ga-disable-G-D859CGF391'])).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    await page.locator('#afro-analytics-consent-accept').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#afro-cc-decline')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(banner).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('afrotools_cookie_consent'))).toBe('declined');
    expect(measurementAttempts).toEqual([]);
    expect(writes).toEqual([]);

    async function assertMeasurementOff() {
      await expect.poll(() => page.evaluate(() => ({
        disabled: window['ga-disable-G-D859CGF391'],
        google: typeof window.gtag,
        clarity: typeof window.clarity
      }))).toEqual({ disabled: true, google: 'undefined', clarity: 'undefined' });
      expect(measurementAttempts).toEqual([]);
      expect(writes).toEqual([]);
    }

    async function acceptSiteWide() {
      await page.evaluate(() => window.AfroTools.analyticsConsent.open());
      await page.locator('#afro-analytics-consent-accept').click();
      await expect(banner).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('afrotools_cookie_consent'))).toBe('accepted');
      await page.waitForTimeout(1500);
      await assertMeasurementOff();
    }

    await acceptSiteWide();
    await page.reload();
    await expect.poll(() => page.evaluate(() => !!window.AfroTools?.analyticsConsent)).toBe(true);
    await page.waitForTimeout(1500);
    await assertMeasurementOff();

    async function assertQuietAfterWithdrawal(action) {
      await action();
      await page.waitForTimeout(1500);
      await assertMeasurementOff();
    }

    await page.evaluate(() => window.AfroTools.analyticsConsent.open());
    await assertQuietAfterWithdrawal(() => page.locator('#afro-cc-decline').click());
    const peerPromise = page.waitForEvent('popup');
    await page.evaluate(() => window.open('about:blank'));
    const peer = await peerPromise;
    expect(await peer.evaluate(() => localStorage.getItem('afrotools_cookie_consent'))).toBe('declined');
    for (const clearAll of [false, true]) {
      await acceptSiteWide();
      await assertQuietAfterWithdrawal(() => peer.evaluate(clearAll => {
        if (clearAll) localStorage.clear();
        else localStorage.removeItem('afrotools_cookie_consent');
      }, clearAll));
      expect(await page.evaluate(() => localStorage.getItem('afrotools_cookie_consent'))).toBeNull();
    }
    await peer.close();
    expect(errors).toEqual([]);
  });
}
