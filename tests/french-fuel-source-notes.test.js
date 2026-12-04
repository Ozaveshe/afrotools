const test=require('node:test');
const assert=require('node:assert/strict');
const {localizeVisibleLanguage}=require('../scripts/lib/french-visible-language');
const {sourceLine}=require('../scripts/lib/fuel-country-reference');
const source='<span lang="en" data-fuel-reference-notes="true" translate="no">Enter a current quote; confirm subsequent monthly changes.</span>';

test('owned English source notes stay exact while adjacent French UI is localized',()=>{
 const html='<p>Enter monthly amount</p>'+source+'<button>Calculate</button>';
 assert.equal(localizeVisibleLanguage(html),'<p>saisissez mensuel montant</p>'+source+'<button>calculer</button>');
});
test('source note protection supports attribute order and both HTML quote styles',()=>{
 for(const tag of ['<span translate="no" data-fuel-reference-notes="true" lang="en">',"<span data-fuel-reference-notes='true' lang='en' translate='no'>"]){
  const html=tag+'Monthly reference; enter local quote.</span>';
  assert.equal(localizeVisibleLanguage(html),html);
 }
});
test('ordinary English UI and incomplete source-note markers remain localized',()=>{
 for(const tag of ['<span lang="en">','<span lang="en" translate="no">','<span lang="fr" data-fuel-reference-notes="true" translate="no">','<span lang="en" data-fuel-reference-notes="false" translate="no">','<span lang="en" data-fuel-reference-notes="true" translate="yes">']){
  const result=localizeVisibleLanguage(tag+'Enter monthly amount</span>');assert.match(result,/saisissez mensuel montant/);
 }
});
test('a forged source marker cannot suppress translation of nested UI',()=>{
 const html='<span lang="en" data-fuel-reference-notes="true" translate="no"><button>Calculate</button></span>';
 assert.match(localizeVisibleLanguage(html),/<button>calculer<\/button>/);
 const code='<script>const text="Enter monthly amount";</script><button>Reset</button>';
 assert.equal(localizeVisibleLanguage(code),'<script>const text="Enter monthly amount";</script><button>réinitialiser</button>');
});
test('the actual fuel renderer emits a protected escaped source annotation',()=>{
 const escape=value=>String(value).replace(/[&<>\"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const row={diesel:{observed_at:'2026-06-11'},references:{diesel:{source_name:'Synthetic',source_url:'https://example.org',notes:'Enter a current quote; subsequent monthly changes. <b>Confirm</b>'}}};
 const html=sourceLine(row,'diesel','fr',x=>x,escape);assert.match(html,/data-fuel-reference-notes="true" translate="no"/);assert.equal(localizeVisibleLanguage(html),html);assert.match(html,/&lt;b&gt;Confirm&lt;\/b&gt;/);
});

test('all reviewed French source notes render in French without changing the English notes', () => {
 const reviewed = require('../scripts/lib/fuel-reference-notes-fr.json');
 const markets = require('../data/fuel/markets.json').markets;
 const originalNotes = new Set(markets.flatMap(market => market.fuels.map(fuel => fuel.notes)));
 const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
 const observation = {observed_at: '2026-10-28'};
 for (const [original, translated] of Object.entries(reviewed)) {
  assert.ok(originalNotes.has(original), 'Reviewed note no longer matches a source record');
  const ref = {notes: original, price_kind: 'regulated-retail', source_name: 'Regulator', source_url: 'https://example.org/reference'};
  const row = {petrol: observation, references: {petrol: ref}};
  const french = sourceLine(row, 'petrol', 'fr', String, escape);
  const english = sourceLine(row, 'petrol', 'en', String, escape);
  assert.ok(french.includes('Conditions de la référence : <span lang="fr"'));
  assert.ok(french.includes(escape(translated)));
  assert.ok(!french.includes(escape(original)));
  assert.ok(english.includes(escape(original)));
  assert.ok(french.includes('href="https://example.org/reference"'));
  assert.equal(localizeVisibleLanguage(french), french);
 }
});
