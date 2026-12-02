// Cameroon General Tax Code 2026, articles 29, 34, 69 and 81.
(function (root) {
  function salaryBase(annualGross, annualEmployeePension) {
    const professionalExpenses = Math.min(annualGross * 0.30, 4800000);
    const salaryAllowance = 500000;
    const taxableIncome = Math.max(0, annualGross - annualEmployeePension - professionalExpenses - salaryAllowance);
    // Annual salary inputs represent twelve equal monthly payments.
    return { professionalExpenses, salaryAllowance, taxableIncome, withhold: annualGross >= 62000 * 12 };
  }
  if (typeof module === 'object' && module.exports) module.exports = salaryBase;
  else root.cameroonSalaryBase = salaryBase;
})(globalThis);
