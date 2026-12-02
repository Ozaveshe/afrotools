(function () {
  "use strict";
  const wording = {
    en: ["Enter the customs exchange rate for the declaration date", "Official customs exchange rates", "USD to USD uses 1"],
    fr: ["Saisissez le taux de change douanier à la date de la déclaration", "Taux de change officiels des douanes", "Pour USD en USD, le taux est 1"],
    sw: ["Weka kiwango cha ubadilishaji cha forodha cha tarehe ya tamko", "Viwango rasmi vya ubadilishaji vya forodha", "Kwa USD hadi USD, kiwango ni 1"]
  };
  const sources = { NG: "https://www.customs.gov.ng/exchange-rate", KE: "https://www.kra.go.ke/foreign-exchange" };
  function bind(countryId, rateId) {
    const country = document.getElementById(countryId);
    const rate = document.getElementById(rateId);
    if (!country || !rate || typeof LANDED_COST_DATA === "undefined") return;
    const labels = wording[document.documentElement.lang] || wording.en;
    const help = document.createElement("p");
    help.id = rateId + "-customs-help";
    rate.after(help);
    rate.setAttribute("aria-describedby", [rate.getAttribute("aria-describedby"), help.id].filter(Boolean).join(" "));
    rate.required = true;
    rate.step = "any";
    rate.min = "0.000000000001";
    const values = new Map();
    let previous;
    function update() {
      if (previous === country.value) return;
      if (previous) values.set(previous, rate.value);
      previous = country.value;
      const market = LANDED_COST_DATA[previous];
      if (!market) return;
      rate.readOnly = market.currency === "USD";
      rate.value = rate.readOnly ? "1" : (values.get(previous) || "");
      help.textContent = rate.readOnly ? labels[2] : labels[0] + " (" + market.currency + " / USD). ";
      if (sources[previous]) {
        const link = document.createElement("a");
        link.href = sources[previous]; link.textContent = labels[1]; help.append(link);
      }
      rate.dispatchEvent(new Event("input", { bubbles: true }));
    }
    country.addEventListener("change", update);
    if (rate.form) rate.form.addEventListener("reset", () => setTimeout(() => { values.clear(); previous = undefined; update(); }, 0));
    update();
  }
  function init() { bind("destCountry", "fxRate"); bind("cmpACountry", "cmpAFX"); bind("cmpBCountry", "cmpBFX"); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
