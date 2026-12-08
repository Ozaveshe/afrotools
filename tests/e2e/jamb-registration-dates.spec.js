const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 360, height: 800 }, timezoneId: 'Africa/Lagos' });

test('AfroJAMB shows the source-backed 2027 checklist with official registration guidance', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-03T09:00:00+01:00'));
  await page.goto('/jamb/#registration-checklist');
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
  await expect(checklist.locator('a[href*="exam-countdown"]')).toHaveCount(0);
  await expect(checklist).toContainText(/biodata does not match, stop registration.*NIMC.*REQUERY.*55019.*66019/);
  await expect(checklist.getByRole('link', { name: 'JAMB biodata correction instructions' })).toHaveAttribute('href', 'https://www.jamb.gov.ng/uploads/bulletins/b4718b70-e0fe-48d9-b44e-5e539416d043.pdf#page=11');
  await expect(checklist).toContainText(/CBT-centre fees when you buy your ePIN.*Do not pay the centre separately/);
  await expect(checklist.getByRole('link', { name: 'JAMB guidance on centre fees' })).toHaveAttribute('href', 'https://www.jamb.gov.ng/uploads/bulletins/b4718b70-e0fe-48d9-b44e-5e539416d043.pdf#page=24');
  await expect(checklist.getByRole('link', { name: /30 November, page 20/ })).toHaveAttribute('href', /#page=20$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
