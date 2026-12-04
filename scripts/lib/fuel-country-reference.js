'use strict';

const {status} = require('../../assets/js/lib/fuel-market-observations');
const frenchReferenceNotes = new Map(Object.entries(require('./fuel-reference-notes-fr.json')));

function productDate(row, type) {
  return row[type]?.observed_at || row[type]?.snapshot_date || null;
}

function countryPageRows(snapshot, marketData, now = new Date().toISOString()) {
  return snapshot.countries.map(original => {
    const row = {...original, dataset_row_date: original.last_updated || null};
    const candidates = marketData.markets.filter(m => m.country_code === row.code && m.granularity === 'national');
    for (const type of ['petrol', 'diesel']) {
      if (!row[type] || !['liter', 'litre'].includes(row[type].unit)) continue;
      const currentDate = productDate(original, type);
      const compatible = candidates.flatMap(m => m.fuels).filter(f =>
        f.fuel_type === type && f.currency === row.currency && f.unit === 'litre' &&
        (!currentDate || f.effective_date > currentDate) && status(f, now).valid);
      compatible.sort((a, b) => b.effective_date.localeCompare(a.effective_date) || b.last_verified_at.localeCompare(a.last_verified_at));
      const best = compatible[0];
      if (!best) {
        const item = row[type];
        if (item.observed_at && item.source_url && row.source === 'globalpetrolprices') {
          const ref = {fuel_type:type, price:item.price, currency:row.currency, unit:'litre', date_basis:'observation',
            effective_date:item.observed_at, last_verified_at:item.observed_at, source_name:'GlobalPetrolPrices',
            source_url:item.source_url, price_kind:'weekly-national-benchmark'};
          if (status(ref, now).valid) row.references = {...row.references, [type]:{...ref, historical:status(ref, now).historical}};
        }
        continue;
      }
      // A previously calculated USD equivalent belongs to the earlier observation.
      row[type] = {price: best.price, unit: 'liter', usd: null, observed_at: best.effective_date, source_url: best.source_url};
      row.references = {...row.references, [type]: {...best, historical: status(best, now).historical}};
    }
    // A row refresh is not evidence that every retained fuel was observed that day.
    // Preserve missing product dates; only genuinely dated products contribute to the summary.
    const dates = ['petrol', 'diesel', 'lpg'].map(type => productDate(row, type)).filter(Boolean);
    if (dates.length) row.last_updated = dates.sort().at(-1);
    return row;
  });
}

function sourceLine(row, type, lang, formatDate, escapeHtml) {
  const ref = row.references?.[type];
  const french = lang === 'fr';
  const date = formatDate(productDate(row, type));
  if (!ref) {
    if (!productDate(row, type)) return escapeHtml(french ? 'Date du prix inconnue' : 'Observation date unavailable');
    const label = row[type].observed_at ? (french ? 'Observation du ' : 'Observed ') : (french ? 'Relevé historique du ' : 'Historical snapshot ');
    return escapeHtml(label + date) + (row[type].source_url ? ' · <a href="' + escapeHtml(row[type].source_url) + '">' + (french ? 'Source du prix' : 'Price source') + '</a>' : '');
  }
  const kind = ref.price_kind || '';
  const label = kind === 'weekly-national-benchmark' ? (french ? 'Indice national hebdomadaire' : 'Weekly national benchmark')
    : kind.startsWith('regulated-') ? (french ? 'Tarif réglementé' : 'Regulated retail price')
    : kind === 'official-national-retail' ? (french ? 'Prix publié par l’autorité' : 'Authority-published retail price')
    : (french ? 'Prix national publié' : 'Reported national price');
  const dateLabel = ref.date_basis === 'effective' ? (french ? 'applicable le ' : 'effective ')
    : ref.date_basis === 'observation' ? (french ? 'observé le ' : 'observed ') : (french ? 'relevé du ' : 'snapshot ');
  const end = ref.valid_to ? (french ? ' · fin de période : ' : ' · period ends ') + formatDate(ref.valid_to) : '';
  const history = ref.historical ? (french ? 'Historique · ' : 'Historical · ') : '';
  const originalNote = typeof ref.notes === 'string' ? ref.notes.trim() : '';
  const frenchNote = french ? frenchReferenceNotes.get(originalNote) : undefined;
  const noteLabel = frenchNote ? 'Conditions de la référence : '
    : french ? 'Conditions de la référence (notes en anglais) : ' : 'Reference conditions (source notes): ';
  const conditions = originalNote
    ? ' · ' + escapeHtml(noteLabel) + '<span lang="' + (frenchNote ? 'fr' : 'en')
      + '" data-fuel-reference-notes="true" translate="no">' + escapeHtml(frenchNote || originalNote) + '</span>'
    : '';
  return escapeHtml(history + label + ' · ' + dateLabel + date + end) + ' · <a href="' + escapeHtml(ref.source_url) + '">' + escapeHtml(ref.source_name) + '</a>' + conditions;
}

function regionalComparison(row, rows, fuel) {
  const item = row[fuel];
  if (!item || !(item.usd > 0) || !Number.isFinite(item.usd)) return null;
  const date = item.observed_at;
  if (!date) return null;
  const peers = rows.filter(other => other.code !== row.code && other.region === row.region && other[fuel] &&
    other[fuel].unit === item.unit && Number.isFinite(other[fuel].usd) && other[fuel].usd > 0 &&
    other[fuel].observed_at === date);
  if (peers.length < 2) return null;
  const average = peers.reduce((sum, other) => sum + other[fuel].usd, 0) / peers.length;
  return {date, count: peers.length, delta: (item.usd / average - 1) * 100};
}

function datedProperties(row, fuel, french) {
  const ref = row.references?.[fuel];
  const basis = ref?.date_basis;
  const label = basis === 'effective' ? (french ? 'Date d’application' : 'Effective date')
    : basis === 'observation' ? (french ? 'Date d’observation' : 'Observation date')
    : (french ? 'Date du relevé' : 'Dataset snapshot date');
  const properties = [{'@type':'PropertyValue', name:label, value:productDate(row, fuel) || (french ? 'Date du prix inconnue' : 'Observation date unavailable')}];
  if (ref) properties.push({'@type':'PropertyValue', name:'Source', value:ref.source_url});
  return properties;
}

module.exports = {countryPageRows, productDate, sourceLine, regionalComparison, datedProperties};
