const assert = require('node:assert/strict');
const test = require('node:test');
const {buildCalculatorUrl} = require('../assets/js/lib/car-price-intelligence');

const country = {code: 'NG', slug: 'nigeria', import_enabled: true};
const vehicle = {make: 'Toyota', model: 'Noah / Voxy', year: 2018, body: 'mpv', cc: [1800, 2000], mileage: '45k-110k km'};

test('a seller quote carries the documented body and leaves the purchase price and unknown specifications open', () => {
  for (const type of ['sedan', 'hatchback', 'suv', 'mpv', 'pickup', 'truck', 'motorcycle']) {
    const url = new URL(buildCalculatorUrl({country, vehicle: {...vehicle, body: type}}), 'https://afrotools.com');
    assert.deepEqual(Object.fromEntries(url.searchParams), {
      country: 'NG', make: 'Toyota', model: 'Noah', year: '2018', newQuote: '1', bodyType: type
    });
  }
  for (const body of ['', undefined, 'unclassified', 'sedan / wagon']) {
    const url = new URL(buildCalculatorUrl({country, vehicle: {...vehicle, body}}), 'https://afrotools.com');
    assert.equal(url.searchParams.has('bodyType'), false);
  }
});

test('an observed comparison price can travel with its source, while planning-range prices and midpoint engines stay off the quote', () => {
  const build = sourcePrice => new URL(buildCalculatorUrl({country, vehicle, sourceMarket: 'uae', sourcePrice}), 'https://afrotools.com');
  const observed = build({sourceType: 'dated-marketplace-observation', median: 12200});
  assert.equal(observed.searchParams.get('source'), 'uae');
  assert.equal(observed.searchParams.get('price'), '12200');
  assert.equal(observed.searchParams.has('engineCc'), false);
  assert.equal(build({sourceType: 'planning-estimate', median: 12200}).searchParams.has('price'), false);
  assert.equal(buildCalculatorUrl({country: {...country, import_enabled: false}, vehicle}), '');
});
