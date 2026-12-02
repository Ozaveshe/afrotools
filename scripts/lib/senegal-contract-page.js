"use strict";

const housing="https://commerce.gouv.sn/wp-content/uploads/2023/03/SITE-LOPYER-20.-JO-N%C2%B0-7605-DU-JEUDI-02-MARS-2023.pdf";
const labour="https://dgtss.gouv.sn/lois/";

function applySenegalTerms(html,kind,language) {
  const fr=language==="fr", lease=kind==="lease", pick=(en,f)=>fr?f:en;
  const cards=lease?[
    [pick("Payment timing","Échéance du loyer"),pick("End of month for covered housing","Fin du mois pour les logements concernés")],
    [pick("Covered residential rent ≤ 500,000 XOF/month","Habitation concernée ≤ 500 000 F CFA/mois"),pick("Deposit ≤ 2 months; up to 1 month on entry","Caution ≤ 2 mois ; au plus 1 mois à l’entrée")]
  ]:[
    [pick("General weekly hours","Durée hebdomadaire générale"),pick("40 hours; sector exceptions","40 heures ; exceptions sectorielles")],
    [pick("Annual leave accrual","Acquisition des congés payés"),pick("2 working days/month of effective service","2 jours ouvrables/mois de service effectif")],
    [pick("Maternity leave","Congé de maternité"),pick("18 weeks including 12 postnatal","18 semaines dont 12 après la naissance")],
    [pick("Trial including renewal and extension","Essai, renouvellement et prolongation compris"),pick("6 months maximum; actual length depends on the occupation","6 mois au plus ; durée adaptée à la profession")]
  ];
  let out=html.replace(/<div class="info-cards">[\s\S]*?\n<\/div>/,
    '<div class="info-cards">\n'+cards.map(([label,value])=>'<div class="info-card"><div class="val">'+value+'</div><div class="lbl">'+label+'</div></div>').join("\n")+'\n</div>');
  const reference=lease?'<a href="'+housing+'">'+pick("Decree 2023-382, arts. 1–2, 24 February 2023","Décret n° 2023-382 du 24 février 2023, art. 1 et 2")+'</a>':'<a href="'+labour+'">'+pick("Labour Code 2026-18, Official Journal 7931, 17 September 2026","Code du travail 2026-18, Journal officiel n° 7931 du 17 septembre 2026")+'</a>';
  const detail=lease?pick("Confirm whether the lease falls under the residential decree or its documented 2014-reductions exception. The percentages introduced from 1 March 2023 reduced rents; they are not annual increases. Commercial premises and bare land need a separate review.","Vérifiez si le bail relève du décret sur l’habitation ou de l’exception justifiée par le respect des baisses de 2014. Les taux applicables à compter du 1er mars 2023 étaient des baisses de loyer. Les locaux commerciaux et terrains nécessitent un examen distinct."):
    pick("Check the sector agreement and classification before filling in pay, hours, notice and benefits. Article 244 makes the overtime premium dependent on the applicable collective agreement, establishment agreement or decree. Confirm contribution bases, wage minima, family-event leave and severance for this worker.","Vérifiez la convention collective et la classification avant de renseigner salaire, horaires, préavis et prestations. Selon l’article 244, la majoration des heures supplémentaires dépend de la convention, de l’accord d’établissement ou du décret applicable. Vérifiez les assiettes de cotisation, les minima, les congés pour événements familiaux et les indemnités.");
  out=out.replace(/<section class="seo-section">[\s\S]*?<\/section>/,'<section class="seo-section"><h2>'+pick("Source and scope","Source et champ d’application")+'</h2><p>'+reference+'</p><p>'+detail+'</p></section>');
  out=out.replace(/<p>Generate (?:a rental agreement|employment contracts) compliant with [\s\S]*?<\/p>/,
    '<p>'+pick("Enter the parties’ proposed terms and check the applicable Senegalese rules before signing.","Renseignez les conditions proposées et vérifiez les règles applicables au Sénégal avant signature.")+'</p>');
  out=out.replace(/<p><strong>Source utilis[eé]e:<\/strong>[^<]+<\/p>/g,'<p>'+reference+'</p>');
  out=out.replace(/<p>Source utilis[eé]e\s*:[\s\S]*?<\/p>/g,'<p>'+reference+'</p>');
  if(!out.includes('src="/assets/js/pages/senegal-contract-terms.js'))out=out.replace(/(<script src="\/engines\/(?:tenancy-agreement|employment-contract)-engine\.js[^"]*"><\/script>)/,'$1\n<script src="/assets/js/pages/senegal-contract-terms.js"></script>');
  if(lease){
    {
      out=out.replace(/<div class="form-group"><label for="housingScope">[\s\S]*?<\/select><\/div>\s*/g,"");
      const select='<div class="form-group"><label for="housingScope">'+pick("Residential decree status","Régime du bail d’habitation")+'</label><select id="housingScope"><option value="unconfirmed">'+pick("Unconfirmed or another lease regime","À vérifier ou autre régime")+'</option><option value="covered">'+pick("Covered residence; Article 2 exception does not apply","Habitation relevant du décret ; exception de l’article 2 écartée")+'</option></select></div>';
      out=out.replace(/(<div class="form-group"><label for="payFreq">)/,select+'\n$1');
    }
    out=out.replace("'utilInternet'].forEach","'utilInternet','housingScope'].forEach");
  }else{
    out=out.replace(/(<select[^>]*id="probation"[^>]*>)[\s\S]*?<\/select>/,'$1<option value="0">'+pick("No trial selected","Aucun essai retenu")+'</option>'+[1,2,3,4,5,6].map(v=>'<option value="'+v+'">'+v+' '+pick(v===1?"month":"months","mois")+'</option>').join("")+'</select>');
    out=out.replace(/(<select[^>]*id="notice"[^>]*>)(?!<option value="">)/,'$1<option value="">'+pick("Confirm applicable notice","Préavis à confirmer")+'</option>');
    out=out.replace(/var r=E\.checkMinWage\(CC,[\s\S]*?(?=\n\}\);)/,'var h=document.getElementById("minWageHint");\n  if(h)h.textContent='+JSON.stringify(pick("Check the wage floor for this sector, classification and pay period.","Vérifiez le minimum applicable à la branche, à la catégorie et à la période de paie."))+';');
  }
  if(!out.includes('id="snContractError"'))out=out.replace('<div id="output"','<p id="snContractError" role="alert"></p>\n<div id="output"');
  out=out.replace('if(result.error){alert(result.error);return;}','document.getElementById("snContractError").textContent=result.error||"";\n  if(result.error){document.getElementById("output").style.display="none";return;}');
  return out;
}
module.exports={applySenegalTerms};
