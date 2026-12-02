'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const observations=require('../assets/js/lib/fuel-market-observations');
const engine=require('../assets/js/engines/fuel-tracker-engine');
const currentMarkets=require('../data/fuel/markets.json');
const markets=JSON.parse(JSON.stringify(currentMarkets));
// These merge scenarios deliberately test an October feed, independently of current source updates.
const ngFixture=markets.markets.find(m=>m.market_id==='ng-national');
ngFixture.fuels=ngFixture.fuels.map(r=>({...r,price:r.fuel_type==='petrol'?1270:1620,effective_date:'2026-08-03',last_verified_at:'2026-08-09'}));
const ugFixture=markets.markets.find(m=>m.market_id==='ug-national');
ugFixture.fuels=['petrol','diesel'].map(fuel_type=>({fuel_type,price:fuel_type==='petrol'?6538:6603,currency:'UGX',unit:'litre',effective_date:'2026-08-03',last_verified_at:'2026-08-09',source_name:'GlobalPetrolPrices',source_url:'https://www.globalpetrolprices.com/Uganda/'+(fuel_type==='petrol'?'gasoline_prices/':'diesel_prices/'),confidence:'low',notes:'Synthetic pre-October national reference.'}));
// Synthetic dated feed: this contract must not depend on a changing live-cache date.
const latest={countries:[{code:'UG',name:'Uganda',currency:'UGX',source:'globalpetrolprices',source_url:'https://www.globalpetrolprices.com/Uganda/gasoline_prices/',last_updated:'2026-10-12',petrol:{price:5000,unit:'liter'}},{code:'BI',name:'Burundi',currency:'BIF',source:'globalpetrolprices',source_url:'https://www.globalpetrolprices.com/Burundi/gasoline_prices/',last_updated:'2026-10-12',petrol:{price:4000,unit:'liter'}}]};
const copy=require('../assets/js/lib/fuel-market-copy');
const {build}=require('../scripts/build-fuel-market-locales');
const now='2026-10-23T12:00:00.000Z';
// The live inventory includes dated Tanzania and Burkina Faso references reviewed on November 12.
const marketInventoryReviewTime='2026-12-02T12:00:00Z';
const valid={fuel_type:'petrol',price:100,currency:'NGN',unit:'litre',effective_date:'2026-10-09',last_verified_at:'2026-10-09',source_name:'Dated outlet report',source_url:'https://example.com/prices',date_basis:'observation'};
test('a recent observation remains dated and calculable without claiming a new effective tariff',()=>{const status=observations.status(valid,now);assert.equal(status.available,true);assert.equal(status.basis,'dated-observation');assert.equal(engine.calculateFillCost({pricePerLitre:valid.price,quantity:20}).totalCost,2000);});
test('historical and expired prices stay valid planning inputs, never current references',()=>{for(const record of [{...valid,effective_date:'2026-07-01',last_verified_at:'2026-07-01'},{...valid,valid_to:'2026-10-10'}]){const status=observations.status(record,now);assert.equal(status.valid,true);assert.equal(status.available,false);assert.equal(status.historical,true);assert.equal(status.basis,'historical-estimate');}});
test('missing, nonfinite, future, malformed and unsafe source records cannot become planning prices',()=>{for(const change of [{price:0},{price:Infinity},{price:'x'},{currency:'naira'},{unit:'gallon'},{source_url:'javascript:alert(1)'},{source_name:''},{effective_date:'2026-10-24'},{last_verified_at:'2026-10-24'},{effective_date:'2026-02-30'},{valid_to:'not-a-date'}])assert.equal(observations.status({...valid,...change},now).valid,false,JSON.stringify(change));});
test('merging uses row dates, retains prior source history and never fabricates city coordinates',()=>{const input=JSON.stringify(markets),feed=JSON.stringify(latest);const merged=observations.merge(markets.markets,latest,now);assert.equal(JSON.stringify(markets),input);assert.equal(JSON.stringify(latest),feed);const ug=merged.find(m=>m.market_id==='ug-national');assert.equal(ug.fuels[0].effective_date,'2026-10-12');assert.equal(ug.fuels[0].date_basis,'snapshot');assert.ok(ug.fuels[0].previous_record);const added=merged.find(m=>m.market_id==='bi-national-observation');assert.equal(added.granularity,'national');assert.equal(added.latitude,null);assert.ok(merged.every(m=>m.fuels.every(r=>observations.status(r,marketInventoryReviewTime).valid)));});
test('incomplete or future feed rows cannot overwrite the last source-backed price',()=>{const original=markets.markets.find(m=>m.country_code==='NG');for(const row of [{code:'NG',name:'Nigeria',currency:'NGN',last_updated:'2026-10-30',source_url:'https://example.com',petrol:{price:1,unit:'liter'}},{code:'NG',name:'Nigeria',currency:'NGN',last_updated:'2026-10-12',petrol:{price:1,unit:'liter'}}])assert.deepEqual(observations.merge([original],{countries:[row]},now),[original]);});
test('current Kenyan values are ten regulator city caps with exact period and retained prior records',()=>{const expected={Nairobi:[226.96,227.76],Mombasa:[223.81,224.71],Nakuru:[225.73,226.93],Eldoret:[226.51,227.71],Kisumu:[226.51,227.71]};const rows=markets.markets.filter(m=>m.country_code==='KE');assert.equal(rows.length,5);for(const m of rows){assert.deepEqual(m.fuels.map(r=>r.price),expected[m.locality_name]);for(const r of m.fuels){assert.equal(r.effective_date,'2026-10-15');assert.equal(r.valid_to,'2026-11-14');assert.equal(r.price_kind,'official-maximum-retail');assert.equal(observations.status(r,now).available,true);assert.ok(r.previous_record);}}});
test('Abuja regular outlet observation is neither conditional app price nor national uniform price',()=>{const m=markets.markets.find(m=>m.market_id==='ng-abuja-nnpc-observed');assert.equal(m.granularity,'city');assert.equal(m.fuels.length,1);assert.equal(m.fuels[0].price,1190);assert.equal(m.fuels[0].effective_date,'2026-12-01');let prior=m.fuels[0].previous_record;for(const [price,date] of [[1240,'2026-11-26'],[1300,'2026-11-19'],[1325,'2026-11-17'],[1405,'2026-10-09']]){assert.equal(prior.price,price);assert.equal(prior.effective_date,date);prior=prior.previous_record;}assert.equal(m.fuels[0].date_basis,'observation');const context=observations.priceContext(m,m.fuels[0],'dated-observation');assert.equal(context.sourceUrl,m.fuels[0].source_url);assert.equal(context.priceKind,'outlet-observation');});
test('source owner regenerates all locale controls, selected-source disclosure and historical action idempotently',()=>{for(const locale of ['en','fr','sw']){const source='<html><head><script src="/assets/js/lib/source-confidence.js" defer></script></head><body>'+(locale==='en'?'<section class="fuel-card fuel-finder"></section><section class="fuel-card fuel-supported"></section>':locale==='sw'?'<section class="swt-card" aria-labelledby="snapshot-title"></section>':'<section class="hero"></section>')+'</body></html>';const result=build(source,locale);assert.match(result,/fuel-market-observations\.js/);assert.match(result,/id="fuel-use-history"/);assert.doesNotMatch(result,/src="\/assets\/js\/lib\/source-confidence\.js/);assert.equal(build(result,locale),result);for(const key of ['historical-estimate','dated-observation','market-reference','useHistory'])assert.ok(copy.get(locale,key));}});

test('legacy GPP diesel keeps useful values with the proven per-product URL and honest snapshot date',()=>{const input={code:'BI',name:'Burundi',currency:'BIF',source:'globalpetrolprices',source_url:'https://www.globalpetrolprices.com/Burundi/gasoline_prices/',last_updated:'2026-10-12',petrol:{price:4000,unit:'liter'},diesel:{price:3925,unit:'liter'}};const m=observations.merge([],{countries:[input]},now)[0],r=m.fuels.find(x=>x.fuel_type==='diesel');assert.equal(r.price,3925);assert.equal(r.source_url,'https://www.globalpetrolprices.com/Burundi/diesel_prices/');assert.equal(r.date_basis,'snapshot');assert.equal(observations.status(r,now).basis,'snapshot-estimate');const context=observations.priceContext(m,r,'snapshot-estimate');assert.equal(context.snapshotDate,'2026-10-12');assert.equal(context.observationDate,null);assert.equal(context.effectiveDate,null);assert.equal(context.lastVerifiedAt,null);});
test('per-product observations and URLs override a newer shared row clock without freshening a reused price',()=>{const input={code:'BI',name:'Burundi',currency:'BIF',source:'globalpetrolprices',source_url:'https://www.globalpetrolprices.com/Burundi/gasoline_prices/',last_updated:'2026-10-21',petrol:{price:4000,unit:'liter',observed_at:'2026-10-12',source_url:'https://www.globalpetrolprices.com/Burundi/gasoline_prices/'},diesel:{price:3925,unit:'liter',observed_at:'2026-08-01',source_url:'https://www.globalpetrolprices.com/Burundi/diesel_prices/'}};const r=observations.merge([],{countries:[input]},now)[0].fuels.find(x=>x.fuel_type==='diesel');assert.equal(r.effective_date,'2026-08-01');assert.equal(r.source_url,input.diesel.source_url);assert.equal(observations.status(r,now).basis,'historical-estimate');});


test('scheduled national observations merge without replacing city/outlet references or newer static products',()=>{
 const defaults=observations.merge(markets.markets,latest,now),saved=JSON.stringify(defaults);
 const feed={countries:[{code:'NG',name:'Nigeria',currency:'NGN',source_url:'https://www.globalpetrolprices.com/Nigeria/gasoline_prices/',last_updated:'2026-10-22',petrol:{price:1500,unit:'liter',observed_at:'2026-10-21',source_url:'https://www.globalpetrolprices.com/Nigeria/gasoline_prices/'},diesel:{price:1700,unit:'liter',observed_at:'2026-07-01',source_url:'https://www.globalpetrolprices.com/Nigeria/diesel_prices/'}}]};
 const merged=observations.merge(defaults,feed,now),ng=merged.find(m=>m.market_id==='ng-national');
 assert.equal(JSON.stringify(defaults),saved);assert.equal(merged.filter(m=>m.country_code==='NG'&&m.granularity==='national').length,1);
 assert.deepEqual(merged.find(m=>m.market_id==='ng-abuja-nnpc-observed'),defaults.find(m=>m.market_id==='ng-abuja-nnpc-observed'));
 assert.equal(ng.fuels.find(r=>r.fuel_type==='petrol').price,1500);
 const context=observations.priceContext(ng,ng.fuels.find(r=>r.fuel_type==='petrol'),'dated-observation');assert.equal(context.observationDate,'2026-10-21');assert.equal(context.effectiveDate,null);assert.equal(context.sourceUrl,feed.countries[0].petrol.source_url);
 assert.deepEqual(ng.fuels.find(r=>r.fuel_type==='diesel'),defaults.find(m=>m.market_id==='ng-national').fuels.find(r=>r.fuel_type==='diesel'));
});

test('empty, incomplete, unsafe and future scheduled products preserve useful committed references',()=>{
 const defaults=observations.merge(markets.markets,latest,now);
 for(const feed of [null,{}, {countries:[]},{countries:[{code:'NG',name:'Nigeria',currency:'NGN',last_updated:'2026-10-21',petrol:{price:0,unit:'liter'}}]},{countries:[{code:'NG',name:'Nigeria',currency:'NGN',last_updated:'2026-10-21',petrol:{price:1,unit:'liter',observed_at:'2026-10-24',source_url:'https://example.test/prices'}}]}])assert.deepEqual(observations.merge(defaults,feed,now),defaults);
});

test('national third-party observations remain separate from a regulator price',()=>{
 const regulator={market_id:'ng-regulator',country_code:'NG',granularity:'national',fuels:[{...valid,source_url:'https://www.nmdpra.gov.ng/price',source_name:'Regulator'}]};
 const feed={countries:[{code:'NG',name:'Nigeria',currency:'NGN',last_updated:'2026-10-20',petrol:{price:99,unit:'liter',observed_at:'2026-10-20',source_url:'https://www.globalpetrolprices.com/Nigeria/gasoline_prices/'}}]};
 const merged=observations.merge([regulator],feed,now);
 assert.deepEqual(merged[0],regulator);
 assert.equal(merged[1].market_id,'ng-national-observation');
 assert.equal(merged[1].fuels[0].price,99);
});

test('an undated older secondary snapshot cannot displace the newer national product or change its regulator record',()=>{
 const regulator={market_id:'ng-regulator',country_code:'NG',granularity:'national',fuels:[{...valid,effective_date:'2026-10-21',last_verified_at:'2026-10-21',source_url:'https://regulator.example/prices'}]};
 const row={code:'NG',name:'Nigeria',currency:'NGN',last_updated:'2026-10-20',source_url:'https://www.globalpetrolprices.com/Nigeria/gasoline_prices/',petrol:{price:90,unit:'liter'},diesel:{price:91,unit:'liter',observed_at:'2026-10-19'}};
 const merged=observations.merge([regulator],{countries:[row]},now);
 assert.deepEqual(merged[0],regulator);
 assert.deepEqual(merged[1].fuels.map(f=>f.fuel_type),['diesel']);
 const sameHost={...row,source_url:regulator.fuels[0].source_url,last_updated:'2026-10-22'};
 assert.deepEqual(observations.merge([regulator],{countries:[sameHost]},now)[0],regulator);
});
