// Botswana PAYE — Source: Botswana Unified Revenue Service (BURS)
const { createEngine } = require('./_factory');
const historical = createEngine({
  country: 'BW', countryName: 'Botswana', currency: 'BWP',
  source: 'Botswana Unified Revenue Service (BURS)',
  /* source-confidence-stamp:start */
  lastUpdated: '2026-03-01',
  sourceCheckedOn: '2025-07-01',
  nextReviewDate: '2025-09-29',
  /* source-confidence-stamp:end */

  bands: [[48000,0],[36000,0.05],[36000,0.125],[36000,0.1875],[Infinity,0.25]],
  socialSecurity: [],
  employerSS: []
});


// Resident annual PAYE, Income Tax Act 2026 Schedule 1, effective 1 July 2026.
const current = createEngine({
  country: 'BW', countryName: 'Botswana', currency: 'BWP',
  source: 'BURS Income Tax Act 2026, Schedule 1 (resident individuals): https://burs.org.bw/index.php/tax/tax-laws-2026?download=954%3Aincome-tax-act-amendment-2026',
  lastUpdated: '2026-07-01', sourceCheckedOn: '2026-12-02',
  bands: [[48000,0],[36000,0.05],[36000,0.125],[36000,0.1875],[244000,0.25],[Infinity,0.275]]
});
module.exports = {
  ...current,
  getOptions() {
    return { ...current.getOptions(), taxYears: ["2026/27", "2025/26"], defaultTaxYear: "2026/27", residency: "resident" };
  },
  calculate(params) {
    const taxYear = params.taxYear || '2026/27';
    if (!['2025/26', '2026/27'].includes(taxYear)) throw new RangeError('Supported Botswana tax years: 2025/26 and 2026/27.');
    const engine = taxYear === '2025/26' ? historical : current;
    return { ...engine.calculate(params), taxYear };
  }
};
