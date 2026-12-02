'use strict';
const form = document.getElementById('quote-form');
const result = document.getElementById('quote-result');
const format = new Intl.NumberFormat('en-BW', { style: 'currency', currency: 'BWP', currencyDisplay: 'code' });
form.addEventListener('input', () => result.replaceChildren());
form.addEventListener('submit', event => {
  event.preventDefault();
  const fields = Array.from(form.querySelectorAll('input'));
  const unknown = fields.filter(field => field.value === '');
  const sums = { landed: 0, road: 0 };
  for (const field of fields) {
    if (field.value !== '') sums[field.dataset.stage] += Math.round(field.valueAsNumber * 100);
  }
  const pendingBorder = unknown.some(field => field.dataset.stage === 'landed');
  const append = text => {
    const line = document.createElement('p');
    line.textContent = text;
    result.append(line);
  };
  result.replaceChildren();
  append((pendingBorder ? 'Known landed costs' : 'Quoted landed total') + ' — ' + format.format(sums.landed / 100));
  append((unknown.length ? 'Known on-road costs' : 'Quoted on-road total') + ' — ' + format.format((sums.landed + sums.road) / 100));
  if (unknown.length) append('Still to quote — ' + unknown.map(field => field.labels[0].textContent.trim()).join(', ') + '.');
});
form.querySelector('button[type=submit]').disabled = false;
document.getElementById('manual-total').hidden = true;


async function showSelectedVehicle() {
  const query = new URLSearchParams(location.search);
  if (query.get('country') !== 'BW') return;
  const make = query.get('make');
  const model = query.get('model');
  const year = query.get('year');
  if (!make || !model || !/^(?:19|20)[0-9]{2}$/.test(year || '')) return;
  const box = document.getElementById('vehicle-context');
  const description = box.querySelector('p');
  description.textContent = 'Selected for Botswana: ' + [year, make, model].join(' ') +
    '. Enter your own quotes in pula below. The amount in the incoming link is not a confirmed BWP quote.';
  box.hidden = false;
  try {
    const response = await fetch('/data/cars/price-intelligence.json');
    if (!response.ok) return;
    const catalog = await response.json();
    const vehicle = catalog.vehicles.find(item =>
      String(item.year) === year && item.make.toLowerCase() === make.toLowerCase() &&
      item.model.split('/')[0].trim().toLowerCase() === model.toLowerCase());
    if (vehicle) {
      const link = box.querySelector('a');
      link.href = '/cars/botswana/' + [vehicle.makeSlug, vehicle.modelSlug, year].map(encodeURIComponent).join('/') + '/';
      link.textContent = 'View the Botswana guide for the ' + [year, vehicle.make, vehicle.model].join(' ');
    }
  } catch {
    // The selected vehicle and country directory remain available without catalog data.
  }
}
showSelectedVehicle();
