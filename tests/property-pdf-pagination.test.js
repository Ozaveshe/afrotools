const assert = require('node:assert/strict');
const fs = require('node:fs');
const { test } = require('node:test');
const vm = require('node:vm');

test('property PDF wraps long content and preserves it across pages', () => {
  const source = fs.readFileSync(require.resolve('../assets/js/engines/french-mortgage-property.js'), 'utf8');
  const browser = { TextEncoder };
  vm.runInNewContext(source, browser);
  const engine = browser.AfroTools.FrenchMortgagePropertyEngine;
  const bytes = Buffer.from(engine.createPdf('Contrat', [
    'A'.repeat(180),
    ...Array.from({ length: 60 }, (_, index) => 'Clause ' + index),
    'Dernière clause'
  ]));
  const pdf = bytes.toString('ascii');
  assert.match(pdf, /\/Count 2\b/);
  const rendered = [...pdf.matchAll(/^\(([^)]*)\) Tj$/gm)].map((match) => match[1]);
  assert(rendered.every((line) => line.length <= 75));
  assert.equal(rendered.filter((line) => /^A+$/.test(line)).join(''), 'A'.repeat(180));
  assert.equal(rendered.at(-1), 'Derniere clause');
  const xref = Number(pdf.match(/startxref\n(\d+)/)[1]);
  const [, , , ...offsets] = pdf.slice(xref).split('\n');
  for (const [index, row] of offsets.slice(0, 7).entries()) {
    assert.equal(Number(row.slice(0, 10)), pdf.indexOf((index + 1) + ' 0 obj'));
  }
});
