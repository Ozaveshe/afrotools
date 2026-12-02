(function () {
  'use strict';
  const planner = document.getElementById('fuel-generator-planner');
  if (!planner) return;
  const product = document.getElementById('fg-product');
  const usage = document.getElementById('fg-use');
  const hours = document.getElementById('fg-hours');
  const days = document.getElementById('fg-days');
  const quote = document.getElementById('fg-price');
  const output = document.getElementById('fg-result');
  const format = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

  function update() {
    const local = quote.value !== '' || quote.validity.badInput;
    planner.querySelectorAll('[data-fg-source]').forEach(source => {
      source.hidden = local || source.dataset.fgSource !== product.value;
    });
    const fields = [usage, hours, days, quote];
    fields.forEach(field => field.setAttribute('aria-invalid', String(!field.validity.valid)));
    const invalid = fields.find(field => !field.validity.valid);
    if (invalid) {
      output.textContent = 'Check ' + invalid.labels[0].textContent.trim().toLowerCase() + '.';
      return;
    }
    const price = local ? quote.valueAsNumber : Number(product.selectedOptions[0].dataset.price);
    if (!(price > 0)) {
      output.textContent = 'Enter a local price per litre to calculate the budget.';
      return;
    }
    const litres = usage.valueAsNumber * hours.valueAsNumber * days.valueAsNumber;
    const cost = litres * price;
    if (!Number.isFinite(cost)) {
      output.textContent = 'The entered figures are too large to calculate a budget.';
      return;
    }
    output.textContent = format.format(litres) + ' L/month × ' + planner.dataset.currency + ' ' +
      format.format(price) + '/L = ' + planner.dataset.currency + ' ' + format.format(cost) +
      '/month (' + (local ? 'your local quote' : 'country-page reference') + ').';
  }

  product.addEventListener('change', function () {
    quote.value = '';
    update();
  });
  [usage, hours, days, quote].forEach(field => field.addEventListener('input', update));
  planner.hidden = false;
  update();
})();
