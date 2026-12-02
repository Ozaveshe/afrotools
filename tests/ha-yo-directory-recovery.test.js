"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const manifestBox = {};
vm.runInNewContext(read("assets/js/data/yoruba-route-manifest.js"), manifestBox);
const routes = JSON.parse(JSON.stringify(manifestBox.AfroToolsYorubaRouteManifest.routes));

// Exercise the complete shipped renderer and its registered event handlers.
// The small DOM fixture supplies elements, never destination selection logic.
function render(records = routes) {
  class Element {
    constructor() { this.children = []; this.listeners = {}; this.value = ""; this.dataset = {}; }
    appendChild(child) { this.children.push(child); }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    addEventListener(type, handler) { this.listeners[type] = handler; }
    querySelector() { return { textContent: this.name }; }
  }
  const selectors = ["search", "category", "mode", "summary", "grid", "more"];
  const elements = Object.fromEntries(selectors.map(key => [key, new Element()]));
  elements.category.value = elements.mode.value = "all";
  const html = read("yo/awon-ise/index.html");
  const names = [...html.matchAll(/data-route="([^"]+)"[^>]*>[\s\S]*?<strong[^>]*>([^<]+)<\/strong>/g)]
    .map(match => Object.assign(new Element(), { dataset: { route: match[1] }, name: match[2] }));
  const catalog = {
    querySelector: selector => {
      const match = selector.match(/^\[data-yo-catalog-(.+)\]$/);
      return match ? elements[match[1]] : null;
    },
    querySelectorAll: () => names
  };
  const box = {
    AfroToolsYorubaRouteManifest: { routes: records }, AFRO_TOOLS: [],
    document: { readyState: "complete", querySelector: () => catalog, createElement: () => new Element() }
  };
  vm.runInNewContext(read("assets/js/yoruba-tool-catalog.js"), box, { timeout: 1000 });
  return elements;
}

test("current manifest exposes only declared usable destinations, not unavailable links", () => {
  const ui = render();
  const expected = routes.filter(row => ["native", "localized-shell"].includes(row.state) ||
    (row.state === "english-fallback" && row.fallbackRoute));
  assert.equal(ui.grid.children.length, expected.length);
  assert.deepEqual(ui.grid.children.map(card => card.href), expected.map(row =>
    row.state === "english-fallback" ? row.fallbackRoute : row.route));
  assert(ui.grid.children.every(card => card.href && card.href.startsWith("/")));
  for (const row of routes.filter(row => row.state === "unavailable")) {
    assert(!ui.grid.children.some(card => card.href === row.route), row.route);
  }
});

test("unsupported states and an undeclared English fallback never become invented links", () => {
  const ui = render([
    { route: "/yo/real/", state: "native" },
    { route: "/yo/missing/", state: "english-fallback" },
    { route: "/yo/unavailable/", state: "unavailable", fallbackRoute: "/tools/example/" },
    { route: "/yo/alias/", state: "redirect-alias" },
    { route: "/yo/fallback/", state: "english-fallback", fallbackRoute: "/tools/word-counter/" }
  ]);
  assert.deepEqual(ui.grid.children.map(card => card.href), ["/yo/real/", "/tools/word-counter/"]);
});

test("search, locale mode and pagination retain the same admitted set", () => {
  const ui = render();
  const initial = ui.grid.children.map(card => card.href);
  assert.equal(ui.more.hidden, initial.length <= 96);
  ui.search.value = "ZZUNMATCHEDSYNTHETIC";
  ui.search.listeners.input();
  assert.equal(ui.grid.children.filter(card => card.href).length, 0);
  ui.search.value = "";
  ui.search.listeners.input();
  assert.deepEqual(ui.grid.children.map(card => card.href), initial);
  ui.more.listeners.click();
  assert.deepEqual(ui.grid.children.map(card => card.href), initial);
  ui.mode.value = "fallback";
  ui.mode.listeners.change();
  assert.deepEqual(ui.grid.children.map(card => card.href), routes.filter(row =>
    row.state === "english-fallback" && row.fallbackRoute).map(row => row.fallbackRoute));
});
