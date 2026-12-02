"use strict";
const form = document.getElementById("egypt-exit");
const reason = document.getElementById("case");
const result = document.getElementById("results");
const wage = document.getElementById("pay");
const years = document.getElementById("years");

function updateFields() {
  const retirement = reason.value === "retirement";
  const numeric = retirement || reason.value === "dismissal";
  for (const input of [wage, years]) {
    input.disabled = !numeric;
    input.required = numeric;
    document.getElementById(input.id + "-field").hidden = !numeric;
  }
  document.getElementById("pay-label").textContent = retirement ? "Last monthly wage received (EGP)" : "Applicable monthly wage before deductions (EGP)";
  document.getElementById("years-label").textContent = retirement ? "Whole qualifying years worked after age 60 without insurance rights for that period" : "Whole years of service under the indefinite contract";
}

form.addEventListener("input", () => {
  result.textContent = "";
  result.classList.remove("on");
});
reason.addEventListener("change", () => {
  years.value = "";
  updateFields();
});
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(wage.value);
  const duration = Number(years.value);
  const currency = new Intl.NumberFormat("en-EG", {style:"currency", currency:"EGP"});
  if (reason.value === "dismissal") {
    result.textContent = "Article 165 compensation floor for this scenario: " + currency.format(2 * amount * duration) + ". Two months of the applicable wage per service year. An actual award depends on the facts and may be higher. Notice pay and other outstanding rights are separate.";
  } else if (reason.value === "retirement") {
    const months = Math.min(5, duration) / 2 + Math.max(0, duration - 5);
    result.textContent = "Article 172 qualifying gratuity estimate: " + currency.format(amount * months) + ". The first five qualifying years count at half a month each and later years at one month each, using the last wage received.";
  } else {
    result.textContent = "Check your contract and termination notice for the applicable provision. Resignation or expiry alone does not establish the Article 165 claim. Economic closure, unpaid wages, leave, notice and contractual benefits can involve separate rights. If you left because of an employer breach or assault, ask about Article 168.";
  }
  result.classList.add("on");
});
updateFields();
