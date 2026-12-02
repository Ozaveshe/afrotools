(function (root) {
  "use strict";
  function text(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  const sourceTerms = {
    "Varies by collective agreement; typically 1-3 months": "selon la convention collective, généralement de 1 à 3 mois",
    "15-60 days based on tenure": "de 15 à 60 jours selon l’ancienneté",
    "1-3 months based on category": "de 1 à 3 mois selon la catégorie",
    "14 days-2 months based on tenure": "de 14 jours à 2 mois selon l’ancienneté",
    "30-60 days": "de 30 à 60 jours",
    "1-4 months by category": "de 1 à 4 mois selon la catégorie",
    "14 days-3 months": "de 14 jours à 3 mois",
    "2-3 months": "de 2 à 3 mois",
    "1 week-1 month": "de 1 semaine à 1 mois",
    "1 week-3 months depending on tenure": "de 1 semaine à 3 mois selon l’ancienneté",
    "30 days (or as per contract)": "30 jours ou selon le contrat",
    "2 weeks-1 month": "de 2 semaines à 1 mois",
    "8 days-2 months": "de 8 jours à 2 mois",
    "1 week (<2yrs); 2 weeks (2-5yrs); 1 month (5yrs+)": "1 semaine avant 2 ans, 2 semaines entre 2 et 5 ans, 1 mois à partir de 5 ans",
    "15 days-1 month": "de 15 jours à 1 mois",
    "Verify contract type, applicable collective agreement and statutory provisions.": "vérifier le type de contrat, la convention collective et les dispositions légales applicables",
    "1 week (<6 months); 2 weeks (6-12 months); 4 weeks (12+ months)": "1 semaine avant 6 mois, 2 semaines entre 6 et 12 mois, 4 semaines à partir de 12 mois",
    "1-2 months": "de 1 à 2 mois",
    "28 days (standard); 7 days during probation": "28 jours en règle générale et 7 jours pendant l’essai",
    "2 weeks-2 months": "de 2 semaines à 2 mois",
    "2 weeks-3 months": "de 2 semaines à 3 mois",
    "Based on seniority and collective agreement": "selon l’ancienneté et la convention collective",
    "1 month per year of service": "1 mois par année de service",
    "Per collective agreement": "selon la convention collective",
    "1 day per month worked (if >60 months)": "1 jour par mois travaillé au-delà de 60 mois",
    "Based on tenure": "selon l’ancienneté",
    "1 month per year": "1 mois par an",
    "25-40% of monthly salary per year depending on tenure": "de 25 à 40 % du salaire mensuel par an selon l’ancienneté",
    "Per convention collective": "selon la convention collective",
    "Per labour code": "selon le code du travail",
    "25-30% monthly salary per year": "de 25 à 30 % du salaire mensuel par an",
    "30-40% monthly salary per year by tenure": "de 30 à 40 % du salaire mensuel par an selon l’ancienneté",
    "Per collective agreement and tenure": "selon la convention collective et l’ancienneté",
    "Half month per year for first 5 years; 1 month per year thereafter": "un demi-mois par an pendant les cinq premières années puis un mois par an",
    "Per employment contract": "selon le contrat de travail",
    "Per Employment Act": "selon l’Employment Act",
    "1/3 month per year of service": "un tiers de mois par année de service",
    "20-40% monthly salary per year": "de 20 à 40 % du salaire mensuel par an",
    "Per Labour Act": "selon le Labour Act",
    "Per contract terms (not statutory)": "selon les conditions contractuelles, sans montant légal indiqué",
    "15 days per year of service (if not in pension)": "15 jours par année de service en l’absence d’affiliation au régime de retraite",
    "2 weeks per year": "2 semaines par an",
    "Per Decent Work Act": "selon le Decent Work Act",
    "Per labour law": "selon le droit du travail",
    "½ month per year of service": "un demi-mois par année de service",
    "96-288 hours per year depending on tenure": "de 96 à 288 heures par an selon l’ancienneté",
    "1 month per year (>1 year tenure)": "1 mois par an au-delà d’un an d’ancienneté",
    "1 week per year of service": "1 semaine par année de service",
    "Not statutory (per contract)": "selon le contrat, sans montant légal indiqué",
    "Per Regulations of Wages and Industrial Relations Act": "selon le Regulations of Wages and Industrial Relations Act",
    "Per contract": "selon le contrat",
    "1 week per completed year of service (operational requirements)": "1 semaine par année de service complète pour un licenciement lié aux nécessités de fonctionnement",
    "7 days per year of service (>1 year)": "7 jours par année de service au-delà d’un an",
    "2 months per year (if not in NAPSA)": "2 mois par an en l’absence d’affiliation à la NAPSA",
    "1 month per 2 years of service": "1 mois pour 2 années de service",
    "100% (social security)": "100 % (sécurité sociale)",
    "100% (employer)": "100 % (employeur)",
    "100% (50% employer, 50% social security)": "100 % (50 % employeur, 50 % sécurité sociale)",
    "50% for 6 weeks": "50 % pendant 6 semaines",
    "100% (CNSS)": "100 % (CNSS)",
    "100% (employer first 2 weeks, 50% remainder)": "100 % à la charge de l’employeur pendant les deux premières semaines, puis 50 %",
    "90% (social security)": "90 % (sécurité sociale)",
    "100% (CNPS)": "100 % (CNPS)",
    "50% (social security)": "50 % (sécurité sociale)",
    "67% (employer)": "67 % (employeur)",
    "75% (social insurance)": "75 % (assurance sociale)",
    "75% (INSESO)": "75 % (INSESO)",
    "Unpaid": "non rémunéré",
    "100% for first 3 months": "100 % pendant les trois premiers mois",
    "50% (employer)": "50 % (employeur)",
    "100% (CNAPS/employer)": "100 % (CNAPS/employeur)",
    "100% (INPS)": "100 % (INPS)",
    "100% (INSS)": "100 % (INSS)",
    "80% (Social Security Commission)": "80 % (Social Security Commission)",
    "50% (CNSS)": "50 % (CNSS)",
    "100% first 6 weeks (employer); 20% next 6 weeks": "100 % les six premières semaines (employeur), puis 20 % les six semaines suivantes",
    "100%": "100 %",
    "Verify social-security provisions (art. 277).": "vérifier les dispositions de sécurité sociale (article 277)",
    "100% (employer + SPF)": "100 % (employeur et SPF)",
    "100% (NASSIT)": "100 % (NASSIT)",
    "50% (where applicable)": "50 % le cas échéant",
    "66% via UIF (up to 121 days)": "66 % via l’UIF, dans la limite de 121 jours",
    "67% (CNSS)": "67 % (CNSS)",
    "100% (employer, 75% for NSSA)": "100 % (employeur), 75 % pour la NSSA",
    "National SNMG": "SNMG national",
    "National rate": "taux national",
    "Varies by sector (manufacturing highest)": "variable selon le secteur, plus élevé dans l’industrie manufacturière",
    "No statutory minimum wage": "aucun minimum légal indiqué",
    "SMIG (general); higher for agriculture": "SMIG général, montant supérieur en agriculture",
    "SMIG interprofessionel garanti": "SMIG interprofessionnel garanti",
    "Civil servants only": "fonctionnaires uniquement",
    "National daily rate (~$3.50)": "taux journalier national (environ 3,50 dollars)",
    "National minimum (private sector)": "minimum national du secteur privé",
    "Domestic/farm workers; varies by sector": "travail domestique ou agricole, variable selon le secteur",
    "No national minimum wage (sector-specific only)": "minimums sectoriels uniquement",
    "GHS 18.15/day × 27 working days": "18,15 GHS par jour sur 27 jours travaillés",
    "National SMIG": "SMIG national",
    "Nairobi/Mombasa cities; lower for rural": "Nairobi et Mombasa, montant inférieur en milieu rural",
    "Approximate; varies by sector": "estimation variable selon le secteur",
    "Approximate; LRD 3.50/day domestic": "estimation, 3,50 LRD par jour pour le travail domestique",
    "Category 1; higher for skilled": "catégorie 1, montant supérieur pour la main-d’œuvre qualifiée",
    "National minimum + compensation": "minimum national et compensation",
    "SMIG (non-agriculture); SMAG for agriculture": "SMIG hors agriculture, SMAG en agriculture",
    "Lowest sector; agriculture. Higher for mining, finance": "secteur le moins rémunéré : agriculture. Montant supérieur dans les mines et la finance",
    "Farm/domestic workers daily rate; no general MW": "taux journalier agricole ou domestique, aucun minimum général indiqué",
    "New National Minimum Wage Act 2024": "National Minimum Wage Act de 2024",
    "Approximate (old dobra)": "estimation exprimée en anciens dobras",
    "Verify sector and classification; Decree 2023-1710 set 370.526 XOF/hour for the 40-hour regime effective 1 July 2023.": "vérifier le secteur et la classification. Le décret 2023-1710 a fixé 370,526 XOF par heure pour le régime de 40 heures à compter du 1er juillet 2023",
    "National rate (revised April 2025)": "taux national révisé en avril 2025",
    "R28.79/hr (March 2025)": "28,79 R par heure en mars 2025",
    "Nominal; one of lowest globally": "montant nominal parmi les plus bas au monde",
    "Nominal; enforcement limited": "montant nominal, application limitée",
    "Lowest sector; domestic/hospitality. Higher for mining/telecom": "secteurs domestique et hôtelier au niveau le plus bas, montant supérieur dans les mines et les télécommunications",
    "SMIG (48-hour regime)": "SMIG pour le régime de 48 heures",
    "Not effectively enforced": "application effective limitée",
    "General workers; higher for shop/domestic": "travailleurs ordinaires, montant supérieur dans le commerce et le travail domestique",
    "General; sector NECs set higher rates": "taux général, montants supérieurs fixés par les conseils sectoriels NEC",
    "N/A": "sans objet",
    "N/A (not statutory)": "sans objet (non prévu par la loi)",
    "50% (Lagos state; varies by state)": "50 % dans l’État de Lagos, taux variable selon l’État",
    "6% (up to KES 2,160)": "6 % (jusqu’à 2 160 KES)",
    "No mandatory national pension": "aucun régime national obligatoire de retraite indiqué",
    "No mandatory public pension (private schemes exist)": "aucun régime public obligatoire indiqué, des régimes privés existent",
    "No formal national pension scheme": "aucun régime national formel de retraite indiqué",
    "None formal": "aucun régime formel indiqué",
    "UIF + industry pension funds (voluntary employer-sponsored)": "UIF et fonds de retraite sectoriels facultatifs proposés par l’employeur",

    "Labour disputes handled by courts": "les juridictions compétentes pour les litiges du travail",
    "Labour Court": "tribunal du travail",
    "Ministry of Labour": "ministère du Travail",
    "Industrial Court": "tribunal des relations du travail",
    "Industrial Tribunal": "tribunal des relations du travail",
    "Employment Tribunal": "tribunal du travail",
    "CCMA (Commission for Conciliation, Mediation and Arbitration); Labour Court": "Commission de conciliation, de médiation et d’arbitrage (CCMA) et tribunal du travail (Labour Court)",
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
  function cameroonLeaseTerms(parts, clause, propertyType) {
    clause("Avant toute résiliation, les parties vérifient la forme et le délai du congé applicables à l’usage du bien et à la durée du bail. Elles conservent la preuve de la notification et de sa réception.");
    if (propertyType === "commercial") {
      clause("Les parties vérifient les règles du bail à usage professionnel prévues au livre VI de l’Acte uniforme OHADA du 15 décembre 2010. Pour un bail à durée déterminée, vérifier le droit au renouvellement et les formalités des articles 123 et 124.");
    } else if (propertyType === "land") {
      clause("Les parties précisent par écrit la destination autorisée du terrain et vérifient le régime foncier et les formalités correspondantes avant signature.");
    }
    clause("En cas de litige, les parties identifient la juridiction compétente selon la situation du bien, la nature du bail et la demande.");
    parts.push("<p>Formalités à vérifier : faire confirmer par le centre des impôts compétent le délai, les droits et les pièces d’enregistrement applicables à ce bail. Conserver la preuve de la formalité.</p>");
    parts.push("<p>Référence sur les impayés : l’article 322-1 du Code pénal camerounais de 2016 vise notamment le cas d’un bail dûment enregistré, de deux mois de loyers dus et de l’absence de paiement ou de libération des lieux un mois après sommation. Une expulsion au titre de cet article relève du tribunal en cas de condamnation.</p>");
  }

  function lease(v, data, code) {
    const cameroon = code === "CM";
    const c=data.country, d=data.tenancy, doc=documentParts("CONTRAT DE BAIL","Les indications de la fiche pays, notamment les plafonds, le préavis et les formalités, doivent être vérifiées à la date de signature.");
    const p=doc.parts, clause=doc.clause;
    const landlord=field(v.llName,"[Nom du bailleur]"), tenant=field(v.tenName,"[Nom du locataire]");
    const property={apartment:"appartement",house:"maison",commercial:"local commercial",land:"terrain"}[v.propType]||"bien immobilier";
    const period={month:"mois",quarter:"trimestre",year:"an"}[v.payFreq]||"mois";
    const length=String(v.duration||"12 months").replace(/^(\d+) months$/,"$1 mois");
    p.push("<p>Le présent bail est conclu le "+date(v.startDate)+" entre :</p><p><strong>Le bailleur :</strong> "+landlord+", domicilié à "+field(v.llAddr,"[Adresse]")+".</p>");
    if(cameroon && v.llPhone)p.push("<p>Téléphone du bailleur : "+text(v.llPhone)+".</p>");
    if(v.agentName)p.push("<p><strong>Mandataire :</strong> "+text(v.agentName)+".</p>");
    p.push("<p><strong>Le locataire :</strong> "+tenant+", domicilié à "+field(v.tenAddr,"[Adresse]")+".</p><h2>Conditions du bail</h2>");
    if(cameroon && (v.tenPhone || v.tenOccupation))p.push("<p>"+[v.tenPhone && "Téléphone du locataire : "+text(v.tenPhone),v.tenOccupation && "Profession : "+text(v.tenOccupation)].filter(Boolean).join(" · ")+"</p>");
    clause("Le bailleur donne en location au locataire le bien situé à "+field(v.propAddr,"[Adresse du bien]")+" : "+property+(cameroon && v.propType==="land" ? "." : (v.bedrooms?", "+text(v.bedrooms)+" chambre(s)":"")+", "+(v.furnished==="yes"?"entièrement meublé":"non meublé")+"."));
    clause("Le bail prend effet le "+date(v.startDate)+" pour "+text(length)+", sauf résiliation anticipée conformément au présent bail ou à la loi applicable.");
    clause("Le loyer de "+money(v.rent,c)+" par "+period+" est payable d’avance au plus tard le premier jour de chaque période, par virement bancaire ou selon toute autre modalité convenue.");
    if(cameroon && (v.deposit === "" || v.deposit == null))clause("Dépôt de garantie : montant et conditions à convenir avant signature.");
    else if(cameroon && Number(v.deposit)===0)clause("Les parties conviennent qu’aucun dépôt de garantie ne sera versé.");
    else clause("À la signature, le locataire verse un dépôt de garantie de "+money(v.deposit,c)+". Il est restitué dans les 30 jours suivant la libération des lieux, déduction faite des réparations dues aux dégradations et des loyers impayés."+(!cameroon && d.maxDeposit?" Plafond indiqué par la fiche pays : "+source(d.maxDeposit)+".":""));
    if(v.rentReview)clause("Le loyer est révisé annuellement. Toute hausse est limitée à "+text(v.rentReview)+" % par an."+(!cameroon && d.rentIncreaseCap?" Règle indiquée dans la fiche pays : "+source(d.rentIncreaseCap)+".":""));
    const utilities=[["utilElec","électricité"],["utilWater","eau"],["utilWaste","collecte des déchets"],["utilInternet","internet"]].filter(([key])=>v[key]==="tenant").map(([,label])=>label);
    clause(utilities.length?"Le locataire règle les charges suivantes : "+utilities.join(", ")+". Les autres charges incombent au bailleur.":"Sauf accord écrit contraire, le bailleur règle l’électricité, l’eau, la collecte des déchets et internet.");
    clause("Les réparations structurelles et l’entretien du bien incombent au bailleur. Le locataire maintient l’intérieur en bon état et répond des dégradations causées par sa négligence ou un usage abusif.");
    if(cameroon && v.propType === "land")clause("Le terrain est destiné à l’usage convenu par écrit entre les parties, sous réserve des autorisations applicables.");
    else clause("Les lieux sont réservés à un usage "+(v.propType==="commercial"?"commercial":"d’habitation")+". Toute activité illicite ou source de nuisances pour les voisins est interdite.");
    clause("Le bailleur ou son mandataire autorisé peut entrer dans les lieux, moyennant un préavis écrit de 24 heures, pour une inspection, des réparations ou, pendant les deux derniers mois du bail, des visites de candidats locataires.");
    if(v.clSublet)clause("Le locataire peut sous-louer tout ou partie des lieux avec l’accord écrit préalable du bailleur, qui ne peut le refuser sans motif raisonnable.");
    if(v.clPets)clause("Les animaux domestiques sont admis sous réserve du respect des règlements locaux et à condition de ne causer aucun dommage.");
    if(v.clRenovation)clause("Toute modification structurelle ou rénovation nécessite l’accord écrit préalable du bailleur. Les modifications autorisées deviennent la propriété du bailleur à la fin du bail.");
    if(v.clFirstRefusal)clause("Si le bailleur décide de vendre pendant la durée du bail, le locataire bénéficie d’un droit de priorité pour acquérir le bien.");
    if(cameroon && v.clDiplomatic)clause("Clause de résiliation anticipée proposée : chaque partie peut donner un préavis écrit de deux mois sous réserve des dispositions impératives applicables. Vérifier cette clause selon l’usage du bien avant signature.");
    else if(v.clDiplomatic)clause("Clause diplomatique ou de résiliation anticipée : chacune des parties peut résilier le bail à tout moment avec un préavis écrit de deux mois, quelle que soit sa durée prévue. Cette clause vise les locataires diplomatiques ou les entreprises ayant besoin de souplesse.");
    if(cameroon)cameroonLeaseTerms(p,clause,v.propType);
    else {
      clause("Chaque partie peut résilier le bail par notification écrite dans les conditions prévues par la loi. Préavis indiqué pour le bailleur : "+source(d.noticeLandlord)+". Pour le locataire : "+source(d.noticeTenant)+". "+source(d.tenantProtection)+".");
      clause("Les litiges sont portés devant "+source(d.disputeBody)+", conformément à la loi applicable. Langue de la procédure : "+source(d.legalLanguage)+".");
      if(d.stampDuty&&!/^no/i.test(d.stampDuty))p.push("<p>Formalités indiquées dans la fiche : "+source(d.stampDuty)+". Les parties sont invitées à enregistrer le bail lorsque la loi l’exige.</p>");
      clause("Le bail est régi et interprété selon la loi applicable. Référence fournie par la fiche pays, à vérifier : "+source(d.law)+".");
    }
    p.push('<div class="signatures">'+signature(landlord,"Bailleur")+signature(tenant,"Locataire")+"</div><p><strong>Témoins</strong></p>"+'<div class="signatures">'+signature("Témoin 1","Nom : ____________")+signature("Témoin 2","Nom : ____________")+"</div>");
    return p.join("");
  }
  function employment(v,data,code) {
    const c=data.country,d=data.employment;
    const doc=documentParts("CONTRAT DE TRAVAIL","Vérifiez la convention collective applicable et les données de la fiche pays avant de retenir les montants, plafonds, taux et délais.");
    const p=doc.parts,clause=doc.clause,employer=field(v.compName,"[Entreprise]"),employee=field(v.empName,"[Nom du salarié]");
    const country=new Intl.DisplayNames(["fr"],{type:"region"}).of(code);
    const law=source(d.labourLaw);
    p.push("<p>Le présent contrat est conclu le "+date(v.startDate)+" entre :</p><p><strong>L’employeur :</strong> "+employer+", dont le siège est à "+field(v.compAddr,"[Adresse]")+".</p>");
    p.push("<p><strong>Le salarié :</strong> "+employee+", domicilié à "+field(v.empAddr,"[Adresse]")+".</p><h2>Conditions du contrat</h2>");
    clause("Le salarié est engagé en qualité de "+field(v.jobTitle,"[Poste]")+", au sein du service "+field(v.dept,"[Service]")+", sous la responsabilité de "+field(v.reportsTo,"[Responsable]")+".");
    const types={"Full-Time Permanent":"emploi permanent à temps plein","Full-Time Contract":"emploi contractuel à temps plein","Part-Time":"emploi à temps partiel","Probationary":"emploi à l’essai"};
    clause("L’engagement prend effet le "+date(v.startDate)+" dans les conditions suivantes : "+field(types[v.empType]||v.empType,types["Full-Time Permanent"])+".");
    const months=parseInt(v.probation,10)||0;
    if(months>0 && code==="ZA")clause("Les parties conviennent d’une période d’essai de "+months+" mois. Sa durée doit être fixée à l’avance et rester raisonnable au regard du poste. La confirmation et toute décision de rupture suivent les règles applicables.");
    else if(months>0)clause("La période d’essai est de "+months+" mois."+(months>(d.probation||6)?" Cette durée dépasse le plafond de "+text(d.probation||6)+" mois indiqué dans la fiche pays.":"")+" Pendant l’essai, chaque partie peut mettre fin au contrat moyennant un préavis écrit de deux semaines. La confirmation dépend de résultats satisfaisants.");
    clause("Le salaire mensuel brut est de "+money(v.salary,c)+", payable au plus tard le dernier jour ouvrable du mois, sous déduction des retenues obligatoires.");
    if(code==="ZA"){
      p.push("<p>Repère au 1er mars 2026 : le minimum national général est de 30,23 R par heure ordinaire. Vérifiez le barème applicable au poste et les heures rémunérées ; aucun minimum mensuel uniforme n’est déduit ici.</p>");
    } else if(d.minimumWage&&d.minimumWage.amount){
      const w=d.minimumWage;const monthly=w.amount*(w.period==="day"?22:w.period==="hour"?176:1);
      p.push("<p><em>Minimum mensuel indiqué dans la fiche pays : "+money(monthly,c)+(w.notes?" ("+source(w.notes)+")":"")+". Vérifier le minimum en vigueur.</em></p>");
    }
    clause("Les retenues obligatoires suivantes s’appliquent :");
    p.push("<ul>");
    if(d.pension&&d.pension.name!=="None formal"&&d.pension.employeeRate!=="N/A")p.push("<li>"+source(d.pension.name)+" : salarié "+source(d.pension.employeeRate)+", employeur "+source(d.pension.employerRate)+".</li>");
    p.push("<li>Impôt sur le revenu selon la législation fiscale applicable.</li></ul>");
    clause("La durée normale de travail est de "+text(v.hours||d.workingHours)+" heures par semaine. "+(d.overtimeRate ? "Les heures supplémentaires sont rémunérées à " + Number(d.overtimeRate).toLocaleString("fr-FR") + " fois le taux horaire normal, sous réserve des règles applicables." : "La rémunération des heures supplémentaires doit être précisée conformément aux règles applicables."));
    clause("Le salarié bénéficie de "+text(v.leave||d.annualLeave)+" jours ouvrables de congés payés par an. Minimum indiqué dans la fiche pays : "+text(d.annualLeave)+" jours.");
    if(code==="ZA")p.push("<p>Les congés liés à la naissance, à l’adoption ou à la parentalité sont accordés selon les règles applicables à la situation familiale. Vérifiez séparément les droits au congé et les prestations de l’UIF.</p>");
    else if(d.maternityLeave)p.push("<p>Congé de maternité : "+text(d.maternityLeave.weeks)+" semaines ("+source(d.maternityLeave.pay)+"). "+(d.paternityLeave&&d.paternityLeave.days>0?"Congé de paternité : "+text(d.paternityLeave.days)+" jours ("+source(d.paternityLeave.pay)+").":"")+"</p>");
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
      if(code==="SN") {
        const reviewed=root.AfroTools.SenegalContractTerms;
        return reviewed ? reviewed.generate(kind,values,"fr") : {error:"Les clauses vérifiées pour le Sénégal sont indisponibles. Rechargez la page."};
      }
      const data=engine.getCountryData(code);
      if(!data)return {error:"Les données de ce pays sont indisponibles."};
      return {html:kind==="lease"?lease(values,data,code):employment(values,data,code)};
    }
  };
})(window);
