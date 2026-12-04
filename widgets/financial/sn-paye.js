(function (root) {
  'use strict';
  const widgetScript = document.currentScript;
  const engineUrl = new URL('../../assets/js/engines/sn-paye.js?v=e1cd663d',
    widgetScript && widgetScript.src || 'https://afrotools.com/widgets/financial/sn-paye.js');
  let pendingEngine;

  function loadEngine() {
    const engine = root.SenegalPayeEngine;
    if (engine && typeof engine.calculateHousehold === 'function') return Promise.resolve(engine);
    if (!pendingEngine) {
      pendingEngine = new Promise(function (resolve, reject) {
        const script = document.createElement('script');
        script.src = engineUrl.href;
        script.onload = function () {
          const loaded = root.SenegalPayeEngine;
          if (loaded && typeof loaded.calculateHousehold === 'function') resolve(loaded);
          else reject(new Error('Senegal salary engine unavailable'));
        };
        script.onerror = function () { reject(new Error('Senegal salary engine could not load')); };
        document.head.appendChild(script);
      }).catch(function (error) {
        pendingEngine = undefined;
        throw error;
      });
    }
    return pendingEngine;
  }

  root.AfroWidgets = root.AfroWidgets || {};
  root.AfroWidgets.sn_paye = function (container, options) {
    container.innerHTML = '<div class="aw-title">Senegal PAYE calculator</div>' +
      '<form><label class="aw-label" for="awSnGross">Monthly gross salary (FCFA)</label>' +
      '<input class="aw-input" type="text" inputmode="numeric" id="awSnGross" placeholder="e.g. 1,000,000" required>' +
      '<button class="aw-btn aw-btn--primary" id="awSnCalc" type="submit">Calculate</button></form>' +
      '<p>Estimate for a salaried employee with one tax part, no dependants and one person liable for TRIMF. Use the full calculator for other households.</p>' +
      '<div id="awSnResult" aria-live="polite" aria-atomic="true"></div>' +
      (options && options.footerHTML || '');
    const result = container.querySelector('#awSnResult');
    const format = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
    const field = container.querySelector('#awSnGross');
    const button = container.querySelector('#awSnCalc');
    let revision = 0;
    field.addEventListener('input', function () {
      revision++;
      button.disabled = false;
      result.replaceChildren();
    });
    container.querySelector('form').addEventListener('submit', async function (event) {
      event.preventDefault();
      const input = field.value.trim();
      if (!/^(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+)$/.test(input)) {
        result.textContent = 'Enter a positive whole monthly salary in FCFA.';
        return;
      }
      const monthly = Number(input.replace(/,/g, ''));
      const submittedRevision = ++revision;
      button.disabled = true;
      result.textContent = 'Loading the salary calculator…';
      let engine;
      try {
        engine = await loadEngine();
      } catch {
        if (submittedRevision === revision) {
          button.disabled = false;
          result.textContent = 'The salary calculator could not load. Try again or open the full tool below.';
        }
        return;
      }
      if (submittedRevision !== revision) return;
      button.disabled = false;
      const salary = engine.calculate(monthly * 12);
      if (salary.error) {
        result.textContent = 'Enter a valid monthly salary.';
        return;
      }
      const rows = [
        ['Monthly take-home', salary.netAnnual / 12],
        ['Monthly gross', monthly],
        ['Monthly employee IPRES', salary.ipres / 12],
        ['Monthly income tax', salary.annualPAYE / 12],
        ['Monthly TRIMF', salary.trimf / 12],
        ['Annual taxable income', salary.taxableAnnual],
        ['Annual take-home', salary.netAnnual]
      ];
      result.replaceChildren();
      for (const [label, value] of rows) {
        const row = document.createElement('div');
        row.className = 'aw-result-row';
        const title = document.createElement('span');
        title.textContent = label;
        const amount = document.createElement('span');
        amount.textContent = 'FCFA ' + format.format(value);
        row.append(title, amount);
        result.append(row);
      }
    });
  };
})(window);
