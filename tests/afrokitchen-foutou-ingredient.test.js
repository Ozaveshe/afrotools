"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.resolve(__dirname, "..");
const engine = require("../engines/src/afrokitchen-engine");
const owner = require("../scripts/generate-afrokitchen-static-pages");
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "tools/afrokitchen/seo-manifest.json"), "utf8"));
const slug = "foutou-sauce-graine-ci";
const original = manifest.recipes.find(r => r.slug === slug);
const rowId = "424efad0-59c1-45b5-a3b7-d2a237b8ad9f";
function corrected(recipe) {
  const row = recipe.ingredients.find(i => i.id === rowId);
  assert.equal(row.name, "adjovan or fermented fish");
  assert.equal(row.unit, "small piece");
  assert.equal(row.amount, 1);
  assert.equal(row.is_optional, true);
  assert.equal(row.prep_note, null);
  assert.equal(row.substitution, null);
  return row;
}
test("Foutou normal fetched projection corrects semantic fields without mutating source", () => {
  const before = structuredClone(original);
  const next = engine.projectAttributedRecipe(original);
  corrected(next);
  assert.deepEqual(original, before);
  assert.deepEqual(engine.projectAttributedRecipe(next), next);
  const restored = structuredClone(next);
  restored.ingredients[8] = before.ingredients[8];
  assert.deepEqual(restored, before);
});
test("manifest owner projects the same correction, every other recipe stays exact", () => {
  const next = owner.projectReviewedManifest(manifest, {});
  corrected(next.recipes.find(r => r.slug === slug));
  // Existing curated-method normalization belongs to its existing owner; compare
  // this correction independently over every actual input record.
  for (const recipe of manifest.recipes.filter(r => r.slug !== slug))
    assert.deepEqual(engine.projectRecipeIngredientCorrections(recipe), recipe);
  assert.deepEqual(owner.projectReviewedManifest(next, {}), next);
});
test("exact identities, public eligibility and recognized old/correct states are required", () => {
  for (const patch of [{id:'other'}, {slug:'other'}, {is_published:false}, {is_verified:false}]) {
    const input = {...original, ...patch};
    assert.deepEqual(engine.projectRecipeIngredientCorrections(input), input);
  }
  const wrongRow = structuredClone(original); wrongRow.ingredients[8].id = 'other';
  assert.deepEqual(engine.projectRecipeIngredientCorrections(wrongRow), wrongRow);
  const drift = structuredClone(original); drift.ingredients[8].name = 'different seasoning';
  assert.throws(() => engine.projectRecipeIngredientCorrections(drift), /Foutou ingredient state/);
  const duplicate = structuredClone(original);duplicate.ingredients.push({...duplicate.ingredients[8]});
  assert.throws(() => engine.projectRecipeIngredientCorrections(duplicate), /Foutou ingredient identity/);
});
test("scaled ingredients and structured output retain the real ingredient identity", () => {
  const next = engine.projectAttributedRecipe(original);
  const scaled = engine.scaleIngredients(next.ingredients, next.default_servings, next.default_servings * 2);
  const row = scaled.find(i => i.id === rowId);
  assert.equal(row.name, 'adjovan or fermented fish');
  assert.equal(row.scaled_amount, 2);
  assert.equal(row.is_optional, true);
  const data = engine.getStructuredData(next, next.default_servings);
  assert(data.recipeIngredient.some(s => /1 small piece adjovan or fermented fish/.test(s)));
  assert(!data.recipeIngredient.some(s => /Substitution: optional|Sub: optional/.test(s)));
});
test("wave owner generates the semantic row and no analogous placeholder names", () => {
  let output;
  const file = path.join(ROOT, 'scripts/build-afrokitchen-west-africa-wave-1.js');
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    require(name) { if(name==='fs') return {mkdirSync(){},writeFileSync(p,s){output=JSON.parse(s);}}; if(name==='path') return path; throw Error(name); },
    __dirname:path.dirname(file), console:{log(){}}
  }, {filename:file, timeout:1000});
  assert.equal(output.recipes.length,30);
  const row=output.recipes.find(r=>r.slug===slug).ingredients.find(i=>i.sort_order===90);
  assert.equal(row.name,'adjovan or fermented fish');assert.equal(row.unit,'small piece');assert.equal(row.is_optional,true);
  assert.equal(row.prep_note,undefined);assert.equal(row.substitution,undefined);
  for(const recipe of output.recipes) for(const i of recipe.ingredients) {
    assert(!/^(piece|pieces|small|medium|large)$/.test(i.name), recipe.slug);
    assert.notEqual(i.substitution,'optional',recipe.slug);
  }
});
