"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const { validateExamples, renderExamples } = require("../scripts/lib/fr-local-car-asking-examples");
const data = require("../data/cars/za-seller-asking-examples.json");

test("seller records retain the exact observed cash asks, mileage, versions and dates", () => {
  const rows = validateExamples(data);
  assert.deepEqual(rows.map(r => [r.model, r.variant, r.year, r.askingPrice, r.mileageKm]), [
    ["Corolla Quest", "1.8 Plus", 2022, 254900, 50765],
    ["Corolla Cross", "1.8 GR Sport / GR-S", 2023, 369900, 62371]
  ]);
  for (const row of rows) assert.equal(row.observedAt.slice(0, 10), "2026-12-02");
});

test("incomplete, duplicated or unsafe evidence fails before it can be rendered", () => {
  for (const mutate of [
    d => { d.examples[0].askingPrice = 0; },
    d => { d.examples[0].askingPrice = "254900"; },
    d => { d.examples[0].mileageKm = -1; },
    d => { delete d.examples[0].variant; },
    d => { d.examples[0].observedAt = "unknown"; },
    d => { d.examples[0].sourceSha256 = ""; },
    d => { d.examples[1].id = d.examples[0].id; },
    d => { d.examples[1].sourceUrl = d.examples[0].sourceUrl; },
    d => { d.examples[0].sourceUrl = "javascript:alert(1)"; },
    d => { d.examples[0].sourceUrl = "https://seller@example.com/"; },
    d => { d.examples[0].countryCode = "NG"; },
    d => { d.examples[0].median = 254900; },
    d => { d.examples[0].searchIndexEligible = true; }
  ]) {
    const changed = structuredClone(data); mutate(changed);
    assert.throws(() => renderExamples("ZA", changed));
  }
});

test("individual examples are local-only, escaped and explicitly limited", () => {
  const before = JSON.stringify(data);
  assert.equal(renderExamples("GH", data), "");
  const html = renderExamples("ZA", data);
  assert.match(html, /ni une médiane du marché/);
  assert.match(html, /pas la mensualité/);
  assert.match(html, /frais de licence et d'immatriculation/);
  assert.match(html, /id="verifier-offre-locale"/);
  for (const row of data.examples) assert.ok(html.includes(row.sourceUrl));
  const changed = structuredClone(data); changed.examples[0].seller = '<img src=x onerror="bad()">';
  assert.ok(!renderExamples("ZA", changed).includes('<img src=x'));
  assert.equal(JSON.stringify(data), before);
});

test("generated South Africa visitor page exposes local evidence and keeps its existing search policy", () => {
  const file = process.env.FR_ZA_HUB_FILE || path.join(__dirname, "../fr/cars/afrique-du-sud/index.html");
  const html = fs.readFileSync(file, "utf8");
  for (const row of data.examples) {
    assert.ok(html.includes(`data-local-asking-id="${row.id}"`));
    assert.ok(html.includes(row.sourceUrl));
    assert.ok(html.includes(row.askingPrice.toLocaleString("fr-FR")));
    assert.ok(html.includes(row.mileageKm.toLocaleString("fr-FR")));
  }
  assert.match(html, /href="#prix-vendeurs-locaux"/);
  assert.match(html, /href="#verifier-offre-locale"/);
  assert.doesNotMatch(html, /Aucun relevé local daté n'est disponible pour ce pays/);
  assert.match(html, /name="robots" content="noindex, follow"/);
  assert.match(html, /canonical" href="https:\/\/afrotools.com\/fr\/cars\/afrique-du-sud\/"/);
  assert.doesNotMatch(html, /"@type":"Offer"|"@type":"AggregateOffer"/);
});
