'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const source = fs.readFileSync(path.join(__dirname, '../assets/js/lazy-analytics.js'), 'utf8');
function run(route, initial) {
  let consent = initial;
  const scripts = [], listeners = {};
  const document = {referrer:'',querySelector:()=>null,createElement:()=>({}),head:{appendChild:node=>scripts.push(node.src)}};
  const window = {location:{origin:'https://afrotools.com',pathname:route,search:''},localStorage:{getItem:()=>consent},addEventListener:(name,fn)=>listeners[name]=fn,setTimeout:fn=>fn()};
  vm.runInNewContext(source,{window,document,URL,Date});
  return {window,scripts,listeners,setConsent:value=>{consent=value;}};
}
const google = c => c.scripts.filter(url=>url.startsWith('https://www.googletagmanager.com/'));
let cases=0;
for(const route of ['/sw/zana/mwongozo-wa-etims-kra','/sw/zana/mwongozo-wa-sars-efiling']) {
  for(const suffix of ['', '/', '/index.html', '/index.html/']) {
    for(const state of [null,'declined','rejected','accepted']) {
      const c=run(route+suffix,state);
      assert.strictEqual(c.window.__afroAnalyticsExcluded,true);
      for (const choice of [state, 'accepted', 'declined', 'accepted', null]) {
        c.setConsent(choice);
        c.listeners['afrotools:cookie-consent']?.({detail:{status:choice}});
        c.listeners.storage?.({key:'afrotools_cookie_consent',newValue:choice});
        assert.strictEqual(google(c).length, 0);
        assert.strictEqual(c.window['ga-disable-G-D859CGF391'], true);
        assert.strictEqual(typeof c.window.gtag, 'undefined');
      }
      assert.ok(c.scripts.some(url=>url.includes('analytics-consent-v2')));
      cases++;
    }
  }
}
for(const route of ['/','/tools/salary-calculator/','/sw/zana/mwongozo-wa-etims-kra-extra/','/sw/zana/mwongozo-wa-sars-efiling/child/']) {
  const c=run(route,'declined');assert.strictEqual(c.window.__afroAnalyticsExcluded,false);assert.strictEqual(google(c).length,1,'unrelated route behavior preserved');cases++;
}
for(const route of ['/tools/currency-converter/','/crypto/remittance/']) {
  const c=run(route,'declined');assert.strictEqual(google(c).length,0,'existing opt-in routes preserved');cases++;
}
console.log(JSON.stringify({cases,passed:true}));
