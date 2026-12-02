const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../engines/src/afrokitchen-engine');
const {projectReviewedManifest} = require('../scripts/generate-afrokitchen-static-pages');
const {buildRecipeIndex} = require('../scripts/lib/afrokitchen-recipe-index');

test('Jarret publishes only the attributed, scalable beef shin method', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/afrokitchen/seo-manifest.json')));
  const original = manifest.recipes.find(recipe => recipe.slug === 'jarret-boeuf-td');
  const projected = projectReviewedManifest(manifest, {}).recipes.find(recipe => recipe.slug === original.slug);
  assert.equal(projected.default_servings, 4);
  assert.equal(projected.total_time_minutes, 255);
  assert.equal(projected.steps.length, 5);
  assert.equal(projected.calories, null);
  assert.equal(engine.projectAttributedRecipe({...original, id: 'wrong'}), null);
  assert.equal(engine.projectAttributedRecipe({...original, is_published: false}), null);
  assert.deepEqual(engine.projectAttributedRecipe(projected), projected);
  const compact = buildRecipeIndex(manifest).recipes.find(recipe => recipe.slug === original.slug);
  assert.deepEqual(compact.ingredients, projected.ingredients.map(({amount, unit, name}) => ({amount, unit, name})));
  const garlic = engine.scaleIngredients(projected.ingredients, 4, 8).find(row => row.name === 'garlic');
  assert.equal(garlic.scaled_amount, 8);
  assert.equal(garlic.unit, 'cloves');
  assert.equal(projected.ingredients.find(row => row.name === 'ripe tomatoes').amount, 4);
});
