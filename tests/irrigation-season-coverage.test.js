const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../engines/src/irrigation-engine.js'), 'utf8'), {window});
const engine = window.AfroTools.IrrigationEngine;
const region = {id:'region', monthlyETo:Array(12).fill(4), monthlyRainfall:Array(12).fill(0)};
const crop = {id:'crop', plantingMonths:[12], growingPeriodDays:45};
function result(month, climate=region, seasonCrop=crop) {
  return engine.calculate({regionId:'region',cropId:'crop',farmSizeHa:1,irrigationMethod:'drip',month,requireRegionalClimate:true},
    {regions:[climate],crops:[seasonCrop]}, {});
}
test('season rain covers 30 December days and 15 January days', () => {
  const rainfall = Array(12).fill(0);
  rainfall[11] = 100;
  rainfall[0] = 50;
  const season = result(0,{...region,monthlyRainfall:rainfall});
  assert.equal(season.totalRainfall_mm,125);
  assert.equal(season.totalRainfallContrib_m3,1070);
  assert.equal(season.monthlyData[1].rainfall_mm,25);
  assert.equal(season.monthlyData[1].effectiveRainfall_mm,23);
  const full = result(0,{...region,monthlyRainfall:rainfall},{...crop,growingPeriodDays:60});
  assert.equal(full.totalRainfallContrib_m3,1300);
});
test('only the months needed for the chosen period require finite regional inputs', () => {
  const rainfall = Array(12).fill(null);
  rainfall[11] = 0;
  const partial = {...region,monthlyRainfall:rainfall};
  assert.equal(result(12,partial).error,false);
  assert.equal(result(0,partial).code,'missing-regional-climate');
  assert.equal(result(1,partial).code,'missing-regional-climate');
  assert.equal(result(0,{id:'region'}).code,'missing-regional-climate');
  assert.equal(result(12,{...region,monthlyETo:Array(12).fill(0)}).dailyVolume_m3,0);
});
