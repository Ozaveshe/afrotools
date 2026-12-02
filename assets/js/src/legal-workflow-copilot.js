!function() {
    "use strict";
    var e, t = "afro_legal_workflows", n = "afro_legal_lead_email";
    function o(e, t) {
        return "string" == typeof e ? (t || document).querySelector(e) : e ? e.querySelector(t) : null;
    }
    function r(e, t) {
        return "string" == typeof e ? Array.prototype.slice.call((t || document).querySelectorAll(e)) : e ? Array.prototype.slice.call(e.querySelectorAll(t)) : [];
    }
    function a(e, t) {
        try {
            return JSON.parse(e || "");
        } catch (e) {
            return t || {};
        }
    }
    function i(e) {
        return String(e || "").replace(/\s+/g, " ").trim();
    }
    function c(e) {
        try {
            return new URLSearchParams(window.location.search).get(e) || "";
        } catch (e) {
            return "";
        }
    }
    function l(e) {
        var t = i(e).toLowerCase();
        if (!t) return "";
        var n = {
            algeria: "DZ",
            angola: "AO",
            benin: "BJ",
            botswana: "BW",
            burkina: "BF",
            burundi: "BI",
            cameroon: "CM",
            egypt: "EG",
            ethiopia: "ET",
            ghana: "GH",
            kenya: "KE",
            morocco: "MA",
            nigeria: "NG",
            rwanda: "RW",
            senegal: "SN",
            "south africa": "ZA",
            tanzania: "TZ",
            tunisia: "TN",
            uganda: "UG",
            zambia: "ZM",
            zimbabwe: "ZW"
        }, o = t.match(/\b(DZ|AO|BJ|BW|BF|BI|CV|CM|CF|TD|KM|CG|CD|CI|DJ|EG|GQ|ER|SZ|ET|GA|GM|GH|GN|GW|KE|LS|LR|LY|MG|MW|ML|MR|MU|MA|MZ|NA|NE|NG|RW|ST|SN|SC|SL|SO|ZA|SS|SD|TZ|TG|TN|UG|ZM|ZW)\b/i);
        if (o) return o[1].toUpperCase();
        var r = Object.keys(n).find(function(e) {
            return -1 !== t.indexOf(e);
        });
        return r ? n[r] : "";
    }
    function u(e, t) {
        var n = e.querySelector('[data-workflow-field="' + t + '"]');
        return n ? i(n.value) : "";
    }
    function s(e, t, n) {
        var o = e.querySelector('[data-workflow-field="' + t + '"]');
        o && (o.value = n || "");
    }
    function d(e, t) {
        return r(e, "[data-workflow-" + t + "]").filter(function(e) {
            return e.checked;
        }).map(function(e) {
            return e.value;
        });
    }
    function f(e, t, n) {
        var o = {};
        (n || []).forEach(function(e) {
            o[e] = !0;
        }), r(e, "[data-workflow-" + t + "]").forEach(function(e) {
            e.checked = !!o[e.value];
        });
    }
    function g(e) {
        return "afrotools-legal-workflow:" + (e.slug || window.location.pathname);
    }
    function w(e) {
        return "afrotools-legal-pdf-gate:" + (e.slug || window.location.pathname);
    }
    function m(e) {
        return "legal-" + String(e.slug || window.location.pathname).replace(/[^a-z0-9-]/gi, "-").replace(/-+/g, "-");
    }
    function v(e) {
        var n = function() {
            var e = a(localStorage.getItem(t), []);
            return Array.isArray(e) ? e : [];
        }().filter(function(t) {
            return t.itemKey !== e.itemKey;
        });
        n.unshift(e), function(e) {
            localStorage.setItem(t, JSON.stringify(e.slice(0, 100)));
        }(n);
    }
    function p(e, t, n) {
        e && (e.innerHTML = "", (t || []).slice(0, 6).forEach(function(t, o) {
            var r = n + "-" + o + "-" + Math.random().toString(36).slice(2, 7), a = document.createElement("label");
            a.className = "leg-workflow-check", a.setAttribute("for", r), a.innerHTML = '<input id="' + r + '" type="checkbox" data-workflow-' + n + ' value=""><span></span>',
            a.querySelector("input").value = t, a.querySelector("span").textContent = t, e.appendChild(a);
        }));
    }
    function h(e, t) {
        var n = (e.evidence || []).filter(function(e) {
            return -1 === t.evidence.indexOf(e);
        }), o = t.risks.length ? "Escalate before filing, signing, publishing, or relying on the output." : "No listed red flags selected.", r = e.competitor && e.competitor.label ? e.competitor.label : "reviewed competitor tools";
        return [ i(e.workflowTitle || e.title || "Legal workflow") + " handoff note", "Tool: " + i(e.slug || window.location.pathname), "Coverage: " + i(e.coverage || "Check page coverage label"), "Matter: " + (t.matter || "Not named"), "Country or regime: " + (t.country || "Not specified"), "Target date: " + (t.date || "Not set"), "Status: " + t.status, "", "Competitor lens:", "- Benchmarked against " + r + " on 28 April 2026.", "", "Decision this supports:", "- " + i(e.decision || "Review the app output and supporting evidence before acting."), "", "Evidence checked:", t.evidence.length ? t.evidence.map(function(e) {
            return "- " + e;
        }).join("\n") : "- None marked yet", "", "Evidence still missing:", n.length ? n.map(function(e) {
            return "- " + e;
        }).join("\n") : "- No listed evidence gaps", "", "Risk review:", o, t.risks.length ? t.risks.map(function(e) {
            return "- " + e;
        }).join("\n") : "- No listed red flags selected", "", "Notes:", t.note || "- No extra notes added", "", "Next action:", n.length || t.risks.length ? "Pause and collect evidence or escalate before relying on the result." : "Save this note with the app output and verify the latest official source before final action." ].join("\n");
    }
    function k(e, t, n) {
        var r = o("[data-workflow-gate-status]", e);
        r && (r.textContent = t || "", r.style.color = "error" === n ? "#b91c1c" : "success" === n ? "#166534" : "#1d4ed8");
    }
    function y(e, t) {
        var n = function(e) {
            return {
                matter: u(e, "matter"),
                country: u(e, "country"),
                date: u(e, "date"),
                status: u(e, "status") || "Checking evidence",
                note: u(e, "note"),
                email: u(e, "email"),
                evidence: d(e, "evidence"),
                risks: d(e, "risk")
            };
        }(e), r = o("[data-workflow-output]", e);
        var reference = "";
        if (t.slug === "leave-days") {
            var country = document.querySelector("#country option:checked");
            var grid = document.getElementById("leaveGrid");
            var source = document.getElementById("notes");
            if (country && grid && source) {
                var label = country.textContent.trim();
                if (!n.country) n.country = label;
                reference = "\n\nSelected leave reference: " + label + "\n" +
                    Array.from(grid.querySelectorAll(".leave-card"), function (card) {
                        return card.querySelector(".l-label").textContent + ": " + card.querySelector(".l-value").textContent + ". " + card.querySelector(".l-note").textContent;
                    }).join("\n") + "\n" + source.innerText;
            }
        }
        return r && (r.value = h(t, n) + reference), function(e, t, n) {
            var r = o("[data-workflow-summary]", e);
            if (r) {
                var a = Math.max((t.evidence || []).length - n.evidence.length, 0), i = n.risks.length, c = i ? "Escalate" : a ? "Needs evidence" : "Ready to verify";
                r.innerHTML = "<strong>" + c + "</strong><span>" + n.evidence.length + " evidence item(s) checked, " + a + " still open, " + i + " risk flag(s) selected.</span>";
            }
        }(e, t, n), n;
    }
    function S(e, t, n) {
        var o, r = y(e, t);
        try {
            o = function(e, t, n) {
                var o = function(e, t, n) {
                    var o = h(t, n), r = n.matter || t.title || t.workflowTitle || "Legal workflow", a = n.country || t.coverage || "Legal", i = window.location.pathname + window.location.search;
                    return {
                        itemKey: m(t),
                        itemType: "legal-workflow",
                        toolSlug: t.slug || "",
                        title: r,
                        summary: a + " - " + n.status,
                        href: i,
                        updatedAt: (new Date).toISOString(),
                        payload: {
                            state: n,
                            output: o,
                            config: {
                                slug: t.slug,
                                title: t.title,
                                workflowTitle: t.workflowTitle,
                                coverage: t.coverage,
                                related: t.related || []
                            }
                        },
                        meta: {
                            category: "legal",
                            country: n.country || "",
                            status: n.status,
                            risks: n.risks.length,
                            evidenceChecked: n.evidence.length,
                            pdfUnlocked: C(t)
                        }
                    };
                }(0, t, n);
                return localStorage.setItem(g(t), JSON.stringify(n)), v(o), window.dispatchEvent(new CustomEvent("afro-workspace-change", {
                    detail: {
                        type: "legal-workflow",
                        item: o
                    }
                })), o;
            }(0, t, r);
        } catch (t) {
            return k(e, "Could not save this workflow in your browser.", "error"), Promise.resolve(!1);
        }
        var a = n ? n.textContent : "";
        return n && (n.textContent = "Saved locally"), function(e) {
            return window.AfroWorkspace && "function" == typeof window.AfroWorkspace.upsert ? window.AfroWorkspace.isSignedIn && !window.AfroWorkspace.isSignedIn() ? Promise.resolve(!1) : window.AfroWorkspace.upsert({
                itemType: e.itemType,
                itemKey: e.itemKey,
                toolSlug: e.toolSlug,
                title: e.title,
                summary: e.summary,
                href: e.href,
                payload: e.payload,
                meta: e.meta
            }).then(function() {
                return !0;
            }).catch(function() {
                return !1;
            }) : Promise.resolve(!1);
        }(o).then(function(t) {
            return n && (n.textContent = t ? "Saved to dashboard" : "Saved for dashboard", setTimeout(function() {
                n.textContent = a;
            }, 1800)), k(e, t ? "Saved to your account workspace and dashboard." : "Saved on this device. The dashboard can show it locally.", "success"),
            !0;
        });
    }
    function C(e) {
        var t = a(localStorage.getItem(w(e)), null);
        return !!(t && t.email && t.unlockedAt);
    }
    function b(e, t) {
        localStorage.setItem(w(e), JSON.stringify({
            email: t,
            unlockedAt: (new Date).toISOString()
        })), localStorage.setItem(n, t);
    }
    function E(e, t, r) {
        var field = o('[data-workflow-email]', e);
        var optin = o('[data-workflow-optin]', e);
        var email = i(field && field.value);
        if (!optin || optin.checked !== true) {
            k(e, 'Select the updates checkbox only if you want to subscribe. Printing does not require email.', 'error');
            return Promise.resolve(false);
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            k(e, 'Enter a valid email to subscribe to updates.', 'error');
            if (field) field.focus();
            return Promise.resolve(false);
        }
        if (r && r.disabled) return Promise.resolve(false);
        if (r) { r.disabled = true; r.textContent = 'Subscribing...'; }
        return Promise.resolve().then(function () {
            return fetch('/api/capture-lead', {
                method: 'POST', headers: {'Content-Type':'application/json'},
                body: JSON.stringify({email:email, source:'legal-workflow-updates', toolSlug:t.slug || '', optInDigest:true})
            });
        }).then(function (response) {
            if (!response.ok) throw new Error('Subscription not confirmed');
            return response.json();
        }).then(function (result) {
            if (!result || result.ok !== true || result.stored !== true) throw new Error('Subscription not stored');
            k(e, 'Updates subscription received. Print or save PDF remains available without email.', 'success');
            return true;
        }).catch(function () {
            k(e, 'Subscription could not be confirmed. Try again later; printing is still available.', 'error');
            return false;
        }).finally(function () {
            if (r) { r.disabled = false; r.textContent = 'Subscribe to updates'; }
        });
    }
    function prepareLocalPrint(root) {
        var output = o('[data-workflow-output]', root);
        if (!output) return;
        var mirror = o('[data-workflow-print-mirror]', root);
        if (!mirror) {
            mirror = document.createElement('pre');
            mirror.className = 'leg-workflow-print-mirror';
            mirror.setAttribute('data-workflow-print-mirror', '');
            mirror.setAttribute('aria-label', 'Legal workflow handoff note');
            mirror.setAttribute('data-clarity-mask', 'True');
            output.insertAdjacentElement('afterend', mirror);
        }
        // Form controls are printed as a viewport; normal text can paginate.
        mirror.textContent = output.value;
        root.setAttribute('data-workflow-print-ready', '');
    }
    function clearLocalPrint(root) {
        var mirror = o('[data-workflow-print-mirror]', root);
        if (mirror) {
            mirror.remove();
            root.removeAttribute('data-workflow-print-ready');
        }
    }
    function T(e) {
        var t = a((o(".leg-workflow-data", e) || {}).textContent, {});
        var optin = o('[data-workflow-optin]', e);
        if (optin) { optin.checked = false; optin.removeAttribute('checked'); }
        var subscribe = o('[data-workflow-pdf-gate]', e);
        if (subscribe) subscribe.textContent = 'Subscribe to updates';
        p(o("[data-workflow-evidence-list]", e), t.evidence || [], "evidence"), p(o("[data-workflow-risk-list]", e), t.redFlags || [], "risk"),
        function(e) {
            var t = localStorage.getItem(n);
            t && !u(e, "email") && s(e, "email", t);
        }(e);
        var i = localStorage.getItem(g(t));
        if (i) {
            var c = a(i, {});
            s(e, "matter", c.matter), s(e, "country", c.country), s(e, "date", c.date), s(e, "status", c.status || "Checking evidence"),
            s(e, "note", c.note), s(e, "email", c.email || localStorage.getItem(n) || ""), f(e, "evidence", c.evidence),
            f(e, "risk", c.risks);
        }
        r(e, "input, select, textarea").forEach(function(n) {
            n.addEventListener("input", function() {
                y(e, t);
            }), n.addEventListener("change", function() {
                y(e, t);
            });
        });
        if (t.slug === "leave-days") document.addEventListener("leave-reference-changed", function () { y(e, t); });
        var l = o("[data-workflow-build]", e), d = o("[data-workflow-save]", e), w = o("[data-workflow-load]", e), m = o("[data-workflow-copy]", e), v = o("[data-workflow-print]", e), h = o("[data-workflow-gate]", e);
        l && l.addEventListener("click", function() {
            y(e, t);
        }), d && d.addEventListener("click", function() {
            S(e, t, d);
        }), w && w.addEventListener("click", function() {
            !function(e, t) {
                try {
                    var o = localStorage.getItem(g(t));
                    if (!o) return void k(e, "No saved workflow found for this app on this device.", "error");
                    var r = a(o, {});
                    s(e, "matter", r.matter), s(e, "country", r.country), s(e, "date", r.date), s(e, "status", r.status || "Checking evidence"),
                    s(e, "note", r.note), s(e, "email", r.email || localStorage.getItem(n) || ""), f(e, "evidence", r.evidence),
                    f(e, "risk", r.risks), y(e, t), k(e, "Saved workflow loaded.", "success");
                } catch (t) {
                    k(e, "Saved workflow could not be loaded.", "error");
                }
            }(e, t);
        }), m && m.addEventListener("click", function() {
            !function(e) {
                var t = o("[data-workflow-output]", e), n = o("[data-workflow-copy]", e);
                if (t && n) {
                    var r = n.textContent, a = function() {
                        n.textContent = "Copied", setTimeout(function() {
                            n.textContent = r;
                        }, 1600);
                    }, i = function() {
                        t.focus(), t.select();
                        try {
                            document.execCommand("copy"), a();
                        } catch (e) {
                            n.textContent = "Select text manually";
                        }
                    };
                    navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t.value).then(a).catch(i) : i();
                }
            }(e);
        }), v && v.addEventListener("click", function() {
            y(e, t);
            prepareLocalPrint(e);
            var printStatus = o('[data-workflow-gate-status]', e);
            if (printStatus && printStatus.textContent.indexOf('Could not open local printing.') === 0) {
                k(e, 'Printing stays local. Close the print window to return to your handoff note.', 'info');
            }
            try { window.print(); }
            catch (error) {
                k(e, 'Could not open local printing. Your handoff note remains available to copy or try printing again.', 'error');
            }
            finally { clearLocalPrint(e); }
        }), h && h.addEventListener("submit", function(n) {
            n.preventDefault(), E(e, t, o("[data-workflow-pdf-gate]", e));
        }), y(e, t);
        if (typeof window.addEventListener === 'function') {
            window.addEventListener('beforeprint', function () {
                y(e, t);
                prepareLocalPrint(e);
            });
            window.addEventListener('afterprint', function () { clearLocalPrint(e); });
        }
    }
    e = function() {
        r(document, ".leg-workflow-copilot").forEach(T);
    }, "loading" === document.readyState ? document.addEventListener("DOMContentLoaded", e) : e();
}();
