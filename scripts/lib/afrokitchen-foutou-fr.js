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
  <title>${escapeHtml(locale.title)} | AfroKitchen</title>
  <meta name="description" content="${escapeHtml(locale.description)}">
  <link rel="canonical" href="${url}">
  <link rel="stylesheet" href="/assets/css/global.min.css">
  <style>
    @media print {
      afro-navbar, afro-footer, nav, [data-foutou-controls] { display: none; }
      article img { width: 240px; }
      article li { break-inside: avoid; }
    }
  </style>
  <script type="application/ld+json">${safeJson(schema)}</script>
</head>
<body>
  <afro-navbar></afro-navbar>
  <main class="container" id="main-content">
    <nav aria-label="Fil d’Ariane"><a href="/fr/tools/afrocuisine/">AfroKitchen</a></nav>
    <article data-foutou-recipe>
      <h1>${escapeHtml(locale.title)}</h1>
      <p>${escapeHtml(locale.description)}</p>
      <img src="${image}" alt="Foutou et sauce graine" width="800" height="600" style="max-width:100%;height:auto">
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
      <p><a href="${escapeHtml(recipe.route_url)}" lang="en" hreflang="en">English recipe</a></p>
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
