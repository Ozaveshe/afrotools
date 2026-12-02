const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const sandbox = { window: { AfroTools: {} } };
vm.createContext(sandbox);
for (const file of ['data/agriculture/seed-data.js', 'engines/src/seed-rate-engine.js', 'data/agriculture/seed-data-extension.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox);
}
const { SeedRateEngine: engine, seedData } = sandbox.window.AfroTools;
const country = { currency: 'XOF', currencySymbol: 'FCFA' };
const input = { cropId: 'groundnut', farmSizeHa: 1, seedQuality: 'improved', fieldConditions: 'average', intercrop: 'sole' };
const run = (extra = {}, data = seedData) => engine.calculate({ ...input, ...extra }, data, 'SN', country);
const base = run();
assert.equal(base.totalSeedKg, 92.3);
assert.equal(base.pricePerKg, 1200);
assert.equal(base.costCertified, 110769);
assert.equal(base.priceSource, 'undated-planning-default');
for (const price of [0, 250, 1250.5]) {
  const result = run({ seedPricePerKg: price });
  for (const key of ['totalSeedKg', 'seedRateKgHa', 'targetPopHa', 'numBags', 'bagSize_kg']) assert.equal(result[key], base[key], `${key} must not change with price`);
  assert.equal(result.pricePerKg, price);
  assert.equal(result.costCertified, Math.round((90 * .8 / .78) * price));
  assert.equal(result.priceSource, 'user');
  assert.equal(result.costFarmSaved, null, 'local quote cannot imply an unobserved 45% alternative');
  assert.equal(result.costSavings, null);
}
for (const empty of ['', null, undefined]) {
  const cleared = run({ seedPricePerKg: empty });
  assert.equal(cleared.costCertified, base.costCertified);
  assert.equal(cleared.priceSource, base.priceSource);
}
for (const invalid of [-1, NaN, Infinity, 'invalid']) assert.equal(run({ seedPricePerKg: invalid }).error, true);
const noDefault = { ...seedData, seedPricing: {} };
assert.equal(run({}, noDefault).costCertified, null);
assert.equal(run({ seedPricePerKg: 0 }, noDefault).costCertified, 0);
assert.equal(run({ seedPricePerKg: 250 }, noDefault).costCertified, 23077);
const tomato = run({ cropId: 'tomato', seedPricePerKg: 1000 });
assert.equal(tomato.numBags, null, 'local price must preserve tomato packet-size boundary');
const veg = run({ cropId: 'cassava', rowSpacing_cm: 100, plantSpacing_cm: 100 });
assert.equal(veg.totalPlants, 10000, 'preserved spacing fix');
assert.equal(veg.propagation, 'vegetative');
console.log('Seed local-price checks passed: 0/positive/decimal, cleared/invalid, absent default, quantity invariants, tomato packet boundary and vegetative spacing.');
