"use strict";
const form = document.getElementById("estimate");
const scope = document.getElementById("scope");
const fields = document.getElementById("inputs");
const result = document.getElementById("results");
const requiredNotice = document.getElementById("required");
const covered = document.getElementById("covered");
const money = new Intl.NumberFormat("en-EG", {style: "currency", currency: "EGP"});
function updateForm() {
  fields.hidden = fields.disabled = scope.value !== "eligible";
  covered.max = requiredNotice.value;
  result.textContent = "";
  result.classList.remove("on");
}
form.addEventListener("input", updateForm);
scope.addEventListener("change", updateForm);
form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (scope.value === "eligible") {
    const wage = Number(document.getElementById("wage").value);
    const years = Number(document.getElementById("years").value);
    const economic = wage * (Math.min(5, years) + 1.5 * Math.max(0, years - 5));
    const notice = wage * (Number(requiredNotice.value) - Number(covered.value));
    const leaveInput = document.getElementById("leave").value;
    const leave = Number(leaveInput);
    const leaveDetail = leaveInput ? "Confirmed leave payout: " + money.format(leave) + "." : "Leave payout excluded until confirmed.";
    result.textContent = "Economic termination compensation: " + money.format(economic) + ". Outstanding notice: " + money.format(notice) + ". " + leaveDetail + " Estimated subtotal: " + money.format(economic + notice + leave) + ".";
  } else {
    result.textContent = "Check the contract type, termination letter and economic closure decision before using this formula. For an indefinite contract ended unlawfully, see the separate dismissal calculator below. Fixed-term contracts and resignation require separate review.";
  }
  result.classList.add("on");
});
updateForm();
