'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),path=require('path');
const source=fs.readFileSync(path.join(__dirname,'../assets/js/lazy-analytics.js'),'utf8');
const routes=require('../data/localization/fr-religious-cultural-parity.json').tools.map(tool=>tool.route);
function run(route,initial){let consent=initial;const scripts=[],listeners={};const document={referrer:'',querySelector:()=>null,createElement:()=>({}),head:{appendChild:n=>scripts.push(n.src)}};const window={location:{origin:'https://afrotools.com',pathname:route,search:''},localStorage:{getItem:()=>consent},addEventListener:(n,f)=>listeners[n]=f,setTimeout:f=>f()};vm.runInNewContext(source,{window,document,URL,Date});return{window,scripts,listeners,set:v=>consent=v};}
let cases=0;
for(const route of routes)for(const suffix of ['', '/', '/index.html','/index.html/'])for(const state of [null,'declined','rejected','accepted']){const c=run(route.replace(/\/$/,'')+suffix,state),google=()=>c.scripts.filter(x=>x.startsWith('https://www.googletagmanager.com/')).length;assert.equal(c.window.__afroAnalyticsExcluded,true);for(const choice of [state,'accepted','declined','accepted',null]) {
  c.set(choice);
  c.listeners['afrotools:cookie-consent']?.({detail:{status:choice}});
  c.listeners.storage?.({key:'afrotools_cookie_consent',newValue:choice});
  assert.equal(google(),0);
  assert.equal(c.window['ga-disable-G-D859CGF391'],true);
  assert.equal(typeof c.window.gtag,'undefined');
}
assert.ok(c.scripts.some(url=>url.includes('analytics-consent-v2')));
cases++;}
for(const route of ['/fr/religion-culture/','/fr/tools/calculateur-dime-extra/','/fr/tools/calculateur-dime/child/','/tools/tithe-offering/']){assert.equal(run(route,null).window.__afroAnalyticsExcluded,false);cases++;}
for(const route of ['/sw/zana/mwongozo-wa-etims-kra/','/sw/zana/mwongozo-wa-sars-efiling/','/tools/currency-converter/','/tools/remittance-compare/']){assert.equal(run(route,null).window.__afroAnalyticsExcluded,true);cases++;}
console.log(JSON.stringify({cases,passed:true}));
