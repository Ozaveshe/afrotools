/**
 * generate-farm-profit-pages.js
 * Generates 54 Farm Profit/Loss Calculator country pages for AfroTools.com
 * Run: node scripts/generate-farm-profit-pages.js
 */

'use strict';
const fs = require('fs');
const path = require('path');

const BASE = path.resolve(__dirname, '..');
const OUT_DIR = path.join(BASE, 'agriculture/farm-profit');

// 54 countries from country-index (slug, code, name, flag, region)
const COUNTRIES = [
  {code:'NG',name:'Nigeria',slug:'nigeria',flag:'🇳🇬',region:'West Africa',crops:['Cassava','Maize','Rice','Yam','Sorghum']},
  {code:'GH',name:'Ghana',slug:'ghana',flag:'🇬🇭',region:'West Africa',crops:['Cocoa','Cassava','Maize','Rice','Yam']},
  {code:'CI',name:"Cote d'Ivoire",slug:'cote-d-ivoire',flag:'🇨🇮',region:'West Africa',crops:['Cocoa','Cashew','Cassava','Rice','Oil Palm']},
  {code:'SN',name:'Senegal',slug:'senegal',flag:'🇸🇳',region:'West Africa',crops:['Groundnut','Millet','Rice','Maize','Cowpea']},
  {code:'ML',name:'Mali',slug:'mali',flag:'🇲🇱',region:'West Africa',crops:['Cotton','Millet','Sorghum','Rice','Maize']},
  {code:'BF',name:'Burkina Faso',slug:'burkina-faso',flag:'🇧🇫',region:'West Africa',crops:['Cotton','Sorghum','Millet','Maize','Cowpea']},
  {code:'NE',name:'Niger',slug:'niger',flag:'🇳🇪',region:'West Africa',crops:['Millet','Cowpea','Sorghum','Groundnut','Onion']},
  {code:'GN',name:'Guinea',slug:'guinea',flag:'🇬🇳',region:'West Africa',crops:['Rice','Cassava','Maize','Fonio','Groundnut']},
  {code:'BJ',name:'Benin',slug:'benin',flag:'🇧🇯',region:'West Africa',crops:['Cotton','Maize','Cassava','Yam','Sorghum']},
  {code:'TG',name:'Togo',slug:'togo',flag:'🇹🇬',region:'West Africa',crops:['Maize','Cassava','Yam','Cotton','Sorghum']},
  {code:'SL',name:'Sierra Leone',slug:'sierra-leone',flag:'🇸🇱',region:'West Africa',crops:['Rice','Cassava','Oil Palm','Cocoa','Groundnut']},
  {code:'LR',name:'Liberia',slug:'liberia',flag:'🇱🇷',region:'West Africa',crops:['Rubber','Rice','Cassava','Oil Palm','Cocoa']},
  {code:'MR',name:'Mauritania',slug:'mauritania',flag:'🇲🇷',region:'West Africa',crops:['Millet','Sorghum','Rice','Cowpea','Dates']},
  {code:'GM',name:'Gambia',slug:'gambia',flag:'🇬🇲',region:'West Africa',crops:['Groundnut','Millet','Rice','Sorghum','Maize']},
  {code:'GW',name:'Guinea-Bissau',slug:'guinea-bissau',flag:'🇬🇼',region:'West Africa',crops:['Cashew','Rice','Groundnut','Millet','Sorghum']},
  {code:'CV',name:'Cabo Verde',slug:'cabo-verde',flag:'🇨🇻',region:'West Africa',crops:['Maize','Common Bean','Banana','Sweet Potato','Cassava']},
  {code:'KE',name:'Kenya',slug:'kenya',flag:'🇰🇪',region:'East Africa',crops:['Tea','Maize','Common Bean','Coffee','Avocado']},
  {code:'ET',name:'Ethiopia',slug:'ethiopia',flag:'🇪🇹',region:'East Africa',crops:['Teff','Coffee','Maize','Wheat','Sorghum']},
  {code:'TZ',name:'Tanzania',slug:'tanzania',flag:'🇹🇿',region:'East Africa',crops:['Maize','Cassava','Rice','Cashew','Coffee']},
  {code:'UG',name:'Uganda',slug:'uganda',flag:'🇺🇬',region:'East Africa',crops:['Coffee','Banana','Maize','Cassava','Sweet Potato']},
  {code:'RW',name:'Rwanda',slug:'rwanda',flag:'🇷🇼',region:'East Africa',crops:['Common Bean','Banana','Sweet Potato','Cassava','Maize']},
  {code:'BI',name:'Burundi',slug:'burundi',flag:'🇧🇮',region:'East Africa',crops:['Common Bean','Banana','Cassava','Sweet Potato','Coffee']},
  {code:'SO',name:'Somalia',slug:'somalia',flag:'🇸🇴',region:'East Africa',crops:['Sorghum','Maize','Sesame','Cowpea','Banana']},
  {code:'DJ',name:'Djibouti',slug:'djibouti',flag:'🇩🇯',region:'East Africa',crops:['Tomato','Onion','Dates']},
  {code:'ER',name:'Eritrea',slug:'eritrea',flag:'🇪🇷',region:'East Africa',crops:['Sorghum','Millet','Barley','Teff','Wheat']},
  {code:'SS',name:'South Sudan',slug:'south-sudan',flag:'🇸🇸',region:'East Africa',crops:['Sorghum','Maize','Groundnut','Sesame','Millet']},
  {code:'CD',name:'DR Congo',slug:'dr-congo',flag:'🇨🇩',region:'Central Africa',crops:['Cassava','Maize','Plantain','Rice','Groundnut']},
  {code:'CM',name:'Cameroon',slug:'cameroon',flag:'🇨🇲',region:'Central Africa',crops:['Cocoa','Coffee','Cassava','Maize','Plantain']},
  {code:'CG',name:'Congo (Brazzaville)',slug:'congo-brazzaville',flag:'🇨🇬',region:'Central Africa',crops:['Cassava','Sugar Cane','Oil Palm','Plantain','Maize']},
  {code:'GA',name:'Gabon',slug:'gabon',flag:'🇬🇦',region:'Central Africa',crops:['Cassava','Plantain','Oil Palm','Cocoa','Maize']},
  {code:'GQ',name:'Equatorial Guinea',slug:'equatorial-guinea',flag:'🇬🇶',region:'Central Africa',crops:['Cocoa','Cassava','Sweet Potato','Oil Palm','Plantain']},
  {code:'CF',name:'Central African Republic',slug:'central-african-republic',flag:'🇨🇫',region:'Central Africa',crops:['Cassava','Groundnut','Maize','Millet','Sorghum']},
  {code:'TD',name:'Chad',slug:'chad',flag:'🇹🇩',region:'Central Africa',crops:['Sorghum','Millet','Groundnut','Cotton','Rice']},
  {code:'ST',name:'Sao Tome and Principe',slug:'sao-tome-and-principe',flag:'🇸🇹',region:'Central Africa',crops:['Cocoa','Coconut','Coffee','Oil Palm','Banana']},
  {code:'ZA',name:'South Africa',slug:'south-africa',flag:'🇿🇦',region:'Southern Africa',crops:['Maize','Sugar Cane','Wheat','Citrus','Soybean']},
  {code:'MZ',name:'Mozambique',slug:'mozambique',flag:'🇲🇿',region:'Southern Africa',crops:['Cassava','Maize','Rice','Cashew','Coconut']},
  {code:'ZM',name:'Zambia',slug:'zambia',flag:'🇿🇲',region:'Southern Africa',crops:['Maize','Cassava','Soybean','Groundnut','Cotton']},
  {code:'ZW',name:'Zimbabwe',slug:'zimbabwe',flag:'🇿🇼',region:'Southern Africa',crops:['Maize','Tobacco','Cotton','Soybean','Wheat']},
  {code:'MW',name:'Malawi',slug:'malawi',flag:'🇲🇼',region:'Southern Africa',crops:['Maize','Tobacco','Tea','Sugar Cane','Cassava']},
  {code:'AO',name:'Angola',slug:'angola',flag:'🇦🇴',region:'Southern Africa',crops:['Cassava','Maize','Banana','Sweet Potato','Millet']},
  {code:'NA',name:'Namibia',slug:'namibia',flag:'🇳🇦',region:'Southern Africa',crops:['Millet','Sorghum','Maize','Wheat','Groundnut']},
  {code:'BW',name:'Botswana',slug:'botswana',flag:'🇧🇼',region:'Southern Africa',crops:['Sorghum','Maize','Millet','Cowpea','Groundnut']},
  {code:'LS',name:'Lesotho',slug:'lesotho',flag:'🇱🇸',region:'Southern Africa',crops:['Maize','Sorghum','Wheat','Common Bean']},
  {code:'SZ',name:'Eswatini',slug:'eswatini',flag:'🇸🇿',region:'Southern Africa',crops:['Sugar Cane','Maize','Cotton','Citrus','Pineapple']},
  {code:'EG',name:'Egypt',slug:'egypt',flag:'🇪🇬',region:'North Africa',crops:['Wheat','Maize','Rice','Sugar Cane','Cotton']},
  {code:'MA',name:'Morocco',slug:'morocco',flag:'🇲🇦',region:'North Africa',crops:['Wheat','Barley','Citrus','Olive','Tomato']},
  {code:'DZ',name:'Algeria',slug:'algeria',flag:'🇩🇿',region:'North Africa',crops:['Wheat','Barley','Potato','Tomato','Citrus']},
  {code:'TN',name:'Tunisia',slug:'tunisia',flag:'🇹🇳',region:'North Africa',crops:['Olive','Wheat','Barley','Citrus','Dates']},
  {code:'LY',name:'Libya',slug:'libya',flag:'🇱🇾',region:'North Africa',crops:['Wheat','Barley','Olive','Dates','Tomato']},
  {code:'SD',name:'Sudan',slug:'sudan',flag:'🇸🇩',region:'North Africa',crops:['Sorghum','Millet','Sesame','Groundnut','Cotton']},
  {code:'MG',name:'Madagascar',slug:'madagascar',flag:'🇲🇬',region:'Island Nations',crops:['Rice','Cassava','Vanilla','Clove','Coffee']},
  {code:'MU',name:'Mauritius',slug:'mauritius',flag:'🇲🇺',region:'Island Nations',crops:['Sugar Cane','Tea','Banana','Pineapple','Potato']},
  {code:'SC',name:'Seychelles',slug:'seychelles',flag:'🇸🇨',region:'Island Nations',crops:['Coconut','Banana','Sweet Potato','Cassava']},
  {code:'KM',name:'Comoros',slug:'comoros',flag:'🇰🇲',region:'Island Nations',crops:['Vanilla','Clove','Coconut','Banana','Cassava']}
];

