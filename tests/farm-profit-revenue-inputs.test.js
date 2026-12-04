const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const country = {crops:[{id:'maize',baseYieldPerHa:3,localMarketPrice:4000}]};
for (const file of ['engines/src/farm-profit-engine.js','engines/farm-profit-engine.js']) {
  test(file + ' keeps zero harvest and sale prices distinct from missing assumptions', () => {
    const context = {window:{}};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),context);
    const model = fields => context.window.AfroTools.FarmProfitEngine.calculate({cropId:'maize',farmSizeHa:2,...fields},country,{});
    assert.equal(model({}).grossRevenue,24000);
    assert.equal(model({yieldPerHa:0}).grossRevenue,0);
    assert.equal(model({marketPricePerTonne:0}).grossRevenue,0);
    assert.equal(model({sellingMethod:'export',exportPricePerTonne:0}).grossRevenue,0);
    assert.equal(model({sellingMethod:'export'}).grossRevenue,24000);
    assert.equal(model({yieldPerHa:-1}).error,true);
    assert.equal(model({marketPricePerTonne:-1}).error,true);
  });
}
