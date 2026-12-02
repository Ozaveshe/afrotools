'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { replaceHeadLinks } = require('./lib/route-contract');
const { loadCountryInventory, harvestCountries } = require('./lib/fr-harvest-country-directory');
const { CROP_NAMES, PRESENTATION, loadCountryData } = require('./lib/fr-agriculture-family-contracts/crop-yield');
const regionsFr = require('./lib/fr-harvest-region-labels.json');
const root = path.resolve(__dirname, '..');
const ctx = {window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'data/agriculture/crop-growth-data.js'),'utf8'),ctx);
const growth = ctx.window.AfroTools.cropGrowthData;
const escape = value => String(value).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function options(rows) {
  return rows.map(([id,label]) => {
    if (!label) throw new Error('Libellé absent : '+id);
    return '<option value="'+escape(id)+'">'+escape(label)+'</option>';
  }).join('');
}
function sync(check = false) {
  for (const {slug,code} of loadCountryInventory()) {
    if (code === 'MR') continue;
    const {href,text} = harvestCountries.find(row=>row.slug===slug);
    const data = loadCountryData(code);
    const local = data.crops.filter(c=>growth[c.id]).map(c=>c.id);
    const crops = local.length ? local : Object.keys(growth);
    const regions = data.regions.map(r=>[r.id,PRESENTATION[code]?.regions[r.id] || regionsFr[r.id]]);
    const heading = 'Calendrier de récolte — '+escape(text);
    const html = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${heading} | AfroTools</title><meta name="description" content="Estimez la fenêtre de récolte et les dates des étapes de croissance selon la zone, la culture, la variété et le mode d’irrigation.">
<link rel="canonical" href="https://afrotools.com${href}"><link rel="alternate" hreflang="en" href="https://afrotools.com/agriculture/harvest-date/${slug}">
<link rel="stylesheet" href="/assets/css/agriculture.css"><style>main{max-width:48rem;margin:auto;padding:1rem}label{display:block;margin:1rem 0}select,input,button{font:inherit;padding:.55rem;max-width:100%}select,input{display:block;width:100%}section{margin:2rem 0}li{margin:.4rem 0}</style>
<script defer src="/data/agriculture/${code.toLowerCase()}-agri-data.js"></script><script defer src="/data/agriculture/crop-growth-data.js"></script><script defer src="/engines/country-harvest-date-engine.js"></script><script defer src="/assets/js/pages/fr-country-harvest.js"></script></head>
<body><main><nav><a href="/fr/agriculture/harvest-date/">Tous les calendriers de récolte</a> · <a href="/agriculture/harvest-date/${slug}" lang="en">English</a></nav><h1>${heading}</h1><p>Planifiez votre récolte selon la date de semis et les conditions habituelles de votre zone.</p>
<form id="harvest"><label>Culture<select id="crop" required>${options(crops.map(id=>[id,CROP_NAMES[id]]))}</select></label><label>Zone de culture<select id="region" required>${options(regions)}</select></label>
<label>Date de semis<input type="date" id="planting" required></label><label>Variété<select id="variety"><option value="early">Précoce</option><option value="medium" selected>Intermédiaire</option><option value="late">Tardive</option></select></label>
<label>Mode de culture<select id="irrigation"><option value="rainfed">Pluvial</option><option value="irrigated">Irrigué</option></select></label><button>Estimer la récolte</button><p role="alert" id="error"></p></form>
<noscript>Activez JavaScript pour calculer votre calendrier.</noscript><section id="result" hidden><h2 tabindex="-1" id="result-title">Votre fenêtre de récolte</h2><p id="summary"></p><p id="window"></p><p id="detail"></p><p id="season"></p><h3>Étapes de croissance</h3><ol id="stages"></ol><h3>Travaux à prévoir</h3><ol id="activities"></ol><p id="signs"></p></section><p>Ce calendrier repose sur les durées de croissance et les températures régionales du modèle. Vérifiez la maturité dans votre parcelle et les indications propres à votre variété.</p></main></body></html>\n`;
    const english = `/agriculture/harvest-date/${slug}`;
    const page = replaceHeadLinks(html, href, {en: english, fr: href, "x-default": english});
    const dest = path.join(root, href, 'index.html');
    if (check) {
      if (!fs.existsSync(dest) || fs.readFileSync(dest,'utf8') !== page) throw new Error('Calendrier à régénérer : '+slug);
    } else {
      fs.mkdirSync(path.dirname(dest), {recursive:true});
      fs.writeFileSync(dest, page);
    }
  }
}
if (require.main === module) sync(process.argv.includes('--check'));
module.exports = { sync };
