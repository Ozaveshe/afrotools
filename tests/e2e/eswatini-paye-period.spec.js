const { test, expect } = require('@playwright/test');

async function clickStableButton(page, button) {
  await button.scrollIntoViewIfNeeded();
  let previous, stable = 0, point;
  await expect.poll(async () => {
    const box = await button.evaluate(node => {
      const rect = node.getBoundingClientRect();
      const host = document.querySelector('afro-navbar');
      const nav = host?.shadowRoot?.querySelector('nav') || host;
      const header = nav?.getBoundingClientRect().bottom || 0;
      const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
      const hit = document.elementFromPoint(x, y);
      return {
        x, y, top: rect.top, bottom: rect.bottom, header, viewport: innerHeight,
        full: rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.right <= innerWidth && rect.top >= header + 8 && rect.bottom <= innerHeight - 8,
        hit: !!hit && (hit === node || node.contains(hit))
      };
    });
    if (box.top < box.header + 8) await page.mouse.wheel(0, -200);
    else if (box.bottom > box.viewport - 8) await page.mouse.wheel(0, 200);
    stable = box.full && box.hit && previous?.x === box.x && previous?.y === box.y ? stable + 1 : 0;
    previous = box;
    point = box;
    return stable >= 5;
  }, { intervals: [100] }).toBe(true);
  await button.evaluate(node => {
    window.__eswatiniPeriodClick = [];
    node.addEventListener('click', event => window.__eswatiniPeriodClick.push({ trusted: event.isTrusted, target: event.target === node || node.contains(event.target) }), { once: true });
  });
  await page.mouse.click(point.x, point.y);
  await expect.poll(() => page.evaluate(() => window.__eswatiniPeriodClick)).toEqual([{ trusted: true, target: true }]);
}

