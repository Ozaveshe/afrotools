(function () {
  'use strict';
  const area = document.getElementById('inpArea');
  const price = document.getElementById('inpBuyerPrice');
  const results = document.getElementById('resultsWrap');
  const status = document.getElementById('budgetInputError');

  function clearResult() {
    results.classList.remove('on');
    status.textContent = '';
    area.removeAttribute('aria-invalid');
    price.removeAttribute('aria-invalid');
  }

  document.querySelectorAll('.section-body input, .section-body select').forEach(function (field) {
    field.addEventListener('input', clearResult);
    field.addEventListener('change', clearResult);
  });

  function reject(field, message) {
    status.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.focus();
    return false;
  }

  window.greenhouseFieldBudget = {
    valid: function () {
      clearResult();
      if (!area.validity.valid || !Number.isFinite(area.valueAsNumber)) {
        return reject(area, 'Enter a greenhouse area between 50 and 10,000 square metres.');
      }
      if (!price.validity.valid) return reject(price, 'Enter a buyer price of zero or more per kilogram.');
      return true;
    },
    renderQuote: function (model) {
      const card = document.getElementById('buyerQuoteCard');
      card.hidden = price.value === '';
      if (card.hidden) return true;
      const quotedPrice = price.valueAsNumber;
      const sold = model.revenue.yieldKg;
      const revenue = sold * quotedPrice;
      if (!Number.isFinite(revenue) || revenue > Number.MAX_SAFE_INTEGER) {
        return reject(price, 'The quoted revenue is too large to estimate reliably. Check the price per kilogram.');
      }
      const net = revenue - model.running.total;
      const money = amount => model.symbol + ' ' + amount.toLocaleString('en-US', {maximumFractionDigits: 2});
      const payback = !model.capitalBasis ? 'Payback needs the original investment for an existing structure.'
        : net <= 0 ? 'No payback at this annual cash result.'
        : 'Estimated payback ' + (model.capitalBasis / net).toLocaleString('en-US', {maximumFractionDigits: 2}) + ' years.';
      document.getElementById('buyerQuoteResult').textContent =
        sold.toLocaleString('en-US', {maximumFractionDigits: 3}) + ' kg/year at ' + model.symbol + ' ' + price.value +
        '/kg gives annual revenue of ' + money(revenue) + ' and ' +
        (net < 0 ? 'an annual operating loss of ' : net > 0 ? 'an annual operating profit of ' : 'an annual operating result of ') +
        money(Math.abs(net)) + ' after running costs. ' + payback;
      return true;
    }
  };
}());
