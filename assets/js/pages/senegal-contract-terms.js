(function (root) {
  "use strict";
  const labour = "https://dgtss.gouv.sn/lois/";
  const housing = "https://commerce.gouv.sn/wp-content/uploads/2023/03/SITE-LOPYER-20.-JO-N%C2%B0-7605-DU-JEUDI-02-MARS-2023.pdf";
  const civil = "https://justice.sec.gouv.sn/wp-content/uploads/2021/01/COCC.pdf";
  function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  }
  function generate(kind,values,language) {
    const fr=language==="fr", v=values;
    const pick=(en,french)=>fr?french:en;
    const number=new Intl.NumberFormat(fr?"fr-FR":"en-GB",{maximumFractionDigits:2});
    const money=value=>value!==""&&value!=null&&Number.isFinite(Number(value))?number.format(Number(value))+" XOF":"________ XOF";
    const field=(name)=>escape(v[name]||"________");
    const dates=new Intl.DateTimeFormat(fr?"fr-FR":"en-GB",{timeZone:"UTC",day:"numeric",month:"long",year:"numeric"});
    const parsed=v.startDate && new Date(v.startDate+"T00:00:00Z");
    const start=parsed && Number.isFinite(parsed.getTime())? dates.format(parsed):"________";
    const parts=[];
    const heading=(en,french)=>parts.push("<h2>"+pick(en,french)+"</h2>");
    const line=(en,french)=>parts.push("<p>"+pick(en,french)+"</p>");
    const item=(en,french,value)=>parts.push("<p><strong>"+pick(en,french)+" : </strong>"+value+"</p>");
    const draft=(en,french)=>parts.push("<h1>"+pick(en,french)+"</h1>");
    function options(list) {
      for(const [name,en,french] of list)if(v[name])line(en,french);
    }
    function signatures(first,second) {
      parts.push('<div class="signatures">'+[first,second].map(name=>'<div class="sig-block"><div class="sig-line"></div>'+name+'<br>Date : ____________</div>').join("")+'</div>');
    }
    const amounts=kind==="lease"?["rent","deposit","rentReview"]:["salary","hours","leave","probation"];
    if(amounts.some(k=>v[k]!==undefined&&v[k]!==""&&(!Number.isFinite(Number(v[k]))||Number(v[k])<0))){
      return {error:pick("Enter a non-negative number for each amount or duration.","Saisissez un nombre positif ou nul pour chaque montant ou durée.")};
    }
    if(kind==="lease") {
      const residential=["apartment","house"].includes(v.propType);
      const covered=residential&&v.housingScope==="covered";
      const rent=Number(v.rent),deposit=Number(v.deposit);
      if(covered&&v.payFreq!=="month")return {error:pick("Choose monthly rent for a residential lease covered by Decree 2023-382.","Choisissez un loyer mensuel pour le bail d’habitation relevant du décret 2023-382.")};
      if(covered&&(!(rent>0)||!Number.isFinite(rent)))return {error:pick("Enter the agreed monthly rent to check the deposit threshold.","Saisissez le loyer mensuel convenu pour vérifier le seuil de la caution.")};
      if(covered&&rent<=500000&&deposit>2*rent)return {error:pick("The deposit exceeds two months of the entered rent. Correct the amount before generating.","La caution dépasse deux mois du loyer saisi. Corrigez le montant avant de générer le bail.")};
      draft("TENANCY AGREEMENT","CONTRAT DE BAIL");
      line("Draft for review before signature. The figures below are proposed by the parties.","Projet à relire avant signature. Les montants ci-dessous sont proposés par les parties.");
      item("Landlord","Bailleur",field("llName")+" — "+field("llAddr"));
      item("Tenant","Locataire",field("tenName")+" — "+field("tenAddr"));
      if(v.agentName)item("Agent","Mandataire",field("agentName"));
      const types={apartment:pick("apartment","appartement"),house:pick("house","maison"),commercial:pick("commercial premises","local commercial"),land:pick("land","terrain")};
      item("Premises","Bien loué",field("propAddr")+" — "+(types[v.propType]||"________")+(v.bedrooms?" · "+field("bedrooms")+pick(" bedroom(s)"," chambre(s)"):"")+" · "+(v.furnished==="yes"?pick("furnished","meublé"):pick("unfurnished","non meublé")));
      item("Start and duration","Prise d’effet et durée",start+" — "+(fr?field("duration").replace(/ months$/," mois"):field("duration")));
      heading("Rent and security deposit","Loyer et caution");
      const periods={month:pick("month","mois"),quarter:pick("quarter","trimestre"),year:pick("year","an")};
      item("Agreed rent","Loyer convenu",money(v.rent)+" / "+(periods[v.payFreq]||"________"));
      item("Proposed total deposit","Caution totale proposée",money(v.deposit));
      if(covered){
        line("Rent is payable at the end of the month of occupation. No advance rent is payable.","Le loyer est payable à la fin du mois de jouissance. Aucun loyer n’est payable d’avance.");
        if(rent<=500000){
          line("For this rent, the deposit ceiling is two months. At most one month is payable on entry; any balance is spread over the next twelve monthly payments, one twelfth each month.",
            "Pour ce loyer, la caution est plafonnée à deux mois. Un mois au plus est payable à l’entrée ; le reliquat est réparti sur douze mensualités à raison d’un douzième par mois.");
          if(v.deposit!==""&&v.deposit!=null){
            item("Deposit payable on entry","Caution payable à l’entrée",money(Math.min(deposit,rent)));
            item("Balance spread over 12 months","Reliquat à répartir sur 12 mois",money(Math.max(0,deposit-rent)));
          }
        }else line("The decree’s stated two-month deposit ceiling concerns monthly rent of 500,000 XOF or less. Verify the deposit terms for this higher rent.","Le plafond de deux mois prévu par le décret vise les loyers mensuels de 500 000 F CFA ou moins. Vérifiez le régime de la caution pour ce loyer supérieur.");
      }else line("Payment dates, deposit limits, instalments and return arrangements remain to be confirmed under the applicable lease regime. No advance payment is stipulated by this draft.","L’échéance du loyer, le plafond, l’échelonnement et la restitution de la caution restent à vérifier selon le régime du bail. Ce projet ne prévoit aucun paiement d’avance.");
      if(v.rentReview) item("Proposed annual adjustment, subject to legal review","Révision annuelle proposée, sous réserve de vérification",field("rentReview")+" %");
      const charges=[["utilElec","electricity","électricité"],["utilWater","water","eau"],["utilWaste","waste collection","collecte des déchets"],["utilInternet","internet","internet"]];
      item("Utilities paid by the tenant","Charges réglées par le locataire",charges.filter(([k])=>v[k]==="tenant").map(([,en,f])=>pick(en,f)).join(", ")||pick("none selected","aucune sélectionnée"));
      line("The landlord bears the remaining utilities and structural repairs. The tenant maintains the interior and is responsible for damage caused by negligence or misuse.","Le bailleur assume les autres charges et les réparations structurelles. Le locataire entretient l’intérieur et répond des dommages causés par sa négligence ou un usage abusif.");
      heading("Selected terms and matters to settle","Conditions retenues et points à préciser");
      options([["clSublet","Subletting requires the landlord’s prior written consent, which must not be unreasonably withheld.","La sous-location est soumise à l’accord écrit préalable du bailleur, qui ne peut le refuser sans motif raisonnable."],["clPets","Domestic pets are permitted subject to local rules and responsibility for damage.","Les animaux domestiques sont admis, sous réserve des règlements locaux et de la responsabilité pour les dommages."],["clRenovation","Structural alterations require prior written consent. Approved changes pass to the landlord at the end of the lease.","Toute modification structurelle nécessite un accord écrit préalable. Les modifications autorisées reviennent au bailleur à la fin du bail."],["clFirstRefusal","The proposed right of first refusal on a sale during the lease is subject to review.","Le droit de priorité proposé en cas de vente pendant le bail est à vérifier."],["clDiplomatic","Proposed diplomatic break clause: either party may terminate on two months’ written notice, subject to the applicable lease regime.","Clause diplomatique proposée : chaque partie pourrait résilier moyennant deux mois de préavis écrit, sous réserve du régime applicable."]]);
      line("Agree lawful access for inspection and repairs, deposit return, notice, registration and dispute procedures after checking the type of lease. The 2023 reductions are not annual increase rates.","Précisez les modalités légales d’accès pour inspection et réparations, de restitution de la caution, de préavis, d’enregistrement et de règlement des litiges selon le type de bail. Les baisses de 2023 ne fixent pas un taux annuel de hausse.");
      line('<a href="'+housing+'">Decree 2023-382, 24 February 2023, articles 1–2</a> (reductions from 1 March 2023). Article 2 provides an exception where the landlord proves continued compliance with the 2014 reductions. <a href="'+civil+'">Civil and Commercial Obligations Code</a>.',
        '<a href="'+housing+'">Décret n° 2023-382 du 24 février 2023, articles 1 et 2</a> (baisses à compter du 1er mars 2023). L’article 2 prévoit une exception lorsque le bailleur prouve qu’il continue à respecter les baisses de 2014. <a href="'+civil+'">Code des obligations civiles et commerciales</a>.');
      signatures(field("llName"),field("tenName"));line("Witness 1: ____________ · Witness 2: ____________","Témoin 1 : ____________ · Témoin 2 : ____________");
    }else{
      if(Number(v.probation)>6)return {error:pick("The trial cannot exceed six months including renewal and extension (art. 94).","L’essai ne peut dépasser six mois, renouvellement et prolongation compris (art. 94).")};
      draft("EMPLOYMENT CONTRACT","CONTRAT DE TRAVAIL");
      line("Draft for review against the applicable sector agreement, job classification and social-security rules. Confirm mandatory terms before signature.","Projet à vérifier au regard de la convention collective, de la classification du poste et des règles de sécurité sociale applicables. Complétez les mentions obligatoires avant signature.");
      item("Employer","Employeur",field("compName")+" — "+field("compAddr"));item("Employee","Salarié",field("empName")+" — "+field("empAddr"));
      item("Role / department / supervisor","Poste / service / responsable",field("jobTitle")+" / "+field("dept")+" / "+field("reportsTo"));
      const work={"Full-Time Permanent":pick("full-time permanent","temps plein permanent"),"Full-Time Contract":pick("full-time contract","contrat à temps plein"),"Part-Time":pick("part-time","temps partiel"),Probationary:pick("trial engagement","engagement à l’essai")};
      item("Start date and employment type","Prise d’effet et type d’emploi",start+" — "+(work[v.empType]||field("empType")));
      if(Number(v.probation)>0){
        item("Proposed trial","Essai proposé",field("probation")+pick(" month(s)"," mois"));
        line("The trial must be written and filed with the competent labour inspectorate before performance. Its duration must be necessary for the occupation and cannot exceed six months including renewal and extension. Unless expressly agreed otherwise, either party may end it without notice (arts. 93–96).","L’essai doit être écrit et déposé auprès de l’inspection du travail compétente avant son exécution. Sa durée doit être nécessaire au regard de la profession et ne peut dépasser six mois, renouvellement et prolongation compris. Sauf clause expresse contraire, chacune des parties peut y mettre fin sans préavis (art. 93 à 96).");
      }
      item("Agreed gross monthly salary","Salaire mensuel brut convenu",money(v.salary));
      line("Payable by the last working day of each month, subject to applicable deductions. Verify the minimum for the sector, grade and pay basis, the deduction bases and effective rates. This draft does not certify compliance from the monthly amount alone.","Le salaire est payable au plus tard le dernier jour ouvrable de chaque mois, sous réserve des retenues applicables. Vérifiez le minimum correspondant à la branche, à la catégorie et à la base de rémunération, ainsi que les assiettes et taux de retenue.");
      line('Dated wage reference: <a href="https://www.vie-publique.sn/docs/415116f6-662a-470c-8d17-011222e59ac9/JO-7653-du-19-ao%C3%BBt-2023.pdf">Decree 2023-1710, arts. 1 and 6</a> set the 40-hour-regime SMIG at 370.526 XOF/hour from 1 July 2023. Agriculture and classification-specific minima have separate rules.',
        'Repère salarial daté : le <a href="https://www.vie-publique.sn/docs/415116f6-662a-470c-8d17-011222e59ac9/JO-7653-du-19-ao%C3%BBt-2023.pdf">décret n° 2023-1710, art. 1 et 6</a> a fixé à 370,526 F CFA/heure le SMIG des professions soumises au régime de 40 heures à compter du 1er juillet 2023. Les minima agricoles et catégoriels suivent des règles distinctes.');
      item("Proposed weekly hours","Durée hebdomadaire proposée",field("hours")+pick(" hours"," heures"));
      line("Article 241 sets the general limit at 40 hours weekly, subject to exceptions. Agriculture uses 2,304 hours per year with seasonal weekly rules. Overtime attracts a premium under the applicable agreement or decree (art. 244).","L’article 241 prévoit en principe une limite de 40 heures par semaine, sous réserve des exceptions. Dans les exploitations agricoles, la base est de 2 304 heures par an avec une durée hebdomadaire fixée par saison. Les heures supplémentaires ouvrent droit à une majoration selon la convention, l’accord ou le décret applicable (art. 244).");
      item("Proposed annual paid leave","Congé annuel payé proposé",field("leave")+pick(" working days"," jours ouvrables"));
      line("Paid leave accrues at two working days per month of effective service, subject to more favourable collective terms (art. 249). Maternity leave is 18 consecutive weeks, including 12 weeks after childbirth; statutory extensions may apply. Benefits follow social-security rules (art. 277).",
        "Sauf dispositions conventionnelles plus favorables, le congé payé s’acquiert à raison de deux jours ouvrables par mois de service effectif (art. 249). Le congé de maternité est de 18 semaines consécutives, dont 12 après l’accouchement ; des prolongations légales sont possibles. Les prestations relèvent de la réglementation de sécurité sociale (art. 277).");
      item("Proposed contractual notice, subject to applicable rules","Préavis contractuel proposé, à vérifier selon les règles applicables",field("notice")+pick(" month(s)"," mois"));
      line("Check the applicable notice, dismissal procedure, severance and family-event leave for the contract type and collective agreement.","Vérifiez le préavis, la procédure de rupture, les indemnités et les congés pour événements familiaux selon le type de contrat et la convention applicable.");
      heading("Selected benefits and clauses","Avantages et clauses retenus");
      options([["clPension","Pension contributions will follow the applicable scheme and contribution base.","Les cotisations de retraite suivront le régime et l’assiette applicables."],["clHmo","The employer provides health cover for the employee and immediate dependants under company policy.","L’employeur assure une couverture maladie au salarié et aux personnes à charge selon la politique de l’entreprise."],["clTransport","A monthly transport allowance is payable under the company schedule.","Une indemnité mensuelle de transport est versée selon le barème de l’entreprise."],["clHousing","A monthly housing allowance is payable under the company schedule.","Une indemnité mensuelle de logement est versée selon le barème de l’entreprise."],["clMeal","A meal subsidy is provided under company policy.","Une participation aux frais de repas est prévue selon la politique de l’entreprise."],["cl13th","A thirteenth-month bonus is payable in December, prorated for partial years.","Un treizième mois est versé en décembre au prorata du temps de présence."],["clNda","The employee will protect confidential information, trade secrets and proprietary data during and after employment and will not disclose them without written consent.","Le salarié protège les renseignements confidentiels, secrets d’affaires et données de l’employeur pendant et après le contrat et ne les divulgue pas sans accord écrit."],["clIp","The parties propose assigning rights to inventions and work created in the course of employment to the employer, subject to the applicable law.","Les parties proposent la cession à l’employeur des droits sur les inventions et travaux réalisés dans le cadre de l’emploi, sous réserve du droit applicable."],["clRemote","The employee may work remotely under company policy; the employer provides the equipment and connection support.","Le salarié peut télétravailler selon les règles de l’entreprise. L’employeur fournit le matériel et l’assistance à la connexion."]]);
      if(v.clNonCompete)line("Post-employment non-compete requested for review. Article 295 permits it only where termination is attributable to the worker, for competing activities, where needed to protect legitimate business interests, for at most six months within a 30 km radius of the workplace. Compensation must be agreed when the employment contract is concluded. It cannot exist solely to prevent employment. Define the precise scope before signature.",
        "Non-concurrence après la fin du contrat : option soumise à vérification. L’article 295 ne l’admet que si la rupture est imputable au travailleur, pour une activité concurrente, lorsque la protection des intérêts légitimes de l’entreprise le nécessite, pendant six mois au plus et dans un rayon maximal de 30 km du lieu de travail. Une compensation financière doit être convenue lors de la conclusion du contrat de travail. Son seul objet ne peut être d’empêcher le travailleur d’exercer une activité professionnelle. Précisez son champ avant signature.");
      line('The employment relationship is governed by applicable Senegalese law. <a href="'+labour+'">Labour Code, Law 2026-18 of 3 September 2026, Official Journal 7931 of 17 September 2026</a>. Articles 459–462 address existing contracts, collective agreements, regulations and repeal of the 1997 Code. Refer disputes to the competent labour authority or court.',
        'La relation de travail est régie par le droit sénégalais applicable. <a href="'+labour+'">Code du travail, loi n° 2026-18 du 3 septembre 2026, Journal officiel n° 7931 du 17 septembre 2026</a>. Les articles 459 à 462 traitent des contrats en cours, des conventions collectives, des règlements et de l’abrogation du Code de 1997. Saisissez l’autorité ou la juridiction du travail compétente en cas de litige.');
      signatures(field("compSig")+" — "+field("compName"),field("empName"));
    }
    return {html:parts.join("")};
  }
  if(root.document){
    const invalidate=event=>{
      if(!event.target.matches("#main-content input, #main-content select"))return;
      const output=root.document.getElementById("output"),status=root.document.getElementById("snContractError");
      if(output)output.style.display="none";
      if(status)status.textContent="";
    };
    root.document.addEventListener("input",invalidate);
    root.document.addEventListener("change",invalidate);
  }
  root.AfroTools=root.AfroTools||{};
  root.AfroTools.SenegalContractTerms={generate};
})(window);
