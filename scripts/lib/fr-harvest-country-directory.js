'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..');

function loadCountryInventory() {
  const context = { window: {} }; vm.createContext(context);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "data/agriculture/country-index.js"), "utf8"), context, { timeout: 1000 });
  const countries = JSON.parse(JSON.stringify(context.window.AfroTools.countryIndex));
  assert.equal(countries.length, 54); assert.equal(new Set(countries.map(row => row.code)).size, 54); assert.equal(new Set(countries.map(row => row.slug)).size, 54);
  for (const country of countries) { assert.match(country.code, /^[A-Z]{2}$/); assert.match(country.slug, /^[a-z]+(?:-[a-z]+)*$/); }
  return countries;
}

const frenchNames = new Intl.DisplayNames(['fr'], { type: 'region' });
const harvestCountries = loadCountryInventory().map(({ code, slug }) => {
  const native = slug === 'mauritania';
  return {
    slug,
    href: native ? '/fr/agriculture/calendrier-recolte-mauritanie/' : '/agriculture/harvest-date/' + slug,
    text: frenchNames.of(code) + (native ? ' (en français)' : ' (en anglais)')
  };
}).sort((left, right) => left.text.localeCompare(right.text, 'fr'));

function renderHarvestDirectory() {
  const links = harvestCountries.map(({ href, text }) => '<li><a href="' + href + '">' + text + '</a></li>').join('');
  return '<nav class="card" aria-labelledby="harvestCountries"><h2 id="harvestCountries">Calendriers de récolte par pays</h2><ul class="seo-links-list">' + links + '</ul></nav>';
}

module.exports = { harvestCountries, loadCountryInventory, renderHarvestDirectory };
