(function () {
  "use strict";
  var root = document.querySelector("[data-creator-calendar-native]");
  if (!root || !window.CreatorCalendarEngine || typeof window.CreatorCalendarEngine.buildLocalPlan !== "function") return;
  var locale = root.getAttribute("data-lang");
  var fr = locale === "fr";
  var sw = locale === "sw";
  var form = root.querySelector("form");
  var output = root.querySelector("[data-output]");
  var status = root.querySelector("[data-status]");
  var actions = root.querySelector("[data-export-actions]");
  var lastPlan = null;
  var started = false;
  var today = new Date();
  if (!form.elements.startDate.value) {
    form.elements.startDate.value = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, "0"), String(today.getDate()).padStart(2, "0")].join("-");
  }
  var words = fr ? {
    invalid: "Vérifiez le sujet, la date, la durée et choisissez au moins une plateforme.",
    ready: "Calendrier créé localement. Vérifiez les horaires proposés selon votre audience.",
    topic: "Sujet", day: "Jour", date: "Date", platform: "Plateforme", time: "Heure", angle: "Angle",
    educate: "Expliquer", engage: "Faire participer", showcase: "Présenter",
    downloaded: "Fichier téléchargé."
  } : sw ? {
    invalid: "Hakiki mada, tarehe, muda na uchague angalau jukwaa moja.",
    ready: "Kalenda imetengenezwa kwenye kifaa. Saa ni makisio ya zamani yenye uhakika mdogo; zihakiki kwa takwimu za hadhira yako.",
    topic: "Mada", day: "Siku", date: "Tarehe", platform: "Jukwaa", time: "Saa ya kukadiria", angle: "Lengo",
    educate: "Elimisha", engage: "Shirikisha", showcase: "Onyesha kazi",
    downloaded: "Faili imepakuliwa."
  } : {
    invalid: "Check the topic, date, duration, and choose at least one platform.",
    ready: "Calendar created locally. Review the suggested times for your audience.",
    topic: "Topic", day: "Day", date: "Date", platform: "Platform", time: "Time", angle: "Angle",
    educate: "Educate", engage: "Engage", showcase: "Showcase",
    downloaded: "File downloaded."
  };
  function selectedPlatforms() {
    return Array.prototype.map.call(form.querySelectorAll('[name="platform"]:checked'), function (input) { return input.value; });
  }
  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]; });
  }
  function render(plan) {
    var html = '<table class="ccn-table"><thead><tr><th>' + words.day + '</th><th>' + words.date + '</th><th>' + words.platform + '</th><th>' + words.time + '</th><th>' + words.angle + '</th></tr></thead><tbody>';
    plan.posts.forEach(function (post) {
      html += '<tr><td data-label="' + words.day + '">' + post.day + '</td><td data-label="' + words.date + '">' + escapeHtml(post.date) + '</td><td data-label="' + words.platform + '">' + escapeHtml(post.platform) + '</td><td data-label="' + words.time + '">' + escapeHtml(post.time) + '</td><td data-label="' + words.angle + '">' + words[post.angle] + '</td></tr>';
    });
    output.innerHTML = html + "</tbody></table>";
    output.hidden = false;
    actions.hidden = false;
  }
  function quoteCsvCell(cell) {
    var text = String(cell);
    if (/^[\t\r\n]|^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  function csv(plan) {
    var rows = [[words.day, words.date, words.platform, words.time, words.angle, words.topic]];
    plan.posts.forEach(function (post) { rows.push([post.day, post.date, post.platform, post.time, words[post.angle], post.topic]); });
    return "\uFEFF" + rows.map(function (row) { return row.map(quoteCsvCell).join(","); }).join("\r\n");
  }
  function download(filename, type, body) {
    var link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([body], {type: type}));
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 0);
    status.textContent = words.downloaded;
  }
  function updatePlan() {
    try {
      lastPlan = window.CreatorCalendarEngine.buildLocalPlan({
        topic: form.elements.topic.value,
        startDate: form.elements.startDate.value,
        days: Number(form.elements.days.value),
        country: form.elements.country.value,
        platforms: selectedPlatforms()
      });
      render(lastPlan);
      status.textContent = words.ready;
    } catch (_) {
      lastPlan = null;
      output.hidden = true;
      actions.hidden = true;
      status.textContent = words.invalid;
    }
  }
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    started = true;
    updatePlan();
  });
  function refreshAfterEdit() {
    if (started) updatePlan();
  }
  form.addEventListener("input", refreshAfterEdit);
  form.addEventListener("change", refreshAfterEdit);
  root.querySelector("[data-json]").addEventListener("click", function () {
    if (lastPlan) download("creator-calendar.json", "application/json", JSON.stringify(lastPlan, null, 2));
  });
  root.querySelector("[data-csv]").addEventListener("click", function () {
    if (lastPlan) download("creator-calendar.csv", "text/csv;charset=utf-8", csv(lastPlan));
  });
  var startupNote = root.querySelector("[data-startup-note]");
  if (startupNote) {
    form.querySelectorAll("[data-startup-control]").forEach(function (control) { control.disabled = false; });
    startupNote.hidden = true;
  }
})();
