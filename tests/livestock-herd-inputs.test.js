'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
function runtime(engine) {
  const context = vm.createContext({ window: { AfroTools: {} } });
  for (const file of ['data/agriculture/livestock-feed-data.js', engine]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context);
  }
  return context.window.AfroTools;
}
for (const file of ['engines/src/livestock-feed-engine.js', 'engines/livestock-feed-engine.js']) {
  const { LivestockFeedData: data, LivestockFeedEngine: engine } = runtime(file);
  function input(code = 'GH', count = 2) {
    return { countryCode: code, animalType: 'cattle', animalClass: 'dairy_lactating_high', bodyWeight: 300,
      numAnimals: count, maxBudget: 0, selectedFeeds: Object.keys(data.ingredients).filter(key =>
        (data.ingredients[key].avail.includes(code) || data.ingredients[key].avail.includes('ALL')) && data.prices[code][key] !== undefined) };
  }
  test(file + ': reject missing, zero, fractional and out-of-range herd sizes', () => {
    for (const value of [0, '', null, undefined, -1, 1.5, 10001, NaN, Infinity, '2 animals']) {
      const result = engine.calculate({ ...input(), numAnimals: value }, data);
      assert.equal(result.error, true, String(value));
      assert.match(result.msg, /whole number of animals/);
      assert.equal(result.costs, undefined);
    }
  });
  test(file + ': reject weight and budget errors instead of defaulting', () => {
    for (const value of [0, '', null, -1, 2001, NaN, Infinity, '300kg']) {
      assert.equal(engine.calculate({ ...input(), bodyWeight: value }, data).error, true);
    }
    for (const value of [-1, NaN, Infinity, 'unknown']) {
      assert.equal(engine.calculate({ ...input(), maxBudget: value }, data).error, true);
    }
    for (const value of [0, '', null, undefined]) {
      assert.equal(engine.calculate({ ...input(), maxBudget: value }, data).ok, true);
    }
  });
  test(file + ': valid herd quantity preserves per-animal ration across all 15 markets', () => {
    assert.equal(Object.keys(data.prices).length, 15);
    for (const code of Object.keys(data.prices)) {
      const one = engine.calculate(input(code, 1), data);
      for (const count of [2, 3, 10000]) {
        const result = engine.calculate(input(code, count), data);
        assert.equal(result.ok, true, code);
        assert.equal(result.numAnimals, count);
        assert.deepEqual(result.ration, one.ration);
        assert.deepEqual(result.req, one.req);
        assert.equal(result.costs.dailyPerAnimal, one.costs.dailyPerAnimal);
        // Herd totals use the same unrounded per-animal sum, not rounded display amounts.
        assert.ok(Math.abs(result.costs.monthlyTotal - one.costs.monthlyTotal * count) <= count * 0.01 + 0.01);
      }
    }
  });
}
test('hub rejects non-whole herd quantities while retaining feed quantity and cost units', () => {
  const api = require('../assets/js/pages/day6-agriculture-family-calculators');
  const values = { animals: 2, kgPerDay: 2.5, days: 30, feedPrice: 10, currency: 'GHS' };
  assert.match(api.calculate('livestock-feed-calculator', values), /150[\s\S]*1,500/);
  for (const animals of [0, 1.5, -1, 10001, NaN]) {
    assert.throws(() => api.calculate('livestock-feed-calculator', { ...values, animals }), /whole number/);
  }
  assert.match(api.calculate('livestock-feed-calculator', { ...values, animals: 3 }), /225[\s\S]*2,250/);
});