function generatePage(country) {
  const cropsText = country.crops.slice(0, 3).join(', ');
  const countryCodeLower = country.code.toLowerCase();

  return `<!DOCTYPE html>
<html data-chat-bundle="/assets/js/bundles/chat.bd27dfaf.min.js" lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Farm Profit/Loss Calculator for ${country.name} &mdash; AfroTools</title>
<meta name="description" content="Calculate farming profitability in ${country.name}. Full cost analysis for ${cropsText} including seeds, fertilizer, labor, transport. See your profit per hectare and ROI.">
<link rel="canonical" href="https://afrotools.com/agriculture/farm-profit/${country.slug}">

<meta property="og:title" content="${country.name} Farm Profit/Loss Calculator &mdash; AfroTools">
<meta property="og:description" content="Calculate farming profitability in ${country.name}. Full cost analysis including seeds, fertilizer, labor, transport, post-harvest losses.">
<meta property="og:url" content="https://afrotools.com/agriculture/farm-profit/${country.slug}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://afrotools.com/assets/img/og-default.png">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="AfroTools">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${country.name} Farm Profit/Loss Calculator &mdash; AfroTools">
<meta name="twitter:description" content="Calculate farming profitability in ${country.name}. Full cost analysis for ${cropsText}.">
<meta name="twitter:image" content="https://afrotools.com/assets/img/og-default.png">

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "${country.name} Farm Profit/Loss Calculator",
  "url": "https://afrotools.com/agriculture/farm-profit/${country.slug}",
  "applicationCategory": "UtilitiesApplication",
  "operatingSystem": "All",
  "description": "Calculate farming profitability in ${country.name}. Full cost analysis for ${cropsText} including seeds, fertilizer, labor, and transport.",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
  "author": { "@type": "Organization", "name": "AfroTools", "url": "https://afrotools.com" }
}
<\/script>

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="/assets/css/tokens.min.css">
<link rel="stylesheet" href="/assets/css/global.min.css">

<script src="/assets/js/components/navbar.min.js?v=43e4d9b2" defer><\/script>
<script src="/assets/js/components/footer.min.js" defer><\/script>

<style>
:root {
  --calc-accent: #0062CC;
  --calc-accent-rgb: 0, 98, 204;
  --calc-accent-dark: #0063D1;
  --calc-accent-light: #E8F2FF;
  --calc-accent-pale: #EBF4FF;
}
*, *::before, *::after { box-sizing: border-box; }
body { font-family: 'DM Sans', sans-serif; background: #F8F9FA; color: #1A1A2E; margin: 0; }

.tool-hero {
  background: #0A1628;
  padding: 36px 0 32px;
  position: relative;
  overflow: hidden;
}
.tool-hero::before {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(ellipse at 20% 50%, rgba(0,98,204,0.12) 0%, transparent 60%);
  pointer-events: none;
}
.tool-hero .container { position: relative; z-index: 1; max-width: 1100px; margin: 0 auto; padding: 0 24px; }
.breadcrumb { font-size: 0.75rem; font-weight: 500; color: rgba(255,255,255,0.4); margin-bottom: 16px; }
.breadcrumb a { color: rgba(255,255,255,0.5); text-decoration: none; }
.breadcrumb a:hover { color: #fff; }
.breadcrumb span { margin: 0 6px; opacity: 0.4; }
.tool-hero h1 { font-size: clamp(1.6rem, 3vw, 2.2rem); font-weight: 800; color: #fff; margin: 0 0 8px; letter-spacing: -0.02em; }
.tool-hero h1 em { color: var(--calc-accent); font-style: normal; }
.tool-hero-sub { font-size: 0.875rem; color: rgba(255,255,255,0.65); max-width: 600px; line-height: 1.6; margin: 0 0 16px; }
.hero-badges { display: flex; flex-wrap: wrap; gap: 8px; }
.badge { padding: 4px 10px; border-radius: 100px; font-size: 0.72rem; font-weight: 700; display: inline-flex; align-items: center; gap: 4px; }
.badge-blue { background: rgba(0,98,204,0.15); color: var(--calc-accent); }
.badge-grey { background: rgba(255,255,255,0.07); color: rgba(255,255,255,0.6); }

.tool-main { max-width: 1100px; margin: -20px auto 48px; padding: 0 24px; position: relative; z-index: 2; }

.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 24px; }
.card-head { padding: 16px 22px; background: #F8FAFD; border-bottom: 1px solid #f1f5f9; border-radius: 10px 10px 0 0; display: flex; align-items: center; justify-content: space-between; }
.card-title { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #3D5A80; margin: 0; display: flex; align-items: center; gap: 6px; }
.card-body { padding: 22px; }
.card-toggle { background: none; border: 1px solid #CBD5E1; border-radius: 6px; padding: 4px 10px; font-size: 0.72rem; font-weight: 600; color: #64748b; cursor: pointer; }
.card-toggle:hover { background: #f1f5f9; }

/* Accordion sections */
.section-body { display: block; }
.section-body.collapsed { display: none; }

.field { margin-bottom: 16px; }
.field.full { grid-column: 1 / -1; }
.f-label-text { display: block; font-size: 0.75rem; font-weight: 700; color: #2D3A5A; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
.f-label-hint { font-size: 0.7rem; font-weight: 400; color: #64748b; margin-left: 6px; text-transform: none; }
.f-input, .f-select { font-family: 'DM Sans', sans-serif; font-size: 0.9rem; padding: 11px 13px; border: 1.5px solid #CBD5E1; border-radius: 6px; background: #F4F7FA; color: #0f172a; outline: none; width: 100%; }
.f-input:focus, .f-select:focus { border-color: var(--calc-accent); background: #fff; box-shadow: 0 0 0 3px rgba(0,98,204,0.1); }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
@media(max-width:820px) { .form-grid { grid-template-columns: 1fr; } }

.cross-link { font-size: 0.75rem; color: var(--calc-accent); text-decoration: none; font-weight: 600; }
.cross-link:hover { text-decoration: underline; }

.range-wrap { display: flex; align-items: center; gap: 10px; }
.range-wrap input[type=range] { flex: 1; accent-color: var(--calc-accent); }
.range-val { font-size: 0.85rem; font-weight: 700; color: var(--calc-accent); min-width: 40px; text-align: right; }

.calc-btn { width: 100%; padding: 14px; font-family: 'DM Sans', sans-serif; font-size: 0.88rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; background: var(--calc-accent); color: #fff; border: none; border-radius: 100px; cursor: pointer; margin-top: 8px; transition: filter 0.15s, transform 0.15s; }
.calc-btn:hover { filter: brightness(0.85); transform: translateY(-1px); }

/* ── Results ── */
.results-wrap { display: none; }
.results-wrap.on { display: block; animation: resultsFade 0.4s ease; }
@keyframes resultsFade { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }

.profit-hero { text-align: center; padding: 28px 16px; border-radius: 10px 10px 0 0; }
.profit-hero.positive { background: linear-gradient(135deg, #0A3E1A 0%, #1a5e30 100%); }
.profit-hero.negative { background: linear-gradient(135deg, #3E0A0A 0%, #5e1a1a 100%); }
.profit-amount { font-size: clamp(2rem, 5vw, 3rem); font-weight: 800; color: #fff; }
.profit-label { font-size: 0.78rem; color: rgba(255,255,255,0.6); margin-top: 6px; }
.profit-sub { font-size: 0.85rem; color: rgba(255,255,255,0.75); margin-top: 6px; }

/* Summary table */
.summary-table { width: 100%; border-collapse: collapse; font-size: 0.85rem; }
.summary-table tr td { padding: 16px 10px; border-bottom: 1px solid #f1f5f9; }
.summary-table .section-head td { font-weight: 700; font-size: 0.85rem; text-transform: uppercase; color: #3D5A80; background: #F8FAFD; padding: 16px 10px; }
.summary-table .total-row td { font-weight: 800; border-top: 2px solid #e2e8f0; padding: 16px 10px; }
.summary-table .indent { padding-left: 22px; color: #64748b; }
.summary-table .amount { text-align: right; font-weight: 600; }
.summary-table .pct { text-align: right; font-size: 0.72rem; color: #94a3b8; }
.positive-val { color: #16a34a; font-weight: 700; }
.negative-val { color: #ef4444; font-weight: 700; }

/* Donut chart */
.donut-wrap { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; margin-top: 16px; }
.donut-svg { flex-shrink: 0; }
.donut-legend { flex: 1; min-width: 200px; }
.legend-item { display: flex; align-items: center; gap: 8px; font-size: 0.78rem; margin-bottom: 5px; }
.legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.legend-label { flex: 1; color: #64748b; }
.legend-pct { font-weight: 700; color: #1A1A2E; }

/* Profit bar */
.profit-bar-wrap { margin: 16px 0; }
.profit-bar-track { height: 32px; background: #f1f5f9; border-radius: 8px; overflow: hidden; display: flex; }
.profit-bar-cost { height: 100%; background: #ef4444; display: flex; align-items: center; justify-content: center; padding: 0 6px; font-size: 0.7rem; font-weight: 700; color: #fff; overflow: hidden; white-space: nowrap; }
.profit-bar-profit { height: 100%; background: #16a34a; display: flex; align-items: center; justify-content: center; padding: 0 6px; font-size: 0.7rem; font-weight: 700; color: #fff; overflow: hidden; white-space: nowrap; }
.profit-bar-loss { height: 100%; background: #f97316; display: flex; align-items: center; justify-content: center; padding: 0 6px; font-size: 0.7rem; font-weight: 700; color: #fff; overflow: hidden; white-space: nowrap; }

/* Key metrics */
.metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 16px 0; }
.metric-card { background: #F8FAFD; border-radius: 8px; padding: 14px; text-align: center; }
.metric-val { font-size: 1.15rem; font-weight: 800; color: var(--calc-accent); }
.metric-label { font-size: 0.7rem; color: #64748b; margin-top: 3px; line-height: 1.3; }

/* Scenarios */
.scenario-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-top: 12px; }
.scenario-card { background: #F8FAFD; border-radius: 8px; padding: 14px; border-left: 3px solid #CBD5E1; }
.scenario-card.positive { border-left-color: #16a34a; }
.scenario-card.negative { border-left-color: #ef4444; }
.scenario-label { font-size: 0.78rem; font-weight: 600; color: #3D5A80; margin-bottom: 6px; }
.scenario-profit { font-size: 1rem; font-weight: 800; }
.scenario-change { font-size: 0.72rem; margin-top: 3px; }

/* Cross-tool links */
.cross-tools { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 10px; margin-top: 12px; }
.cross-tool-card { background: var(--calc-accent-pale); border: 1px solid var(--calc-accent-light); border-radius: 8px; padding: 12px; text-decoration: none; color: var(--color-text, #1A1A2E); display: flex; align-items: center; gap: 10px; transition: box-shadow 0.2s; }
.cross-tool-card:hover { box-shadow: 0 4px 12px rgba(0,98,204,0.12); }
.cross-tool-icon { font-size: 1.4rem; flex-shrink: 0; }
.cross-tool-text { font-size: 0.8rem; }
.cross-tool-name { font-weight: 700; color: var(--calc-accent); }
.cross-tool-desc { color: #64748b; font-size: 0.72rem; margin-top: 2px; }

.sources-footer { font-size: 0.72rem; color: #94a3af; text-align: center; padding: 24px 0; line-height: 1.6; }

@media print {
  .tool-hero, afro-navbar, afro-footer, .calc-btn, .card-toggle { display: none !important; }
  .results-wrap { display: block !important; }
  .section-body.collapsed { display: block !important; }
}
</style>
</head>

<body class="tool-page">
<afro-navbar theme="dark" active="tools"></afro-navbar>

<section class="tool-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a><span>/</span>
      <a href="/agriculture/farm-profit/">Farm Profit Calculator</a><span>/</span>
      <span aria-current="page">${country.name}</span>
    </nav>
    <h1><span aria-hidden="true">${country.flag}</span> ${country.name} <em>Farm Profit/Loss Calculator</em></h1>
    <p class="tool-hero-sub">Complete farm profitability analysis for ${country.name}. Calculate revenue, all input costs, net profit, ROI, and break-even yield for ${cropsText} and more.</p>
    <div class="hero-badges" id="statsBar"></div>
  </div>
</section>

<main class="tool-main">

<!-- ─── SECTION 1: Crop & Farm (always visible) ─── -->
<div class="card">
  <div class="card-head">
    <span class="card-title">&#127807; Section 1: Crop &amp; Farm</span>
  </div>
  <div class="card-body section-body" id="sec1Body">
    <div class="form-grid">
      <div class="field">
        <label class="f-label-text" for="selCrop">Crop</label>
        <select class="f-select" id="selCrop"></select>
      </div>
      <div class="field">
        <label class="f-label-text" for="selRegion">Region / Zone</label>
        <select class="f-select" id="selRegion" aria-describedby="regionBudgetNote"></select>
        <small id="regionBudgetNote">Region identifies this budget. Enter your own yield, prices and costs for the selected area.</small>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpFarm">Farm Size (hectares)</label>
        <input class="f-input" id="inpFarm" type="number" min="0.1" step="0.1" value="1" aria-describedby="profitAreaError">
        <p id="profitAreaError" role="alert" style="color:var(--color-text);background:var(--color-surface);font-size:0.85rem;"></p>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpYield">Expected Yield <span class="f-label-hint">(tonnes/ha)</span></label>
        <input class="f-input" id="inpYield" type="number" required min="0" step="any" aria-describedby="profitAreaError" value="1">
        <a class="cross-link" id="yieldLink" href="/agriculture/crop-yield/${country.slug}" target="_blank">&#128202; Estimate yield first &rarr;</a>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpPrice">Market Price <span class="f-label-hint">(per tonne)</span></label>
        <input class="f-input" id="inpPrice" type="number" required min="0" step="any" aria-describedby="profitAreaError" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="selSelling">Selling Method</label>
        <select class="f-select" id="selSelling">
          <option value="local">Local market (raw)</option>
          <option value="export">Export (raw)</option>
          <option value="process">Process then sell</option>
        </select>
      </div>
      <div class="field full" id="exportPriceField" style="display:none;">
        <label class="f-label-text" for="inpExportPrice">Export Price <span class="f-label-hint">(per tonne)</span></label>
        <input class="f-input" id="inpExportPrice" type="number" required min="0" step="any" aria-describedby="profitAreaError" value="0">
      </div>
    </div>
  </div>
</div>

<!-- ─── SECTION 2: Input Costs (collapsible) ─── -->
<div class="card">
  <div class="card-head">
    <span class="card-title">&#127807; Section 2: Input Costs</span>
    <button class="card-toggle" onclick="toggleSection('sec2Body', this)">Collapse</button>
  </div>
  <div class="card-body section-body" id="sec2Body">
    <div class="form-grid">
      <div class="field">
        <label class="f-label-text" for="inpSeedCost">Seed Cost <span class="f-label-hint">(total)</span></label>
        <input class="f-input" id="inpSeedCost" type="number" min="0" step="1" value="0">
        <a class="cross-link" href="/agriculture/seed-rate/${country.slug}" target="_blank">&#127793; Calculate exact seed cost &rarr;</a>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpFertilizerCost">Fertilizer Cost <span class="f-label-hint">(total)</span></label>
        <input class="f-input" id="inpFertilizerCost" type="number" min="0" step="1" value="0">
        <a class="cross-link" href="/agriculture/fertilizer/${country.slug}" target="_blank">&#127807; Calculate exact fertilizer cost &rarr;</a>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpHerbicide">Herbicide Cost <span class="f-label-hint">(per ha)</span></label>
        <input class="f-input" id="inpHerbicide" type="number" min="0" step="1" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpPesticide">Pesticide Cost <span class="f-label-hint">(per ha)</span></label>
        <input class="f-input" id="inpPesticide" type="number" min="0" step="1" value="0">
      </div>
    </div>
  </div>
</div>

<!-- ─── SECTION 3: Labor (collapsible) ─── -->
<div class="card">
  <div class="card-head">
    <span class="card-title">&#128104;&#8205;&#127806; Section 3: Labor</span>
    <button class="card-toggle" onclick="toggleSection('sec3Body', this)">Collapse</button>
  </div>
  <div class="card-body section-body" id="sec3Body">
    <div class="form-grid">
      <div class="field">
        <label class="f-label-text" for="inpManDays">Man-days per Hectare</label>
        <input class="f-input" id="inpManDays" type="number" min="1" step="1" value="100">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpDailyWage">Daily Wage Rate <span class="f-label-hint">(local currency)</span></label>
        <input class="f-input" id="inpDailyWage" type="number" min="1" step="1" value="0">
      </div>
      <div class="field full">
        <label class="f-label-text" for="rangeFamily">Family Labor: <span id="familyPctDisplay">0%</span>
          <span class="f-label-hint">(family valued at 50% of hired rate)</span>
        </label>
        <div class="range-wrap">
          <span style="font-size:0.75rem;color:#64748b;">0%</span>
          <input type="range" id="rangeFamily" min="0" max="100" step="5" value="0" oninput="document.getElementById('familyPctDisplay').textContent=this.value+'%'">
          <span style="font-size:0.75rem;color:#64748b;">100%</span>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- ─── SECTION 4: Land & Mechanization (collapsible) ─── -->
<div class="card">
  <div class="card-head">
    <span class="card-title">&#127968; Section 4: Land &amp; Mechanization</span>
    <button class="card-toggle" onclick="toggleSection('sec4Body', this)">Collapse</button>
  </div>
  <div class="card-body section-body" id="sec4Body">
    <div class="form-grid">
      <div class="field">
        <label class="f-label-text" for="selLandType">Land Type</label>
        <select class="f-select" id="selLandType" onchange="updateLandFields()">
          <option value="communal">Communal / family land (free)</option>
          <option value="rented">Rented land</option>
          <option value="owned">Owned land (opportunity cost)</option>
        </select>
      </div>
      <div class="field" id="landRentField" style="display:none;">
        <label class="f-label-text" for="inpLandRent">Rent per Hectare per Season</label>
        <input class="f-input" id="inpLandRent" type="number" min="0" step="1" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="selMechType">Mechanization</label>
        <select class="f-select" id="selMechType" onchange="updateMechFields()">
          <option value="none">Manual (no machinery)</option>
          <option value="animal">Animal traction (ox/donkey)</option>
          <option value="tractor">Tractor hire</option>
          <option value="own">Own tractor / equipment</option>
        </select>
      </div>
      <div class="field" id="tractorCostField" style="display:none;">
        <label class="f-label-text" for="inpTractorCost">Tractor Cost per Hectare</label>
        <input class="f-input" id="inpTractorCost" type="number" min="0" step="1" value="0">
      </div>
    </div>
  </div>
</div>

<!-- ─── SECTION 5: Transport & Marketing (collapsible) ─── -->
<div class="card">
  <div class="card-head">
    <span class="card-title">&#128667; Section 5: Transport &amp; Marketing</span>
    <button class="card-toggle" onclick="toggleSection('sec5Body', this)">Collapse</button>
  </div>
  <div class="card-body section-body" id="sec5Body">
    <div class="form-grid">
      <div class="field">
        <label class="f-label-text" for="inpDistance">Distance to Market <span class="f-label-hint">(km)</span></label>
        <input class="f-input" id="inpDistance" type="number" min="0" step="1" value="20">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpTransportRate">Transport Cost <span class="f-label-hint">(per tonne/km)</span></label>
        <input class="f-input" id="inpTransportRate" type="number" min="0" step="0.01" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpMarketFees">Market Fees <span class="f-label-hint">(%)</span></label>
        <input class="f-input" id="inpMarketFees" type="number" min="0" max="50" step="0.5" value="3">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpMiddleman">Middleman Commission <span class="f-label-hint">(% — 0 if direct sale)</span></label>
        <input class="f-input" id="inpMiddleman" type="number" min="0" max="50" step="0.5" value="0">
      </div>
    </div>
  </div>
</div>

<!-- ─── SECTION 6: Other Costs (collapsible) ─── -->
<div class="card">
  <div class="card-head">
    <span class="card-title">&#128203; Section 6: Other Costs</span>
    <button class="card-toggle" onclick="toggleSection('sec6Body', this)">Collapse</button>
  </div>
  <div class="card-body section-body" id="sec6Body">
    <div class="form-grid">
      <div class="field">
        <label class="f-label-text" for="inpPhLoss">Post-harvest Loss <span class="f-label-hint">(%)</span></label>
        <input class="f-input" id="inpPhLoss" type="number" min="0" max="80" step="1" value="0">
        <a class="cross-link" href="https://aphlis.net" target="_blank" rel="noopener noreferrer">&#128202; APHLIS database &rarr;</a>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpIrrigationCost">Irrigation Cost <span class="f-label-hint">(total seasonal)</span></label>
        <input class="f-input" id="inpIrrigationCost" type="number" min="0" step="1" value="0">
        <a class="cross-link" href="/agriculture/irrigation/${country.slug}" target="_blank">&#128167; Calculate irrigation cost &rarr;</a>
      </div>
      <div class="field">
        <label class="f-label-text" for="inpStorageMonths">Storage Duration <span class="f-label-hint">(months)</span></label>
        <input class="f-input" id="inpStorageMonths" type="number" min="0" max="12" step="1" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpStorageCost">Storage Cost <span class="f-label-hint">(per tonne/month)</span></label>
        <input class="f-input" id="inpStorageCost" type="number" min="0" step="1" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpLoanAmount">Loan Amount <span class="f-label-hint">(0 = no loan)</span></label>
        <input class="f-input" id="inpLoanAmount" type="number" min="0" step="1" value="0">
      </div>
      <div class="field">
        <label class="f-label-text" for="inpLoanRate">Loan Interest Rate <span class="f-label-hint">(%)</span></label>
        <input class="f-input" id="inpLoanRate" type="number" min="0" max="60" step="0.5" value="0">
      </div>
    </div>
  </div>
</div>

<!-- Calculate Button -->
<div class="card">
  <div class="card-body">
    <button class="calc-btn" onclick="calculate()">&#128202; Calculate Farm Profit / Loss</button>
  </div>
</div>

<!-- ─── RESULTS ─── -->
<div class="results-wrap" id="resultsPanel">

  <!-- Profit Hero -->
  <div class="card" style="overflow:hidden;">
    <div class="profit-hero" id="profitHero">
      <div class="profit-amount" id="rNetProfit">--</div>
      <div class="profit-label" id="rProfitLabel">NET PROFIT / LOSS</div>
      <div class="profit-sub" id="rProfitSub"></div>
    </div>
    <div class="card-body">
      <!-- Summary Table -->
      <div class="card-title" style="margin-bottom:12px;">&#128200; Profit &amp; Loss Summary</div>
      <table class="summary-table" id="summaryTable">
        <tbody></tbody>
      </table>
    </div>
  </div>

  <!-- Visual: Revenue vs Cost Bar -->
  <div class="card">
    <div class="card-head"><span class="card-title">&#128202; Revenue vs Total Cost</span></div>
    <div class="card-body">
      <div class="profit-bar-wrap">
        <div class="profit-bar-track" id="profitBar"></div>
      </div>
      <div style="display:flex;gap:16px;margin-top:8px;font-size:0.75rem;color:#64748b;">
        <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#ef4444;margin-right:4px;"></span>Costs</span>
        <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#16a34a;margin-right:4px;"></span>Profit</span>
        <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#f97316;margin-right:4px;"></span>Loss</span>
      </div>
      <div id="barStats" style="margin-top:6px;font-size:0.78rem;font-weight:600;color:#374151;"></div>
    </div>
  </div>

  <!-- Key Metrics -->
  <div class="card">
    <div class="card-head"><span class="card-title">&#128269; Key Metrics</span></div>
    <div class="card-body">
      <div class="metrics-grid" id="metricsGrid"></div>
    </div>
  </div>

  <!-- What-if Scenarios -->
  <div class="card">
    <div class="card-head"><span class="card-title">&#127914; What-If Scenarios</span></div>
    <div class="card-body">
      <p style="font-size:0.8rem;color:#64748b;margin:0 0 8px;">How does your profit change under these conditions?</p>
      <div class="scenario-grid" id="scenarioGrid"></div>
    </div>
  </div>

  <!-- Cross-tool Links -->
  <div class="card">
    <div class="card-head"><span class="card-title">&#128279; Optimize Your Farm Economics</span></div>
    <div class="card-body">
      <div class="cross-tools">
        <a class="cross-tool-card" href="/agriculture/crop-yield/${country.slug}">
          <span class="cross-tool-icon">&#127807;</span>
          <div class="cross-tool-text"><div class="cross-tool-name">Crop Yield Estimator</div><div class="cross-tool-desc">Increase yield with better practices</div></div>
        </a>
        <a class="cross-tool-card" href="/agriculture/fertilizer/${country.slug}">
          <span class="cross-tool-icon">&#127807;</span>
          <div class="cross-tool-text"><div class="cross-tool-name">Fertilizer Calculator</div><div class="cross-tool-desc">Reduce input costs, optimize NPK</div></div>
        </a>
        <a class="cross-tool-card" href="/agriculture/irrigation/${country.slug}">
          <span class="cross-tool-icon">&#128167;</span>
          <div class="cross-tool-text"><div class="cross-tool-name">Irrigation Calculator</div><div class="cross-tool-desc">Plan water use, cut pumping costs</div></div>
        </a>
        <a class="cross-tool-card" href="/agriculture/seed-rate/${country.slug}">
          <span class="cross-tool-icon">&#127793;</span>
          <div class="cross-tool-text"><div class="cross-tool-name">Seed Rate Calculator</div><div class="cross-tool-desc">Optimize seed quantity and cost</div></div>
        </a>
      </div>
    </div>
  </div>

  <!-- Print button -->
  <div style="text-align:center;margin-bottom:8px;">
    <button onclick="window.print()" style="background:none;border:1px solid #CBD5E1;border-radius:100px;padding:8px 20px;font-size:0.78rem;font-weight:600;color:#64748b;cursor:pointer;font-family:'DM Sans',sans-serif;" aria-label="Print results">&#128438; Print Results</button>
  </div>

</div><!-- end results-wrap -->

<!-- Info card -->
<div class="card">
  <div class="card-head"><span class="card-title">&#127890; Understanding Farm Economics in ${country.name}</span></div>
  <div class="card-body">
    <p style="font-size:0.85rem;color:#64748b;line-height:1.6;" id="countryInfo"></p>
    <details style="margin-top:16px;">
      <summary style="font-weight:600;font-size:0.85rem;cursor:pointer;list-style:none;">&#43; What is ROI in farming?</summary>
      <p style="font-size:0.82rem;color:#64748b;line-height:1.6;margin-top:8px;">Return on Investment (ROI) = (Net Profit &divide; Total Cost) &times; 100. A 30% ROI means for every 100 you invest, you earn back 130. African smallholder farming typically yields 15&ndash;50% ROI for well-managed crops in good seasons.</p>
    </details>
    <details style="margin-top:8px;">
      <summary style="font-weight:600;font-size:0.85rem;cursor:pointer;list-style:none;">&#43; Why does post-harvest loss matter so much?</summary>
      <p style="font-size:0.82rem;color:#64748b;line-height:1.6;margin-top:8px;">Post-harvest losses are Africa's silent profitability killer. Losing 25% of your cassava harvest to rotting eliminates much of your profit. Hermetic storage bags (PICS, ZeroFly) can reduce cereal losses from 20% to under 2%. The calculator shows exactly how much each percentage point of loss costs you.</p>
    </details>
    <details style="margin-top:8px;">
      <summary style="font-weight:600;font-size:0.85rem;cursor:pointer;list-style:none;">&#43; Why process before selling?</summary>
      <p style="font-size:0.82rem;color:#64748b;line-height:1.6;margin-top:8px;">Processing adds value: cassava root &rarr; garri (2.5&ndash;3&times; revenue), paddy &rarr; milled rice (1.8&ndash;2&times;), oil palm fruit &rarr; palm oil (3&ndash;4&times;). The trade-off is processing cost and time. Use the &ldquo;Process then sell&rdquo; option to compare.</p>
    </details>
  </div>
</div>

<div class="sources-footer">
  Data Sources: FAOSTAT, ILO, World Food Programme, APHLIS (aphlis.net), national agricultural ministries.<br>
  Estimates are indicative &mdash; actual results vary by season, management, and market conditions. Last updated: 2026.
</div>
</main>

<afro-footer></afro-footer>

<!-- ─── DATA & ENGINE ─── -->
<script src="/data/agriculture/crop-database.js"></script>
<script src="/data/agriculture/${countryCodeLower}-agri-data.js"></script>
<script src="/data/agriculture/farm-costs.js"></script>
<script src="/engines/farm-profit-engine.js"></script>

<script>
(function () {
  'use strict';

  var CD = window.AfroTools.countryData;
  var FC_ALL = window.AfroTools.farmCosts;
  var FC = FC_ALL ? FC_ALL['${country.code}'] : null;
  var ENG = window.AfroTools.FarmProfitEngine;

  function $(id) { return document.getElementById(id); }

  var sym = CD ? CD.currencySymbol : '';

  function fmtN(n, dec) {
    if (typeof n !== 'number' || isNaN(n)) return '0';
    return n.toLocaleString('en-US', { maximumFractionDigits: dec !== undefined ? dec : 0 });
  }
  function fmtC(n) { return sym + fmtN(n); }
  function fmtPct(n) { return (Math.round(n * 10) / 10) + '%'; }

  // Accordion toggle
  window.toggleSection = function (id, btn) {
    var body = $(id);
    var collapsed = body.classList.toggle('collapsed');
    btn.textContent = collapsed ? 'Expand' : 'Collapse';
  };

  // Land type toggle
  window.updateLandFields = function () {
    var t = $('selLandType').value;
    $('landRentField').style.display = (t === 'rented' || t === 'owned') ? 'block' : 'none';
    if (FC && FC.landCost && (t === 'rented' || t === 'owned')) {
      $('inpLandRent').value = FC.landCost.rental_perHa_perSeason || 0;
    }
  };

  // Mech type toggle
  window.updateMechFields = function () {
    var t = $('selMechType').value;
    $('tractorCostField').style.display = (t === 'tractor' || t === 'animal') ? 'block' : 'none';
    if (FC && FC.mechanization && t === 'tractor') {
      $('inpTractorCost').value = FC.mechanization.tractorPloughing_perHa || 0;
    }
  };

  // Selling method toggle
  $('selSelling').addEventListener('change', function () {
    $('exportPriceField').style.display = this.value === 'export' ? 'block' : 'none';
  });

  // Init from country data
  if (CD && FC) {
    // Populate crops
    var sel = $('selCrop');
    CD.crops.forEach(function (c) {
      var o = document.createElement('option');
      o.value = c.id;
      o.textContent = c.name + (c.localNames && c.localNames.length ? ' (' + c.localNames[0] + ')' : '');
      sel.appendChild(o);
    });

    // Populate regions
    var regSel = $('selRegion');
    CD.regions.forEach(function (r) {
      var o = document.createElement('option'); o.value = r.id; o.textContent = r.name; regSel.appendChild(o);
    });

    // Pre-fill from first crop
    var firstCrop = CD.crops[0];
    if (firstCrop) {
      $('inpYield').value = firstCrop.baseYieldPerHa || 1;
      $('inpPrice').value = firstCrop.localMarketPrice || 0;
    }
    $('inpFarm').value = CD.agriStats ? (CD.agriStats.avgFarmSizeHa || 1) : 1;

    // Pre-fill from farm costs
    $('inpManDays').value = FC.labor ? FC.labor.manDaysPerHa_simplified || 100 : 100;
    $('inpDailyWage').value = FC.labor ? FC.labor.dailyWageRate || 0 : 0;
    $('inpHerbicide').value = FC.agrochemicals ? FC.agrochemicals.herbicide_perHa || 0 : 0;
    $('inpPesticide').value = FC.agrochemicals ? FC.agrochemicals.pesticide_perHa || 0 : 0;
    $('inpTransportRate').value = FC.transport ? FC.transport.farmToMarket_perTonne_perKm || 0 : 0;
    $('inpMarketFees').value = FC.transport ? FC.transport.marketFees_percentOfSale || 3 : 3;
    $('inpLoanRate').value = FC.finance ? (FC.finance.govSchemeRate_percent || FC.finance.averageInterestRate_percent || 0) : 0;
    $('inpStorageCost').value = FC.storage && FC.storage.perTonne_perMonth ? FC.storage.perTonne_perMonth : 0;

    // Default PH loss for cereals
    var firstCat = firstCrop ? firstCrop.category : 'cereals';
    var phMap = { cereals: 'cereals', roots_tubers: 'roots_tubers', fruits_vegetables: 'fruits_vegetables', legumes: 'pulses', cash_crops: 'cereals' };
    var phKey = phMap[firstCat] || 'cereals';
    $('inpPhLoss').value = FC.storage && FC.storage.postHarvestLossRate ? FC.storage.postHarvestLossRate[phKey] || 0 : 0;

    // Update when crop changes
    $('selCrop').addEventListener('change', function () {
      var crop = CD.crops.find(function (c) { return c.id === this.value; }, this);
      if (crop) {
        $('inpYield').value = crop.baseYieldPerHa || 1;
        $('inpPrice').value = crop.localMarketPrice || 0;
        // Update PH loss
        var cat = crop.category;
        var k = phMap[cat] || 'cereals';
        if (FC.storage && FC.storage.postHarvestLossRate) {
          $('inpPhLoss').value = FC.storage.postHarvestLossRate[k] || 0;
        }
      }
    });

    // Stats bar
    var sBar = $('statsBar');
    if (CD.agriStats) {
      var s = CD.agriStats;
      ['Agriculture: ' + s.gdpSharePercent + '% of GDP',
       s.laborForcePercent + '% workforce',
       fmtN(s.arableLandHectares / 1e6, 1) + 'M ha arable'
      ].forEach(function (t) {
        var sp = document.createElement('span');
        sp.className = 'badge badge-grey';
        sp.textContent = t;
        sBar.appendChild(sp);
      });
    }

    // Country info
    var ci = $('countryInfo');
    if (CD.agriStats && ci) {
      var s = CD.agriStats;
      ci.textContent = 'Agriculture contributes ' + s.gdpSharePercent + '% to ' + CD.name + "'s GDP and employs " + s.laborForcePercent + '% of the workforce. The country has ' + fmtN(s.arableLandHectares / 1e6, 1) + ' million hectares of arable land. Main food crops include ' + (s.mainFoodCrops || []).slice(0, 4).join(', ') + '. Typical daily farm labor wage: ' + sym + fmtN(FC.labor ? FC.labor.dailyWageRate : 0) + '. Average farm size: ' + (s.avgFarmSizeHa || 1) + ' ha.';
    }
  }

  function invalidateFarmResult() {
    $('resultsPanel').classList.remove('on');
    $('profitAreaError').textContent = '';
    document.querySelectorAll('.section-body [aria-invalid]').forEach(function (field) { field.removeAttribute('aria-invalid'); });
  }
  ['input', 'change'].forEach(function (event) {
    document.querySelectorAll('.section-body input, .section-body select').forEach(function (field) {
      field.addEventListener(event, invalidateFarmResult);
    });
  });

  // ═══ CALCULATE ═══
  window.calculate = function () {
    invalidateFarmResult();
    var farmSize = Number($('inpFarm').value);
    if (!Number.isFinite(farmSize) || farmSize < 0.1) {
      $('profitAreaError').textContent = 'Enter a farm size of at least 0.1 hectare.';
      $('inpFarm').setAttribute('aria-invalid', 'true');
      $('inpFarm').focus();
      return;
    }
    if (!ENG || !CD || !FC) { alert('Data not loaded. Please refresh.'); return; }

    var revenueFields = [$('inpYield'), $('inpPrice')];
    if ($('selSelling').value === 'export') revenueFields.push($('inpExportPrice'));
    var invalid = revenueFields.find(function (field) {
      return field.value.trim() === '' || !Number.isFinite(field.valueAsNumber) || field.valueAsNumber < 0;
    });
    if (invalid) {
      $('profitAreaError').textContent = 'Enter a yield and selling price of zero or more. Zero represents no harvest or no sales income.';
      invalid.setAttribute('aria-invalid', 'true');
      invalid.focus();
      return;
    }
    var inputs = {
      cropId: $('selCrop').value,
      regionId: $('selRegion').value,
      farmSizeHa: farmSize,
      yieldPerHa: $('inpYield').valueAsNumber,
      marketPricePerTonne: $('inpPrice').valueAsNumber,
      sellingMethod: $('selSelling').value,
      exportPricePerTonne: parseFloat($('inpExportPrice').value) || 0,
      seedCost: parseFloat($('inpSeedCost').value) || 0,
      fertilizerCost: parseFloat($('inpFertilizerCost').value) || 0,
      herbicideCostPerHa: parseFloat($('inpHerbicide').value) || 0,
      pesticideCostPerHa: parseFloat($('inpPesticide').value) || 0,
      fungicideCostPerHa: 0,
      laborMode: 'simplified',
      laborManDaysPerHa: parseFloat($('inpManDays').value) || 100,
      laborDailyWage: parseFloat($('inpDailyWage').value) || 0,
      familyLaborPct: parseFloat($('rangeFamily').value) || 0,
      landType: $('selLandType').value,
      landRentPerHa: parseFloat($('inpLandRent').value) || 0,
      mechanizationType: $('selMechType').value,
      tractorCostPerHa: parseFloat($('inpTractorCost').value) || 0,
      irrigationCost: parseFloat($('inpIrrigationCost').value) || 0,
      distanceToMarket: $('inpDistance').value,
      transportCostPerTonneKm: $('inpTransportRate').value,
      marketFeesPct: $('inpMarketFees').value,
      throughMiddleman: parseFloat($('inpMiddleman').value) > 0,
      middlemanCommissionPct: parseFloat($('inpMiddleman').value) || 0,
      storageMonths: parseFloat($('inpStorageMonths').value) || 0,
      storageCostPerTonneMonth: $('inpStorageCost').value,
      loanAmount: parseFloat($('inpLoanAmount').value) || 0,
      loanInterestPct: $('inpLoanRate').value,
      insurancePremiumPct: 0,
      postHarvestLossPct: parseFloat($('inpPhLoss').value) || 0
    };

    var r = ENG.calculate(inputs, CD, FC);
    if (r.error) { alert(r.message); return; }

    var panel = $('resultsPanel');
    panel.classList.add('on');
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Profit hero
    var hero = $('profitHero');
    var netLabel = r.netProfit === 0 ? 'BREAK-EVEN' : r.isProfitable ? 'NET PROFIT' : 'NET LOSS';
    var roiText = r.totalCost > 0 ? fmtPct(r.roi) : 'N/A (zero cost)';
    var marginText = r.netRevenue > 0 ? fmtPct(r.profitMargin) : 'N/A (zero revenue)';
    hero.className = 'profit-hero ' + (r.netProfit === 0 ? '' : r.isProfitable ? 'positive' : 'negative');
    $('rNetProfit').textContent = fmtC(Math.abs(r.netProfit));
    $('rProfitLabel').textContent = netLabel;
    var regionName = $('selRegion').selectedOptions[0].textContent;
    $('rProfitSub').textContent = regionName + ' | Per hectare: ' + fmtC(r.profitPerHa) + ' | ROI: ' + roiText + ' | Margin: ' + marginText;

    // Summary table
    var tb = $('summaryTable').querySelector('tbody');
    tb.innerHTML = '';
    function addSectionHead(label) {
      var tr = document.createElement('tr'); tr.className = 'section-head';
      tr.innerHTML = '<td colspan="3">' + label + '</td>'; tb.appendChild(tr);
    }
    function addRow(label, amount, pct, indent, cls) {
      var tr = document.createElement('tr');
      var tdL = document.createElement('td'); tdL.textContent = label; if (indent) tdL.className = 'indent'; tr.appendChild(tdL);
      var tdA = document.createElement('td'); tdA.textContent = fmtC(amount); tdA.className = 'amount' + (cls ? ' ' + cls : ''); tr.appendChild(tdA);
      var tdP = document.createElement('td'); tdP.textContent = pct || ''; tdP.className = 'pct'; tr.appendChild(tdP);
      tb.appendChild(tr);
    }
    function addTotalRow(label, amount, cls) {
      var tr = document.createElement('tr'); tr.className = 'total-row';
      var tdL = document.createElement('td'); tdL.textContent = label; tr.appendChild(tdL);
      var tdA = document.createElement('td'); tdA.textContent = fmtC(amount); tdA.className = 'amount ' + (cls || ''); tr.appendChild(tdA);
      var tdP = document.createElement('td'); tr.appendChild(tdP);
      tb.appendChild(tr);
    }

    addSectionHead('REVENUE');
    addRow('Gross Revenue', r.grossRevenue, '', false, 'positive-val');
    if (r.postHarvestLossPct > 0) addRow('Post-harvest Loss (' + r.postHarvestLossPct + '%)', -r.postHarvestLossAmount, '', true, 'negative-val');
    addTotalRow('Net Revenue', r.netRevenue, 'positive-val');

    addSectionHead('COSTS');
    var costLabels = { seeds: 'Seeds', fertilizer: 'Fertilizer', agrochemicals: 'Agrochemicals', labor: 'Labor', land: 'Land', mechanization: 'Mechanization', irrigation: 'Irrigation', transport: 'Transport', marketingFees: 'Market Fees', middleman: 'Middleman', storage: 'Storage', finance: 'Loan Interest', insurance: 'Insurance' };
    Object.keys(costLabels).forEach(function (k) {
      var v = r.costs[k] || 0;
      if (v > 0) {
        var pctStr = r.costPcts[k] > 0 ? fmtPct(r.costPcts[k]) : '';
        addRow(costLabels[k], v, pctStr, false);
        if (k === 'labor' && r.costs.laborBreakdown) {
          if (r.costs.laborBreakdown.hired > 0) addRow('Hired labor', r.costs.laborBreakdown.hired, '', true);
          if (r.costs.laborBreakdown.family > 0) addRow('Family labor (opp. cost)', r.costs.laborBreakdown.family, '', true);
        }
      }
    });
    addTotalRow('TOTAL COSTS', r.totalCost, 'negative-val');

    var netCls = r.isProfitable ? 'positive-val' : 'negative-val';
    addTotalRow(netLabel, r.netProfit, r.netProfit === 0 ? '' : netCls);

    // Revenue vs cost bar
    var bar = $('profitBar');
    bar.innerHTML = '';
    var revenue = r.netRevenue;
    var totalMax = Math.max(revenue, r.totalCost) || 1;
    var costWidth = Math.min(100, (r.totalCost / totalMax) * 100);
    var leftWidth = 100 - costWidth;

    var costDiv = document.createElement('div');
    costDiv.className = 'profit-bar-cost';
    costDiv.style.width = costWidth + '%';
    costDiv.textContent = costWidth > 20 ? 'Costs ' + fmtPct(costWidth) : fmtPct(costWidth);
    bar.appendChild(costDiv);

    if (leftWidth > 0) {
      var gapDiv = document.createElement('div');
      gapDiv.className = r.isProfitable ? 'profit-bar-profit' : 'profit-bar-loss';
      gapDiv.style.width = leftWidth + '%';
      gapDiv.textContent = leftWidth > 20 ? (r.isProfitable ? 'Profit ' + fmtPct(leftWidth) : 'Loss') : fmtPct(leftWidth);
      bar.appendChild(gapDiv);
    }
    var statsEl = $('barStats');
    if (statsEl) statsEl.textContent = 'Costs: ' + fmtPct(costWidth) + (leftWidth > 0 ? (r.isProfitable ? ' \u00b7 Profit: ' : ' \u00b7 Loss: ') + fmtPct(leftWidth) : '');

    // Metrics
    var mg = $('metricsGrid');
    mg.innerHTML = '';
    var metrics = [
      { val: fmtC(r.costOfProductionPerTonne), label: 'Cost of Production per Tonne' },
      { val: r.effectivePrice > 0 ? fmtN(r.breakEvenYieldPerHa, 2) + ' t/ha' : 'N/A (zero price)', label: 'Break-even Yield (min to cover costs)' },
      { val: r.totalYield > 0 ? fmtC(r.breakEvenPrice) : 'N/A (zero harvest)', label: 'Break-even Price per Tonne' },
      { val: roiText, label: 'Return on Investment (ROI)' },
      { val: marginText, label: 'Profit Margin' },
      { val: fmtC(r.revenuePerHa), label: 'Net Revenue per Hectare' },
      { val: fmtC(r.revenuePerManDay), label: 'Revenue per Man-day' }
    ];
    metrics.forEach(function (m) {
      var div = document.createElement('div'); div.className = 'metric-card';
      div.innerHTML = '<div class="metric-val">' + m.val + '</div><div class="metric-label">' + m.label + '</div>';
      mg.appendChild(div);
    });

    // Scenarios
    var sg = $('scenarioGrid');
    sg.innerHTML = '';
    Object.keys(r.scenarios).forEach(function (k) {
      var sc = r.scenarios[k];
      var isPos = sc.change >= 0;
      var div = document.createElement('div');
      div.className = 'scenario-card ' + (isPos ? 'positive' : 'negative');
      div.innerHTML = '<div class="scenario-label">' + sc.label + '</div><div class="scenario-profit ' + (sc.netProfit >= 0 ? 'positive-val' : 'negative-val') + '">' + fmtC(sc.netProfit) + '</div><div class="scenario-change" style="color:' + (isPos ? '#16a34a' : '#ef4444') + '">' + (isPos ? '+' : '') + fmtC(sc.change) + ' vs baseline</div>';
      sg.appendChild(div);
    });
  };

})();
</script>
</body>
</html>`;
}

// Ensure output directory exists
if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

let count = 0;
COUNTRIES.forEach(function (country) {
  const html = generatePage(country);
  const filePath = path.join(OUT_DIR, country.slug + '.html');
  fs.writeFileSync(filePath, html, 'utf8');
  count++;
  console.log('Generated: ' + country.slug + '.html');
});

// Also verify hub page exists
const hubPath = path.join(OUT_DIR, 'index.html');
if (fs.existsSync(hubPath)) {
  console.log('Hub page already exists: index.html');
} else {
  console.log('WARNING: Hub page (index.html) not found — create it separately');
}

console.log('\nDone! Generated ' + count + ' country pages in agriculture/farm-profit/');
