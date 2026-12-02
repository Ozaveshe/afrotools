(function (root) {
  "use strict";
  function text(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  const sourceTerms = {
    "2 months rent (caution)":"deux mois de loyer (caution)",
    "3 months written notice via huissier for residential":"trois mois de préavis écrit signifié par huissier pour un logement",
    "3 months written notice":"trois mois de préavis écrit",
    "Rent controlled in Dakar and regional capitals; increase cannot exceed 5–10% per year":"encadrement du loyer à Dakar et dans les capitales régionales ; plafond annuel indiqué dans la fiche : 5 à 10 %",
    "Strong tenant protection; eviction requires court order; rent tribunal available":"protection renforcée du locataire ; expulsion sur décision judiciaire et possibilité de saisir la juridiction chargée des loyers",
    "Yes — enregistrement fee; lease must be registered within 1 month":"droits d’enregistrement ; la fiche indique un délai d’enregistrement d’un mois",
    "Labour Court (Tribunal du Travail)":"Tribunal du travail",
    "1-3 months":"un à trois mois", "25-40% monthly salary per year":"25 à 40 % du salaire mensuel par année",
    "French":"français","English":"anglais","Arabic":"arabe","Portuguese":"portugais"
  };
  function source(value) { return text(sourceTerms[value] || value); }
  const field = (v, fallback) => text(v || fallback);
  function date(value) {
    if (!value) return "_____________";
    return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(value+"T00:00:00Z"));
  }
  function money(value,country) {
    return text(country.currencySymbol) + " " + (parseFloat(value)||0).toLocaleString("fr-FR");
  }
  function signature(name,label) {
    return '<div class="sig-block"><div class="sig-line"></div><strong>'+name+'</strong><br>'+label+'<br>Date : ____________</div>';
  }
  function documentParts(title, note) {
    const parts=["<h1>"+title+"</h1>","<p><em>Projet à relire avant signature. "+note+"</em></p>"];
    let number=0;
    return {parts,clause(value){parts.push('<div class="clause"><strong>'+ (++number) +'.</strong> '+value+'</div>');}};
  }
  function lease(v, data, code) {
    const c=data.country, d=data.tenancy, doc=documentParts("CONTRAT DE BAIL","Les indications de la fiche pays, notamment les plafonds, le préavis et les formalités, doivent être vérifiées à la date de signature.");
    const p=doc.parts, clause=doc.clause;
    if(code==="SN")p.push('<p>Vérifiez le régime du bail, les formalités et les montants applicables auprès d’un professionnel. Le <a href="https://justice.sec.gouv.sn/wp-content/uploads/2021/01/COCC.pdf">Code des obligations civiles et commerciales</a> distingue plusieurs régimes de location.</p>');
    const landlord=field(v.llName,"[Nom du bailleur]"), tenant=field(v.tenName,"[Nom du locataire]");
    const property={apartment:"appartement",house:"maison",commercial:"local commercial",land:"terrain"}[v.propType]||"bien immobilier";
    const period={month:"mois",quarter:"trimestre",year:"an"}[v.payFreq]||"mois";
    const length=String(v.duration||"12 months").replace(/^(\d+) months$/,"$1 mois");
    p.push("<p>Le présent bail est conclu le "+date(v.startDate)+" entre :</p><p><strong>Le bailleur :</strong> "+landlord+", domicilié à "+field(v.llAddr,"[Adresse]")+".</p>");
    if(v.agentName)p.push("<p><strong>Mandataire :</strong> "+text(v.agentName)+".</p>");
    p.push("<p><strong>Le locataire :</strong> "+tenant+", domicilié à "+field(v.tenAddr,"[Adresse]")+".</p><h2>Conditions du bail</h2>");
    clause("Le bailleur donne en location au locataire le bien situé à "+field(v.propAddr,"[Adresse du bien]")+" : "+property+(v.bedrooms?", "+text(v.bedrooms)+" chambre(s)":"")+", "+(v.furnished==="yes"?"entièrement meublé":"non meublé")+".");
    clause("Le bail prend effet le "+date(v.startDate)+" pour "+text(length)+", sauf résiliation anticipée conformément au présent bail ou à la loi applicable.");
    clause("Le loyer de "+money(v.rent,c)+" par "+period+" est payable d’avance au plus tard le premier jour de chaque période, par virement bancaire ou selon toute autre modalité convenue.");
    clause("À la signature, le locataire verse un dépôt de garantie de "+money(v.deposit,c)+". Il est restitué dans les 30 jours suivant la libération des lieux, déduction faite des réparations dues aux dégradations et des loyers impayés."+(d.maxDeposit?" Plafond indiqué par la fiche pays : "+source(d.maxDeposit)+".":""));
    if(v.rentReview)clause("Le loyer est révisé annuellement. Toute hausse est limitée à "+text(v.rentReview)+" % par an."+(d.rentIncreaseCap?" Règle indiquée dans la fiche pays : "+source(d.rentIncreaseCap)+".":""));
    const utilities=[["utilElec","électricité"],["utilWater","eau"],["utilWaste","collecte des déchets"],["utilInternet","internet"]].filter(([key])=>v[key]==="tenant").map(([,label])=>label);
    clause(utilities.length?"Le locataire règle les charges suivantes : "+utilities.join(", ")+". Les autres charges incombent au bailleur.":"Sauf accord écrit contraire, le bailleur règle l’électricité, l’eau, la collecte des déchets et internet.");
    clause("Les réparations structurelles et l’entretien du bien incombent au bailleur. Le locataire maintient l’intérieur en bon état et répond des dégradations causées par sa négligence ou un usage abusif.");
    clause("Les lieux sont réservés à un usage "+(v.propType==="commercial"?"commercial":"d’habitation")+". Toute activité illicite ou source de nuisances pour les voisins est interdite.");
    clause("Le bailleur ou son mandataire autorisé peut entrer dans les lieux, moyennant un préavis écrit de 24 heures, pour une inspection, des réparations ou, pendant les deux derniers mois du bail, des visites de candidats locataires.");
    if(v.clSublet)clause("Le locataire peut sous-louer tout ou partie des lieux avec l’accord écrit préalable du bailleur, qui ne peut le refuser sans motif raisonnable.");
    if(v.clPets)clause("Les animaux domestiques sont admis sous réserve du respect des règlements locaux et à condition de ne causer aucun dommage.");
    if(v.clRenovation)clause("Toute modification structurelle ou rénovation nécessite l’accord écrit préalable du bailleur. Les modifications autorisées deviennent la propriété du bailleur à la fin du bail.");
    if(v.clFirstRefusal)clause("Si le bailleur décide de vendre pendant la durée du bail, le locataire bénéficie d’un droit de priorité pour acquérir le bien.");
    if(v.clDiplomatic)clause("Clause diplomatique ou de résiliation anticipée : chacune des parties peut résilier le bail à tout moment avec un préavis écrit de deux mois, quelle que soit sa durée prévue. Cette clause vise les locataires diplomatiques ou les entreprises ayant besoin de souplesse.");
    clause("Chaque partie peut résilier le bail par notification écrite dans les conditions prévues par la loi. Préavis indiqué pour le bailleur : "+source(d.noticeLandlord)+". Pour le locataire : "+source(d.noticeTenant)+". "+source(d.tenantProtection)+".");
    clause("Les litiges sont portés devant "+source(d.disputeBody)+", conformément à la loi applicable. Langue de la procédure : "+source(d.legalLanguage)+".");
    if(d.stampDuty&&!/^no/i.test(d.stampDuty))p.push("<p>Formalités indiquées dans la fiche : "+source(d.stampDuty)+". Les parties sont invitées à enregistrer le bail lorsque la loi l’exige.</p>");
    clause("Le bail est régi et interprété selon la loi applicable. Référence fournie par la fiche pays, à vérifier : "+source(d.law)+".");
    p.push('<div class="signatures">'+signature(landlord,"Bailleur")+signature(tenant,"Locataire")+"</div><p><strong>Témoins</strong></p>"+'<div class="signatures">'+signature("Témoin 1","Nom : ____________")+signature("Témoin 2","Nom : ____________")+"</div>");
    return p.join("");
  }
  function employment(v,data,code) {
    const c=data.country,d=data.employment;
    const doc=documentParts("CONTRAT DE TRAVAIL","Vérifiez la convention collective applicable et les données de la fiche pays avant de retenir les montants, plafonds, taux et délais.");
    const p=doc.parts,clause=doc.clause,employer=field(v.compName,"[Entreprise]"),employee=field(v.empName,"[Nom du salarié]");
    const country=new Intl.DisplayNames(["fr"],{type:"region"}).of(code);
    const law=code==="SN"?"Code du travail du Sénégal (loi n° 2026-18 du 3 septembre 2026)":source(d.labourLaw);
    if(code==="SN")p.push('<p>La fiche chiffrée utilisée renvoie au précédent Code de 1997. Avant signature, vérifiez chaque disposition au regard du <a href="https://dgtss.gouv.sn/lois/">Code du travail publié au Journal officiel n° 7931</a> et des textes applicables.</p>');
    p.push("<p>Le présent contrat est conclu le "+date(v.startDate)+" entre :</p><p><strong>L’employeur :</strong> "+employer+", dont le siège est à "+field(v.compAddr,"[Adresse]")+".</p>");
    p.push("<p><strong>Le salarié :</strong> "+employee+", domicilié à "+field(v.empAddr,"[Adresse]")+".</p><h2>Conditions du contrat</h2>");
    clause("Le salarié est engagé en qualité de "+field(v.jobTitle,"[Poste]")+", au sein du service "+field(v.dept,"[Service]")+", sous la responsabilité de "+field(v.reportsTo,"[Responsable]")+".");
    const types={"Full-Time Permanent":"emploi permanent à temps plein","Full-Time Contract":"emploi contractuel à temps plein","Part-Time":"emploi à temps partiel","Probationary":"emploi à l’essai"};
    clause("L’engagement prend effet le "+date(v.startDate)+" dans les conditions suivantes : "+field(types[v.empType]||v.empType,types["Full-Time Permanent"])+".");
    const months=parseInt(v.probation,10)||0;
    if(months>0)clause("La période d’essai est de "+months+" mois."+(months>(d.probation||6)?" Cette durée dépasse le plafond de "+text(d.probation||6)+" mois indiqué dans la fiche pays.":"")+" Pendant l’essai, chaque partie peut mettre fin au contrat moyennant un préavis écrit de deux semaines. La confirmation dépend de résultats satisfaisants.");
    clause("Le salaire mensuel brut est de "+money(v.salary,c)+", payable au plus tard le dernier jour ouvrable du mois, sous déduction des retenues obligatoires.");
    if(d.minimumWage&&d.minimumWage.amount){
      const w=d.minimumWage;const monthly=w.amount*(w.period==="day"?22:w.period==="hour"?176:1);
      p.push("<p><em>Minimum mensuel indiqué dans la fiche pays : "+money(monthly,c)+(w.notes?" ("+source(w.notes)+")":"")+". Vérifier le minimum en vigueur.</em></p>");
    }
    clause("Les retenues obligatoires suivantes s’appliquent :");
    p.push("<ul>");
    if(d.pension&&d.pension.name!=="None formal"&&d.pension.employeeRate!=="N/A")p.push("<li>"+source(d.pension.name)+" : salarié "+source(d.pension.employeeRate)+", employeur "+source(d.pension.employerRate)+".</li>");
    p.push("<li>Impôt sur le revenu selon la législation fiscale applicable.</li></ul>");
    clause("La durée normale de travail est de "+text(v.hours||d.workingHours)+" heures par semaine. Les heures supplémentaires sont rémunérées à "+text(d.overtimeRate)+" fois le taux horaire normal, sous réserve des règles applicables.");
    clause("Le salarié bénéficie de "+text(v.leave||d.annualLeave)+" jours ouvrables de congés payés par an. Minimum indiqué dans la fiche pays : "+text(d.annualLeave)+" jours.");
    if(d.maternityLeave)p.push("<p>Congé de maternité : "+text(d.maternityLeave.weeks)+" semaines ("+source(d.maternityLeave.pay)+"). "+(d.paternityLeave&&d.paternityLeave.days>0?"Congé de paternité : "+text(d.paternityLeave.days)+" jours ("+source(d.paternityLeave.pay)+").":"")+"</p>");
    clause("Chaque partie peut mettre fin au contrat par préavis écrit. Préavis contractuel proposé : "+text(v.notice||"—")+" mois. Durée indiquée dans la fiche pays : "+source(d.noticePeriod)+". Une indemnité compensatrice de préavis peut être versée. L’employeur respecte les règles de rupture prévues par le droit applicable.");
    if(d.severance&&!["Per contract","Per employment contract"].includes(d.severance))p.push("<p><em>Indemnité de rupture indiquée : "+source(d.severance)+".</em></p>");
    if(v.clPension)clause("Les cotisations de retraite sont versées conformément aux règles de "+source(d.pension.name)+".");
    if(v.clHmo)clause("L’employeur assure une couverture maladie au salarié et aux personnes à sa charge conformément à la politique de l’entreprise.");
    if(v.clTransport)clause("Une indemnité de transport est versée chaque mois selon le barème approuvé de l’entreprise.");
    if(v.clHousing)clause("Une indemnité de logement est versée chaque mois selon le barème approuvé de l’entreprise.");
    if(v.clMeal)clause("Une participation aux frais de repas est prévue conformément à la politique de l’entreprise.");
    if(v.cl13th)clause("Un treizième mois, à titre de prime annuelle, est versé en décembre, au prorata du temps de présence en cas d’année incomplète.");
    if(v.clNda)clause("Pendant et après l’emploi, le salarié ne divulgue aucune information confidentielle, aucun secret d’affaires ni aucune donnée appartenant à l’employeur sans son accord écrit préalable.");
    if(v.clNonCompete)clause("Pendant les douze mois suivant la rupture, le salarié s’abstient de participer à une activité en concurrence directe avec l’employeur sur le territoire concerné ("+text(country)+"), dans la mesure où le droit applicable autorise cette restriction.");
    if(v.clIp)clause("Les droits de propriété intellectuelle, inventions et travaux réalisés par le salarié dans le cadre de son emploi appartiennent exclusivement à l’employeur.");
    if(v.clRemote)clause("Le salarié peut télétravailler conformément aux règles de l’entreprise. L’employeur fournit les équipements et l’assistance nécessaires à la connexion.");
    clause("Les litiges découlant du contrat sont portés devant la juridiction compétente indiquée dans la fiche : "+source(d.disputeBody)+", conformément au droit applicable.");
    clause("Le contrat est régi et interprété conformément au texte suivant : "+law+".");
    p.push('<div class="signatures">'+signature(field(v.compSig,"[Représentant de l’employeur]"),"Pour le compte de "+employer)+signature(employee,"Salarié")+"</div>");
    return p.join("");
  }
  root.AfroTools.FrenchContractDocuments = {
    generate(kind,engine,code,values) {
      const data=engine.getCountryData(code);
      if(!data)return {error:"Les données de ce pays sont indisponibles."};
      return {html:kind==="lease"?lease(values,data,code):employment(values,data,code)};
    }
  };
})(window);
