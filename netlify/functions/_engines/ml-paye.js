// Mali PAYE (ITS) — Source: Direction Générale des Impôts (DGI)
const { createEngine } = require('./_factory');
const engine = createEngine({
  country: 'ML', countryName: 'Mali', currency: 'XOF',
  source: 'Direction Générale des Impôts (DGI)',
  /* source-confidence-stamp:start */
  lastUpdated: '2026-12-02',
  sourceCheckedOn: '2026-12-02',
  nextReviewDate: '2027-01-02',
  /* source-confidence-stamp:end */

  bandType: 'cumulative',
  bands: [[330000,0],[578400,.05],[1176400,.12],[1789733,.18],[2384195,.26],[3494130,.31],[Infinity,.37]],
  socialSecurity: [{ key: 'inps', label: 'INPS (3.6%)', rate: 0.036 }, { key: 'amo', label: 'AMO (3.06%)', rate: .0306, taxDeductible: false }],
  employerSS: [{ key: 'inps', label: 'Employer contributions (20.4% midpoint)', rate: 0.204 }]
});

const calculate = engine.calculate.bind(engine);
engine.calculate = function (input) {
  const output = calculate(input);
  const gross = output.input.grossAnnual;
  output.employer.totalCostAnnualMin = Math.round(gross * 1.189);
  output.employer.totalCostAnnualMax = Math.round(gross * 1.219);
  output.meta.assumptions = [...(output.meta.assumptions || []),
    'Permanent private employee, before family relief and special exemptions. Employer totalCostAnnual uses the midpoint of the 18.9�21.9% contribution range. Other employer taxes and benefits excluded.'];
  return output;
};
module.exports = engine;
