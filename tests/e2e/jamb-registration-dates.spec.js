const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 360, height: 800 }, timezoneId: 'Africa/Lagos' });

test('AfroJAMB shows the source-backed 2027 checklist and opens a registration deadline countdown', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-03T09:00:00+01:00'));
  await page.goto('/jamb/');
  const checklist = page.locator('#registration-checklist');
  for (const text of ['3 December 2026 through 15 January 2027', '7 December 2026 through 17 January 2027',
    '20 December 2026', '20 February 2027', '15–25 March 2027', '₦7,200', '₦8,700']) {
    await expect(checklist).toContainText(text);
  }
  await expect(checklist.getByRole('link', { name: /approved-centres directory/ })).toHaveAttribute('href', 'https://centres.jamb.gov.ng/public.php');
  await expect(checklist.getByText('Confirm the street address with the centre or JAMB Support before travelling.', { exact: false })).toBeVisible();
  await expect(checklist.getByRole('link', { name: 'JAMB Support', exact: true })).toHaveAttribute('href', 'https://support.jamb.gov.ng/');
  await expect(checklist.locator('li').first()).toContainText(/profile code.*55019.*66019/);
  await expect(checklist.getByRole('link', { name: /pre-registration service/ })).toHaveAttribute('href', 'https://prereg.jamb.gov.ng/sign-up');
  await expect(checklist.getByRole('link', { name: /check the payment/ })).toHaveAttribute('href', 'https://efacility.jamb.gov.ng/querypayment');
  await expect(checklist).toContainText(/final registration and biometric capture in person/);
  await expect(checklist).toContainText('at least 16 by 30 September 2027');
  await expect(checklist).toContainText(/may apply for a waiver.*80% in each of the UTME, post-UTME, SSCE and JAMB's assessment for exceptional candidates/);
  await expect(checklist.getByRole('link', { name: /4 December sales notice/ })).toHaveAttribute('href', 'https://jamb.gov.ng/news');
  await expect(checklist.locator('form, input')).toHaveCount(0);
  await checklist.getByRole('link', { name: 'Open the registration countdown' }).click();
  await expect(page.locator('#countdownCoach')).toContainText('Last day of centre registration');
  await expect(page.locator('#countdownCoach')).toContainText('Source checked 2026-12-03');
  await expect(page.locator('#presetGrid [data-preset-key="nigeria-jamb"]')).toContainText('First day of the national UTME window');
  await expect(page.locator('#presetGrid [data-preset-key="nigeria-jamb-mock-selection"]')).toContainText('official mock');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});

test('the JAMB planner link retains an explicitly saved preset and leaves personal dates empty', async ({ page }) => {
  await page.goto('/jamb/');
  await page.getByRole('link', { name: /Give your week a study rhythm/ }).click();
  await expect(page).toHaveURL(/study-planner\/\?exam=jamb$/);
  await expect(page.locator('#planSummary')).toContainText('Nigeria JAMB UTME 2027');
  await page.locator('.sp-tab[data-tab="setup"]').click();
  await expect(page.locator('#examContext')).toContainText('15–25 March 2027');
  await expect(page.locator('.sp-exam-date').first()).toHaveValue('');
  await page.locator('.sp-subject input[type="text"]').last().fill('Economics');
  await page.getByRole('button', { name: 'Save on this device' }).click();
  await page.reload();
  await page.locator('.sp-tab[data-tab="setup"]').click();
  await expect(page.locator('.sp-subject input[type="text"]').last()).toHaveValue('Economics');
  await expect(page.locator('#examContext').getByRole('link', { name: 'Countdown' })).toHaveAttribute('href', '/tools/exam-countdown/?exam=nigeria-jamb');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
