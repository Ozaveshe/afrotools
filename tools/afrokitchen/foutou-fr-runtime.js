"use strict";

const recipe = document.querySelector("[data-foutou-recipe]");
if (recipe) {
  const controls = recipe.querySelector("[data-foutou-controls]");
  const servings = recipe.querySelector("[data-foutou-servings]");
  const baseServings = Number(servings.textContent);
  const decrease = controls.querySelector("[data-foutou-decrease]");
  const increase = controls.querySelector("[data-foutou-increase]");
  const ingredients = [...recipe.querySelectorAll("[data-foutou-ingredient]")];
  const format = new Intl.NumberFormat("fr", { maximumFractionDigits: 2 });
  let portions = baseServings;

  function updatePortions(next) {
    portions = next;
    servings.textContent = String(portions);
    for (const item of ingredients) {
      const amount = Number(item.dataset.foutouIngredient);
      if (amount > 0) {
        item.querySelector("[data-foutou-amount]").textContent = format.format(amount * portions / baseServings);
      }
    }
    decrease.disabled = portions <= 1;
    increase.disabled = portions >= 24;
  }

  function download(includeMethod) {
    const ingredientLines = ingredients.map(item => "- " + item.textContent.trim());
    const method = [...recipe.querySelectorAll("[data-foutou-step]")].map(
      (item, index) => `${index + 1}. ${item.querySelector("h3").textContent}\n${item.querySelector("p").textContent}`
    );
    const lines = [
      recipe.querySelector("h1").textContent,
      `${portions} ${portions === 1 ? "portion" : "portions"}`,
      "",
      includeMethod ? "Ingrédients" : "Liste de courses",
      ...ingredientLines,
      ...(includeMethod ? ["", "Préparation", ...method] : []),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n") + "\n"], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = includeMethod ? "foutou-sauce-graine.txt" : "foutou-liste-de-courses.txt";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  decrease.addEventListener("click", () => updatePortions(Math.max(1, portions - 1)));
  increase.addEventListener("click", () => updatePortions(Math.min(24, portions + 1)));
  controls.querySelector("[data-foutou-shopping]").addEventListener("click", () => download(false));
  controls.querySelector("[data-foutou-download]").addEventListener("click", () => download(true));
  controls.querySelector("[data-foutou-print]").addEventListener("click", () => window.print());
  updatePortions(baseServings);
  controls.hidden = false;
}
