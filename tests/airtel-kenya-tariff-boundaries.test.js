'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const engine=require('../assets/js/engines/mobile-money-quote-engine');
const catalog=require('../data/fintech/mobile-money-tariffs.json');
const observed=require('./fixtures/airtel-kenya-tariffs-2026-12-02.json');
const quote=(action,amount)=>engine.quoteTariff(catalog,{providerId:'airtel-kenya',action,amount});
// Independent rendered operator table: two transfer columns, no withdrawal column.
// Checking the source page does not supply an effective date.
for(const [action,column] of [['send-same-network',1],['send-other-network',2]])test(action+' matches every rendered operator boundary',()=>{
 for(const row of observed.transferRows.slice(1)){
  const limits=row[0].startsWith('>')?[150001,observed.maximumPerTransaction]:row[0].split('-').map(s=>Number(s.replaceAll(',','').trim()));
  for(const amount of [Math.max(1,limits[0]),limits[1]]){
   const result=quote(action,amount);assert.equal(result.available,row[column]!=='-',row[0]);
   if(row[column]!=='-'){
    assert.equal(result.fee,Number(row[column]));assert.equal(result.totalDebited,amount+Number(row[column]));
    assert.equal(result.currency,'KES');assert.equal(result.effectiveDate,null);assert.equal(result.lastVerified,'2026-12-02');assert.equal(result.historicalReference,false);assert.equal(result.source.url,observed.source);
   }
  }
 }
 for(const amount of [49,50,100,500.5,1000.5,250001])assert.equal(quote(action,amount).available,false);
 assert.equal(quote(action,1000).fee,13);assert.equal(quote(action,1001).fee,23);assert.equal(quote(action,250000).fee,108);
});
test('withdrawal remains a dated historical planning reference',()=>{
 const lower=[50,101,501,1001,1501,2501,3501,5001,7501,10001,15001,20001,25001,30001,35001,40001,45001,50001,70001,150001,250001];
 const fees=[11,29,29,29,29,52,69,87,115,167,185,197,197,197,278,278,278,309,309,309];
 assert.equal(observed.withdrawalColumnCurrentlyPublished,false);
 for(let i=0;i<fees.length;i++)for(const amount of [lower[i],lower[i+1]-1]){
  const result=quote('withdraw',amount);assert.equal(result.fee,fees[i]);assert.equal(result.historicalReference,true);assert.equal(result.lastVerified,'2026-11-13');assert.equal(result.confidence,'official-dated-reference');assert.equal(result.effectiveDate,null);assert.match(result.caveats.join(' '),/historical reference.*no longer lists withdrawal fees/);
 }
 for(const amount of [49,250001])assert.equal(quote('withdraw',amount).available,false);
 assert.equal(quote('withdraw',49).lastVerified,'2026-11-13');assert.doesNotMatch(quote('send-same-network',1000).caveats.join(' '),/historical reference/);
});
test('ambiguous and unsupported actions, zero and invalid amounts never imply a free fee',()=>{
 for(const action of ['send','deposit','merchant','bill','other','bank'])assert.equal(quote(action,1000).available,false);
 for(const amount of [0,-1,'',NaN,Infinity])assert.throws(()=>quote('send-same-network',amount));
});
