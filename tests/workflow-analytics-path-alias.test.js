"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const load = file => fs.readFileSync(path.join(__dirname, "..", "assets", "js", file), "utf8");
const sources = [load("lazy-analytics.js"), load("lib/clarity.js")];
const protectedRoutes = [
  ["/crypto/remittance/", false],
  ["/fr/agriculture/vaccination-schedule/", true],
  ["/fr/crypto/remittance/", false],
  ["/fr/tools/budget-ceremonie-nommage/", false],
  ["/fr/tools/budget-hajj-umrah/", false],
  ["/fr/tools/budget-mariage-africain/", false],
  ["/fr/tools/calculateur-age-jour-nom/", false],
  ["/fr/tools/calculateur-dime/", false],
  ["/fr/tools/calculateur-lobola/", false],
  ["/fr/tools/calculateur-zakat/", false],
  ["/fr/tools/calendrier-festivals-culturels/", false],
  ["/fr/tools/calendrier-ramadan/", false],
  ["/fr/tools/calendrier-traditionnel/", false],
  ["/fr/tools/checklist-negociation-dot/", false],
  ["/fr/tools/compteur-prepaye/", true],
  ["/fr/tools/conformite-halal/", false],
  ["/fr/tools/convertisseur-calendrier-islamique/", false],
  ["/fr/tools/convertisseur-devises/", false],
  ["/fr/tools/cout-aso-ebi/", false],
  ["/fr/tools/cout-tenue-traditionnelle/", false],
  ["/fr/tools/finance-islamique-profit/", false],
  ["/fr/tools/generateur-prenom-africain/", false],
  ["/fr/tools/generateur-proverbes-africains/", false],
  ["/fr/tools/heritage-islamique-faraid/", false],
  ["/fr/tools/horaires-priere-qibla/", false],
  ["/fr/tools/liste-cadeaux-dot/", false],
  ["/fr/tools/planification-funerailles/", false],
  ["/fr/tools/tarifs-electricite/", true],
  ["/fr/tools/transfert-argent/", false],
  ["/ha/kayan-aiki/canja-kudi/", false],
  ["/sw/zana/kibadilishaji-sarafu/", false],
  ["/sw/zana/kikokotoo-tariff-ya-umeme/", true],
  ["/sw/zana/mwongozo-wa-etims-kra/", false],
  ["/sw/zana/mwongozo-wa-sars-efiling/", false],
  ["/sw/zana/ratiba-ya-chanjo-za-mifugo/", true],
  ["/sw/zana/ulinganisho-nukuu-za-kutuma-fedha/", false],
  ["/sw/zana/ulinganisho-uhamishaji-pesa/", false],
  ["/tools/currency-converter/", false],
  ["/tools/diaspora-investment/", true],
  ["/tools/electricity-tariff/", true],
  ["/tools/mining-env-impact/", true],
  ["/tools/remittance-compare/", false],
  ["/tools/side-hustle-to-fulltime/", true]
];

function run(pathname, marked, protectedPage, reverse) {
  const scripts = [];
  const listeners = {};
  const document = {
    readyState: "loading",
    documentElement: { hasAttribute: name => marked && name === "data-afro-analytics-opt-in" },
    head: { appendChild: script => scripts.push(script.src) },
    createElement: () => ({}),
    querySelector: () => null,
    getElementsByTagName: () => [],
    addEventListener: (name, fn) => { listeners[name] = [fn]; }
  };
  const window = {
    location: { pathname, origin: "https://afrotools.com", search: "?test=local", hash: "#fragment" },
    localStorage: { getItem: () => "accepted" },
    addEventListener: (name, fn) => { (listeners[name] ??= []).push(fn); },
    setTimeout: fn => fn(),
    setInterval: () => 1,
    clearInterval() {}
  };
  const context = vm.createContext({ window, document, URL, URLSearchParams });
  for (const source of reverse ? [...sources].reverse() : sources) vm.runInContext(source, context);
  for (const name of ["DOMContentLoaded", "load"]) for (const fn of listeners[name] ?? []) fn();
  assert.equal(window.__afroAnalyticsExcluded, protectedPage, pathname);
  assert.equal(scripts.filter(url => url.startsWith("https://")).length, protectedPage ? 0 : 2, pathname);
  assert.ok(scripts.some(url => url.includes("analytics-consent-v2.js")), pathname);
}

for (const [canonical, marked] of protectedRoutes) {
  const root = canonical.slice(0, -1);
  const aliases = [canonical, root, root + "/index.html", root + "/index.html/"];
  for (const alias of aliases) {
    for (const pathname of [alias, alias.replaceAll("/", "//")]) {
      for (const reverse of [false, true]) run(pathname, marked, true, reverse);
    }
  }
}
for (const pathname of ["/", "/tools//currency-converter-extra/", "/fr//tools/convertisseur-devises/subpath/", "//tools/salary-calculator/"]) {
  for (const reverse of [false, true]) run(pathname, false, false, reverse);
}
console.log("344 protected path forms and eight ordinary controls passed across both script orders.");
