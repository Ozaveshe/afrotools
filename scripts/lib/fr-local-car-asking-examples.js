"use strict";

function validateExamples(data) {
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.examples) || data.examples.length !== 2 || typeof data.scope !== "string" || !data.scope.trim()) throw new Error("Invalid individual asking-price evidence");
  const ids = new Set(), urls = new Set();
  for (const row of data.examples) {
    if (!row || row.countryCode !== "ZA" || row.currency !== "ZAR" || !/^[a-z0-9-]+$/.test(row.id || "") || ids.has(row.id)) throw new Error("Invalid or duplicate asking-price identity");
    for (const field of ["make", "model", "variant", "seller"]) if (typeof row[field] !== "string" || !row[field].trim()) throw new Error(`Missing asking-price ${field}`);
    if (!Number.isInteger(row.year) || row.year < 1900 || !Number.isSafeInteger(row.askingPrice) || row.askingPrice <= 0 || !Number.isSafeInteger(row.mileageKm) || row.mileageKm < 0) throw new Error("Invalid asking-price amount, year or mileage");
    if (!/^\d{4}-\d{2}-\d{2}T/.test(row.observedAt || "") || !Number.isFinite(Date.parse(row.observedAt)) || !/^[a-f0-9]{64}$/.test(row.sourceSha256 || "")) throw new Error("Missing asking-price observation provenance");
    const source = new URL(row.sourceUrl);
    if (source.protocol !== "https:" || source.username || source.password || source.search || source.hash || !["smg.co.za", "www.smgtoyotahillcrest.co.za"].includes(source.hostname) || urls.has(source.href)) throw new Error("Invalid or duplicate seller source");
    if (Object.hasOwn(row, "median") || Object.hasOwn(row, "sampleSize") || Object.hasOwn(row, "searchIndexEligible")) throw new Error("Individual listings cannot certify market statistics or indexability");
    ids.add(row.id); urls.add(source.href);
  }
  return data.examples;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

function renderExamples(countryCode, data) {
  const rows = validateExamples(data).filter(row => row.countryCode === countryCode);
  if (!rows.length) return "";
  return `<section id="prix-vendeurs-locaux" aria-labelledby="local-asking-title">
  <h2 id="local-asking-title">Exemples de prix demandés en Afrique du Sud</h2>
  <p>Deux annonces Toyota du même groupe de vendeurs, consultées le 2 décembre 2026. Ce choix limité n'est ni une médiane du marché, ni une estimation de revente, ni un prix de vente conclu. Une annonce peut changer ou être retirée.</p>
  <div class="fr-cars-grid">${rows.map(row => `<article class="fr-cars-card" data-local-asking-id="${escapeHtml(row.id)}"><h3>${row.year} ${escapeHtml(row.make)} ${escapeHtml(row.model)} ${escapeHtml(row.variant)}</h3><p><strong>Prix demandé : ${row.askingPrice.toLocaleString("fr-FR")} ZAR</strong></p><p>Kilométrage annoncé : ${row.mileageKm.toLocaleString("fr-FR")} km. Vendeur : ${escapeHtml(row.seller)}.</p><p>Consultation : <time datetime="${escapeHtml(row.observedAt)}">${escapeHtml(row.observedAt.slice(0, 10))}</time>. Prix de l'annonce, pas la mensualité de financement.</p><a href="${escapeHtml(row.sourceUrl)}" rel="nofollow noopener noreferrer">Lire l'annonce du vendeur : ${escapeHtml(row.model)}</a></article>`).join("\n")}</div>
  <p>Les annonces excluent les frais de licence et d'immatriculation de leur simulation de financement. Demandez un devis au comptant détaillé : le montant à payer et les frais ne sont pas garantis par ce relevé.</p>
  <section id="verifier-offre-locale" aria-labelledby="local-offer-title"><h2 id="local-offer-title">Vérifier une offre locale avant de payer</h2><ol><li>Ouvrez l'annonce et confirmez que cette voiture est encore disponible, avec la même année, version et le même kilométrage.</li><li>Demandez le prix au comptant écrit et la liste des frais supplémentaires. Comparez des versions, états et kilométrages proches.</li><li>Contrôlez l'historique d'entretien et les documents du véhicule ; faites inspecter son état avant de vous engager.</li><li>Ajoutez à votre budget les frais confirmés, l'assurance et les réparations prévues. Une mensualité publicitaire n'est pas le coût total du crédit.</li></ol><p>Ces vérifications ne garantissent ni l'état, ni la propriété, ni l'absence de financement restant sur un véhicule. Elles ne constituent pas une autorisation d'importation.</p></section>
  </section>`;
}

module.exports = { validateExamples, renderExamples };
