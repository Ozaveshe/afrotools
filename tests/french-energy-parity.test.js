"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { rewriteSolarRouteLiterals } = require("../scripts/lib/french-solar-country-routes");
const { localizeFrenchSolarCountryPicker } = require("../scripts/lib/french-solar-country-picker");
const { frenchSolarCountryDisplayNames } = require("../scripts/repair-fr-solar-country-pages");
const {
  FRENCH_ENERGY_APPS,
  REVIEWED_AT,
} = require("../scripts/lib/french-energy-parity-contract");
const {
  frenchRouteForEnglishToolSource,
} = require("../scripts/lib/french-tool-route-map");

const ROOT = path.resolve(__dirname, "..");

function fileForRoute(route) {
  return path.join(ROOT, route.replace(/^\/|\/$/g, ""), "index.html");
}

function loadRegistry() {
  const source = fs.readFileSync(path.join(ROOT, "assets/js/components/tool-registry.js"), "utf8");
  const context = {
    console,
    CustomEvent: function CustomEvent(type, init) { return { type, ...(init || {}) }; },
    document: {
      readyState: "loading",
      addEventListener() {},
      removeEventListener() {},
      dispatchEvent() {},
      getElementById() { return null; },
      createElement() { return { style: {}, setAttribute() {}, appendChild() {} }; },
      head: { appendChild() {} },
    },
  };
  vm.createContext(context);
  vm.runInContext(`${source}\n;globalThis.__tools=AFRO_TOOLS;`, context);
  return context.__tools;
}

function scripts(html, withSrc) {
  const matches = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  return matches.filter((match) => withSrc === /\bsrc\s*=/.test(match[1]));
}

function scriptSources(html) {
  return scripts(html, true)
    .map((match) => (match[1].match(/\bsrc=["']([^"']+)["']/i) || [])[1])
    .filter(Boolean);
}

