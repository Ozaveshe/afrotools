"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const FILE = path.join(__dirname, "..", "fr", "blog", "frais-orange-money-guide-2026", "index.html");
const html = fs.readFileSync(FILE, "utf8");

test("Orange Money guide targets the observed withdrawal intent with a usable snippet", () => {
  const title = html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] || "";
  const description = html.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1] || "";
  assert.match(title, /Frais Orange Money 2026.*retrait au Cameroun/i);
  assert.ok(title.length <= 60, `title is ${title.length} characters`);
  assert.ok(description.length >= 120 && description.length <= 160, `description is ${description.length} characters`);
  assert.doesNotMatch(html, /twitter:description" content="[^"]*$|C&ocirc;te d"/im);
});

test("Orange Money guide cites each official country tariff owner", () => {
  [
    "https://orangemoney.orange.cm/fr/tarification-orange-money.html",
    "https://www.orange.sn/assistance/tutoriels/hausse-des-plafonds-de-transactions-orange-money-et-evolution-des-frais-de",
    "https://www.orangemali.com/fr/gestion-de-compte/le-retrait-dargent.html",
    "https://www.orange.ci/fr/tarifs-orange-money.html",
  ].forEach((url) => assert.match(html, new RegExp(url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))));
  assert.match(html, /16 août 2026/);
  assert.match(html, /vérifiez toujours le récapitulatif/i);
});

test("Orange Money guide no longer publishes the unsupported legacy claims", () => {
  assert.doesNotMatch(html, /plus de 30 millions d'utilisateurs|service de mobile money le plus utilisé/i);
  assert.doesNotMatch(html, /Western Union.*(?:2 500|3 500)|Tous les frais Orange Money/i);
  assert.doesNotMatch(html, /500 &mdash; 1 500[\s\S]*?<td>50<\/td>/i);
});

test("Orange Money structured data matches the refreshed article", () => {
  const schemas = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)]
    .map((match) => JSON.parse(match[1]));
  const article = schemas.find((schema) => schema["@type"] === "BlogPosting");
  const faq = schemas.find((schema) => schema["@type"] === "FAQPage");
  assert.equal(article.dateModified, "2026-12-04");
  assert.match(article.headline, /Frais de retrait Orange Money 2026/);
  assert.equal(faq.mainEntity.length, 5);
  assert.match(faq.mainEntity[0].name, /Cameroun/);
  const senegal = faq.mainEntity.find((question) => question.name.includes("au Sénégal"));
  assert.match(senegal.acceptedAnswer.text, /2 novembre 2026.*1 %.*10 000 FCFA/);
  assert.ok(html.includes(senegal.acceptedAnswer.text));
  assert.match(html, /<td>600 000 FCFA<\/td><td>6 000 FCFA<\/td><td>6 000 FCFA<\/td>/);
  assert.match(html, /<td>1 200 000 FCFA<\/td><td>12 000 FCFA<\/td><td>10 000 FCFA si le retrait est autorisé<\/td>/);
  assert.doesNotMatch(html, /plafonn(?:é|és) à 5 000 FCFA/);
});

test("Cameroon million-franc intent explains the published per-withdrawal limit", () => {
  assert.match(html, /id="retrait-million"/);
  assert.match(html, /500 000 FCFA par opération de retrait/);
  assert.match(html, /Ne prolongez pas la formule à 1 % au-delà de sa tranche/);
  assert.match(html, /comptes OM Asso ont une grille distincte/);
  assert.match(html, /Cameroun ont été revérifiés le <strong>16 septembre 2026/);
  for (const anchor of ["cameroun", "retrait-million", "senegal", "mali", "cote-ivoire"]) {
    assert.ok(html.includes(`href="#${anchor}"`) && html.includes(`id="${anchor}"`));
  }
});

test("Orange guide context links contain no fee or amount assumptions",()=>{for(const code of ['CM','SN','ML','CI'])assert.ok(html.includes('data-orange-quote-context="'+code+'" href="/fr/tools/frais-mobile-money/?market='+code+'&amp;operation=withdraw#mm-form"'));const metadata=JSON.parse(fs.readFileSync(path.join(__dirname,'..','lang/pages/blog/frais-orange-money-guide-2026/fr.json'),'utf8'));assert.equal(metadata.page.title,html.match(/<title>([^<]+)<\/title>/)[1]);assert.doesNotMatch(metadata.page.metaDescription,/Tous les frais|transfert international/);});
