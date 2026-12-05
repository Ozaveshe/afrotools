"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const claritySource = fs.readFileSync(path.join(ROOT, "assets", "js", "lib", "clarity.js"), "utf8");
const analyticsConsentSource = fs.readFileSync(path.join(ROOT, "assets", "js", "components", "analytics-consent-v2.js"), "utf8");
const bundleSource = fs.readFileSync(path.join(ROOT, "scripts", "bundle.js"), "utf8");
const headersSource = fs.readFileSync(path.join(ROOT, "_headers"), "utf8");

function getCspDirective(name) {
  const cspLine = headersSource
    .split(/\r?\n/)
    .find((line) => line.includes("Content-Security-Policy:"));
  assert.ok(cspLine, "_headers must define a Content-Security-Policy");

  const csp = cspLine.slice(cspLine.indexOf("Content-Security-Policy:") + "Content-Security-Policy:".length);
  const directive = csp
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name} `));
  assert.ok(directive, `CSP must include ${name}`);
  return directive;
}

function assertDirectiveAllows(name, sources) {
  const directive = getCspDirective(name);
  sources.forEach((source) => {
    assert.ok(directive.includes(source), `${name} must allow ${source} for Microsoft Clarity`);
  });
}

function createSandbox(consentValue, pathname = "/", protectedMarker = false) {
  const inserted = [];
  const listeners = {};
  const timers = [];
  const firstScript = {
    parentNode: {
      insertBefore(node) {
        inserted.push(node);
      }
    }
  };
  const document = {
    readyState: "loading",
    documentElement: {
      hasAttribute(name) {
        return protectedMarker && name === "data-afro-analytics-opt-in";
      }
    },
    head: {
      appendChild(node) {
        inserted.push(node);
      }
    },
    createElement(tagName) {
      return { tagName: tagName.toUpperCase(), async: false, src: "" };
    },
    getElementsByTagName(tagName) {
      return tagName === "script" ? [firstScript] : [];
    },
    querySelector() {
      return null;
    }
  };
  const window = {
    AfroTools: {},
    location: { pathname },
    localStorage: {
      getItem(key) {
        return key === "afrotools_cookie_consent" ? consentValue : null;
      }
    },
    addEventListener(type, handler) {
      listeners[type] = handler;
    },
    setTimeout(handler) {
      return handler();
    },
    setInterval(handler) {
      timers.push(handler);
      return timers.length;
    },
    clearInterval() {}
  };

  return {
    sandbox: { window, document, Date, console },
    inserted,
    listeners,
    timers,
    setConsent(value) {
      consentValue = value;
    }
  };
}

function run(consentValue, pathname, protectedMarker) {
  const context = createSandbox(consentValue, pathname, protectedMarker);
  vm.runInNewContext(claritySource, context.sandbox, { filename: "clarity.js" });
  return context;
}

const declined = run("declined");
assert.strictEqual(declined.inserted.length, 0, "Clarity must not load when cookie consent is declined");

const unset = run(null);
assert.strictEqual(unset.inserted.length, 0, "Clarity must not load before cookie consent");
assert.strictEqual(typeof unset.sandbox.window.AfroTools.clarity.load, "function", "Clarity loader API is exposed");

unset.setConsent("accepted");
unset.listeners["afrotools:cookie-consent"]({ detail: { status: "accepted" } });
assert.strictEqual(unset.inserted.length, 1, "Accepted consent event inserts exactly one Clarity script");
assert.strictEqual(unset.inserted[0].src, "https://www.clarity.ms/tag/wz74o0pctq", "Clarity project id matches provided snippet");

const accepted = run("accepted");
assert.strictEqual(accepted.inserted.length, 0, "Accepted consent waits for page load before injecting");
accepted.listeners.load();
assert.strictEqual(accepted.inserted.length, 1, "Existing accepted consent injects Clarity on load");


const protectedRoutes = [
  ["/tools/electricity-tariff/", true],
  ["/fr/agriculture/vaccination-schedule/index.html", true],
  ["/tools/currency-converter", false],
  ["/fr/tools/convertisseur-devises/index.html", false],
  ["/sw/zana/kibadilishaji-sarafu/", false],
  ["/ha/kayan-aiki/canja-kudi/", false],
  ["/fr/crypto/remittance/", false],
  ["/sw/zana/mwongozo-wa-etims-kra/index.html/", false],
  ["/fr/tools/calculateur-dime/", false]
];
for (const [pathname, marked] of protectedRoutes) {
  for (const consent of [null, "declined", "accepted"]) {
    const page = run(consent, pathname, marked);
    assert.strictEqual(page.inserted.length, 0, pathname);
    page.setConsent("accepted");
    page.listeners["afrotools:cookie-consent"]?.({ detail: { status: "accepted" } });
    page.listeners.storage?.({ key: "afrotools_cookie_consent", newValue: "accepted" });
    page.listeners.load?.();
    page.timers.forEach((timer) => timer());
    assert.strictEqual(page.sandbox.window.AfroTools.clarity, undefined, pathname);
    assert.strictEqual(page.sandbox.window.clarity, undefined, pathname);
    assert.deepStrictEqual(Object.keys(page.listeners), [], pathname);
    assert.strictEqual(page.timers.length, 0, pathname);
    assert.strictEqual(page.inserted.length, 0, pathname);
  }
}

const nearbyOrdinaryPage = run("accepted", "/tools/currency-converter-extra/");
nearbyOrdinaryPage.listeners.load();
assert.strictEqual(nearbyOrdinaryPage.inserted.length, 1, "A similarly named ordinary page retains Clarity");

assert.ok(bundleSource.includes("'assets/js/lib/clarity.js'"), "Core bundle includes the Clarity loader");
assert.ok(!bundleSource.includes("'assets/js/components/cookie-consent.js'"), "Core bundle excludes the retired competing consent banner");
assert.ok(bundleSource.includes("'core.0f3c2059.min.js'"), "Previously deployed core bundle remains a compatibility alias");
assert.ok(bundleSource.includes("'core.52693c87.min.js'"), "Current core bundle alias is preserved for existing pages");
assert.ok(
  analyticsConsentSource.includes("new CustomEvent('afrotools:cookie-consent'"),
  "Canonical analytics consent manager dispatches the event that wakes the Clarity loader"
);
assertDirectiveAllows("default-src", ["https://*.clarity.ms", "https://c.bing.com"]);
assertDirectiveAllows("script-src", ["https://www.clarity.ms", "https://*.clarity.ms"]);
assertDirectiveAllows("connect-src", ["https://www.clarity.ms", "https://*.clarity.ms", "https://c.bing.com"]);
assertDirectiveAllows("img-src", ["https://*.clarity.ms", "https://c.bing.com"]);

console.log("clarity-consent.test.js passed");
