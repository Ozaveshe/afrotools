'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {countryPageRows, productDate, regionalComparison} = require('../scripts/lib/fuel-country-reference');
const snapshot = require('../data/fuel/latest.json');
const markets = require('../data/fuel/markets.json');
const rows = countryPageRows(snapshot, markets, new Date().toISOString());

test('new national observations replace only compatible products without dating retained LPG', () => {
  const original = {code:'DZ', currency:'DZD', last_updated:'2026-11-30', source:'globalpetrolprices',
    petrol:{price:40,usd:0.3,unit:'liter',observed_at:'2026-11-23'},
    diesel:{price:31,usd:0.23,unit:'liter',observed_at:'2026-11-30'},lpg:{price:15,unit:'kg'}};
  const product = {fuel_type:'petrol',price:47,currency:'DZD',unit:'litre',effective_date:'2026-11-30',last_verified_at:'2026-12-01',date_basis:'observation',source_name:'Authority',source_url:'https://example.org/price',price_kind:'official-national-retail'};
  const market = {country_code:'DZ',granularity:'national',fuels:[product]};
  const project = (m) => countryPageRows({countries:[original]},{markets:[m]},'2026-12-02T00:00:00Z')[0];
  const row = project(market);
  assert.equal(row.petrol.price,47); assert.equal(row.petrol.usd,null);
  assert.equal(productDate(row,'petrol'),'2026-11-30'); assert.equal(productDate(row,'lpg'),null);
  assert.deepEqual(row.lpg,original.lpg); assert.deepEqual(row.diesel,original.diesel);
  for (const m of [{...market,granularity:'city'},{...market,fuels:[{...product,currency:'USD'}]},
    {...market,fuels:[{...product,unit:'kg'}]},{...market,fuels:[{...product,effective_date:'2026-11-16'}]}]) {
    assert.deepEqual(project(m).petrol,original.petrol);
  }
});

test('old, missing, and absent source dates never inherit a newer row refresh', () => {
  const {sourceLine, datedProperties} = require('../scripts/lib/fuel-country-reference');
  const row = {code:'LY',currency:'LYD',last_updated:'2026-12-02',petrol:{price:0.15,unit:'liter',observed_at:'2026-11-30'},
    diesel:{price:0.15,unit:'liter',observed_at:'2026-11-23'},lpg:{price:0.2,unit:'kg'}};
  const result=countryPageRows({countries:[row]},{markets:[]},'2026-12-02T00:00:00Z')[0];
  assert.equal(result.last_updated,'2026-11-30');assert.equal(productDate(result,'diesel'),'2026-11-23');
  assert.equal(result.dataset_row_date,'2026-12-02');
  assert.equal(productDate(result,'lpg'),null);
  assert.match(sourceLine(result,'lpg','fr',x=>x,x=>x),/Date du prix inconnue/);
  assert.ok(datedProperties(result,'lpg',false).some(p=>p.value==='Observation date unavailable'));
  const historical={...result,lpg:{...result.lpg,snapshot_date:'2026-03-01'}};
  assert.equal(productDate(historical,'lpg'),'2026-03-01');
  assert.match(sourceLine(historical,'lpg','en',x=>x,x=>x),/Historical snapshot 2026-03-01/);
});

test('regional differentials require the same dated product, unit and USD amount from at least two peers', () => {
  const reference = {code:'A',region:'east',last_updated:'2026-11-16',petrol:{unit:'liter',usd:2,observed_at:'2026-11-16'}};
  const peer = (code, usd) => ({...reference,code,petrol:{unit:'liter',usd,observed_at:'2026-11-16'}});
  const wrongDate = {...reference,code:'E',petrol:{unit:'liter',usd:999,observed_at:'2026-03-01'}};
  const wrongUnit = {...peer('F',999),petrol:{unit:'kg',usd:999}};
  const pool = [reference,peer('B',1),peer('C',3),peer('D',null),wrongDate,wrongUnit];
  assert.deepEqual(regionalComparison(reference,pool,'petrol'),{date:'2026-11-16',count:2,delta:0});
  assert.equal(regionalComparison(reference,[reference,peer('B',1),wrongDate,wrongUnit],'petrol'),null);
});

test('all country pages retain the calculated source and per-product date in both languages', () => {
  const {countrySlug} = require('../scripts/build-french-fuel-country-pages');
  assert.equal(rows.length, 54);
  for (const row of rows) {
    const slug = countrySlug(row);
    for (const dir of ['tools/fuel-tracker','fr/tools/suivi-carburant']) {
      const html = fs.readFileSync(path.join(__dirname,'..',dir,slug,'index.html'),'utf8');
      const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
      assert.equal(schemas.find(s => s['@type'] === 'Dataset').dateModified, row.last_updated, dir + '/' + slug);
      const prices = schemas.find(s => s['@type'] === 'ItemList').itemListElement;
      for (const [i, type] of ['petrol','diesel','lpg'].entries()) {
        const props = prices[i].item.additionalProperty;
        assert.ok(props.some(p => p.value === row[type].price), dir + '/' + slug + ':' + type);
        assert.ok(props.some(p => p.value === (productDate(row,type) || (dir.startsWith('fr/') ? 'Date du prix inconnue' : 'Observation date unavailable'))), dir+'/'+slug+':'+type);
        const ref = row.references?.[type];
        if (ref) assert.ok(props.some(p => p.value === ref.source_url));
      }
    }
  }
});


test('sourceLine preserves material reference conditions with explicit language', () => {
  const {sourceLine} = require('../scripts/lib/fuel-country-reference');
  const notes = 'Private domestic purchases only; 100 litres per person or vehicle per day. <b>Review</b> & confirm.';
  const row = {petrol:{observed_at:'2025-03-15'}, references:{petrol:{historical:true,
    price_kind:'regulated-retail', date_basis:'snapshot', source_url:'https://example.org/source',
    source_name:'Synthetic source', notes}}};
  const escape = value => String(value).replace(/[&<>\"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
  for (const lang of ['en','fr']) {
    const html = sourceLine(row, 'petrol', lang, value => value, escape);
    assert.match(html, /100 litres per person or vehicle per day/);
    assert.match(html, /<span lang="en" data-fuel-reference-notes="true" translate="no">/);
    assert.match(html, /&lt;b&gt;Review&lt;\/b&gt; &amp; confirm/);
    assert.doesNotMatch(html, /<b>Review<\/b>/);
    assert.ok(html.includes(lang === 'fr' ? 'Conditions de la référence (notes en anglais)' : 'Reference conditions (source notes)'));
  }
});

test('sourceLine omits missing and blank reference conditions', () => {
  const {sourceLine} = require('../scripts/lib/fuel-country-reference');
  for (const notes of [undefined, null, '', '   ']) {
    const row = {petrol:{observed_at:'2026-11-30'}, references:{petrol:{source_name:'Fixture',source_url:'https://example.org',notes}}};
    for (const lang of ['en','fr']) {
      const html=sourceLine(row,'petrol',lang,value=>value,value=>value);
      assert.doesNotMatch(html,/Reference conditions|Conditions de la référence|<span lang="en">/);
    }
  }
});
