/**
 * generate-harvest-date-pages.js
 * Generates 54 Harvest Date Estimator country pages for AfroTools.com
 * Run: node scripts/generate-harvest-date-pages.js
 */

'use strict';
const fs   = require('fs');
const path = require('path');

const BASE    = path.resolve(__dirname, '..');
const OUT_DIR = path.join(BASE, 'agriculture/harvest-date');

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

const COUNTRIES = [
  {code:'NG',name:'Nigeria',slug:'nigeria',flag:'🇳🇬',region:'West Africa',crops:['Cassava','Maize','Rice','Yam','Sorghum','Cowpea']},
  {code:'GH',name:'Ghana',slug:'ghana',flag:'🇬🇭',region:'West Africa',crops:['Cocoa','Cassava','Maize','Rice','Yam','Groundnut']},
  {code:'CI',name:"Cote d'Ivoire",slug:'cote-d-ivoire',flag:'🇨🇮',region:'West Africa',crops:['Cocoa','Cassava','Rice','Yam','Maize']},
  {code:'SN',name:'Senegal',slug:'senegal',flag:'🇸🇳',region:'West Africa',crops:['Groundnut','Millet','Rice','Maize','Cowpea','Tomato']},
  {code:'ML',name:'Mali',slug:'mali',flag:'🇲🇱',region:'West Africa',crops:['Cotton','Millet','Sorghum','Rice','Maize','Cowpea']},
  {code:'BF',name:'Burkina Faso',slug:'burkina-faso',flag:'🇧🇫',region:'West Africa',crops:['Cotton','Sorghum','Millet','Maize','Cowpea','Sesame']},
  {code:'NE',name:'Niger',slug:'niger',flag:'🇳🇪',region:'West Africa',crops:['Millet','Cowpea','Sorghum','Groundnut','Onion']},
  {code:'GN',name:'Guinea',slug:'guinea',flag:'🇬🇳',region:'West Africa',crops:['Rice','Cassava','Maize','Groundnut','Sweet Potato']},
  {code:'BJ',name:'Benin',slug:'benin',flag:'🇧🇯',region:'West Africa',crops:['Cotton','Maize','Cassava','Yam','Sorghum','Cowpea']},
  {code:'TG',name:'Togo',slug:'togo',flag:'🇹🇬',region:'West Africa',crops:['Maize','Cassava','Yam','Cotton','Sorghum']},
  {code:'SL',name:'Sierra Leone',slug:'sierra-leone',flag:'🇸🇱',region:'West Africa',crops:['Rice','Cassava','Groundnut','Sweet Potato','Maize']},
  {code:'LR',name:'Liberia',slug:'liberia',flag:'🇱🇷',region:'West Africa',crops:['Rice','Cassava','Sweet Potato','Maize']},
  {code:'MR',name:'Mauritania',slug:'mauritania',flag:'🇲🇷',region:'West Africa',crops:['Millet','Sorghum','Rice','Cowpea','Onion']},
  {code:'GM',name:'Gambia',slug:'gambia',flag:'🇬🇲',region:'West Africa',crops:['Groundnut','Millet','Rice','Sorghum','Maize','Cowpea']},
  {code:'GW',name:'Guinea-Bissau',slug:'guinea-bissau',flag:'🇬🇼',region:'West Africa',crops:['Rice','Groundnut','Millet','Sorghum','Cassava']},
  {code:'CV',name:'Cabo Verde',slug:'cabo-verde',flag:'🇨🇻',region:'West Africa',crops:['Maize','Common Bean','Sweet Potato','Cassava','Tomato']},
  {code:'KE',name:'Kenya',slug:'kenya',flag:'🇰🇪',region:'East Africa',crops:['Maize','Common Bean','Wheat','Sweet Potato','Potato','Tomato']},
  {code:'ET',name:'Ethiopia',slug:'ethiopia',flag:'🇪🇹',region:'East Africa',crops:['Teff','Maize','Wheat','Sorghum','Barley','Common Bean']},
  {code:'TZ',name:'Tanzania',slug:'tanzania',flag:'🇹🇿',region:'East Africa',crops:['Maize','Cassava','Rice','Common Bean','Sweet Potato','Sorghum']},
  {code:'UG',name:'Uganda',slug:'uganda',flag:'🇺🇬',region:'East Africa',crops:['Maize','Cassava','Sweet Potato','Common Bean','Sorghum','Groundnut']},
  {code:'RW',name:'Rwanda',slug:'rwanda',flag:'🇷🇼',region:'East Africa',crops:['Common Bean','Sweet Potato','Cassava','Maize','Potato','Sorghum']},
  {code:'BI',name:'Burundi',slug:'burundi',flag:'🇧🇮',region:'East Africa',crops:['Common Bean','Cassava','Sweet Potato','Maize','Rice','Sorghum']},
  {code:'SO',name:'Somalia',slug:'somalia',flag:'🇸🇴',region:'East Africa',crops:['Sorghum','Maize','Sesame','Cowpea','Tomato']},
  {code:'DJ',name:'Djibouti',slug:'djibouti',flag:'🇩🇯',region:'East Africa',crops:['Tomato','Onion']},
  {code:'ER',name:'Eritrea',slug:'eritrea',flag:'🇪🇷',region:'East Africa',crops:['Sorghum','Millet','Barley','Teff','Wheat']},
  {code:'SS',name:'South Sudan',slug:'south-sudan',flag:'🇸🇸',region:'East Africa',crops:['Sorghum','Maize','Groundnut','Sesame','Millet','Cassava']},
  {code:'CD',name:'DR Congo',slug:'dr-congo',flag:'🇨🇩',region:'Central Africa',crops:['Cassava','Maize','Rice','Groundnut','Sweet Potato','Common Bean']},
  {code:'CM',name:'Cameroon',slug:'cameroon',flag:'🇨🇲',region:'Central Africa',crops:['Cassava','Maize','Groundnut','Sweet Potato','Sorghum','Cowpea']},
  {code:'CG',name:'Congo (Brazzaville)',slug:'congo-brazzaville',flag:'🇨🇬',region:'Central Africa',crops:['Cassava','Maize','Groundnut','Sweet Potato']},
  {code:'GA',name:'Gabon',slug:'gabon',flag:'🇬🇦',region:'Central Africa',crops:['Cassava','Maize','Sweet Potato','Groundnut']},
  {code:'GQ',name:'Equatorial Guinea',slug:'equatorial-guinea',flag:'🇬🇶',region:'Central Africa',crops:['Cassava','Sweet Potato','Maize','Groundnut']},
  {code:'CF',name:'Central African Republic',slug:'central-african-republic',flag:'🇨🇫',region:'Central Africa',crops:['Cassava','Groundnut','Maize','Millet','Sorghum','Sesame']},
  {code:'TD',name:'Chad',slug:'chad',flag:'🇹🇩',region:'Central Africa',crops:['Sorghum','Millet','Groundnut','Cotton','Maize','Sesame','Cowpea']},
  {code:'ST',name:'Sao Tome and Principe',slug:'sao-tome-and-principe',flag:'🇸🇹',region:'Central Africa',crops:['Cassava','Sweet Potato','Maize','Common Bean']},
  {code:'ZA',name:'South Africa',slug:'south-africa',flag:'🇿🇦',region:'Southern Africa',crops:['Maize','Wheat','Soybean','Groundnut','Potato','Tomato']},
  {code:'MZ',name:'Mozambique',slug:'mozambique',flag:'🇲🇿',region:'Southern Africa',crops:['Cassava','Maize','Rice','Groundnut','Sweet Potato','Cowpea','Sesame']},
  {code:'ZM',name:'Zambia',slug:'zambia',flag:'🇿🇲',region:'Southern Africa',crops:['Maize','Cassava','Soybean','Groundnut','Sweet Potato','Common Bean']},
  {code:'ZW',name:'Zimbabwe',slug:'zimbabwe',flag:'🇿🇼',region:'Southern Africa',crops:['Maize','Wheat','Soybean','Groundnut','Cotton','Sorghum']},
  {code:'MW',name:'Malawi',slug:'malawi',flag:'🇲🇼',region:'Southern Africa',crops:['Maize','Cassava','Groundnut','Sweet Potato','Common Bean','Soybean']},
  {code:'AO',name:'Angola',slug:'angola',flag:'🇦🇴',region:'Southern Africa',crops:['Cassava','Maize','Sweet Potato','Millet','Sorghum','Common Bean']},
  {code:'NA',name:'Namibia',slug:'namibia',flag:'🇳🇦',region:'Southern Africa',crops:['Millet','Sorghum','Maize','Groundnut','Cowpea']},
  {code:'BW',name:'Botswana',slug:'botswana',flag:'🇧🇼',region:'Southern Africa',crops:['Sorghum','Maize','Millet','Cowpea','Groundnut']},
  {code:'LS',name:'Lesotho',slug:'lesotho',flag:'🇱🇸',region:'Southern Africa',crops:['Maize','Sorghum','Wheat','Common Bean']},
  {code:'SZ',name:'Eswatini',slug:'eswatini',flag:'🇸🇿',region:'Southern Africa',crops:['Maize','Cotton','Sorghum','Common Bean']},
  {code:'EG',name:'Egypt',slug:'egypt',flag:'🇪🇬',region:'North Africa',crops:['Wheat','Maize','Rice','Cotton','Tomato','Onion','Potato']},
  {code:'MA',name:'Morocco',slug:'morocco',flag:'🇲🇦',region:'North Africa',crops:['Wheat','Barley','Tomato','Potato','Onion']},
  {code:'DZ',name:'Algeria',slug:'algeria',flag:'🇩🇿',region:'North Africa',crops:['Wheat','Barley','Potato','Tomato','Onion']},
  {code:'TN',name:'Tunisia',slug:'tunisia',flag:'🇹🇳',region:'North Africa',crops:['Wheat','Barley','Potato','Tomato','Onion']},
  {code:'LY',name:'Libya',slug:'libya',flag:'🇱🇾',region:'North Africa',crops:['Wheat','Barley','Potato','Tomato','Onion']},
  {code:'SD',name:'Sudan',slug:'sudan',flag:'🇸🇩',region:'North Africa',crops:['Sorghum','Millet','Sesame','Groundnut','Cotton','Wheat']},
  {code:'MG',name:'Madagascar',slug:'madagascar',flag:'🇲🇬',region:'Island Nations',crops:['Rice','Cassava','Maize','Sweet Potato','Common Bean']},
  {code:'MU',name:'Mauritius',slug:'mauritius',flag:'🇲🇺',region:'Island Nations',crops:['Potato','Tomato','Onion','Common Bean','Sweet Potato']},
  {code:'SC',name:'Seychelles',slug:'seychelles',flag:'🇸🇨',region:'Island Nations',crops:['Sweet Potato','Cassava','Tomato','Common Bean']},
  {code:'KM',name:'Comoros',slug:'comoros',flag:'🇰🇲',region:'Island Nations',crops:['Cassava','Sweet Potato','Rice','Common Bean','Tomato']}
];

