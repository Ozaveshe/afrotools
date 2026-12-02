const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("Yoruba directory retains declared destinations and supports mobile search and opening", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/yo/awon-ise/");
  const box = {};
  vm.runInNewContext(fs.readFileSync(path.resolve(__dirname, "../../assets/js/data/yoruba-route-manifest.js"), "utf8"), box);
  const rows = JSON.parse(JSON.stringify(box.AfroToolsYorubaRouteManifest.routes));
  const admitted = rows.filter(row => ["native", "localized-shell"].includes(row.state) ||
    (row.state === "english-fallback" && row.fallbackRoute));
  const grid = page.locator("[data-yo-catalog-grid]");
  const cards = grid.locator("a");
  await expect(cards).toHaveCount(admitted.length);
  expect(await cards.evaluateAll(nodes => nodes.map(node => node.getAttribute("href")))).toEqual(
    admitted.map(row => row.state === "english-fallback" ? row.fallbackRoute : row.route));
  await expect(page.locator("[data-yo-catalog-more]")).toBeHidden();
  for (const row of rows.filter(row => row.state === "unavailable")) {
    await expect(grid.locator(`a[href="${row.route}"]`)).toHaveCount(0);
  }
  for (const row of admitted) {
    const href = row.state === "english-fallback" ? row.fallbackRoute : row.route;
    expect((await page.request.get(href)).status(), href).toBe(200);
  }
  const search = page.locator("#yoCatalogSearch");
  await search.fill("PDF");
  await expect(cards).not.toHaveCount(0);
  expect(await cards.evaluateAll(nodes => nodes.every(node => /PDF/i.test(node.innerText) && node.getAttribute("href") !== "undefined"))).toBe(true);
  await search.fill("ZZUNMATCHEDSYNTHETIC");
  await expect(cards).toHaveCount(0);
  await expect(grid).toContainText("Kò sí àbájáde");
  await search.fill("PDF");
  const pdf = grid.locator('a[href="/yo/awon-ise/tunto-pdf/"]');
  await expect(pdf).toContainText(/PDF/);
  await pdf.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("yoruba-pdf-directory-390.png") });
  await pdf.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/yo\/awon-ise\/tunto-pdf\/$/);
  await expect(page.locator("h1").first()).toBeVisible();
  await page.goto("/yo/awon-ise/");
  await page.locator("[data-yo-catalog-mode]").selectOption("fallback");
  const fallback = page.locator('[data-yo-catalog-grid] a[href="/tools/vat-calculator/"]');
  await expect(fallback).toContainText(/Fallback/);
  await expect(fallback).toHaveAttribute("lang", "en");
  await expect(fallback).toHaveAttribute("hreflang", "en");
  await fallback.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/tools\/vat-calculator\/$/);
  await expect(page.locator("h1").first()).toBeVisible();
});

test("Hausa directory exposes the nine existing tools and opens its USSD test", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/ha/kayan-aiki/");
  const routes = [
    "/ha/kayan-aiki/abincin-afirka/", "/ha/kayan-aiki/cgt-najeriya/",
    "/ha/kayan-aiki/gwajin-ussd/", "/ha/kayan-aiki/kudin-haihuwa/",
    "/ha/kayan-aiki/kudin-maikaci/", "/ha/kayan-aiki/kwatanta-farashin-magani/",
    "/ha/kayan-aiki/waya-ko-banki/", "/ha/noma/hadarin-fari/", "/ha/noma/kalandar-shuka/"
  ];
  for (const href of routes) {
    await expect(page.locator(`a.ha-card[href="${href}"]`)).toBeVisible();
    expect((await page.request.get(href)).status(), href).toBe(200);
  }
  await page.locator("#toolSearch").fill("USSD");
  const tool = page.locator('a.ha-card[href="/ha/kayan-aiki/gwajin-ussd/"]');
  await expect(tool).toBeVisible();
  await expect(page.locator('a.ha-card[href="/ha/kayan-aiki/kudin-haihuwa/"]')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
  await tool.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath("hausa-ussd-directory-390.png") });
  await tool.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/ha\/kayan-aiki\/gwajin-ussd\/$/);
  await expect(page.locator("h1").first()).toBeVisible();
});
