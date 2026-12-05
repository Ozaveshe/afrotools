"use strict";

const copy = require("../../data/afrokitchen/foutou-fr.json");
const FRENCH_FOUTOU_ROUTE = "/fr/tools/afrokitchen/recettes/foutou-sauce-graine-ci/";

function validateFrenchFoutouRecipe(recipe) {
  if (!recipe?.is_published || !recipe?.is_verified || recipe.slug !== copy.sourceSlug) {
    throw new Error("French Foutou requires the public, verified source recipe");
  }
  const ingredients = recipe.ingredients.map(row =>
    [row.sort_order, row.name, row.amount, row.unit ?? "", row.is_optional]
  );
  const expectedIngredients = copy.ingredients.map(row =>
    [row.sortOrder, row.sourceName, row.amount, row.sourceUnit, row.optional]
  );
  const steps = recipe.steps.map(row => [row.step_number, row.timer_seconds]);
  const expectedSteps = copy.steps.map(row => [row.number, row.timerSeconds]);
  if (
    recipe.default_servings !== copy.servings ||
    recipe.prep_time_minutes !== copy.prepMinutes ||
    recipe.total_time_minutes !== copy.totalMinutes ||
    JSON.stringify(ingredients) !== JSON.stringify(expectedIngredients) ||
    JSON.stringify(steps) !== JSON.stringify(expectedSteps)
  ) {
    throw new Error("French Foutou source changed and needs translation review");
  }
  return copy;
}



