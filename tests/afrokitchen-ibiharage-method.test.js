const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const engine = require('../engines/src/afrokitchen-engine');
const {projectReviewedManifest} = require('../scripts/generate-afrokitchen-static-pages');
const {buildRecipeIndex} = require('../scripts/lib/afrokitchen-recipe-index');

test('Ibiharage scales the cooked bean weight and keeps the two vegetables separate', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '../tools/afrokitchen/seo-manifest.json')));
  const raw = manifest.recipes.find(row => row.slug === 'ibiharage-bi');
  const recipe = projectReviewedManifest(manifest, {}).recipes.find(row => row.slug === raw.slug);
  assert.equal(recipe.default_servings, 4);
  assert.equal(recipe.total_time_minutes, null);
  assert.equal(engine.projectAttributedRecipe({...raw, is_verified: false}), null);
  const [beans] = recipe.ingredients;
  assert.equal(beans.name, 'cooked kidney beans');
  assert.equal(beans.amount, 500);
  assert.match(beans.prep_note, /drained weight/);
  assert.equal(recipe.ingredients.find(row => row.name === 'onion').amount, 1);
  assert.equal(recipe.ingredients.find(row => row.name === 'ripe tomatoes').amount, 2);
  assert.equal(engine.scaleIngredients(recipe.ingredients, 4, 8)[0].scaled_amount, 1000);
  assert.match(recipe.steps[0].instruction, /cook them separately/);
  const compact = buildRecipeIndex(manifest).recipes.find(row => row.slug === raw.slug);
  assert.deepEqual(compact.ingredients, recipe.ingredients.map(({name, amount, unit}) => ({name, amount, unit})));
});
