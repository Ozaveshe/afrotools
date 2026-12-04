(() => {
  'use strict';
  const form = document.querySelector('[data-car-quote-compare]');
  if (!form) return;
  const output = form.querySelector('output');
  const french = form.lang === 'fr';
  form.addEventListener('input', () => { output.textContent = ''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const first = Math.round(form.elements.first.valueAsNumber * 100);
    const second = Math.round(form.elements.second.valueAsNumber * 100);
    if (![first, second].every(Number.isSafeInteger)) {
      output.textContent = french ? 'Saisissez des montants plus petits pour les comparer avec précision.' : 'Enter smaller amounts to compare these quotes accurately.';
      return;
    }
    const difference = Math.abs(first - second) / 100;
    const amount = new Intl.NumberFormat(french ? 'fr' : 'en', {style:'currency', currency:form.dataset.currency, currencyDisplay:'code'}).format(difference);
    if (french) {
      output.textContent = difference === 0 ? 'Les deux devis sont identiques.' : (first < second ? 'Le premier devis' : 'Le deuxième devis') + ' est moins cher de ' + amount + '.';
      return;
    }
    output.textContent = difference === 0 ? 'The two on-road quotes are equal.' : (first < second ? 'The first' : 'The second') + ' quote is lower by ' + amount + '.';
  });
  form.querySelector('button[type="submit"]').disabled = false;
  const startup = form.querySelector('[data-quote-startup]');
  if (startup) {
    startup.disabled = false;
    const startupNote = form.parentElement.querySelector('[data-quote-startup-note]');
    if (startupNote) startupNote.hidden = true;
  }
})();
