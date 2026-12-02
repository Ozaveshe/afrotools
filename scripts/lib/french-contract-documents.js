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

const employmentExamples = {
  compName: "Nom de l’entreprise ou de l’organisme",
  compAddr: "Adresse du siège social",
  compSig: "Ex. : Camille Martin, responsable des ressources humaines",
  empName: "Nom complet à l’état civil",
  empAddr: "Adresse du domicile",
  jobTitle: "Ex. : comptable",
  dept: "Ex. : comptabilité",
  reportsTo: "Ex. : responsable du service"
};
const employmentFacts = {
  "Minimum Wage": "Salaire minimum indiqué dans la fiche",
  "Working Hours": "Durée hebdomadaire indiquée",
  "Annuel Leave": "Congés annuels indiqués", "Annual Leave": "Congés annuels indiqués",
  "Maternity Leave": "Congé de maternité indiqué",
  "Overtime Rate": "Majoration des heures supplémentaires (coefficient)",
  "Max Probation": "Durée d’essai indiquée dans la fiche"
};

function localizeEmploymentFields(html) {
  let out = html.replace(/<label(?: for="[^"]*")?>([^<]+)<\/label>(<(?:select|input)\b[^>]*\bid="([^"]+)"[^>]*>)/g,
    (match, label, control, id) => {
      let localized = control.replace(/\saria-label="[^"]*"/g, "");
      if (employmentExamples[id]) localized = localized.replace(/placeholder="[^"]*"/, 'placeholder="'+employmentExamples[id]+'"');
      return '<label for="'+id+'">'+label+'</label>'+localized;
    });
  out = out.replace(/(<label><input\b[^>]*type="checkbox"[^>]*>)/g, tag => tag.replace(/\saria-label="[^"]*"/g, ""));
  out = out.replace(/<div class="info-card"><div class="val">([^<]*)<\/div><div class="lbl">([^<]*)<\/div><\/div>/g,
    (card, value, label) => {
      if (!employmentFacts[label]) return card;
      const units = value.replace(/hrs\/week/g,"h/semaine").replace(/\/month/g,"/mois").replace(/\/day/g,"/jour")
        .replace(/\/hour/g,"/heure").replace(/\bdays?\b/g,"jours").replace(/\bweeks?\b/g,"semaines").replace(/\bmonths?\b/g,"mois");
      return '<div class="info-card"><div class="val">'+units+'</div><div class="lbl">'+employmentFacts[label]+'</div></div>';
    });
  if (!out.includes('data-fr-employment-print')) {
    out = out.replace('</head>', '<style data-fr-employment-print>@media print{body *:not(:has(#contractContent)):not(#contractContent):not(#contractContent *){display:none!important}}</style>\n</head>');
  }
  if (!/var CC\s*=\s*['"]ZA['"]/.test(out)) return out;
  const wage = "Minimum national général au 1er mars 2026 : 30,23 R par heure ordinaire. Vérifiez le régime applicable et les heures rémunérées.";
  out = out.replace(/R4,781\/mois/g, "30,23 R/heure (mars 2026)")
    .replace(/17 semaines<\/div><div class="lbl">Congé de maternité indiqué/, "Selon la situation familiale</div><div class=\"lbl\">Congés parentaux")
    .replace(/6 mois<\/div><div class="lbl">Durée d’essai indiquée dans la fiche/, "Durée raisonnable liée au poste</div><div class=\"lbl\">Période d’essai")
    .replace(/6 mois \(maximum indiqué par la fiche\)/g,"6 mois (durée proposée)")
    .replace(/h\.textContent=r\.min \?[^\n]+/, 'h.textContent="'+wage+'";');
  return out.replace(/<section class="seo-section">\s*<h2>South Africa Employment Contract[\s\S]*?<\/section>/,
    '<section class="seo-section"><h2>Vérifications avant signature en Afrique du Sud</h2><p>'+wage+
    ' Consultez l’<a href="https://www.gov.za/sites/default/files/gcis_document/202602/54075rg11941gon7083.pdf">avis officiel sur le salaire minimum</a>.</p>'+
    '<p>Déterminez la durée de l’essai à l’avance en fonction du poste et du temps nécessaire pour évaluer le salarié. Consultez le <a href="https://www.gov.za/sites/default/files/gcis_document/202509/53294gen3470.pdf">Code de bonne pratique sur le licenciement, article 16</a>.</p>'+
    '<p>Pour les congés parentaux, vérifiez la situation familiale, les règles en vigueur et les prestations de l’UIF. Consultez l’arrêt <a href="https://www.parliament.gov.za/storage/app/media/OISD/ISD_Related_Constitutional_Court_Judgements/2026/5-may/14-05-2026/judgment-for-issuance-cct-309-23-cct-308-23-werner-van-wyk-others-v-minister-for-employment-and-labour-cge-and-others.pdf">Van Wyk, Cour constitutionnelle, 3 octobre 2025</a>.</p></section>');
}

function localizeCameroonLease(html) {
  const examples = {
    propAddr:"Adresse complète du bien", bedrooms:"Ex. : 3", llName:"Nom complet du bailleur",
    llAddr:"Adresse du bailleur", llPhone:"Numéro de téléphone", agentName:"Nom du mandataire",
    tenName:"Nom complet du locataire", tenAddr:"Adresse actuelle du locataire", tenPhone:"Numéro de téléphone",
    tenOccupation:"Profession du locataire", rentReview:"Ex. : 3"
  };
  const guide = '<section class="seo-section" data-cm-lease-review><h2>Avant de signer un bail au Cameroun</h2>'+
    '<p>Précisez l’usage du bien, la durée convenue, le dépôt versé, ses conditions de restitution et les modalités de révision du loyer. Faites vérifier le préavis et les clauses par un professionnel connaissant le régime applicable au bien.</p>'+
    '<p>Pour un local à usage professionnel, consultez le <a href="https://www.ohada.org/droit-commercial-general/">livre VI de l’Acte uniforme OHADA du 15 décembre 2010</a>. Les règles de renouvellement et de congé dépendent notamment de la durée du bail.</p>'+
    '<p>Pour les formalités fiscales, la <a href="https://impots.cm/sites/default/files/documents/CIRCULAIRE%20LF2025..pdf#page=41">circulaire de la DGI sur la loi de finances 2025</a> rappelle la procédure des contrats de location sous seing privé. Confirmez le délai, les droits et les pièces auprès du centre des impôts compétent.</p>'+
    '<p>En cas d’impayé, l’<a href="https://www.prc.cm/files/d7/7d/c0/6f9d6fe3bba1405afa0138a2f1c28a28.pdf#page=120">article 322-1 du Code pénal du 12 juillet 2016</a> prévoit des conditions liées au bail enregistré, au montant de l’arriéré et à la sommation. Le projet de bail ne constitue pas une autorisation d’expulser.</p></section>';
  let out = html.replace(/<section class="seo-section">\s*<h2>[^<]*Tenancy Agreement[^<]*<\/h2>[\s\S]*?<\/section>/, guide)
    .replace(/<section class="seo-section" data-fr-bail-method>[\s\S]*?<\/section>/, "")
    .replace(/<div class="info-cards">[\s\S]*?<\/div>\s*<div class="card"><h2>Bien loué<\/h2>/, '<div class="card"><h2>Bien loué</h2>')
    .replace(/<aside data-language-fallback-notice="fr-generated-country-reference-copy"[^>]*>[\s\S]*?<\/aside>/,"")
    .replace(/<label for="tenAddr">[^<]*<\/label>/,'<label for="tenAddr">Adresse actuelle du locataire</label>')
    .replace(/<input\b[^>]*>/g, tag => {
      const id = tag.match(/\bid="([^"]+)"/);
      if (!id) return tag;
      tag = tag.replace(/ aria-label="(?:Cl\w+|Line item montant)"/, "");
      return examples[id[1]] ? tag.replace(/placeholder="[^"]*"/, 'placeholder="'+examples[id[1]]+'"') : tag;
    });
  if (!out.includes('data-cm-lease-print')) {
    out = out.replace('</head>','<style data-cm-lease-print>@media print{body *:not(:has(#agreementContent)):not(#agreementContent):not(#agreementContent *){display:none!important}}</style>\n</head>');
  }
  return out;
}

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
  out = /var CC\s*=\s*['"]SN['"]/.test(out) ? require("./senegal-contract-page").applySenegalTerms(out,kind,"fr") : out;
  if (lease && /var CC\s*=\s*['"]CM['"]/.test(out)) return localizeCameroonLease(out);
  return lease ? out : localizeEmploymentFields(out);
}
module.exports={localizeContractPage};