// The recipe stays readable without JavaScript. Interactive controls can enhance the same ingredient list.
function renderFrenchFoutouPage(recipe, { escapeHtml, safeJson }) {
  const locale = validateFrenchFoutouRecipe(recipe);
  const url = "https://afrotools.com" + FRENCH_FOUTOU_ROUTE;
  const image = "/assets/img/kitchen/foutou-sauce-graine-ci.webp";
  const ingredients = locale.ingredients.map(row => [
    row.amount ? new Intl.NumberFormat("fr").format(row.amount) : "",
    row.displayUnit,
    row.name,
    row.preparation ? `(${row.preparation})` : "",
    row.optional ? "(facultatif)" : "",
  ].filter(Boolean).join(" "));
  const schema = {
    "@context": "https://schema.org",
    "@type": "Recipe",
    inLanguage: "fr",
    name: locale.title,
    description: locale.description,
    image: ["https://afrotools.com" + image],
    author: { "@type": "Organization", name: "AfroKitchen" },
    prepTime: `PT${locale.prepMinutes}M`,
    totalTime: `PT${locale.totalMinutes}M`,
    recipeYield: `${locale.servings} portions`,
    recipeCuisine: "Côte d’Ivoire",
    recipeIngredient: ingredients,
    recipeInstructions: locale.steps.map(step => ({
      "@type": "HowToStep",
      name: step.title,
      text: step.instruction,
      url: `${url}#etape-${step.number}`,
    })),
    mainEntityOfPage: { "@id": url },
  };
  return `<!doctype html>
<html lang="fr" data-editorial-page>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="afrotools-source-owner" content="scripts/lib/afrokitchen-foutou-fr.js">
  <title>${escapeHtml(locale.title)} | AfroKitchen</title>
  <meta name="description" content="${escapeHtml(locale.description)}">
  <link rel="canonical" href="${url}">
  <link rel="stylesheet" href="/assets/css/global.min.css">
  <style>
    .foutou-page { max-width: 760px; margin-inline: auto; padding: 1.25rem 1rem 3rem; font: 1rem/1.6 system-ui, sans-serif; }
    .foutou-page h1 { margin-block: .5rem .75rem; line-height: 1.15; }
    .foutou-page h2 { margin-block: 1.5rem .5rem; }
    .foutou-page h3 { margin-block: .25rem; }
    .foutou-page p { margin-block: .6rem; }
    .foutou-page ul, .foutou-page ol { margin-block: .5rem; padding-inline-start: 1.4rem; }
    .foutou-page li { margin-block: .3rem; }
    .foutou-page img { display: block; width: 100%; height: auto; border-radius: .75rem; margin-block: 1rem; }
    .foutou-page [data-foutou-controls]:not([hidden]) { display: flex; gap: .5rem; flex-wrap: wrap; margin-block: 1rem; }
    .foutou-page button { min-height: 44px; min-width: 44px; padding: .45rem .75rem; border: 1px solid currentColor; border-radius: .5rem; background: transparent; color: inherit; font: inherit; }
    .foutou-page button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .foutou-page button:disabled { opacity: .55; }
    @page { margin: 14mm 15mm; }
    @media print {
      afro-navbar, afro-footer, afro-site-assistant, .foutou-page nav, [data-foutou-controls], .foutou-language-link { display: none !important; }
      .foutou-page { max-width: none; padding: 0; font-size: 10pt; line-height: 1.35; }
      .foutou-page img { width: 150px; margin-block: .5rem; }
      .foutou-page h2 { margin-block-start: .8rem; break-after: avoid; }
      .foutou-page li { break-inside: avoid; }
    }
  </style>
  <script type="application/ld+json">${safeJson(schema)}</script>
</head>
<body>
  <afro-navbar></afro-navbar>
  <main class="foutou-page" id="main-content">
    <nav aria-label="Fil d’Ariane"><a href="/fr/tools/afrocuisine/">AfroKitchen</a></nav>
    <article data-foutou-recipe>
      <h1>${escapeHtml(locale.title)}</h1>
      <p>${escapeHtml(locale.description)}</p>
      <img src="${image}" alt="Foutou et sauce graine" width="800" height="600">
      <p aria-live="polite"><span data-foutou-servings>${locale.servings}</span> portions · Préparation ${locale.prepMinutes} min · Temps total ${locale.totalMinutes} min</p>
      <div data-foutou-controls hidden>
        <button type="button" data-foutou-decrease aria-label="${escapeHtml(locale.controls.decreaseServings)}">−</button>
        <button type="button" data-foutou-increase aria-label="${escapeHtml(locale.controls.increaseServings)}">+</button>
        <button type="button" data-foutou-shopping>${escapeHtml(locale.controls.downloadShoppingList)}</button>
        <button type="button" data-foutou-download>${escapeHtml(locale.controls.downloadRecipe)}</button>
        <button type="button" data-foutou-print>${escapeHtml(locale.controls.printRecipe)}</button>
      </div>
      <h2>Ingrédients</h2>
      <ul>${locale.ingredients.map((row, index) => {
        const amount = row.amount ? new Intl.NumberFormat("fr").format(row.amount) : "";
        const rest = amount ? ingredients[index].slice(amount.length + 1) : ingredients[index];
        return `<li data-foutou-ingredient="${row.amount}">${amount ? `<span data-foutou-amount>${amount}</span> ` : ""}${escapeHtml(rest)}</li>`;
      }).join("")}</ul>
      <h2>Préparation</h2>
      <ol>${locale.steps.map(step => `<li id="etape-${step.number}" data-foutou-step><h3>${escapeHtml(step.title)}</h3><p>${escapeHtml(step.instruction)}</p></li>`).join("")}</ol>
      <p class="foutou-language-link"><a href="${escapeHtml(recipe.route_url)}" lang="en" hreflang="en">English recipe</a></p>
    </article>
  </main>
  <afro-footer></afro-footer>
  <script src="/assets/js/components/navbar.min.js" defer></script>
  <script src="/assets/js/components/footer.min.js" defer></script>
  <script src="/tools/afrokitchen/foutou-fr-runtime.js" defer></script>
</body>
</html>
`;
}

const FOUTOU_FRENCH_LINK = `<p data-foutou-french-link><a href="${FRENCH_FOUTOU_ROUTE}" lang="fr" hreflang="fr">Lire la recette du foutou et de la sauce graine</a></p>`;

function addFrenchFoutouLink(html, before) {
  if (html.includes(FOUTOU_FRENCH_LINK)) return html;
  if (html.split(before).length !== 2) throw new Error("French Foutou link placement changed");
  return html.replace(before, FOUTOU_FRENCH_LINK + "\n    " + before);
}

module.exports = { FRENCH_FOUTOU_ROUTE, FOUTOU_FRENCH_LINK, addFrenchFoutouLink, renderFrenchFoutouPage, validateFrenchFoutouRecipe };
