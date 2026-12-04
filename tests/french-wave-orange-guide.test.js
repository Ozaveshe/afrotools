"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const FILE = path.join(__dirname, "..", "fr", "blog", "wave-vs-orange-money-senegal-2026", "index.html");
const html = fs.readFileSync(FILE, "utf8");

test("Wave and Orange guide has a query-aligned French snippet", () => {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "";
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || "";
  assert.match(title, /Wave vs Orange Money Sénégal 2026/i);
  assert.ok(title.length <= 60, `title is ${title.length} characters`);
  assert.ok(description.length >= 120 && description.length <= 165, `description is ${description.length} characters`);
  assert.match(html, /twitter:description" content="[^"]{80,}"/i);
});

test("Wave and Orange guide cites first-party tariff and regulatory sources", () => {
  [
    "https://www.wave.com/fr/",
    "https://www.orange.sn/assistance/tutoriels/hausse-des-plafonds-de-transactions-orange-money-et-evolution-des-frais-de",
    "https://www.orange.sn/assistance/tutoriels/informations-sur-lapplication-de-la-loi-sur-la-collecte-de-taxes-sur-le",
    "https://www.bceao.int/sites/default/files/2026-03/",
  ].forEach((url) => assert.ok(html.includes(url), `missing source ${url}`));
  assert.match(html, /Tarif de retrait Orange vérifié le 4 décembre 2026/);
  assert.match(html, /coût total affiché/i);
});

test("Wave and Orange guide removes reversed and unsupported legacy claims", () => {
  assert.doesNotMatch(html, /transferts entre comptes Wave sont entièrement gratuits/i);
  assert.doesNotMatch(html, /Wave facture 1 % du montant retiré/i);
  assert.doesNotMatch(html, /Orange Money utilise un système de tranches/i);
  assert.doesNotMatch(html, /les deux plateformes ne sont pas interopérables/i);
  assert.doesNotMatch(html, /plus grand réseau d'agents|la plupart des gens utilisent les deux/i);
  assert.doesNotMatch(html, /&mdash;|—/);
});

test("Wave and Orange structured data matches the visible correction", () => {
  const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
  const article = schemas.find((schema) => schema["@type"] === "BlogPosting");
  const faq = schemas.find((schema) => schema["@type"] === "FAQPage");
  assert.equal(article.dateModified, "2026-12-04");
  assert.match(article.headline, /quels frais/i);
  assert.equal(article.citation.length, 4);
  assert.equal(faq.mainEntity.length, 4);
  assert.match(faq.mainEntity[0].acceptedAnswer.text, /retraits comme gratuits/i);
  const orange = faq.mainEntity[1].acceptedAnswer.text;
  assert.match(orange, /1 % plafonné à 10 000 F CFA/);
  assert.match(html, /À partir de 1 000 000|à partir de 1 000 000/);
  assert.doesNotMatch(html, /plafond de 5 000 F CFA|plafonné à 5 000 F CFA/);
});