test('Eswatini PAYE keeps annual and monthly results aligned in both calculation modes', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/Chart.js/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.Chart = class { destroy() {} };'
  }));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: async payload => { window.capturedShare = payload; } });
  });
  await page.goto('/eswatini/sz-paye');

  const label = page.locator('.res-hero-label');
  const amount = page.locator('#resAmount');
  const summary = page.locator('#resGross');
  await page.locator('#grossSalary').fill('600000');
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(label).toHaveText('Annual Take-Home Pay');
  await expect(amount).toContainText('426,971');
  const annual = await page.evaluate(() => ({ gross: RESULT.gross, net: RESULT.netAnnual }));
  expect(annual).toEqual({ gross: 600000, net: 426971.4 });

  await clickStableButton(page, page.locator('.per-btn').nth(1));
  await expect(label).toHaveText('Monthly Take-Home Pay');
  await expect(amount).toContainText('35,581');
  await page.locator('#szShareBtn').press('Enter');
  const monthlyShare = await page.evaluate(() => window.capturedShare);
  expect(monthlyShare.text).toMatch(/Gross E\s*50,000\/month/);
  expect(monthlyShare.text).toMatch(/Take-home E\s*35,581\/month/);
  expect(monthlyShare.url).toBe('https://afrotools.com/eswatini/sz-paye');
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(amount).toContainText('35,581');
  expect(await page.evaluate(() => window.PERIOD)).toBe('monthly');

  await clickStableButton(page, page.locator('.mode-btn').nth(1));
  await expect(page.locator('#grossSalary')).toHaveAttribute('aria-label', 'Desired annual take-home pay');
  await page.locator('#grossSalary').fill('426971');
  await clickStableButton(page, page.locator('.per-btn').first());
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(label).toHaveText('Required Annual Gross');
  const required = await page.evaluate(() => ({ gross: RESULT.gross, net: RESULT.netAnnual }));
  expect(Math.abs(required.gross - annual.gross)).toBeLessThan(2);
  expect(required.net).toBeGreaterThanOrEqual(426971);
  expect(required.net - 426971).toBeLessThan(1);
  await expect(summary).toContainText('Take-home: E\u00a0426,971/year');

  await clickStableButton(page, page.locator('.per-btn').nth(1));
  await expect(label).toHaveText('Required Monthly Gross');
  await expect(amount).toContainText('50,000');
  await expect(summary).toContainText('Take-home: E\u00a035,581/month');
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(amount).toContainText('50,000');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('Swahili Eswatini PAYE keeps localized annual and monthly results aligned', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/Chart.js/**', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'window.Chart = class { destroy() {} };'
  }));
  await page.goto('/sw/eswatini/kikokotoo-kodi-mshahara/');

  const label = page.locator('.res-hero-label');
  const amount = page.locator('#resKiasi');
  const rows = page.locator('#resContent');
  await page.locator('#grossSalary').fill('600000');
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(label).toHaveText('Mshahara Halisi wa Mwaka');
  await expect(amount).toContainText('426,971');
  const annual = await page.evaluate(() => ({ gross: RESULT.gross, net: RESULT.netAnnual }));
  expect(annual).toEqual({ gross: 600000, net: 426971.4 });

  await clickStableButton(page, page.locator('.per-btn').nth(1));
  await expect(label).toHaveText('Mshahara Halisi wa Mwezi');
  await expect(amount).toContainText('35,581');
  await expect(rows).not.toContainText(/NaN|undefined|Infinity/);
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(amount).toContainText('35,581');
  expect(await page.evaluate(() => window.PERIOD)).toBe('monthly');

  await clickStableButton(page, page.locator('.mode-btn').nth(1));
  await expect(page.locator('#grossSalary')).toHaveAttribute('aria-label', 'Mshahara Halisi wa Mwaka Unaolengwa');
  await page.locator('#grossSalary').fill('426971');
  await clickStableButton(page, page.locator('.per-btn').first());
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(label).toHaveText('Mshahara Ghafi wa Mwaka Unaohitajika');
  const required = await page.evaluate(() => ({ gross: RESULT.gross, net: RESULT.netAnnual }));
  expect(Math.abs(required.gross - annual.gross)).toBeLessThan(2);
  expect(required.net).toBeGreaterThanOrEqual(426971);
  expect(required.net - 426971).toBeLessThan(1);
  await expect(rows).not.toContainText(/NaN|undefined|Infinity/);

  await clickStableButton(page, page.locator('.per-btn').nth(1));
  await expect(label).toHaveText('Mshahara Ghafi wa Mwezi Unaohitajika');
  await expect(amount).toContainText('50,000');
  await clickStableButton(page, page.locator('.calc-btn'));
  await expect(amount).toContainText('50,000');
  await page.evaluate(() => { document.documentElement.dataset.theme = 'dark'; });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('Eswatini widget deducts employee ENPF before taxing the monthly salary', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/widgets/iframe/financial-eswatini-paye');
  await page.getByLabel('Monthly gross salary (SZL)').fill('10,000');
  await page.getByRole('button', { name: 'Calculate PAYE' }).click();
  const result = page.locator('#awSzResult');
  await expect(result.locator('.aw-result-main')).toHaveText('E8,438.75');
  await expect(result.locator('.aw-result-row').filter({ hasText: 'Monthly taxable pay' })).toContainText('E9,785');
  await expect(result.locator('.aw-result-row').filter({ hasText: 'Monthly PAYE' })).toContainText('E1,346.25');
  await expect(result.locator('.aw-result-row').filter({ hasText: '12 identical months' })).toContainText('E101,265');
});

test('Eswatini salary edits retire pending advice and result actions', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let complete;
  const pending = new Promise(resolve => { complete = resolve; });
  await page.route('**/.netlify/functions/ai-advisor', async route => {
    await pending;
    await route.fulfill({ json: { text: 'Previous synthetic salary' } }).catch(() => {});
  });
  await page.goto('/eswatini/sz-paye');
  await page.locator('#grossSalary').fill('120000');
  await expect(page.locator('#resAmount')).toContainText('101,265');
  await expect(page.locator('salary-benchmark')).toHaveAttribute('user-gross', '10000');
  await Promise.all([
    page.waitForRequest(request => request.url().endsWith('/ai-advisor')),
    page.locator('#aiBtn').click()
  ]);
  await page.locator('#grossSalary').fill('0');
  complete();
  await expect(page.locator('#salaryError')).toContainText('greater than zero');
  await expect(page.locator('#resultsCard')).toBeHidden();
  await expect(page.locator('#payeSaveBtn')).toBeHidden();
  await expect(page.locator('#aiBtn')).toBeDisabled();
  await expect(page.locator('#aiChat')).toBeHidden();
  await expect(page.locator('#aiResp')).toBeEmpty();
  expect(await page.locator('salary-benchmark').getAttribute('user-gross')).toBeNull();
  await page.locator('#grossSalary').fill('180000');
  await expect(page.locator('#resAmount')).toContainText('144,894');
  await expect(page.locator('#aiBtn')).toBeEnabled();
});
