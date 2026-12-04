'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '..');

function planner(slug) {
  const html = fs.readFileSync(path.join(ROOT, 'fr/tools/suivi-carburant', slug, 'index.html'), 'utf8');
  const options = [...html.matchAll(/<option\b([^>]+)>(.*?)<\/option>/g)].map(match => {
    const attributes = Object.fromEntries([...match[1].matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    return {value: attributes.value, textContent:match[2], getAttribute:name => attributes[name] ?? null};
  });
  const field = value => ({value,validity:{badInput:false},setAttribute(){}});
  const type = {options,selectedIndex:0,get value(){return options[this.selectedIndex].value;}};
  const quantity=field('20'),days=field('1'),price=field(''),label={},priceLabel={},output={};
  const nodes={'[name="fuel_type"]':type,'[name="litres_per_day"]':quantity,'[name="days_per_month"]':days,
    '[name="local_price"]':price,'[data-fuel-quantity-label]':label,'[data-fuel-price-label]':priceLabel,
    '[data-fuel-planner-output]':output};
  const events={};
  const panel={querySelector:s=>nodes[s],getAttribute:()=>html.match(/data-fr-fuel-planner data-currency="([^"]+)"/)[1],addEventListener:(n,f)=>events[n]=f};
  vm.runInNewContext(fs.readFileSync(path.join(ROOT,'assets/js/pages/fr-fuel-country-planner.js'),'utf8'),{document:{querySelectorAll:()=>[panel]},Intl});
  return {type,quantity,days,price,label,priceLabel,output,events};
}

test('20-litre dated planning outcomes use each country price, not the LPG record',()=>{
  const {countryPageRows}=require('../scripts/lib/fuel-country-reference');
  const rows=countryPageRows(require('../data/fuel/latest.json'),require('../data/fuel/markets.json'));
  for (const [slug,code] of [['togo','TG'],['burkina-faso','BF'],['algeria','DZ'],['libya','LY']]) {
    const row=rows.find(r=>r.code===code),expected=20*row.petrol.price,currency=row.currency;
    const p=planner(slug);
    const normalized=p.output.textContent.replace(/[\s\u202f\u00a0]/g,'');
    assert.ok(normalized.includes(String(expected)+currency),slug+': '+p.output.textContent);
    assert.match(p.output.textContent,/20 L\/jour/);
    assert.ok(p.output.textContent.includes(row.petrol.observed_at));
    assert.equal(p.label.textContent,'Litres par jour');
  }
});

test('undated LPG stays useful as a kilogram planning estimate and accepts local override',()=>{
  const p=planner('libya');
  for (const [i,price,date] of [[0,'0.15','2026-11-30'],[2,'0.2','']]) {
    const get=p.type.options[i].getAttribute;p.type.options[i].getAttribute=n=>n==='data-price'?price:n==='data-observed-date'?date:get(n);
  }
  p.type.selectedIndex=2;p.events.change();
  assert.equal(p.label.textContent,'Kilogrammes par jour');
  assert.match(p.priceLabel.textContent,/LYD\/kg/);
  assert.match(p.output.textContent,/4 LYD.*20 kg\/jour/);
  assert.match(p.output.textContent,/Date du prix inconnue/);
  assert.doesNotMatch(p.output.textContent,/2026-11-30/);
  p.price.value='0.25';p.events.input();
  assert.match(p.output.textContent,/5 LYD/);
  assert.match(p.output.textContent,/prix local que vous avez saisi/);
  p.type.selectedIndex=0;p.events.change();
  assert.equal(p.price.value,'');assert.match(p.output.textContent,/3 LYD.*20 L\/jour/);
});

test('an older reference keeps its date, and the regular build regenerates English pages',()=>{
  const p=planner('libya');const option=p.type.options[0];const original=option.getAttribute;
  option.getAttribute=n=>n==='data-observed-date'?'2026-11-23':original(n);
  p.events.input();assert.match(p.output.textContent,/2026-11-23/);assert.doesNotMatch(p.output.textContent,/2026-11-30/);
  const pkg=require('../package.json');
  const commands=pkg.scripts['build:surfaces'].split(' && ');
  const fuel='node scripts/generate-fuel-tracker-country-pages.js';
  assert.deepEqual(commands.slice(0,3),['npm run afroatlas:build','npm run afrokitchen:references:build','node scripts/build-reviewed-solar-inputs.js']);
  assert.equal(commands.filter(command=>command===fuel).length,1);
  assert.ok(commands.indexOf(fuel)>=3 && commands.indexOf(fuel)<commands.indexOf('npm run fr:surface:build'));
});

for (const [slug,currency] of [['nigeria','NGN'],['congo','XAF']]) {
  for (const [index,fuel,unit,phrase] of [[0,'petrol','L','d’essence'],[1,'diesel','L','de diesel'],[2,'lpg','kg','de GPL']]) {
    test(`${slug} ${fuel}: dated, undated and local-price planning remain distinct`,()=>{
      const p=planner(slug),option=p.type.options[index],original=option.getAttribute;
      let observed='2026-11-23';
      option.getAttribute=name=>name==='data-observed-date'?observed:name==='data-price'?'100':original(name);
      p.type.selectedIndex=index;p.events.change();
      assert.match(p.output.textContent,/Référence du 2026-11-23/);
      assert.ok(p.output.textContent.includes(`20 ${unit}/jour ${phrase}`));
      assert.match(p.output.textContent,/pendant 1 jour\./);
      assert.doesNotMatch(p.output.textContent,/de Essence|Date du prix inconnue/);
      observed='';p.events.input();
      assert.match(p.output.textContent,/Date du prix inconnue/);
      assert.doesNotMatch(p.output.textContent,/2026-11-23|2026-11-30|2026-03-01|Référence du/);
      assert.ok(p.output.textContent.replace(/[\s\u202f\u00a0]/g,'').includes('2000'+currency));
      p.price.value='125';p.events.input();
      assert.match(p.output.textContent,/prix local que vous avez saisi/);
      assert.doesNotMatch(p.output.textContent,/Date du prix inconnue|Référence du/);
      assert.ok(p.output.textContent.replace(/[\s\u202f\u00a0]/g,'').includes('2500'+currency));
      p.price.value='';p.events.input();assert.match(p.output.textContent,/Date du prix inconnue/);
      p.quantity.value='0';p.events.input();assert.match(p.output.textContent,new RegExp('0 '+currency));
    });
  }
}
