const { test, expect } = require('@playwright/test');
const fs = require('node:fs/promises');

for (const [lang, route, changed] of [
  ['en', '/tools/creator-split/app', 'Calculate the split again'],
  ['fr', '/fr/tools/repartition-des-revenus-entre-createurs/app', 'Recalculez'],
  ['sw', '/sw/zana/mgawanyo-wa-mapato-ya-watayarishi/', 'Hesabu mgao tena']
]) {
  test(`${lang}: edits and invalid forms cannot export an earlier split`, async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    const root = page.locator('[data-creator-split]');
    const calculate = () => root.locator('button[type="submit"]').click();
    const noResult = async () => {
      await expect(root.locator('[data-output]')).toBeHidden();
      for (const action of ['copy', 'json', 'txt']) await expect(root.locator(`[data-${action}]`)).toBeHidden();
    };
    const json = async () => {
      const pending = page.waitForEvent('download');
      await root.locator('[data-json]').click();
      return JSON.parse(await fs.readFile(await (await pending).path(), 'utf8'));
    };
    const txt = async () => {
      const pending = page.waitForEvent('download');
      await root.locator('[data-txt]').click();
      return fs.readFile(await (await pending).path(), 'utf8');
    };
    await root.locator('[name="currency"]').selectOption('USD');
    await root.locator('[name="revenue"]').fill('123.45');
    await calculate();
    expect((await json()).shares.map(x => x.amount)).toEqual([61.73, 61.72]);
    await root.locator('[name="revenue"]').fill('250');
    await root.locator('[name="revenue"]').press('Tab');
    await noResult();
    await expect(root.locator('[data-status]')).toContainText(changed);
    await calculate();
    expect((await json()).shares.map(x => x.amount)).toEqual([125, 125]);
    const agreement = await txt();
    expect(agreement).toContain('250');
    expect(agreement).not.toContain('123.45');
    await root.locator('[data-copy]').click();
    await expect.poll(async () => (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, '\n')).toBe(agreement.replace(/\r\n/g, '\n'));
    await root.locator('[name="member-share"]').first().fill('40');
    await noResult();
    await calculate();
    await noResult();
    await expect(root.locator('[data-status]')).toContainText('100');
    await root.locator('[name="member-share"]').nth(1).fill('60');
    await calculate();
    expect((await json()).shares.map(x => x.amount)).toEqual([100, 150]);
    expect(await txt()).toContain('60%');
    for (const [name, value] of [['project', 'Changed project'], ['member-name', 'Asha'], ['member-role', 'Editor']]) {
      await root.locator(`[name="${name}"]`).first().fill(value);
      await noResult(); await calculate();
    }
    for (const [name, value] of [['currency', 'NGN'], ['projectType', 'video']]) {
      await root.locator(`[name="${name}"]`).selectOption(value);
      await noResult(); await calculate();
    }
    for (const value of ['', '-1']) {
      await root.locator('[name="revenue"]').fill(value);
      await calculate(); await noResult();
    }
    await root.locator('[name="revenue"]').fill('0');
    await calculate();
    expect((await json()).shares.map(x => x.amount)).toEqual([0, 0]);
    await root.locator('[data-add-member]').click();
    await noResult();
    await expect(root.locator('[name="member-name"]').last()).toBeFocused();
    await root.locator('.cs-calc-member').last().locator('button').click();
    await noResult();
    await expect(root.locator('[name="member-name"]').last()).toBeFocused();
    await calculate();
    expect((await json()).shares).toHaveLength(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  });
  test(`${lang}: denied clipboard preserves current agreement as TXT`, async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('Clipboard denied for this test')) } });
    });
    await page.goto(route);
    const root = page.locator('[data-creator-split]');
    await root.locator('[name="revenue"]').fill('250');
    await root.locator('button[type="submit"]').click();
    const pending = page.waitForEvent('download');
    await root.locator('[data-copy]').click();
    const download = await pending;
    expect(download.suggestedFilename()).toBe('creator-split.txt');
    expect(await fs.readFile(await download.path(), 'utf8')).toContain('250');
  });
}
