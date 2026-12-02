const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const engine = require('../engines/src/afrokitchen-engine');
const {projectReviewedManifest} = require('../scripts/generate-afrokitchen-static-pages');

test('Tuo Zaafi authoring and reader agree on pepper, water and sequential timers', () => {
  const root = path.resolve(__dirname, '..');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'tools/afrokitchen/seo-manifest.json')));
  const recipe = projectReviewedManifest(manifest, {}).recipes.find(row => row.slug === 'tuo-zaafi-gh');
  const file = path.join(root, 'scripts/build-afrokitchen-west-africa-wave-1.js');
  let batch;
  const io = {mkdirSync(){}, writeFileSync(_, text){ batch = JSON.parse(text); }};
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), {
    __dirname: path.dirname(file), console: {log(){}},
    require(name){ if (name === 'fs') return io; if (name === 'path') return path; throw Error(name); }
  });
  const authored = batch.recipes.find(row => row.slug === recipe.slug);
  for (const key of ['source','author','story','method_revision','default_servings','prep_time_minutes','cook_time_minutes','total_time_minutes']) {
    assert.equal(recipe[key], authored[key], key);
  }
  const details = row => [row.group_name,row.amount,row.unit,row.name,row.prep_note || null];
  const method = row => [row.title,row.instruction,row.timer_seconds,row.timer_label];
  assert.deepEqual(recipe.ingredients.map(details), authored.ingredients.map(details));
  assert.deepEqual(recipe.steps.map(method), authored.steps.map(method));
  assert.deepEqual(recipe.ingredients.filter(row=>row.name==='hot pepper').map(row=>row.group_name), ['Stew']);
  assert.doesNotMatch(recipe.steps.find(row=>row.title==='Cook the ayoyo').instruction, /pepper/i);
  const water = engine.scaleIngredients(recipe.ingredients,6,12).filter(row=>row.name.includes('water'));
  assert.deepEqual(water.map(row=>[row.name,row.scaled_amount]), [
    ['water for the stew',2],['water for the ayoyo',2],['cool water for the slurry',2],['water for the porridge',8]
  ]);
  assert.equal(recipe.steps.reduce((sum,row)=>sum+row.timer_seconds,0)/60,62);
  assert.equal(recipe.cook_time_minutes,75);
  assert.equal(recipe.total_time_minutes,100);
  assert.equal(recipe.steps.at(-1).timer_seconds,null);
});
