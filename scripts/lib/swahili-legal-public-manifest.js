const runtimeKeys = [
  'englishId', 'swahiliRoute', 'name', 'workflowControl', 'engineMode', 'sharedEngine',
  'fields', 'resultIntro', 'resultLabels', 'source', 'parserValidPdf', 'clearStaleOnInput',
  'countryPresets', 'jurisdictionSources'
];

function publicSwahiliLegalManifest(rows) {
  const publicRows = rows.map((row) => Object.fromEntries(
    runtimeKeys.filter((key) => Object.hasOwn(row, key)).map((key) => [key, row[key]])
  ));
  return `${JSON.stringify({ count: publicRows.length, rows: publicRows })}\n`;
}

module.exports = { publicSwahiliLegalManifest };
