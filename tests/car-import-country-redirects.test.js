// Local route-contract proof. Netlify deployment behavior still needs a live check.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const routeApi = require('../scripts/lib/route-contract');
const cars = require('../assets/js/lib/car-price-intelligence');
const data = require('../data/cars/price-intelligence.json');

const root = path.resolve(__dirname, '..');
const base = '/tools/car-import-cost/';
const rules = routeApi.parseRedirectsFile().filter(rule => rule.route.startsWith(base));
const countries = Object.values(data.countries).filter(country => country.directory_enabled !== false);
const real = countries.filter(country => fs.existsSync(path.join(root, base, country.slug, 'index.html')));
const missing = countries.filter(country => !real.includes(country));

test('every emitted car-directory link has a real country page or an exact non-forced fallback', () => {
  const calculatorCountries = real.filter(country => country.import_enabled !== false);
  const quoteCountries = real.filter(country => country.import_enabled === false);
  assert.deepEqual(calculatorCountries.map(country => country.code).sort(), ['GH', 'KE', 'NG', 'TZ', 'UG', 'ZM']);
  assert.deepEqual(quoteCountries.map(country => country.code), ['BW']);
  assert.equal(real.length, 7);
  assert.equal(missing.length, 13);
  const worksheet = fs.readFileSync(path.join(root, base, 'botswana', 'index.html'), 'utf8');
  assert.match(worksheet, /<form\b[^>]*\bid="quote-form"/);
  assert.doesNotMatch(worksheet, /\bid="carImportApp"/, 'the quote worksheet does not add a tariff calculator');
  const fallbacks = rules.filter(rule => rule.target.startsWith(base + '#requested-country='));
  assert.equal(fallbacks.length, missing.length);
  for (const country of countries) {
    const emitted = cars.buildCalculatorUrl({country, sourceMarket: 'japan',
      vehicle: {make: 'Toyota', model: 'Hilux', year: 2020, cc: [2600, 2600]}, sourcePrice: {median: 28500}});
    if (country.import_enabled === false) {
      assert.equal(emitted, '', `${country.slug} must not offer an unsupported calculator`);
    } else {
      const url = new URL(emitted, 'https://afrotools.com');
      assert.equal(url.pathname, `${base}${country.slug}/`);
      assert.equal(url.searchParams.get('country'), country.code);
    }
    // Exact legacy bookmarks still retain their non-forced, query-preserving fallback.
    const rule = fallbacks.find(rule => rule.route === `${base}${country.slug}/`);
    if (real.includes(country)) assert.equal(rule, undefined, `${country.slug} keeps its real page`);
    else {
      assert.ok(rule, `${country.slug} needs a fallback for legacy bookmarks`);
      assert.equal(rule.statusCode, 301);
      assert.equal(rule.force, false);
      assert.equal(rule.target, base + '#requested-country=' + country.code);
      assert.equal(new URL(rule.target, 'https://afrotools.com').search, '', 'no target query may discard incoming prefill parameters');
    }
  }
});

test('fallbacks cannot capture the canonical, arbitrary country names, or deeper paths', () => {
  const aliases = rules.filter(rule => rule.target.startsWith(base + '#requested-country='));
  for (const rule of aliases) {
    assert.ok(!/[*:]/.test(rule.route), 'an exact allowlist replaces the self-matching splat');
    assert.notEqual(rule.route.replace(/\/$/, ''), base.replace(/\/$/, ''));
    assert.ok(missing.some(country => rule.route === `${base}${country.slug}/`));
  }
  for (const route of [base, `${base}not-a-country/`, `${base}mozambique/details/`, `${base}mozambique/index.html`]) {
    assert.ok(!aliases.some(rule => rule.route.replace(/\/$/, '') === route.replace(/\/$/, '')));
  }
});

test('route synchronization preserves the unmanaged exact fallback rules', () => {
  const before = fs.readFileSync(path.join(root, '_redirects'), 'utf8');
  const after = routeApi.syncRedirectContract(routeApi.buildRouteGraph(), {write: false}).content;
  for (const country of missing) {
    const rule = rules.find(rule => rule.route === `${base}${country.slug}/`);
    assert.ok(before.indexOf(rule.raw) > before.indexOf('# END CANONICAL ROUTE CONTRACT'));
    assert.ok(after.includes(rule.raw));
  }
});

test('only the native Botswana handoff skip is handled by its originating transition promise', () => {
  const vm = require('node:vm');
  const html = fs.readFileSync(path.join(root, base, 'index.html'), 'utf8');
  const source = html.match(/<script id="car-import-quote-navigation">([\s\S]*?)<\/script>/)[1];
  const listeners = {};
  const window = { location: new URL('https://afrotools.com/tools/car-import-cost/'),
    addEventListener: (name, handler) => { listeners[name] = handler; } };
  vm.runInNewContext(source, { window, URL, DOMException });
  assert.deepEqual(Object.keys(listeners), ['pageswap'], 'no global rejection or error filter');
  function handlerFor(url) {
    let caught;
    let skipped = 0;
    listeners.pageswap({ activation: { entry: { url } },
      viewTransition: { ready: { catch: callback => { caught = callback; } }, skipTransition: () => { skipped++; } } });
    return { caught, skipped };
  }
  const selected = handlerFor('https://afrotools.com/tools/car-import-cost/botswana/');
  const handle = selected.caught;
  assert.equal(selected.skipped, 1);
  assert.equal(typeof handle, 'function');
  assert.equal(handle(new DOMException('Transition was skipped', 'AbortError')), undefined);
  assert.equal(handle(new DOMException('Other browser cancellation wording', 'AbortError')), undefined);
  const applicationAbort = new Error('Transition was skipped');
  applicationAbort.name = 'AbortError';
  for (const error of [new Error('Transition was skipped'), applicationAbort,
    new DOMException('Transition was skipped', 'InvalidStateError')]) assert.throws(() => handle(error), error);
  assert.deepEqual(handlerFor('https://afrotools.com/tools/car-import-cost/kenya/'), { caught: undefined, skipped: 0 });
  assert.deepEqual(handlerFor('https://example.com/tools/car-import-cost/botswana/'), { caught: undefined, skipped: 0 });
  assert.doesNotThrow(() => listeners.pageswap({}));
});
