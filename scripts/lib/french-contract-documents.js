"use strict";

const labels = {
  "Property Details":"Bien loué","Property Address":"Adresse du bien","Property Type":"Type de bien","Bedrooms":"Nombre de chambres","Furnished?":"Meublé ?",
  "Landlord Details":"Bailleur","Tenant Details":"Locataire","Full Name":"Nom complet","Address":"Adresse","Phone":"Téléphone","Agent Name (optional)":"Nom du mandataire (facultatif)",
  "précédent Address":"Adresse précédente","Previous Address":"Adresse précédente","Occupation":"Profession","Lease Terms":"Conditions du bail","Payment Frequency":"Périodicité du loyer",
  "Lease Date de début":"Date de début du bail","Lease Duration":"Durée du bail","Annuel Rent Increase (%)":"Hausse annuelle du loyer (%)","Utilities (Tenant Pays)":"Charges payées par le locataire",
  "Electricity":"Électricité","Water":"Eau","Waste Disposal":"Collecte des déchets","Optional Clauses":"Clauses facultatives","Subletting allowed":"Sous-location autorisée","Pets allowed":"Animaux domestiques autorisés",
  "Renovation consent clause":"Accord préalable pour les travaux","Right of first refusal":"Droit de priorité à l’achat","Diplomatic / break clause":"Clause diplomatique ou de résiliation anticipée",
  "Employer Details":"Employeur","Company Name":"Raison sociale","Company Address":"Adresse du siège","Signatory Name & Title":"Nom et qualité du signataire","Employée Details":"Salarié","Employee Details":"Salarié",
  "Job Title":"Intitulé du poste","Department":"Service","Reports To":"Responsable hiérarchique","Compensation & Terms":"Rémunération et conditions","Employment Type":"Type d’emploi","Probation Period":"Période d’essai",
  "Working Hours (per week)":"Durée hebdomadaire du travail (heures)","Annuel Leave (days)":"Congés annuels (jours)","Notice Period":"Durée du préavis","Benefits & Clauses":"Avantages et clauses",
  "Pension contribution":"Cotisations de retraite","Health insurance (HMO)":"Assurance maladie","Transport allowance":"Indemnité de transport","Housing allowance":"Indemnité de logement","Meal allowance":"Indemnité de repas",
  "Confidentiality / NDA":"Confidentialité","Non-compete clause":"Non-concurrence","IP assignment clause":"Cession des droits de propriété intellectuelle","Remote work provision":"Télétravail",
  "Generate Agreement":"Générer le projet de bail","Generate Contract":"Générer le projet de contrat","imprimer Contract":"Imprimer le projet","Print Contract":"Imprimer le projet",
  "imprimer Agreement":"Imprimer le projet","Print Agreement":"Imprimer le projet","Apartment":"Appartement","House":"Maison","Commercial":"Local commercial","Land":"Terrain","Quarterly":"Trimestriel",
  "Annuelly":"Annuel","No":"Non","Yes":"Oui","No probation":"Sans période d’essai","Monthly":"Mensuel","Annually":"Annuel","Tenant":"Locataire","Landlord":"Bailleur"
};

function localizeContractPage(html,kind) {
  const lease=kind==="lease";
  const slug=lease?"tenancy-agreement":"employment-contract";
  const hub=lease?"contrat-bail":"contrat-travail";
  let out=html.replaceAll("/fr/tools/"+slug+"/","/fr/tools/"+hub+"/");
  if (!out.includes('src="/assets/js/pages/fr-contract-documents.js')) {
    out=out.replace(/(<script src="\/engines\/(?:tenancy-agreement|employment-contract)-engine\.js[^"]*"><\/script>)/,
      '$1\n<script src="/assets/js/pages/fr-contract-documents.js"></script>');
  }
  out=out.replace("var result=E.generate(form,CC);",
    'var documents=window.AfroTools.FrenchContractDocuments;\n  if(!documents){alert("Le modèle français n’a pas pu se charger. Rechargez la page.");return;}\n  var result=documents.generate("'+kind+'",E,CC,form);');
  out=out.replace(/a\.download='(?:tenancy-agreement|employment-contract)-/g,"a.download='"+hub+"-");
  out=out.replace(/>([^<>]+)</g,(match,value)=>{
    const term=value.trim(),decoded=term.replace(/&amp;/g,"&");
    let translated=labels[decoded];
    if(!translated && /^(?:Rent montant|Security Deposit) \(/.test(term))translated=term.replace(/^Rent montant/,"Loyer").replace(/^Security Deposit/,"Dépôt de garantie");
    if(!translated && /^\d+ (?:months?|years?)(?: \(max statutory\))?$/.test(term))translated=term.replace(/months?/,"mois").replace(/years?/,"ans").replace("max statutory","maximum indiqué par la fiche");
    return translated?">"+value.replace(term,translated)+"<":match;
  });
  out=out.replace(/<option>(Full-Time Permanent|Full-Time Contract|Part-Time|Probationary)<\/option>/g,(_,term)=>{
    const names={"Full-Time Permanent":"Temps plein permanent","Full-Time Contract":"Contrat à temps plein","Part-Time":"Temps partiel","Probationary":"Emploi à l’essai"};
    return '<option value="'+term+'">'+names[term]+'</option>';
  });
  out=out.replace(/if\(!r\.ok\)h\.innerHTML=[^\n]+\n\s*else h\.innerHTML=[^\n]+/,
    'h.textContent=r.min ? "Seuil mensuel indicatif de la fiche pays : "+r.min.toLocaleString("fr-FR")+" "+(E.getCountryData(CC).country.currencySymbol||"")+". Vérifiez le minimum applicable." : "Vérifiez le minimum applicable à cet emploi.";');
  if (/var CC\s*=\s*['"]SN['"]/.test(out)) {
    const review = lease
      ? 'Identifiez le régime de location applicable. Vérifiez le dépôt de garantie, les préavis, la révision du loyer et les formalités auprès d’un professionnel. Consultez le <a href="https://justice.sec.gouv.sn/wp-content/uploads/2021/01/COCC.pdf">Code des obligations civiles et commerciales</a>.'
      : 'La fiche chiffrée utilisée par cet outil se réfère au précédent Code de 1997. Vérifiez le salaire minimum, les cotisations, les congés, l’essai et le préavis avant de signer. La Direction générale du travail publie le <a href="https://dgtss.gouv.sn/lois/">Code du travail de 2026 (loi n° 2026-18, Journal officiel n° 7931)</a>.';
    out=out.replace(/<h2>[^<]*(?:Tenancy Agreement|Employment Contract)[^<]*Legal Requirements<\/h2>/,'<h2>Points à vérifier avant signature</h2>')
      .replace(/<p>(?:Tenancy agreements in |Sénégal employment contracts are governed by |Senegal employment contracts are governed by )[^<]+<\/p>/,'<p>'+review+'</p>')
      .replace(/<p[^>]*><strong>Disclaimer:<\/strong>[^<]+<\/p>/,'<p>Ce modèle doit être adapté à votre situation. Faites relire le projet et les dispositions applicables avant de le signer.</p>');
    if (!out.includes('data-explicit-language-fallback=')) {
      out=out.replace(/<aside data-language-fallback-notice="fr-generated-country-reference-copy"[^>]*>[\s\S]*?<\/aside>/,'');
    }
  }
  return /var CC\s*=\s*['"]SN['"]/.test(out) ? require("./senegal-contract-page").applySenegalTerms(out,kind,"fr") : out;
}
module.exports={localizeContractPage};
