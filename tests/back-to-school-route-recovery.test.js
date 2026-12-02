'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const route = '/tools/back-to-school/';
const page = read('tools/back-to-school/index.html');

test('the historical school budget URL owns its indexable calculator', () => {
  assert.ok(page.includes('rel="canonical" href="https://afrotools.com' + route + '"'));
  assert.doesNotMatch(page, /noindex|http-equiv=["']refresh/i);
  const redirects = read('_redirects').split(/\r?\n/).map(line => line.trim().split(/\s+/)[0]);
  assert.ok(!redirects.includes(route) && !redirects.includes(route.slice(0, -1)));
  const policy = JSON.parse(read('data/registry/route-policy.json'));
  assert.ok(!policy.canonicalDecisions.some(row => row.source.replace(/\/$/, '') === route.slice(0, -1)));
});

test('page and noindex embed share the existing calculator and link the term planner', () => {
  const embed = read('widgets/iframe/education-school-fees-budget.html');
  for (const html of [page, embed]) {
    assert.match(html, /src="\/widgets\/lite\/widget-pack\.js/);
    assert.match(html, /renderLiteWidget\([\s\S]*?widgetId:\s*["']school-fees-budget["']/);
  }
  assert.match(embed, /name="robots" content="noindex,\s*follow"/);
  assert.match(page, /href="\/tools\/school-fees\/"/);
  assert.ok(read('tools/school-fees/index.html').includes('href="' + route + '"'));
  assert.ok(read('categories/index.html').includes("label:'Back-to-school budget', href:'" + route + "'"));
});
