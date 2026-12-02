'use strict';
const form = document.querySelector('#tn-bill');
const statusLine = document.querySelector('#tn-status');
const breakdown = document.querySelector('#tn-breakdown');
const money = new Intl.NumberFormat('fr-TN', {style: 'currency', currency: 'TND'});

function clearResult() {
  statusLine.textContent = '';
  breakdown.replaceChildren();
}
form.addEventListener('input', clearResult);
form.addEventListener('submit', event => {
  event.preventDefault();
  clearResult();
  const kwh = form.elements.kwh.valueAsNumber;
  const capacity = form.elements.capacity.valueAsNumber;
  const economic = capacity === 1 || capacity === 2;
  const supplied = form.elements.energy.value !== '';
  if (!supplied && !(economic && kwh <= 50)) {
    statusLine.textContent = 'Saisissez le montant énergie HT de la facture ou du simulateur STEG pour cette consommation.';
    form.elements.energy.focus();
    return;
  }
  const energy = supplied ? form.elements.energy.valueAsNumber : kwh * 0.062;
  const power = capacity * 0.700;
  const energyVat = kwh <= 300 ? 0.07 : 0.13;
  const rows = [
    [supplied ? 'Énergie HT saisie' : 'Énergie HT au premier tarif', energy],
    ['Redevance de puissance HT', power],
    ['TVA énergie (' + Math.round(energyVat * 100) + ' %)', energy * energyVat],
    ['TVA puissance (19 %)', power * 0.19],
    ['Collectivités locales', kwh * 0.005],
    ['Fonds de transition énergétique', economic && kwh <= 100 ? 0 : kwh * 0.005],
  ];
  let totalMillimes = 0;
  for (const [label, value] of rows) {
    const millimes = Math.round(value * 1000);
    totalMillimes += millimes;
    const term = document.createElement('dt');
    const amount = document.createElement('dd');
    term.textContent = label;
    amount.textContent = money.format(millimes / 1000);
    breakdown.append(term, amount);
  }
  statusLine.textContent = 'Sous-total mensuel estimé : ' + money.format(totalMillimes / 1000);
});