function generatePage(country) {
  const cropsText  = country.crops.slice(0, 3).join(', ');
  const cropsText5 = country.crops.slice(0, 5).join(', ');
  const cc         = country.code.toLowerCase();

  return `<!DOCTYPE html>
<html data-chat-bundle="/assets/js/bundles/chat.bd27dfaf.min.js" lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Harvest Date Estimator for ${country.name} &mdash; When to Harvest | AfroTools</title>
<meta name="description" content="Estimate harvest dates for ${cropsText} in ${country.name}. Get growth stage timelines and key farming dates for ${country.name}'s agricultural zones. Free harvest planning tool.">
<link rel="canonical" href="https://afrotools.com/agriculture/harvest-date/${country.slug}">

<meta property="og:title" content="${country.name} Harvest Date Estimator &mdash; AfroTools">
<meta property="og:description" content="Estimate harvest dates for ${cropsText} in ${country.name}. Growth stage timelines, key farming dates, altitude and temperature adjustments.">
<meta property="og:url" content="https://afrotools.com/agriculture/harvest-date/${country.slug}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://afrotools.com/assets/img/og-default.png">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="AfroTools">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${country.name} Harvest Date Estimator &mdash; AfroTools">
<meta name="twitter:description" content="Estimate harvest dates for ${cropsText} in ${country.name}. Growth stage timelines and key farming dates.">
<meta name="twitter:image" content="https://afrotools.com/assets/img/og-default.png">

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "${country.name} Harvest Date Estimator",
  "url": "https://afrotools.com/agriculture/harvest-date/${country.slug}",
  "applicationCategory": "UtilitiesApplication",
  "operatingSystem": "All",
  "description": "Estimate harvest dates for ${cropsText} in ${country.name}. Growth stage timelines and key farming dates.",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" },
  "author": { "@type": "Organization", "name": "AfroTools", "url": "https://afrotools.com" }
}
<\/script>

<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    { "@type": "ListItem", "position": 1, "name": "AfroTools", "item": "https://afrotools.com/" },
    { "@type": "ListItem", "position": 2, "name": "Agriculture", "item": "https://afrotools.com/agriculture/" },
    { "@type": "ListItem", "position": 3, "name": "Harvest Date Estimator", "item": "https://afrotools.com/agriculture/harvest-date/" },
    { "@type": "ListItem", "position": 4, "name": "${country.name}", "item": "https://afrotools.com/agriculture/harvest-date/${country.slug}" }
  ]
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

.tool-main { max-width: 900px; margin: -20px auto 48px; padding: 0 24px; position: relative; z-index: 2; }

.card { background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); margin-bottom: 24px; }
.card-head { padding: 16px 22px; background: #F8FAFD; border-bottom: 1px solid #f1f5f9; border-radius: 10px 10px 0 0; }
.card-title { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: #3D5A80; margin: 0; display: flex; align-items: center; gap: 6px; }
.card-body { padding: 22px; }

.field { margin-bottom: 16px; }
.f-label-text { display: block; font-size: 0.75rem; font-weight: 700; color: #2D3A5A; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0.04em; }
.f-label-hint { font-size: 0.7rem; font-weight: 400; color: #64748b; margin-left: 6px; text-transform: none; }
.f-input, .f-select { font-family: 'DM Sans', sans-serif; font-size: 0.9rem; padding: 11px 13px; border: 1.5px solid #CBD5E1; border-radius: 6px; background: #F4F7FA; color: #0f172a; outline: none; width: 100%; }
.f-input:focus, .f-select:focus { border-color: var(--calc-accent); background: #fff; box-shadow: 0 0 0 3px rgba(0,98,204,0.1); }
.form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
@media(max-width:820px) { .form-grid { grid-template-columns: 1fr; } }

.radio-group { display: flex; gap: 10px; flex-wrap: wrap; }
.radio-pill { display: flex; align-items: center; gap: 6px; cursor: pointer; }
.radio-pill input[type=radio] { accent-color: var(--calc-accent); }
.radio-pill span { font-size: 0.85rem; font-weight: 500; }

.calc-btn { width: 100%; padding: 14px; font-family: 'DM Sans', sans-serif; font-size: 0.88rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; background: var(--calc-accent); color: #fff; border: none; border-radius: 100px; cursor: pointer; margin-top: 8px; transition: filter 0.15s, transform 0.15s; }
.calc-btn:hover { filter: brightness(0.85); transform: translateY(-1px); }

/* Results */
.results-wrap { display: none; }
.results-wrap.on { display: block; animation: resFade 0.4s ease; }
@keyframes resFade { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }

.harvest-hero { text-align: center; padding: 28px 16px; border-radius: 10px 10px 0 0; background: linear-gradient(135deg, #001836 0%, #0063D1 50%, #0062CC 100%); }
.harvest-date-big { font-size: clamp(1.6rem, 5vw, 2.4rem); font-weight: 800; color: #fff; }
.harvest-label { font-size: 0.78rem; color: rgba(255,255,255,0.6); margin-top: 6px; text-transform: uppercase; letter-spacing: 0.06em; }
.harvest-sub { font-size: 0.88rem; color: rgba(255,255,255,0.8); margin-top: 8px; }
.harvest-window { display: inline-block; margin-top: 10px; background: rgba(255,255,255,0.15); border-radius: 980px; padding: 4px 14px; font-size: 0.78rem; font-weight: 600; color: #fff; }

/* Timeline */
.timeline-wrap { margin: 20px 0; }
.timeline-label-row { display: flex; justify-content: space-between; font-size: 0.68rem; color: #94a3b8; margin-bottom: 6px; font-weight: 600; }
.timeline-bar { display: flex; height: 34px; border-radius: 8px; overflow: hidden; width: 100%; }
.timeline-stage { display: flex; align-items: center; justify-content: center; font-size: 0.65rem; font-weight: 700; color: #fff; white-space: nowrap; overflow: hidden; padding: 0 4px; transition: filter 0.2s; }
.timeline-stage.active { filter: brightness(1.2); outline: 2px solid #fff; z-index: 1; }
.timeline-stage.active::after { content: ' ◀ NOW'; font-size: 0.6rem; }
.timeline-legend { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.legend-item { display: flex; align-items: center; gap: 5px; font-size: 0.72rem; }
.legend-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
.legend-text { color: #64748b; }

/* Key dates */
.key-dates-list { list-style: none; padding: 0; margin: 0; }
.key-dates-list li { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-bottom: 1px solid #f1f5f9; font-size: 0.85rem; }
.key-dates-list li:last-child { border-bottom: none; }
.kd-date { font-weight: 700; color: var(--calc-accent); min-width: 90px; flex-shrink: 0; font-size: 0.8rem; }
.kd-day  { font-size: 0.7rem; color: #94a3b8; display: block; margin-top: 2px; }
.kd-label { flex: 1; color: #374151; line-height: 1.4; }
.kd-past  { opacity: 0.45; }
.kd-due   { background: #FEF3C7; border-radius: 4px; padding: 2px 6px; margin-left: 4px; font-size: 0.67rem; font-weight: 700; color: #B45309; }
.kd-harvest { font-weight: 700; }
.kd-harvest .kd-date { color: #16a34a; }
.kd-harvest .kd-label { color: #15803d; }

/* Info boxes */
.info-box { border-radius: 8px; padding: 14px 16px; font-size: 0.85rem; line-height: 1.6; margin-bottom: 14px; }
.info-box.harvest-signs { background: #F0FDF4; border-left: 3px solid #16a34a; color: #15803d; }
.info-box.harvest-signs strong { display: block; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
.info-box.late-risk { background: #FEF2F2; border-left: 3px solid #ef4444; color: #b91c1c; }
.info-box.late-risk strong { display: block; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
.info-box.season-ctx { background: #EFF6FF; border-left: 3px solid var(--calc-accent); color: #1d4ed8; }
.info-box.season-ctx strong { display: block; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
.info-box.warning { background: #FFFBEB; border-left: 3px solid #f59e0b; color: #92400e; }
.info-box.warning strong { display: block; font-size: 0.72rem; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px; }
.info-box.adj-note { background: #F8FAFD; border-left: 3px solid #CBD5E1; color: #64748b; font-size: 0.78rem; }

/* Metrics */
.metrics-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 10px; margin: 16px 0; }
.metric-card { background: #F8FAFD; border-radius: 8px; padding: 12px; text-align: center; }
.metric-val { font-size: 1.1rem; font-weight: 800; color: var(--calc-accent); }
.metric-lbl { font-size: 0.68rem; color: #64748b; margin-top: 3px; line-height: 1.3; }

/* Cross-tool links */
.cross-tools { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 10px; margin-top: 12px; }
.cross-tool-card { background: var(--calc-accent-pale); border: 1px solid var(--calc-accent-light); border-radius: 8px; padding: 12px; text-decoration: none; color: #1A1A2E; display: flex; align-items: center; gap: 10px; transition: box-shadow 0.2s; }
.cross-tool-card:hover { box-shadow: 0 4px 12px rgba(0,98,204,0.12); }
.cross-tool-icon { font-size: 1.4rem; flex-shrink: 0; }
.cross-tool-name { font-weight: 700; color: var(--calc-accent); font-size: 0.82rem; }
.cross-tool-desc { color: #64748b; font-size: 0.7rem; margin-top: 2px; }

.sources-footer { font-size: 0.72rem; color: #94a3af; text-align: center; padding: 24px 0; line-height: 1.6; }

@media print {
  .tool-hero, afro-navbar, afro-footer, .calc-btn { display: none !important; }
  .results-wrap { display: block !important; }
}
</style>
</head>

<body class="tool-page">
<afro-navbar theme="dark" active="tools"></afro-navbar>

<section class="tool-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="Breadcrumb">
      <a href="/">Home</a><span>/</span>
      <a href="/agriculture/harvest-date/">Harvest Date Estimator</a><span>/</span>
      <span aria-current="page">${country.name}</span>
    </nav>
    <h1><span aria-hidden="true">${country.flag}</span> ${country.name} <em>Harvest Date Estimator</em></h1>
    <p class="tool-hero-sub">Estimate when your crops will be ready to harvest in ${country.name}. Growth stage timelines, key farming dates, and temperature/altitude adjustments for ${country.name}'s agricultural zones.</p>
    <div class="hero-badges">
      <span class="badge badge-blue">&#128197; Harvest Planning</span>
      <span class="badge badge-grey">${country.crops.length} Crops</span>
      <span class="badge badge-grey">&#127956; Altitude Adjusted</span>
      <span class="badge badge-grey">100% Free</span>
    </div>
  </div>
</section>

<main class="tool-main">

  <!-- INPUT CARD -->
  <div class="card">
    <div class="card-head">
      <h2 class="card-title">&#128197; Estimate Your Harvest Date</h2>
    </div>
    <div class="card-body">
      <div class="form-grid">
        <div class="field">
          <label class="f-label-text" for="selCrop">Crop</label>
          <select id="selCrop" class="f-select"></select>
          <p id="cropCoverage" hidden><span id="cropCoverageNote"></span> <a href="/agriculture/harvest-date/#maturity-calendar">Plan from your variety’s stated maturity days</a>.</p>
        </div>
        <div class="field">
          <label class="f-label-text" for="selRegion">Region / Zone</label>
          <select id="selRegion" class="f-select"></select>
        </div>
        <div class="field">
          <label class="f-label-text" for="inpPlantDate">Planting Date</label>
          <input type="date" id="inpPlantDate" class="f-input" aria-describedby="harvestInputError">
          <span id="harvestInputError" role="alert"></span>
        </div>
        <div class="field">
          <label class="f-label-text">Variety Type <span class="f-label-hint">affects growing period</span></label>
          <div class="radio-group" id="varietyGroup">
            <label class="radio-pill"><input type="radio" name="variety" value="early"> <span>Early Maturing</span></label>
            <label class="radio-pill"><input type="radio" name="variety" value="medium" checked> <span>Medium</span></label>
            <label class="radio-pill"><input type="radio" name="variety" value="late"> <span>Late Maturing</span></label>
          </div>
        </div>
        <div class="field">
          <label class="f-label-text">Water Source</label>
          <div class="radio-group" id="irrigationGroup">
            <label class="radio-pill"><input type="radio" name="irrigation" value="rainfed" checked> <span>Rainfed</span></label>
            <label class="radio-pill"><input type="radio" name="irrigation" value="irrigated"> <span>Irrigated</span></label>
          </div>
        </div>
      </div>
      <button class="calc-btn" onclick="estimateHarvest()">&#128197; Estimate Harvest Date</button>
    </div>
  </div>

  <!-- RESULTS CARD -->
  <div class="results-wrap" id="resultsPanel">

    <div class="card">
      <div class="harvest-hero" id="harvestHero">
        <div class="harvest-label">Estimated Harvest Date</div>
        <div class="harvest-date-big" id="rHarvestDate">&mdash;</div>
        <div class="harvest-sub" id="rHarvestSub"></div>
        <div class="harvest-window" id="rHarvestWindow"></div>
      </div>
      <div class="card-body">
        <!-- Metrics row -->
        <div class="metrics-row" id="metricsRow"></div>

        <!-- Timeline -->
        <div class="timeline-wrap">
          <div class="card-title" style="margin-bottom:10px;">&#127787; Growth Stage Timeline</div>
          <div class="timeline-label-row"><span>Planting</span><span id="tlHarvestLabel">Harvest</span></div>
          <div class="timeline-bar" id="timelineBar"></div>
          <div class="timeline-legend" id="timelineLegend"></div>
        </div>

        <!-- Adjustment note -->
        <div class="info-box adj-note" id="adjNote" style="display:none;"></div>

        <!-- Season context -->
        <div class="info-box season-ctx" id="seasonCtx" style="display:none;">
          <strong>&#127793; Season Context</strong>
          <span id="seasonCtxText"></span>
        </div>

        <!-- Late planting warning -->
        <div class="info-box warning" id="lateWarning" style="display:none;">
          <strong>&#9888; Late Planting Notice</strong>
          <span id="lateWarningText"></span>
        </div>
      </div>
    </div>

    <!-- Key Dates -->
    <div class="card">
      <div class="card-head">
        <h3 class="card-title">&#128197; Key Farming Dates</h3>
      </div>
      <div class="card-body">
        <ul class="key-dates-list" id="keyDatesList"></ul>
      </div>
    </div>

    <!-- Harvest Signs + Risks -->
    <div class="card">
      <div class="card-head">
        <h3 class="card-title">&#128269; How to Know It's Ready</h3>
      </div>
      <div class="card-body">
        <div class="info-box harvest-signs" id="harvestSigns">
          <strong>Harvest Readiness Signs</strong>
          <span id="harvestSignsText"></span>
        </div>
        <div class="info-box late-risk" id="lateRisk" style="display:none;">
          <strong>&#9888; Late Harvest Risk</strong>
          <span id="lateRiskText"></span>
        </div>
        <div class="info-box season-ctx" id="transplantNote" style="display:none;">
          <strong>&#128221; Note</strong>
          <span id="transplantNoteText"></span>
        </div>
      </div>
    </div>

    <!-- Cross-tool links -->
    <div class="card">
      <div class="card-head">
        <h3 class="card-title">&#128279; Related Agriculture Tools for ${country.name}</h3>
      </div>
      <div class="card-body">
        <div class="cross-tools">
          <a href="/agriculture/crop-yield/${country.slug}" class="cross-tool-card">
            <span class="cross-tool-icon">&#127807;</span>
            <div><div class="cross-tool-name">Crop Yield Estimator</div><div class="cross-tool-desc">Estimate yield per hectare for ${country.name}</div></div>
          </a>
          <a href="/agriculture/irrigation/${country.slug}" class="cross-tool-card">
            <span class="cross-tool-icon">&#128167;</span>
            <div><div class="cross-tool-name">Irrigation Calculator</div><div class="cross-tool-desc">Calculate water needs for your crop</div></div>
          </a>
          <a href="/agriculture/fertilizer/${country.slug}" class="cross-tool-card">
            <span class="cross-tool-icon">&#9874;</span>
            <div><div class="cross-tool-name">Fertilizer Calculator</div><div class="cross-tool-desc">Nutrient requirements for ${country.name} crops</div></div>
          </a>
          <a href="/agriculture/seed-rate/${country.slug}" class="cross-tool-card">
            <span class="cross-tool-icon">&#127807;</span>
            <div><div class="cross-tool-name">Seed Rate Calculator</div><div class="cross-tool-desc">How much seed to buy per hectare</div></div>
          </a>
          <a href="/agriculture/farm-profit/${country.slug}" class="cross-tool-card">
            <span class="cross-tool-icon">&#128202;</span>
            <div><div class="cross-tool-name">Farm Profit Calculator</div><div class="cross-tool-desc">Full profitability analysis for ${country.name}</div></div>
          </a>
        </div>
      </div>
    </div>

  </div><!-- /.results-wrap -->

  <p class="sources-footer">Data sources: FAO Crop Growth Period Tables &bull; CGIAR Variety Trials &bull; National Agricultural Extension Services &bull; Country climate zones from AfroTools agricultural database.</p>

</main>

<afro-footer></afro-footer>

<script src="/data/agriculture/country-index.js"><\/script>
<script src="/data/agriculture/${cc}-agri-data.js"><\/script>
<script src="/data/agriculture/crop-growth-data.js"><\/script>
<script src="/engines/country-harvest-date-engine.js"><\/script>
<script>
(function () {
  'use strict';

  var CD  = null; // country data
  var CGD = null; // crop growth data
  var ENG = null; // engine

  function $ (id) { return document.getElementById(id); }

  function fmtDate(d) {
    var mo = ['January','February','March','April','May','June',
              'July','August','September','October','November','December'];
    return d.getDate() + ' ' + mo[d.getMonth()] + ' ' + d.getFullYear();
  }
  function fmtDateShort(d) {
    var mo = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return d.getDate() + ' ' + mo[d.getMonth()];
  }

  // Wait for all scripts to load
  document.addEventListener('DOMContentLoaded', function () {
    CD  = window.AfroTools && window.AfroTools.countryData;
    CGD = window.AfroTools && window.AfroTools.cropGrowthData;
    ENG = window.AfroTools && window.AfroTools.CountryHarvestDateEngine;

    if (!CD || !CGD || !ENG) {
      console.warn('Harvest date: data not loaded yet, retrying...');
      setTimeout(init, 300);
      return;
    }
    init();
  });

  function init() {
    CD  = window.AfroTools && window.AfroTools.countryData;
    CGD = window.AfroTools && window.AfroTools.cropGrowthData;
    ENG = window.AfroTools && window.AfroTools.CountryHarvestDateEngine;
    if (!CD || !CGD || !ENG) { return; }

    // Populate crop dropdown (only crops in this country's data AND in CGD)
    var cropSel = $('selCrop');
    cropSel.innerHTML = '';
    var availCrops = [];
    if (CD.crops && CD.crops.length) {
      CD.crops.forEach(function (c) {
        if (CGD[c.id]) {
          availCrops.push(c);
          var o = document.createElement('option');
          o.value = c.id;
          o.textContent = CGD[c.id].name || c.name;
          cropSel.appendChild(o);
        }
      });
    }
    if (!availCrops.length || availCrops.length < (CD.crops || []).length) {
      $('cropCoverage').hidden = false;
      $('cropCoverageNote').textContent = availCrops.length
        ? 'Only local crops with a growth profile are listed.'
        : 'No local crop has a growth profile here. The choices below use general crop profiles.';
    }
    // Fallback: show all CGD crops if no match
    if (availCrops.length === 0) {
      Object.keys(CGD).forEach(function (cropId) {
        var o = document.createElement('option');
        o.value = cropId;
        o.textContent = CGD[cropId].name || cropId;
        cropSel.appendChild(o);
      });
    }

    // Populate region dropdown
    var regSel = $('selRegion');
    regSel.innerHTML = '';
    if (CD.regions && CD.regions.length) {
      CD.regions.forEach(function (r) {
        var o = document.createElement('option');
        o.value = r.id;
        o.textContent = r.name;
        regSel.appendChild(o);
      });
    }

    // Default planting date = today
    var today = new Date();
    $('inpPlantDate').value = today.toISOString().slice(0, 10);
  }

  function clearHarvestResult() {
    $('resultsPanel').classList.remove('on');
    $('harvestInputError').textContent = '';
  }
  document.querySelectorAll('#selCrop, #selRegion, #inpPlantDate, input[name="variety"], input[name="irrigation"]').forEach(function (field) {
    field.addEventListener('input', clearHarvestResult);
    field.addEventListener('change', clearHarvestResult);
  });
  window.estimateHarvest = function () {
    clearHarvestResult();
    CD  = window.AfroTools && window.AfroTools.countryData;
    CGD = window.AfroTools && window.AfroTools.cropGrowthData;
    ENG = window.AfroTools && window.AfroTools.CountryHarvestDateEngine;
    if (!CD || !CGD || !ENG) { alert('Data not loaded. Please refresh the page.'); return; }

    var plantDateStr = $('inpPlantDate').value;
    if (!plantDateStr) {
      $('harvestInputError').textContent = 'Enter a planting date to estimate your harvest window.';
      $('inpPlantDate').focus();
      return;
    }

    var varietyEl = document.querySelector('input[name="variety"]:checked');
    var irrigEl   = document.querySelector('input[name="irrigation"]:checked');

    var inputs = {
      cropId:       $('selCrop').value,
      regionId:     $('selRegion').value,
      variety:      varietyEl ? varietyEl.value : 'medium',
      plantingDate: new Date(plantDateStr + 'T12:00:00'),
      irrigation:   irrigEl ? irrigEl.value : 'rainfed'
    };

    var r = ENG.calculate(inputs, CD, CGD);
    if (r.error) { alert(r.message); return; }

    renderResults(r);
  };

  function renderResults(r) {
    var panel = $('resultsPanel');
    panel.classList.add('on');
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Harvest hero
    $('rHarvestDate').textContent = r.harvestDateStr;
    $('rHarvestSub').textContent = r.adjustedDays + ' days from planting · ' + r.cropName + ' (' + r.variety + ')';
    var start = r.harvestWindowStart;
    var end = r.harvestWindowEnd;
    var startYear = start.getFullYear() !== end.getFullYear() ? ' ' + start.getFullYear() : '';
    $('rHarvestWindow').textContent = 'Estimated harvest window: ' + fmtDateShort(start) + startYear + ' – ' + fmtDateShort(end) + ' ' + end.getFullYear();

    // Metrics
    var today = new Date();
    var daysToHarvest = Math.ceil((r.harvestDate.getTime() - today.getTime()) / 86400000);
    var weeksToHarvest = (daysToHarvest / 7).toFixed(1);
    var mr = $('metricsRow');
    mr.innerHTML = '';
    var metrics = [
      { val: r.adjustedDays + ' days', lbl: 'Total Growing Period' },
      { val: daysToHarvest > 0 ? daysToHarvest + ' days' : 'Passed', lbl: 'Days Until Harvest' },
      { val: r.avgTempC + '°C', lbl: 'Region Avg Temperature' }
    ];
    if (r.daysSincePlanting >= 0 && r.daysSincePlanting <= r.adjustedDays && r.currentStageIdx >= 0) {
      metrics.push({ val: r.stages[r.currentStageIdx].label, lbl: 'Current Growth Stage' });
    }
    metrics.forEach(function (m) {
      var d = document.createElement('div'); d.className = 'metric-card';
      d.innerHTML = '<div class="metric-val">' + m.val + '</div><div class="metric-lbl">' + m.lbl + '</div>';
      mr.appendChild(d);
    });

    // Timeline
    $('tlHarvestLabel').textContent = fmtDateShort(r.harvestDate);
    var bar = $('timelineBar');
    bar.innerHTML = '';
    var legend = $('timelineLegend');
    legend.innerHTML = '';
    r.stages.forEach(function (stage, idx) {
      var div = document.createElement('div');
      div.className = 'timeline-stage' + (idx === r.currentStageIdx ? ' active' : '');
      div.style.width  = stage.widthPct + '%';
      div.style.background = stage.color;
      div.style.minWidth = stage.widthPct > 5 ? '0' : '4px';
      var labelText = stage.widthPct > 10 ? stage.label : '';
      div.textContent = labelText;
      div.title = stage.label + ': ' + fmtDateShort(stage.startDate) + ' – ' + fmtDateShort(stage.endDate);
      bar.appendChild(div);

      // Legend
      var li = document.createElement('div'); li.className = 'legend-item';
      li.innerHTML = '<span class="legend-dot" style="background:' + stage.color + '"></span><span class="legend-text">' + stage.label + ' (' + fmtDateShort(stage.startDate) + '–' + fmtDateShort(stage.endDate) + ')</span>';
      legend.appendChild(li);
    });

    // Adjustment note
    var adjEl = $('adjNote');
    if (r.adjustmentNote) {
      adjEl.textContent = '&#9432; ' + r.adjustmentNote;
      adjEl.style.display = 'block';
    } else {
      adjEl.style.display = 'none';
    }

    // Season context
    var scEl = $('seasonCtx');
    if (r.seasonCtx) {
      $('seasonCtxText').textContent = 'Planting in the ' + r.seasonCtx.name + '. Season rains expected until ' + r.seasonCtx.endMonthName + '.';
      scEl.style.display = 'block';
    } else {
      scEl.style.display = 'none';
    }

    // Late warning
    var lwEl = $('lateWarning');
    if (r.lateWarning) {
      $('lateWarningText').textContent = r.lateWarning;
      lwEl.style.display = 'block';
    } else {
      lwEl.style.display = 'none';
    }

    // Key dates list
    var kdList = $('keyDatesList');
    kdList.innerHTML = '';
    r.keyDates.forEach(function (kd) {
      var li = document.createElement('li');
      if (kd.isPast) li.classList.add('kd-past');
      if (kd.isHarvest) li.classList.add('kd-harvest');
      var dateStr = kd.date ? fmtDateShort(kd.date) : '';
      var dayLabel = kd.day != null ? 'Day ' + kd.day : '';
      var dueBadge = kd.isDue ? '<span class="kd-due">DUE NOW</span>' : '';
      li.innerHTML = '<span class="kd-date">' + dateStr + '<span class="kd-day">' + dayLabel + '</span></span><span class="kd-label">' + kd.label + dueBadge + '</span>';
      kdList.appendChild(li);
    });

    // Harvest signs
    $('harvestSignsText').textContent = r.harvestSigns;
    var lrEl = $('lateRisk');
    if (r.lateHarvestRisk) {
      $('lateRiskText').textContent = r.lateHarvestRisk;
      lrEl.style.display = 'block';
    } else {
      lrEl.style.display = 'none';
    }
    var tnEl = $('transplantNote');
    if (r.transplantNote) {
      $('transplantNoteText').textContent = r.transplantNote;
      tnEl.style.display = 'block';
    } else {
      tnEl.style.display = 'none';
    }
  }

})();
<\/script>
</body>
</html>`;
}

let generated = 0;
COUNTRIES.forEach(function(country) {
  const filePath = path.join(OUT_DIR, country.slug + '.html');
  fs.writeFileSync(filePath, generatePage(country), 'utf8');
  generated++;
  process.stdout.write('  [' + generated + '/54] ' + country.name + '\n');
});

console.log('\n✅ Generated ' + generated + ' harvest-date country pages in agriculture/harvest-date/');
