"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const FILE = path.join(__dirname, "..", "fr", "blog", "guide-irpp-senegal-2026", "index.html");
const html = fs.readFileSync(FILE, "utf8");

test("Senegal IRPP guide has a focused French search snippet", () => {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "";
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || "";
  assert.match(title, /^IR Sénégal : barème DGID/i);
  assert.ok(title.length <= 60, `title is ${title.length} characters`);
  assert.ok(description.length >= 120 && description.length <= 165, `description is ${description.length} characters`);
});

test("Senegal IRPP guide cites official tax, parts and IPRES sources", () => {
  [
    "https://www.dgid.sn/storage/docs/CGI-2025.pdf#page=82",
    "https://www.dgid.sn/storage/docs/CGI-2025.pdf#page=83",
    "https://www.dgid.sn/loi-reglement",
    "https://www.dgid.sn/ressources",
    "https://dgtss.gouv.sn/wp-content/uploads/simple-file-list/Publications/Rapports-statistiques/Rapport-annuel-des-statistiques-du-travail-2024.pdf",
  ].forEach((url) => assert.ok(html.includes(url), `missing source ${url}`));
  assert.match(html, /CGI annoté de janvier 2025/);
  assert.match(html, /Sources IR consultées le 2 décembre 2026/);
});

test("Senegal IRPP guide exposes all seven bands and corrects family-part assumptions", () => {
  for (const rate of ["0 %", "20 %", "30 %", "35 %", "37 %", "40 %", "43 %"]) {
    assert.ok(html.includes(`<td>${rate}</td>`), `missing IRPP band ${rate}`);
  }
  assert.match(html, /1,5 part pour une personne mariée sans enfant/i);
  assert.match(html, /Il calcule la réduction familiale et la TRIMF selon vos réponses/);
  assert.doesNotMatch(html, /Marié\(e\) sans enfant[\s\S]{0,100}<td>2 parts/i);
  assert.doesNotMatch(html, /P prenons le cas d'Amadou|Prenons le cas d'Amadou|Prenons maintenant Fatou/i);
  assert.doesNotMatch(html, /881 424 FCFA|397 680 FCFA|401 388 FCFA/);
  assert.doesNotMatch(html, /&mdash;|—/);
});

test("Senegal IRPP structured data matches visible guide limits", () => {
  const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
  const article = schemas.find((schema) => schema["@type"] === "BlogPosting");
  const faq = schemas.find((schema) => schema["@type"] === "FAQPage");
  assert.equal(article.dateModified, "2026-12-02");
  assert.equal(article.citation.length, 4);
  assert.equal(faq.mainEntity.length, 4);
  assert.match(faq.mainEntity[1].acceptedAnswer.text, /1,5 part/);
  assert.match(faq.mainEntity[2].acceptedAnswer.text, /^Oui\. Pour un résident au salaire stable sur douze mois/);
});


test("documented annual boundaries match CGI January 2025 article 173 rather than the dead fiscal-report table", () => {
  const sheet = html.match(/<section id="irpp-table-sheet"[\s\S]*?<\/section>/)?.[0] || "";
  const rows = [...sheet.matchAll(/<tr><td>(.*?)<\/td><td>(.*?)<\/td><\/tr>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(rows, [
    ["0 à 630 000 F CFA", "0 %"], ["630 001 à 1 500 000 F CFA", "20 %"],
    ["1 500 001 à 4 000 000 F CFA", "30 %"], ["4 000 001 à 8 000 000 F CFA", "35 %"],
    ["8 000 001 à 13 500 000 F CFA", "37 %"], ["13 500 001 à 50 000 000 F CFA", "40 %"],
    ["Au-delà de 50 000 000 F CFA", "43 %"]
  ]);
  assert.match(sheet, /arrondi au millier de francs inférieur/);
  assert.match(sheet, /janvier 2025/);
  assert.match(sheet, /article 173, p\. 82/);
  assert.match(sheet, /ne certifie pas toutes les dispositions fiscales de 2026/);
  assert.doesNotMatch(sheet, /25 000 000|dépenses fiscales 2021|16 août 2026/);
  assert.match(html, /supérieur à 50 millions/);
});

test("all citation representations reject retired URLs and retain the original local print lifecycle", () => {
  for (const dead of ["A00703-DGID-TRANSMISSION-DU-RAPPORT", "/simulateur-part/", "/procedures-fiscales/"]) assert.ok(!html.includes(dead), dead);
  assert.match(html, /id="irpp-print-button"[^>]*hidden/);
  assert.match(html, /window\.print\(\)/);
  assert.match(html, /addEventListener\('afterprint'/);
  assert.match(html, /classList\.remove\('irpp-print-table'\)/);
  assert.match(html, /Il calcule la réduction familiale et la TRIMF selon vos réponses/);
});
