(function () {
  'use strict';

  var COUNTRY_META = {
    AO: { name: "Angola", currency: 'AOA' },
    BF: { name: "Burkina Faso", currency: 'XOF' },
    BI: { name: "Burundi", currency: 'BIF' },
    BJ: { name: "Benin", currency: 'XOF' },
    BW: { name: "Botswana", currency: 'BWP' },
    CD: { name: "Congo - Kinshasa", currency: 'CDF' },
    CF: { name: "Central African Republic", currency: 'XAF' },
    CG: { name: "Congo - Brazzaville", currency: 'XAF' },
    CI: { name: "Côte d’Ivoire", currency: 'XOF' },
    CM: { name: "Cameroon", currency: 'XAF' },
    CV: { name: "Cape Verde", currency: 'CVE' },
    DJ: { name: "Djibouti", currency: 'DJF' },
    DZ: { name: "Algeria", currency: 'DZD' },
    EG: { name: "Egypt", currency: 'EGP' },
    ER: { name: "Eritrea", currency: 'ERN' },
    ET: { name: "Ethiopia", currency: 'ETB' },
    GA: { name: "Gabon", currency: 'XAF' },
    GH: { name: "Ghana", currency: 'GHS' },
    GM: { name: "Gambia", currency: 'GMD' },
    GN: { name: "Guinea", currency: 'GNF' },
    GQ: { name: "Equatorial Guinea", currency: 'XAF' },
    GW: { name: "Guinea-Bissau", currency: 'XOF' },
    KE: { name: "Kenya", currency: 'KES' },
    KM: { name: "Comoros", currency: 'KMF' },
    LR: { name: "Liberia", currency: 'LRD' },
    LS: { name: "Lesotho", currency: 'LSL' },
    LY: { name: "Libya", currency: 'LYD' },
    MA: { name: "Morocco", currency: 'MAD' },
    MG: { name: "Madagascar", currency: 'MGA' },
    ML: { name: "Mali", currency: 'XOF' },
    MR: { name: "Mauritania", currency: 'MRU' },
    MU: { name: "Mauritius", currency: 'MUR' },
    MW: { name: "Malawi", currency: 'MWK' },
    MZ: { name: "Mozambique", currency: 'MZN' },
    NA: { name: "Namibia", currency: 'NAD' },
    NE: { name: "Niger", currency: 'XOF' },
    NG: { name: "Nigeria", currency: 'NGN' },
    RW: { name: "Rwanda", currency: 'RWF' },
    SC: { name: "Seychelles", currency: 'SCR' },
    SD: { name: "Sudan", currency: 'SDG' },
    SL: { name: "Sierra Leone", currency: 'SLE' },
    SN: { name: "Senegal", currency: 'XOF' },
    SO: { name: "Somalia", currency: 'SOS' },
    SS: { name: "South Sudan", currency: 'SSP' },
    ST: { name: "São Tomé & Príncipe", currency: 'STN' },
    SZ: { name: "Eswatini", currency: 'SZL' },
    TD: { name: "Chad", currency: 'XAF' },
    TG: { name: "Togo", currency: 'XOF' },
    TN: { name: "Tunisia", currency: 'TND' },
    TZ: { name: "Tanzania", currency: 'TZS' },
    UG: { name: "Uganda", currency: 'UGX' },
    ZA: { name: "South Africa", currency: 'ZAR' },
    ZM: { name: "Zambia", currency: 'ZMW' },
    ZW: { name: "Zimbabwe", currency: 'ZWG' }
  };
  var ugandaBilling = window.AfroTools && window.AfroTools.engines && window.AfroTools.engines.ugandaElectricityBilling;
  var ugandaFields = document.getElementById('electricityUgandaFields');
  var previousUnits = document.getElementById('electricityPreviousUnits');
  var serviceMonths = document.getElementById('electricityServiceMonths');
  var dataset;
  var latestResult;
  var engine = window.AfroTools && window.AfroTools.engines && window.AfroTools.engines.electricityCost;
  var form = document.getElementById('electricityForm');
  if (!form || !engine) return;

  var country = document.getElementById('electricityCountry');
  var provider = document.getElementById('electricityProvider');
  var tariff = document.getElementById('electricityTariff');
  var amount = document.getElementById('electricityAmount');
  var custom = document.getElementById('electricityCustom');
  var customCurrency = document.getElementById('electricityCustomCurrency');
  var customRate = document.getElementById('electricityCustomRate');
  var customFixed = document.getElementById('electricityCustomFixed');
  var customTax = document.getElementById('electricityCustomTax');
  var percentDeduction = document.getElementById('electricityPercentDeduction');
  var fixedDeduction = document.getElementById('electricityFixedDeduction');
  var status = document.getElementById('electricityStatus');
  var result = document.getElementById('electricityResult');
  var sourceCard = document.getElementById('electricitySourceCard');
  var sourceLink = document.getElementById('electricitySource');
  var asOf = window.__AFROTOOLS_ELECTRICITY_AS_OF__ || new Date().toISOString().slice(0, 10);

  function track(name, params) {
    var analytics = window.AfroTools && window.AfroTools.analytics;
    if (analytics && typeof analytics.track === 'function') analytics.track(name, params || {});
  }

  function mode() {
    var selected = form.querySelector('input[name="electricityMode"]:checked');
    return selected ? selected.value : 'money_to_units';
  }

  function selectedRecord() {
    return dataset && dataset.records.find(function (record) { return record.tariff_id === tariff.value; });
  }

  function optionsFor(select, rows, valueKey, labelKey) {
    select.innerHTML = '';
    rows.forEach(function (row) {
      var option = document.createElement('option');
      option.value = row[valueKey];
      option.textContent = row[labelKey];
      select.appendChild(option);
    });
  }

  // Country guides and imported scenarios may refer to a custom-rate market.
  var regionNames = typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames([document.documentElement.lang || 'en'], { type: 'region' }) : null;
  Object.keys(COUNTRY_META).forEach(function (code) {
    if (!country.querySelector('option[value="' + code + '"]')) {
      country.add(new Option(regionNames ? regionNames.of(code) : COUNTRY_META[code].name, code));
    }
  });
  var requested = (new URLSearchParams(window.location.search).get('country') || '').toUpperCase();
  if (Object.prototype.hasOwnProperty.call(COUNTRY_META, requested)) country.value = requested;

  function countryState() {
    var rows = engine.recordsForCountry(dataset, country.value);
    var current = rows.filter(function (record) { return engine.recordStatus(record, asOf, dataset.default_freshness_days).available; });
    var stale = rows.length > 0 && current.length === 0;
    return { rows: rows, current: current, stale: stale };
  }

  function updateProviders() {
    var state = countryState();
    var providers = [];
    state.current.forEach(function (record) {
      if (!providers.some(function (item) { return item.provider_id === record.provider_id; })) providers.push(record);
    });
    optionsFor(provider, providers.length ? providers : [{ provider_id: '', provider_name: 'No verified provider available' }], 'provider_id', 'provider_name');
    provider.disabled = providers.length < 2;
    updateTariffs();
    custom.hidden = state.current.length > 0;
    if (state.current.length) {
      status.textContent = '';
      sourceCard.dataset.state = 'official';
    } else if (state.stale) {
      status.textContent = 'This tariff is no longer current enough for an automatic estimate. Enter a rate from a current bill or official notice instead.';
      sourceCard.dataset.state = 'stale';
      track('electricity_stale_data_shown', { country_code: country.value, market_state: 'stale' });
    } else {
      status.textContent = 'No current provider-and-class tariff is maintained for this country. Enter a current rate from your bill or official notice; it stays in this browser.';
      sourceCard.dataset.state = 'custom';
      track('electricity_unsupported_market', { country_code: country.value, market_state: 'unsupported' });
    }
    var meta = COUNTRY_META[country.value];
    if (!Array.from(customCurrency.options).some(function (option) { return option.value === meta.currency; })) {
      customCurrency.add(new Option(meta.currency, meta.currency));
    }
    customCurrency.value = meta.currency;
    updateCustomCurrency();
    track('electricity_country_selected', { country_code: country.value, automatic_coverage: Boolean(state.current.length) });
    renderSource();
  }

  function updateTariffs() {
    var state = countryState();
    var rows = state.current.filter(function (record) { return !provider.value || record.provider_id === provider.value; });
    if ((country.value === 'UG' || country.value === 'ET') && rows.length) {
      var lang = document.documentElement.lang;
      rows.push({ tariff_id: '', tariff_name: lang === 'fr' ? 'Autre catégorie / tarif actuel saisi' : lang === 'sw' ? 'Daraja jingine / tarifa ya sasa unayoingiza' : 'Other class / custom current rate' });
    }
    optionsFor(tariff, rows.length ? rows : [{ tariff_id: '', tariff_name: 'Use a custom local rate' }], 'tariff_id', 'tariff_name');
    tariff.disabled = rows.length === 0;
    renderSource();
  }

  function activeRecord() {
    var official = selectedRecord();
    if (official) return official;
    var meta = COUNTRY_META[country.value];
    return engine.customRateRecord({
      country_code: country.value, country_name: meta.name, currency: customCurrency.value,
      rate: customRate.value, fixed_charge: customFixed.value, tax_percent: customTax.value
    });
  }

  function updateCustomCurrency() {
    document.querySelectorAll('[data-electricity-currency]').forEach(function (node) { node.textContent = customCurrency.value; });
  }

  function showMonthlySchedule(record) {
    var section = document.getElementById('electricityMonthlySchedule');
    if (!record || record.pricing_model !== 'whole_month_block') {
      if (section) section.remove();
      return;
    }
    if (section && section.dataset.tariff === record.tariff_id) return;
    if (!section) {
      section = document.createElement('details');
      section.id = 'electricityMonthlySchedule';
      sourceCard.appendChild(section);
    }
    section.replaceChildren();
    section.dataset.tariff = record.tariff_id;
    var summary = document.createElement('summary');
    summary.textContent = 'View monthly rates and service charges';
    section.appendChild(summary);
    var table = document.createElement('table');
    var headings = table.createTHead().insertRow();
    ['Monthly kWh', 'ETB/kWh', 'Service charge (ETB)'].forEach(function (label) {
      var cell = document.createElement('th');
      cell.scope = 'col';
      cell.textContent = label;
      headings.appendChild(cell);
    });
    var body = table.createTBody();
    record.tiers.forEach(function (tier) {
      var row = body.insertRow();
      row.insertCell().textContent = tier.up_to == null ? '> ' + tier.from : (tier.from ? '> ' : '') + tier.from + ' – ' + tier.up_to;
      row.insertCell().textContent = tier.rate.toFixed(2);
      row.insertCell().textContent = tier.monthly_service_charge.toFixed(2);
    });
    section.appendChild(table);
  }

  function renderSource() {
    var record = selectedRecord();
    showMonthlySchedule(record);
    var monthly = record && record.pricing_model === 'whole_month_block';
    var budget = mode() === 'money_to_units';
    var moneyOption = form.querySelector('input[value="money_to_units"]');
    moneyOption.parentNode.lastChild.textContent = monthly ? ' Monthly budget → maximum kWh' : ' Money → prepaid units';
    document.getElementById('electricityAmountLabel').textContent = budget ? (monthly ? 'Monthly budget (ETB)' : 'Purchase amount') : 'Electricity units';
    document.getElementById('electricityAmountHelp').textContent = budget
      ? (monthly ? 'Enter the total budget for one billing month, including the service charge.' : 'Enter the money paid for the token; do not enter a token or meter number.')
      : 'Enter monthly or billing-period consumption in kWh.';
    document.getElementById('electricityPrepaidFields').hidden = !budget || monthly;
    if (ugandaFields) {
      ugandaFields.hidden = !(ugandaBilling && ugandaBilling.applies(record));
      ugandaFields.style.display = ugandaFields.hidden ? 'none' : '';
      var priorField = previousUnits.closest('label');
      priorField.hidden = mode() !== 'money_to_units';
      priorField.style.display = priorField.hidden ? 'none' : '';
    }
    if (!record) {
      sourceCard.dataset.state = countryState().stale ? 'stale' : 'custom';
      document.getElementById('electricitySourceTitle').textContent = countryState().stale ? 'Automatic estimate paused' : 'Custom-rate mode';
      document.getElementById('electricityFreshness').textContent = countryState().stale
        ? 'The stored official record failed its validity or verification window.'
        : 'No automatic tariff is claimed. Your rate is processed locally and is not saved.';
      sourceLink.hidden = true;
      return;
    }
    sourceCard.dataset.state = 'official';
    document.getElementById('electricitySourceTitle').textContent = record.provider_name + ' · ' + record.tariff_name;
    document.getElementById('electricityFreshness').textContent = 'Effective ' + record.effective_date + (record.valid_to ? ' to ' + record.valid_to : '') + ' · verified ' + record.last_verified_at + ' · ' + record.granularity.replace(/_/g, ' ') + ' · ' + record.confidence + ' confidence.';
    sourceLink.href = record.source_url;
    sourceLink.textContent = 'Open ' + record.source_name;
    sourceLink.hidden = false;
  }

  function deductions() {
    var rows = [];
    var percent = Number(percentDeduction.value);
    var fixed = Number(fixedDeduction.value);
    if (percent > 0) rows.push({ id: 'user_percent', label: 'User-entered percentage deduction', type: 'percent', value: percent });
    if (fixed > 0) rows.push({ id: 'user_fixed', label: 'User-entered fixed deduction', type: 'fixed', value: fixed });
    return rows;
  }

  function invalidateResult() {
    latestResult = null;
    result.hidden = true;
  }

  function clearError() {
    status.textContent = '';
    [amount, customRate, customFixed, customTax, percentDeduction, fixedDeduction, previousUnits, serviceMonths].filter(Boolean).forEach(function (input) { input.removeAttribute('aria-invalid'); });
  }

  function fail(input, message) {
    input.setAttribute('aria-invalid', 'true');
    status.textContent = message;
    result.hidden = true;
    input.focus();
  }

  function renderCalculation(record, calculation) {
    var isUnits = calculation.mode === 'money_to_units';
    var primary = isUnits ? calculation.units.toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' kWh' : engine.formatMoney(calculation.total, record.currency);
    document.getElementById('electricityPrimaryLabel').textContent = isUnits ? (record.pricing_model === 'whole_month_block' ? 'Maximum monthly usage within budget' : 'Estimated prepaid units') : 'Estimated electricity bill';
    document.getElementById('electricityPrimary').textContent = primary;
    document.getElementById('electricityMetricOneLabel').textContent = isUnits ? 'Amount for energy' : 'Energy charge';
    document.getElementById('electricityMetricOne').textContent = engine.formatMoney(isUnits ? calculation.amount_for_energy : calculation.energy_charge, record.currency);
    document.getElementById('electricityMetricTwoLabel').textContent = isUnits ? 'Deductions' : 'Effective cost per kWh';
    document.getElementById('electricityMetricTwo').textContent = isUnits ? engine.formatMoney(calculation.deduction_total, record.currency) : (calculation.effective_rate == null ? '— (0 kWh)' : engine.formatMoney(calculation.effective_rate, record.currency) + '/kWh');
    var breakdown = calculation.tier_breakdown.map(function (tier) {
      return '<li>' + tier.label + ': ' + tier.units.toLocaleString(undefined, { maximumFractionDigits: 2 }) + ' kWh × ' + engine.formatMoney(tier.rate, record.currency) + ' = ' + engine.formatMoney(tier.cost, record.currency) + '</li>';
    });
    if (isUnits && record.pricing_model === 'whole_month_block') {
      document.getElementById('electricityMetricTwoLabel').textContent = 'Budget left after monthly charges';
      document.getElementById('electricityMetricTwo').textContent = engine.formatMoney(calculation.purchase_amount - calculation.total_charged, record.currency);
    }
    if (calculation.fixed_charge > 0) breakdown.push('<li>Fixed charge: ' + engine.formatMoney(calculation.fixed_charge, record.currency) + '</li>');
    (calculation.levies || []).forEach(function (item) { breakdown.push('<li>' + item.label + ': ' + engine.formatMoney(item.amount, record.currency) + '</li>'); });
    (calculation.taxes || []).forEach(function (item) { breakdown.push('<li>' + item.label + ': ' + engine.formatMoney(item.amount, record.currency) + '</li>'); });
    if (calculation.minimum_charge_applied) breakdown.push('<li>Minimum charge applied.</li>');
    document.getElementById('electricityBreakdown').innerHTML = breakdown.join('');
    document.getElementById('electricityAssumptions').textContent = record.notes + (record.status === 'custom' ? ' Custom rates are not verified by AfroTools.' : ' This is a planning estimate, not an official bill or token receipt.');
    result.hidden = false;
    renderSource();
    latestResult = calculation;
  }

  function calculate(event) {
    if (event) event.preventDefault();
    clearError();
    var value = amount.valueAsNumber;
    if (mode() === 'money_to_units' && !(value > 0)) return fail(amount, 'Enter a purchase amount greater than zero.');
    if (!Number.isFinite(value) || value < 0) return fail(amount, 'Enter billing-period consumption in kWh, including zero.');
    var record = activeRecord();
    if (!record) return fail(customRate, 'Enter a current tariff rate greater than zero.');
    var official = record.status !== 'custom';
    if (official) {
      var freshness = engine.recordStatus(record, asOf, dataset.default_freshness_days);
      if (!freshness.available) {
        custom.hidden = false;
        return fail(customRate, 'This tariff is no longer current enough for an automatic estimate. Enter a current rate from your bill or official notice.');
      }
    }
    if (official && record.country_code === 'UG' && record.customer_class.indexOf('domestic_') === 0) {
      if (!ugandaBilling) return fail(amount, 'Uganda billing controls could not load. Reload before estimating.');
      var prepared = ugandaBilling.prepare(record, { mode: mode(), previousUnits: previousUnits.value, serviceMonths: serviceMonths.value, language: document.documentElement.lang });
      if (!prepared.ok) return fail(prepared.field === 'previousUnits' ? previousUnits : serviceMonths, prepared.error);
      record = prepared.record;
    }
    var calculation = mode() === 'money_to_units'
      ? engine.calculateUnits(record, value, { extra_deductions: record.pricing_model === 'whole_month_block' ? [] : deductions() })
      : engine.calculateBill(record, value);
    if (!calculation.ok) return fail(amount, calculation.error);
    renderCalculation(record, calculation);
    var payload = { country_code: country.value, provider_id: record.provider_id, tariff_id: record.tariff_id, customer_class: record.customer_class, source_state: official ? 'official' : 'custom', value_band: value < 100 ? 'under_100' : value < 1000 ? '100_999' : value < 10000 ? '1k_9k' : '10k_plus' };
    track(mode() === 'money_to_units' ? 'electricity_money_to_units_completed' : 'electricity_units_to_bill_completed', payload);
    if (!official) track('electricity_custom_rate_used', { country_code: country.value, currency: record.currency, mode: mode() });
  }

  // A visible estimate must always belong to the controls and source shown.
  form.addEventListener('input', invalidateResult, true);
  form.addEventListener('change', invalidateResult, true);
  country.addEventListener('change', updateProviders);
  provider.addEventListener('change', function () { updateTariffs(); track('electricity_provider_selected', { country_code: country.value, provider_id: provider.value }); });
  customCurrency.addEventListener('change', updateCustomCurrency);
  tariff.addEventListener('change', function () { custom.hidden = Boolean(selectedRecord()); renderSource(); var record = selectedRecord(); track('electricity_tariff_selected', { country_code: country.value, provider_id: provider.value, tariff_id: tariff.value, customer_class: record ? record.customer_class : 'custom' }); });
  form.addEventListener('submit', calculate);
  form.querySelectorAll('input[name="electricityMode"]').forEach(function (input) {
    input.addEventListener('change', function () {
      result.hidden = true;
      renderSource();
    });
  });
  sourceLink.addEventListener('click', function () { var record = selectedRecord(); track('electricity_source_opened', { country_code: country.value, provider_id: record ? record.provider_id : 'none', tariff_id: record ? record.tariff_id : 'none' }); });

  fetch('/data/energy/electricity-tariffs.json').then(function (response) {
    if (!response.ok) throw new Error('Tariff dataset unavailable');
    return response.json();
  }).then(function (value) {
    var validation = engine.validateDataset(value);
    if (!validation.valid) throw new Error(validation.errors.join(' '));
    dataset = value;
    updateProviders();
    var startupControls = document.getElementById('electricityStartupControls');
    var startupMessage = document.getElementById('electricityStartup');
    if (startupControls) startupControls.disabled = false;
    if (startupMessage) startupMessage.hidden = true;
    window.AFROTOOLS_ELECTRICITY_READY = true;
  }).catch(function () {
    status.textContent = 'The tariff dataset could not be loaded. Automatic estimates are unavailable; try again later.';
    form.querySelector('button[type="submit"]').disabled = true;
  });
}());
