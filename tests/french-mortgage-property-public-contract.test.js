const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const registry = require('../data/registry/french-mortgage-property.json');
const publicRoutes = require('../assets/js/data/french-mortgage-property-routes.json');

test('French mortgage and property ships all 66 runtime contracts without internal review evidence', () => {
  assert.equal(publicRoutes.count, 66);
  assert.equal(publicRoutes.rows.length, 66);
  assert.equal(new Set(publicRoutes.rows.map((row) => row.frenchRoute)).size, 66);
  assert.deepEqual(Object.keys(publicRoutes), ['count', 'rows']);
  for (const [index, row] of publicRoutes.rows.entries()) {
    const maintained = registry.rows[index];
    assert.deepEqual(Object.keys(row), [
      'englishId', 'frenchRoute', 'name', 'workflowControl', 'engineMode', 'sharedEngine', 'fields'
    ]);
    for (const [key, value] of Object.entries(row)) assert.deepEqual(value, maintained[key]);
  }
  const runtime = readFileSync(require.resolve('../assets/js/pages/french-mortgage-property-app.js'), 'utf8');
  assert.match(runtime, /fetch\('\/assets\/js\/data\/french-mortgage-property-routes\.json'/);
  assert.doesNotMatch(runtime, /\/data\/registry\//);
});
