!function() {
  "use strict";
  window.AfroTools = window.AfroTools || {};
  var e = null;
  function t(e) {
    return e ? new Date(e).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    }) : "_____________";
  }
  function n(e) {
    return e ? e.replace(/</g, "&lt;").replace(/>/g, "&gt;") : "";
  }
  function congoResidentialDraft(form, locale) {
    var fr = locale === "fr";
    var rent = Number(form.rent), deposit = Number(form.deposit);
    var term = /^([0-9]+) months$/.exec(form.duration || "");
    var revision = form.rentReview === "" || form.rentReview == null ? null : Number(form.rentReview);
    if (!["apartment", "house", "mixed"].includes(form.propType) || form.payFreq !== "month") {
      return { error: fr ? "Choisissez un logement ou un usage mixte avec un loyer mensuel." : "Choose residential or mixed residential use with monthly rent." };
    }
    if (!Number.isFinite(rent) || rent <= 0 || !Number.isFinite(deposit) || deposit < rent || deposit > rent * 3) {
      return { error: fr ? "Indiquez un loyer mensuel positif et un dépôt compris entre un et trois mois de loyer." : "Enter a positive monthly rent and a deposit of one to three months’ rent." };
    }
    if (!term || Number(term[1]) < 36 || (revision !== null && (!Number.isFinite(revision) || revision < 0 || revision > 2))) {
      return { error: fr ? "Indiquez une durée d’au moins 36 mois et, si prévue, une hausse annuelle de 0 à 2 %." : "Use a term of at least 36 months and, if entered, an annual increase of 0–2%." };
    }
    function safe(value) {
      return String(value == null ? "" : value).trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") || "________";
    }
    function money(amount) {
      return new Intl.NumberFormat(fr ? "fr-CG" : "en", { maximumFractionDigits: 2 }).format(amount) + " XAF";
    }
    var title = fr ? "Projet de bail d’habitation" : "Residential lease draft";
    var html = "<h1>" + title + "</h1><p>" + (fr ? "République du Congo · Loi n° 37-2012 du 12 décembre 2012. Brouillon à vérifier avant signature." : "Republic of the Congo · Law No. 37-2012 of 12 December 2012. Draft for review before signing.") + "</p>";
    function row(label, value) { html += "<p><strong>" + label + " :</strong> " + safe(value) + "</p>"; }
    row(fr ? "Bailleur" : "Landlord", form.llName);
    row(fr ? "Adresse du bailleur" : "Landlord address", form.llAddr);
    if (form.llPhone) row(fr ? "Téléphone du bailleur" : "Landlord telephone", form.llPhone);
    if (form.agentName) row(fr ? "Mandataire" : "Agent", form.agentName);
    row(fr ? "Locataire" : "Tenant", form.tenName);
    row(fr ? "Adresse du locataire" : "Tenant address", form.tenAddr);
    if (form.tenPhone) row(fr ? "Téléphone du locataire" : "Tenant telephone", form.tenPhone);
    if (form.tenOccupation) row(fr ? "Profession du locataire" : "Tenant occupation", form.tenOccupation);
    row(fr ? "Adresse du logement" : "Property address", form.propAddr);
    row(fr ? "Destination des lieux" : "Use", form.propType === "mixed" ? (fr ? "Habitation principale et usage professionnel" : "Main residence and professional use") : (fr ? "Habitation principale" : "Main residence"));
    row(fr ? "État du logement" : "Furnishing", form.furnished === "yes" ? (fr ? "Meublé" : "Furnished") : (fr ? "Non meublé" : "Unfurnished"));
    if (form.bedrooms) row(fr ? "Nombre de chambres" : "Bedrooms", form.bedrooms);
    row(fr ? "Date de début" : "Start date", form.startDate);
    row(fr ? "Durée" : "Term", term[1] + (fr ? " mois" : " months"));
    row(fr ? "Loyer mensuel" : "Monthly rent", money(rent));
    row(fr ? "Dépôt à la remise des clés" : "Deposit at key handover", money(deposit));
    if (revision !== null) row(fr ? "Hausse annuelle prévue" : "Proposed annual increase", revision + " %");
    [["utilElec", "Électricité", "Electricity"], ["utilWater", "Eau", "Water"], ["utilWaste", "Déchets", "Waste"], ["utilInternet", "Internet", "Internet"]].forEach(function (entry) {
      row(entry[fr ? 1 : 2], form[entry[0]] === "tenant" ? (fr ? "Locataire" : "Tenant") : (fr ? "Bailleur" : "Landlord"));
    });
    var optional = [["clSublet", "Sous-location", "Subletting"], ["clPets", "Animaux", "Pets"], ["clRenovation", "Travaux et accord préalable", "Alterations and prior consent"], ["clFirstRefusal", "Priorité d’achat", "First refusal"], ["clDiplomatic", "Résiliation anticipée", "Early termination"]];
    var selected = optional.filter(function (entry) { return Boolean(form[entry[0]]); });
    if (selected.length) row(fr ? "Clauses à discuter et rédiger" : "Clauses to discuss and draft", selected.map(function (entry) { return entry[fr ? 1 : 2]; }).join(", "));
    html += "<p>" + (fr ? "Avant signature, renseignez la date convenue du paiement mensuel, vérifiez les conditions de révision et de préavis, et joignez un état des lieux. Faites vérifier les clauses selon votre situation." : "Before signing, record the agreed monthly payment date, check the revision and notice terms, and attach a condition report. Have the clauses checked for your situation.") + "</p>";
    html += "<p>" + (fr ? "Signature du bailleur : __________ · Signature du locataire : __________" : "Landlord signature: __________ · Tenant signature: __________") + "</p>";
    return { html: html };
  }
  window.AfroTools.TenancyAgreementEngine = {
    getCountryData: function(t) {
      var n = (e || (e = window.AfroTools.tenancyData), e);
      if (!n) {
        return null;
      }
      var r = n.countries[t], o = n.tenancy[t];
      return r && o ? {
        country: r,
        tenancy: o
      } : null;
    },
    generate: function(e, r, locale) {
      if (r === "CG") return congoResidentialDraft(e, locale);
      var o = this.getCountryData(r);
      if (!o) {
        return {
          error: "Country not found"
        };
      }
      var s = o.country, a = o.tenancy, i = s.currencySymbol, l = 0;
      function d(e) {
        return '<div class="clause"><strong>' + ++l + ".</strong> " + e + "</div>";
      }
      var c = "<h1>TENANCY AGREEMENT</h1>";
      c += '<p style="text-align:center;font-size:.9rem;color:#64748b;margin-bottom:1.5rem">Governed by ' + a.law + "</p>",
      c += '<p>This Tenancy Agreement ("Agreement") is entered into on <strong>' + t(e.startDate) + "</strong> between:</p>",
      c += "<p><strong>The Landlord:</strong> " + n(e.llName || "[Landlord Name]") + ", of " + n(e.llAddr || "[Address]") + ' ("the Landlord")</p>',
      e.agentName && (c += "<p><strong>Agent:</strong> " + n(e.agentName) + "</p>"), c += "<p><strong>The Tenant:</strong> " + n(e.tenName || "[Tenant Name]") + ", of " + n(e.tenAddr || "[Address]") + ' ("the Tenant")</p>',
      c += "<h2>Terms and Conditions</h2>", c += d("The Landlord agrees to let and the Tenant agrees to take the property situated at <strong>" + n(e.propAddr || "[Property Address]") + "</strong>, being a <strong>" + n(e.propType || "residential property") + "</strong>" + (e.bedrooms ? " with " + e.bedrooms + " bedroom(s)" : "") + ", " + ("yes" === e.furnished ? "fully furnished" : "unfurnished") + ' ("the Premises").');
      var h = e.duration || "12 months";
      c += d("The tenancy shall commence on <strong>" + t(e.startDate) + "</strong> for a period of <strong>" + n(h) + "</strong>, unless terminated earlier in accordance with this Agreement or applicable law."),
      c += d("The Tenant shall pay rent of <strong>" + i + (parseFloat(e.rent) || 0).toLocaleString() + "</strong> per <strong>" + (e.payFreq || "month") + "</strong>, payable in advance on or before the first day of each " + (e.payFreq || "month") + ". Payment shall be made by bank transfer or such other method as agreed."),
      c += d("The Tenant shall pay a security deposit of <strong>" + i + (parseFloat(e.deposit) || 0).toLocaleString() + "</strong> upon execution of this Agreement. The deposit shall be refunded within 30 days of vacating, less any deductions for damages or unpaid rent. " + (a.maxDeposit ? "(" + s.name + " law: maximum deposit is " + a.maxDeposit + ")" : "")),
      e.rentReview && (c += d("The rent shall be reviewed annually. Any increase shall not exceed <strong>" + n(e.rentReview) + "%</strong> per annum. " + (a.rentIncreaseCap ? "(" + s.name + " regulation: " + a.rentIncreaseCap + ")" : "")));
      var g = [];
      return "tenant" === e.utilElec && g.push("electricity"), "tenant" === e.utilWater && g.push("water"),
      "tenant" === e.utilWaste && g.push("waste disposal"), "tenant" === e.utilInternet && g.push("internet"),
      g.length ? c += d("The Tenant shall be responsible for payment of the following utilities: <strong>" + g.join(", ") + "</strong>. All other utilities shall be the responsibility of the Landlord.") : c += d("All utilities including electricity, water, waste disposal, and internet shall be the responsibility of the Landlord unless otherwise agreed in writing."),
      c += d("The Landlord shall be responsible for structural repairs and maintenance of the Premises. The Tenant shall maintain the interior in good condition and shall be liable for damage caused by negligence or misuse."),
      c += d("The Premises shall be used solely for <strong>" + ("commercial" === e.propType ? "commercial" : "residential") + "</strong> purposes. The Tenant shall not use the Premises for any illegal activity or in a manner that causes nuisance to neighbours."),
      c += d("The Landlord or authorised agent may enter the Premises upon giving <strong>24 hours' written notice</strong> for the purpose of inspection, repairs, or showing the property to prospective tenants (during the last 2 months of the tenancy)."),
      e.clSublet && (c += d("The Tenant may sublet part or all of the Premises with the prior written consent of the Landlord, such consent not to be unreasonably withheld.")),
      e.clPets && (c += d("The Tenant is permitted to keep domestic pets on the Premises, subject to compliance with local by-laws and the condition that no damage is caused.")),
      e.clRenovation && (c += d("The Tenant shall not make any structural alterations or renovations to the Premises without the prior written consent of the Landlord. Any approved alterations shall become the property of the Landlord upon termination.")),
      e.clFirstRefusal && (c += d("The Tenant shall have the right of first refusal to purchase the Premises should the Landlord decide to sell during the term of this Agreement.")),
      e.clDiplomatic && (c += d("<strong>Diplomatic / Break Clause:</strong> Either party may terminate this Agreement by giving <strong>2 months' written notice</strong> at any time, regardless of the fixed term. This clause is included for diplomatic or corporate tenants requiring flexibility.")),
      c += d("Either party may terminate this Agreement by giving written notice as required by law. Landlord notice: " + a.noticeLandlord + ". Tenant notice: " + a.noticeTenant + ". " + a.tenantProtection),
      c += d("Any dispute arising from this Agreement shall be referred to the <strong>" + a.disputeBody + "</strong> in accordance with " + a.law + ". Language of proceedings: " + a.legalLanguage + "."),
      a.stampDuty && 0 !== a.stampDuty.toLowerCase().indexOf("no") && (c += '<p style="font-size:.85rem;color:#6b7280;margin:1rem 0;font-style:italic"><strong>Note:</strong> ' + a.stampDuty + ". Parties are advised to register this agreement as required.</p>"),
      c += d("This Agreement shall be governed by and construed in accordance with <strong>" + a.law + "</strong>."),
      c += '<div class="signatures">', c += '<div class="sig-block"><div class="sig-line"></div><strong>' + n(e.llName || "[Landlord]") + '</strong><br><span style="font-size:.85rem;color:#64748b">Landlord</span><br><span style="font-size:.82rem;color:#94a3b8">Date: ____________</span></div>',
      c += '<div class="sig-block"><div class="sig-line"></div><strong>' + n(e.tenName || "[Tenant]") + '</strong><br><span style="font-size:.85rem;color:#64748b">Tenant</span><br><span style="font-size:.82rem;color:#94a3b8">Date: ____________</span></div>',
      c += "</div>", c += '<div style="margin-top:2rem;text-align:center"><p style="font-size:.85rem;color:#64748b;margin-bottom:1rem"><strong>Witnesses:</strong></p>',
      {
        html: c += '<div class="signatures"><div class="sig-block"><div class="sig-line"></div>Witness 1<br><span style="font-size:.82rem;color:#94a3b8">Name: ____________</span></div><div class="sig-block"><div class="sig-line"></div>Witness 2<br><span style="font-size:.82rem;color:#94a3b8">Name: ____________</span></div></div></div>'
      };
    }
  };
}();
