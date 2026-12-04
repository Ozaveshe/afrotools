const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const router = require('../assets/js/ai/amount-words-routing');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const start = html.indexOf('    function normalizeSearchText(');
const end = html.indexOf('    function normalizeSearchHref(', start);
const context = { window: { AfroToolsAIAmountWordsRouting: router }, aiHomeLocale: () => 'en' };
vm.runInNewContext(html.slice(start, end), context);
const paths = query => Array.from(context.homepageAmountMatches(query), tool => tool.href);

test('homepage searches open the dedicated amount-to-words tools by currency', () => {
  assert.deepEqual(paths('write naira amount in words'), ['/tools/naira-to-words/']);
  assert.deepEqual(paths('write Ghana cedi amount in words'), ['/tools/amount-words-gh/']);
  assert.deepEqual(paths('write Kenya amount in words'), ['/tools/amount-words-ke/']);
  assert.deepEqual(paths('amount in words'), [
    '/tools/naira-to-words/', '/tools/amount-words-ke/', '/tools/amount-words-gh/'
  ]);
});

test('ambiguous, unrelated, and unsupported requests keep the normal search', () => {
  for (const query of [
    'compare naira and cedi amounts in words', 'write an essay in 500 words',
    'convert USD amount in words', 'invoice generator'
  ]) {
    assert.deepEqual(paths(query), [], query);
  }
});

test('localized search and a failed router load retain the normal search', () => {
  context.aiHomeLocale = () => 'fr';
  assert.deepEqual(paths('write naira amount in words'), []);
  context.aiHomeLocale = () => 'en';
  context.window.AfroToolsAIAmountWordsRouting = undefined;
  assert.deepEqual(paths('write naira amount in words'), []);
});
