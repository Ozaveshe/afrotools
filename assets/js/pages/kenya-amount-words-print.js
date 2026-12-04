(function () {
  'use strict';

  const amount = document.getElementById('amount');
  const error = document.getElementById('amountError');
  if (!amount || !error) return;

  function clearPrintSheet() {
    document.querySelector('[data-amount-print-sheet]')?.remove();
    document.body.removeAttribute('data-amount-printing');
  }

  function preparePrintSheet() {
    clearPrintSheet();
    if (!lastWords || !lastDocumentLine) return;

    const sheet = document.createElement('section');
    sheet.setAttribute('data-amount-print-sheet', '');
    const heading = document.createElement('h1');
    heading.textContent = 'Kenya shilling amount wording';
    const fields = document.createElement('dl');
    const rows = [
      ['Amount in figures', document.getElementById('fmtResult').textContent],
      ['Amount in words', lastWords],
      ['Document format', document.getElementById('docMode').selectedOptions[0].textContent],
      ['Document line', lastDocumentLine]
    ];
    for (const [label, value] of rows) {
      const term = document.createElement('dt');
      const detail = document.createElement('dd');
      term.textContent = label;
      detail.textContent = value;
      fields.append(term, detail);
    }
    const footer = document.createElement('footer');
    footer.textContent = 'AfroTools. Check that the words match the figures before signing or sharing.';
    sheet.append(heading, fields, footer);
    document.body.appendChild(sheet);
    document.body.setAttribute('data-amount-printing', '');
  }

  document.addEventListener('click', event => {
    if (!(event.target instanceof Element) || !event.target.closest('[data-afw-pdf]')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!lastWords || !lastDocumentLine) {
      error.textContent = 'Enter a valid amount before exporting a wording PDF.';
      amount.focus();
      return;
    }
    window.print();
  }, true);

  window.addEventListener('beforeprint', preparePrintSheet);
  window.addEventListener('afterprint', clearPrintSheet);
})();
