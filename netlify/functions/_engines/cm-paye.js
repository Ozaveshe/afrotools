// Cameroon PAYE (IRPP) — Source: Direction Générale des Impôts (DGI)
const salaryBase = require('../../../assets/js/lib/cameroon-salary-base');
const { createEngine, calcCumulativeBands } = require('./_factory');
const engine = createEngine({
  country: 'CM', countryName: 'Cameroon', currency: 'XAF',
  source: 'Direction Générale des Impôts (DGI)',
  /* source-confidence-stamp:start */
  lastUpdated: '2026-12-02',
  sourceCheckedOn: '2026-12-02',
  nextReviewDate: '2027-01-01',
  /* source-confidence-stamp:end */

  bandType: 'cumulative',
  bands: [[2000000,0.10],[3000000,0.15],[5000000,0.25],[Infinity,0.35]],
  socialSecurity: [{ key: 'cnps', label: 'CNPS (4.2%)', rate: 0.042, baseCap: 750000 }],
  employerSS: [{ key: 'cnps', label: 'CNPS (11.2%)', rate: 0.112, baseCap: 750000 }]
});

Object.assign(engine.formulaParameters, {
  professionalExpenseRate: 0.30, professionalExpenseCap: 4800000,
  salaryAllowance: 500000, monthlyWithholdingThreshold: 62000, communalSurchargeRate: 0.10
});
engine.calculate = function ({ grossAnnual, cnps = true }) {
  const gross = grossAnnual;
  const pensionBase = Math.min(gross, 9000000);
  const pension = cnps === false ? 0 : pensionBase * 0.042;
  const base = salaryBase(gross, pension);
  const { tax: irpp, bands } = calcCumulativeBands(base.withhold ? base.taxableIncome : 0, this.formulaParameters.bands);
  const cac = irpp * 0.10;
  const totalTax = irpp + cac;
  const totalDeductions = pension + totalTax;
  const net = gross - totalDeductions;
  const employerContribution = pensionBase * 0.112;
  return {
    input: { country: 'CM', grossAnnual, regime: 'STANDARD' },
    deductions: { cnps: Math.round(pension), totalDeductions: Math.round(totalDeductions) },
    tax: { taxableIncome: Math.round(base.taxableIncome), professionalExpenses: Math.round(base.professionalExpenses),
      salaryAllowance: base.salaryAllowance, bands, grossTax: Math.round(irpp), cac: Math.round(cac),
      reliefs: {}, netTax: Math.round(totalTax) },
    result: { netAnnual: Math.round(net), netMonthly: Math.round(net / 12),
      effectiveRate: (gross ? 100 * totalTax / gross : 0).toFixed(2) + '%',
      marginalRate: ((bands.at(-1)?.rate || 0) * 100) + '%' },
    employer: { cnps: Math.round(employerContribution), totalCostAnnual: Math.round(gross + employerContribution),
      totalCostMonthly: Math.round((gross + employerContribution) / 12) },
    meta: { regime: 'STANDARD', currency: 'XAF', lastUpdated: this.lastUpdated, sourceCheckedOn: this.sourceCheckedOn,
      nextReviewDate: this.nextReviewDate, source: this.source, assumptions: ['Twelve equal monthly salary payments. Employer contributions use the existing baseline estimate.'] }
  };
};
module.exports = engine;