function formulaScripts(html) {
  return scripts(html, false)
    .filter((match) => !/\bdata-locale-shell-controller\b/i.test(match[1]))
    .filter((match) => !/application\/(ld\+json|json)/i.test(match[1]))
    .map((match) => match[2].trim())
    .filter((body) => body.length > 300 && /(calculate|Math\.|function\s*\(|=>)/.test(body));
}

// Independently reviewed wording for the LPG display. All other controller bytes must match.
const LPG_DISPLAY_COPY = [
  ['"Enter a refill price and usage amount."', '"Saisissez un prix de recharge et une quantité consommée."'],
  ['"Your entered refill price equals "', '"Prix de recharge saisi : "'],
  ['"The starter refill assumption equals "', '"Prix de recharge indicatif : "'],
  ['" per kg."', '" par kg."'],
  ['"Using an editable starter refill amount. Enter your retailer’s price to budget from a quote."', '"Le prix de recharge est une hypothèse modifiable. Saisissez le prix de votre revendeur pour établir votre budget à partir de son devis."'],
  ["\" per kg\"", "\" par kg\""],
  ["\"Your quote is more than 15% above the starter \"", "\"Votre devis dépasse de plus de 15 % le prix indicatif pour \""],
  ["\" assumption. Compare at least two dealers before refill.\"", "\". Comparez au moins deux revendeurs avant la recharge.\""],
  ["\"Your quote is more than 15% below the starter \"", "\"Votre devis est inférieur de plus de 15 % au prix indicatif pour \""],
  ["\" assumption. Verify fill weight and dealer safety credentials.\"", "\". Vérifiez le poids livré et les garanties de sécurité du revendeur.\""],
  ["\"Your quote is close to the editable starter assumption for \"", "\"Votre devis est proche du prix indicatif modifiable pour \""],
  ["\". Still confirm the price on refill day.\"", "\". Confirmez tout de même le prix le jour de la recharge.\""],
  ["\" Reference path: local dealer quote plus \"", "\" Sources de comparaison : devis du revendeur local et \""],
  ["\"Price per kg: \"", "\"Prix par kg : \""],
  ["\"AfroTools LPG cost estimate\"", "\"AfroTools – Estimation du coût du GPL\"", 2],
  ["\"Country: \"", "\"Pays : \""],
  ["\"Cylinder: \"", "\"Bouteille : \""],
  ["\"Refill price: \"", "\"Prix de la recharge : \""],
  ["\"Delivered LPG basis: \"", "\"Quantité de GPL retenue : \""],
  ["\"Daily cost: \"", "\"Coût quotidien : \""],
  ["\"Weekly cost: \"", "\"Coût hebdomadaire : \""],
  ["\"Monthly cost: \"", "\"Coût mensuel : \""],
  ["\"Refill forecast: about \"", "\"Prévision de recharge : environ \""],
  ["\" days; next refill around \"", "\" jours. Prochaine recharge vers le \""],
  ["\"Refills per month: \"", "\"Recharges par mois : \""],
  ["\"Cost per meal: \"", "\"Coût par repas : \""],
  ["\"not enough meal data\"", "\"données insuffisantes sur les repas\""],
  ["\"Cost per burner hour: \"", "\"Coût par heure de brûleur : \""],
  ["\"Price-check note: \"", "\"Note sur le prix : \""],
  ["\"Disclaimer: estimate only. Confirm current dealer prices, fill weight, and local safety rules.\"", "\"Estimation uniquement. Confirmez les tarifs du revendeur, le poids livré et les règles de sécurité locales.\""],
  ["\"Measured LPG is \"", "\"La quantité de GPL mesurée est inférieure de \""],
  ["\"% below the rated cylinder capacity. Ask the dealer to confirm fill weight. \"", "\" % à la capacité nominale de la bouteille. Demandez au revendeur de confirmer le poids livré. \""],
  ["\"The measured shortfall changes price per kg, cylinder duration, and planned refill count in this report.\"", "\"L’écart mesuré modifie le prix par kg, l’autonomie de la bouteille et le nombre de recharges prévues.\""],
  ["\"The weight check is incomplete or invalid, so calculations use rated capacity. \"", "\"La pesée est incomplète ou invalide. Le calcul utilise donc la capacité nominale. \""],
  ["\"Mode: \" + report.mode", "\"Mode : \" + report.mode.replace(\"Household cooking pattern\", \"Cuisine domestique\").replace(\"Business service pattern\", \"Restauration professionnelle\")"],
  ["round(report.deliveredKg, 2) + \" kg (\" + report.fillBasis + \")\"", "round(report.deliveredKg, 2) + \" kg (\" + (report.fillBasis === \"measured\" ? \"quantité mesurée\" : \"capacité nominale\") + \")\""],
  ["\"Fill variance: \" + report.fillVariance", "\"Écart de remplissage : \" + report.fillVariance.replace(\"Not measured\", \"Non mesuré\").replace(\"Measured fill matches the rated capacity.\", \"La quantité mesurée correspond à la capacité nominale.\").replace(\" kg below rated (\", \" kg sous la capacité nominale (\").replace(\"% shortfall)\", \" % de déficit)\").replace(\" kg above rated (\", \" kg au-dessus de la capacité nominale (\").replace(\"%); verify the cylinder size and scale.\", \" %). Vérifiez la taille de la bouteille et la balance.\").replace(\"Enter both weights with filled weight greater than tare weight.\", \"Saisissez les deux poids. Le poids de la bouteille pleine doit dépasser la tare.\")"],
  ["\"Usage model: \" + report.formula", "\"Modèle de consommation : \" + report.formula.replace(\" burner hours/day\", \" heures de brûleur/jour\").replace(\" burner(s)\", \" brûleur(s)\").replace(\" meals/day\", \" repas/jour\").replace(\" days/week\", \" jours/semaine\").replace(\" kg/hour\", \" kg/heure\").replace(\" kg/meal\", \" kg/repas\")"],
];

function assertFrenchLpgController(expected, actual) {
  for (const [english, french, occurrences = 1] of LPG_DISPLAY_COPY) {
    assert.strictEqual(expected.split(english).length - 1, occurrences, "LPG English copy occurrence count: " + english);
    assert.strictEqual(actual.split(french).length - 1, occurrences, "LPG French copy occurrence count: " + french);
    expected = expected.replaceAll(english, french);
  }
  assert.strictEqual(actual, expected, "LPG controller must match beyond approved display copy");
}

const tools = loadRegistry();
const englishOwners = tools.filter((tool) =>
  tool.category === "energy" &&
  (!tool.lang || tool.lang === "en") &&
  ["live", "new"].includes(tool.status)
);
assert.strictEqual(englishOwners.length, 20, "English Energy denominator must remain 20 owners");
assert.strictEqual(
  englishOwners.reduce((sum, tool) => sum + (tool.toolCount || 1), 0),
  287,
  "English Energy expanded denominator must remain 287 experiences"
);
assert.strictEqual(FRENCH_ENERGY_APPS.length, 20, "French Energy contract must contain 20 apps");
assert.strictEqual(new Set(FRENCH_ENERGY_APPS.map((app) => app.id)).size, 20, "French Energy ids must be unique");
assert.strictEqual(new Set(FRENCH_ENERGY_APPS.map((app) => app.frRoute)).size, 20, "French Energy routes must be unique");

const ownerIds = new Set(englishOwners.map((tool) => tool.id));
assert.deepStrictEqual(
  [...new Set(FRENCH_ENERGY_APPS.map((app) => app.id))].sort(),
  [...ownerIds].sort(),
  "French Energy contract must exactly match the 20 English owners"
);

for (const app of FRENCH_ENERGY_APPS) {
  const englishFile = fileForRoute(app.enRoute);
  const sourceFile = fileForRoute(app.sourceRoute);
  const frenchFile = fileForRoute(app.frRoute);
  assert.ok(fs.existsSync(englishFile), `${app.id}: English owner missing`);
  assert.ok(fs.existsSync(sourceFile), `${app.id}: calculation source missing`);
  assert.ok(fs.existsSync(frenchFile), `${app.id}: French route missing`);
  assert.ok(fs.existsSync(path.join(ROOT, app.image.replace(/^\//, ""))), `${app.id}: dedicated artwork missing`);

  const english = fs.readFileSync(englishFile, "utf8");
  const source = fs.readFileSync(sourceFile, "utf8");
  const french = fs.readFileSync(frenchFile, "utf8");
  if (["electricity-tariff", "prepaid-meter"].includes(app.id)) {
    assert.ok(french.includes("catégories TANESCO D1 domestique à faible consommation et T1 usage général selon la grille publiée par l’EWURA."), `${app.id}: Tanzania coverage must remain entirely French`);
    assert.ok(!french.includes("and T1 general-use classes"), `${app.id}: short tariff names must not preempt the full coverage sentence`);
  }
  assert.match(french, /<html\b[^>]*lang=["']fr["']/i, `${app.id}: html language`);
  assert.ok(french.includes(`<link rel="canonical" href="https://afrotools.com${app.frRoute}">`), `${app.id}: canonical`);
  if (!app.standaloneLocalizedAlias) {
    assert.ok(french.includes(`hreflang="en" href="https://afrotools.com${app.enRoute}"`), `${app.id}: English alternate`);
    assert.ok(french.includes(`hreflang="fr" href="https://afrotools.com${app.frRoute}"`), `${app.id}: French alternate`);
    assert.ok(english.includes(`hreflang="fr" href="https://afrotools.com${app.frRoute}`), `${app.id}: reciprocal French alternate`);
  } else {
    assert.ok(!/hreflang=["']en["']/i.test(french), `${app.id}: moved English owner must not be an alternate`);
    assert.ok(french.includes(`hreflang="fr" href="https://afrotools.com${app.frRoute}"`), `${app.id}: self locale alternate`);
    assert.ok(french.includes(`hreflang="x-default" href="https://afrotools.com${app.frRoute}"`), `${app.id}: self x-default alternate`);
  }
  assert.ok(french.includes(`fr-energy-parity:${app.id}`), `${app.id}: source owner marker`);
  assert.ok(french.includes(`data-fr-energy-config`), `${app.id}: runtime config`);
  assert.ok(french.includes(`"inLanguage":"fr"`), `${app.id}: French structured data`);
  assert.ok(french.includes(app.title), `${app.id}: native French title`);
  assert.ok(french.includes(app.description), `${app.id}: native French description`);
  assert.ok(french.includes("/assets/js/pages/french-energy-parity.js"), `${app.id}: parity runtime`);
  assert.ok(french.includes("/assets/css/french-energy-parity.css"), `${app.id}: parity CSS`);
  assert.ok(!french.includes("class=\"source-launch\""), `${app.id}: thin handoff wrapper must be gone`);
  assert.ok(!french.includes(`fetch('${app.enRoute}`), `${app.id}: fetched English calculator must be gone`);

  const englishSources = scriptSources(source).filter((src) => /(?:\/engines\/|\/data\/energy\/)/.test(src));
  const frenchSources = scriptSources(french).filter((src) => /(?:\/engines\/|\/data\/energy\/)/.test(src));
  assert.deepStrictEqual(frenchSources, englishSources, `${app.id}: DOM-free engines and energy datasets must match English`);

  const sourceControllers = formulaScripts(source);
  if (app.id === "gas-lpg-cost") {
    assert.strictEqual(sourceControllers.filter((body) => body.includes("var quotedRefillPrice")).length, 1,
      "LPG must have one source calculator controller");
  }
  for (const formulaScript of sourceControllers) {
    if (app.id === "gas-lpg-cost" && formulaScript.includes("var quotedRefillPrice")) {
      const controllers = formulaScripts(french).filter((body) => body.includes("var quotedRefillPrice"));
      assert.strictEqual(controllers.length, 1, "LPG must have one French calculator controller");
      const [controller] = controllers;
      assertFrenchLpgController(formulaScript, controller);
      for (const [original, changed] of [
        ["refillPrice / deliveredKg", "refillPrice * deliveredKg"],
        ["quotedRefillPrice > 0", "quotedRefillPrice >= 0"],
      ]) {
        assert.ok(controller.includes(original), "LPG negative control must mutate actual source");
        assert.throws(() => assertFrenchLpgController(formulaScript, controller.replace(original, changed)),
          /LPG controller must match beyond approved display copy/);
      }
      continue;
    }
    const expected = app.id === "solar-roi" ? localizeFrenchSolarCountryPicker(rewriteSolarRouteLiterals(formulaScript), frenchSolarCountryDisplayNames()) : formulaScript;
    assert.ok(french.includes(expected), `${app.id}: inline formula/controller changed beyond owned locale routes`);
  }

  const registryRow = tools.find((tool) =>
    tool.lang === "fr" &&
    tool.sourceId === app.id &&
    tool.href.replace(/\/?$/, "/") === app.frRoute
  );
  assert.ok(registryRow, `${app.id}: exact French registry owner missing`);
  assert.strictEqual(
    frenchRouteForEnglishToolSource(`tools/${app.id}`),
    app.frRoute.replace(/\/$/, ""),
    `${app.id}: AI/French route map mismatch`
  );
}

const hub = fs.readFileSync(fileForRoute("/fr/energy/"), "utf8");
assert.strictEqual((hub.match(/class="energy-card"/g) || []).length, 20, "French hub must show 20 cards");
assert.ok(hub.includes('"numberOfItems":20'), "French hub schema must declare 20 items");
for (const app of FRENCH_ENERGY_APPS) {
  assert.ok(hub.includes(`href="${app.frRoute}"`), `${app.id}: missing from French hub`);
}

assert.strictEqual(REVIEWED_AT, "2026-03-01", "freshness contract must match verified source/formula registry date");
assert.ok(
  fs.readFileSync(path.join(ROOT, "assets/js/pages/french-energy-parity.js"), "utf8").includes('if (age > 30) return { id: "stale"'),
  "freshness UI must fail closed when the source snapshot is older than 30 days"
);
assert.match(
  fs.readFileSync(path.join(ROOT, "assets/js/pages/french-energy-parity.js"), "utf8"),
  /\^\[A-Za-z0-9\]\/\.test\(pair\[0\]\)/,
  "exact translations must use a leading word boundary so Ouganda phrases are not repeatedly expanded"
);

console.log("French Energy static parity passed: 20/20 owners, 287 English experiences frozen, hub/registry/filesystem/AI exact.");
