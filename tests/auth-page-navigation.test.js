'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const html = fs.readFileSync(path.join(__dirname, '../auth/index.html'), 'utf8');
const owners = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(match => match[1])
  .filter(source => source.includes('function setMode(') && source.includes("getElementById('resetForm').addEventListener('submit'"));
assert.equal(owners.length, 1, 'exercise the whole actual inline auth owner');
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
// Synthetic DOM/history contract; real keyboard and activeElement require the browser gate.
function fixture(options = {}) {
  const nodes = {}, events = {}, calls = [], focus = [], sdkReady = [], unexpectedNetwork = [];
  let current = new URL(options.url || 'https://synthetic.invalid/auth/?mode=signup&next=%2Ftools%2Fjson-formatter%2F');
  let entries = [current.href], index = 0;
  const document = { activeElement: { id: 'body' } };
  function control(id) {
    const tag = html.match(new RegExp('<input\\b[^>]*id="' + id + '"[^>]*>'))?.[0] || '';
    return nodes[id] || (nodes[id] = { id, value: '', hidden: false,
      checked: /\bchecked(?:\s|=|\/?>)/.test(tag), disabled: /\bdisabled(?:\s|=|\/?>)/.test(tag),
      textContent: '', className: '', style: {}, options: [], listeners: {},
      addEventListener(type, callback) { this.listeners[type] = callback; },
      focus() { document.activeElement = this; focus.push(id); },
      getAttribute(name) { return this.attributes?.[name] || null; },
      setAttribute(name, value) { (this.attributes ||= {})[name] = value; },
      removeAttribute(name) { delete this.attributes?.[name]; }
    });
  }
  const modes = ['login', 'signup', 'reset'];
  const panels = modes.map(mode => Object.assign(control(mode + 'Form'), { attributes: { 'data-mode-panel': mode } }));
  const links = modes.map(mode => Object.assign(control(mode + 'Link'), { attributes: { 'data-mode-link': mode } }));
  document.getElementById = control;
  document.querySelectorAll = selector => selector === '[data-mode-panel]' ? panels : selector === '[data-mode-link]' ? links : [];
  document.querySelector = selector => {
    const match = selector.match(/^\[data-mode-panel="(login|signup|reset)"\] input/);
    return match ? control(match[1] === 'signup' ? 'signupName' : match[1] + 'Email') : null;
  };
  const client = { auth: { resetPasswordForEmail(email, config) {
    calls.push({ email, config });
    return options.reset ? options.reset(calls.length) : Promise.resolve({ error: { message: 'Synthetic reset failure' } });
  } } };
  const sdk = { createClient() { return client; } };
  const location = {
    get search() { return current.search; }, get origin() { return current.origin; },
    get href() { return current.href; }, set href(value) { current = new URL(value, current); },
    assign() { throw new Error('Unexpected real navigation'); }
  };
  const window = { location, addEventListener(type, callback) { events[type] = callback; },
    supabase: options.delaySdk ? undefined : sdk, AfroAuth: { onReady(callback) { sdkReady.push(callback); } }
  };
  const history = {
    replaceState(_state, _title, url) { current = new URL(url, current); entries[index] = current.href; },
    pushState(_state, _title, url) { current = new URL(url, current); entries = entries.slice(0, index + 1); entries.push(current.href); index++; }
  };
  const context = vm.createContext({ window, AfroAuth: window.AfroAuth, document, history, URLSearchParams, console: { log() {}, warn() {} },
    setTimeout() {}, fetch() { unexpectedNetwork.push(true); throw new Error('Network forbidden in synthetic auth test'); }
  });
  vm.runInContext(owners[0], context, { timeout: 1000, filename: 'actual-auth-inline.js' });
  control('resetEmail').value = 'synthetic@example.invalid';
  function move(delta) { assert(entries[index + delta], 'history destination exists'); index += delta; current = new URL(entries[index]); events.popstate(); }
  return { nodes, calls, focus, status: control('authStatus'), document, unexpectedNetwork,
    click(mode) { control(mode + 'Link').listeners.click({ preventDefault() {} }); },
    back() { move(-1); }, forward() { move(1); }, mode() { return panels.find(panel => !panel.hidden).attributes['data-mode-panel']; },
    submit() { return control('resetForm').listeners.submit({ preventDefault() {} }); },
    releaseSdk() { window.supabase = sdk; assert.equal(sdkReady.length, 1); sdkReady[0](); },
    async callsReach(count) { for (let turn = 0; turn < 12 && calls.length < count; turn++) await Promise.resolve(); assert.equal(calls.length, count); },
    url() { return current; }
  };
}

test('history Back and Forward clear old reset feedback and focus the visible named field', async () => {
  const f = fixture(); f.click('reset');
  assert.equal(f.document.activeElement.id, 'resetEmail');
  await f.submit();
  assert.equal(f.status.textContent, 'Synthetic reset failure'); assert.match(f.status.className, /error/);
  f.back();
  assert.equal(f.mode(), 'signup'); assert.equal(f.document.activeElement.id, 'signupName');
  assert.equal(f.status.textContent, ''); assert.equal(f.status.className, 'auth-status');
  f.forward();
  assert.equal(f.mode(), 'reset'); assert.equal(f.document.activeElement.id, 'resetEmail'); assert.equal(f.status.textContent, '');
  assert.equal(f.url().searchParams.get('next'), '/tools/json-formatter/'); assert.equal(f.unexpectedNetwork.length, 0);
});
test('mode links clear feedback and preserve canonical next and intent', async () => {
  const f = fixture({ url: 'https://synthetic.invalid/auth/?mode=reset&next=%2Fdashboard%2Fapi%2F&intent=api-key' });
  await f.submit(); f.click('login');
  assert.equal(f.status.textContent, ''); assert.equal(f.document.activeElement.id, 'loginEmail');
  assert.equal(f.nodes.loginLink.attributes['aria-current'], 'page');
  assert.match(f.nodes.signupLink.href, /^\/auth\/\?mode=signup&next=%2Fdashboard%2Fapi%2F&intent=api-key$/);
  assert.equal(f.url().searchParams.get('intent'), 'api-key');
});
test('initial server error and confirmation survive initial rendering', () => {
  const f = fixture({ url: 'https://synthetic.invalid/auth/?mode=login&error=Synthetic%20server%20error' });
  assert.equal(f.status.textContent, 'Synthetic server error'); assert.equal(f.focus.length, 0);
  const confirmation = fixture({ url: 'https://synthetic.invalid/auth/?mode=login&confirm=email' });
  assert.match(confirmation.status.textContent, /Check your email to confirm/);
  confirmation.click('signup'); assert.equal(confirmation.status.textContent, '');
});
for (const outcome of ['error', 'success', 'reject']) {
  test('obsolete reset ' + outcome + ' cannot replace status or focus after Back', async () => {
    const response = deferred(), f = fixture({ reset: () => response.promise });
    f.click('reset'); const submitting = f.submit(); await f.callsReach(1); f.back();
    if (outcome === 'reject') response.reject(new Error('Synthetic late rejection'));
    else response.resolve({ error: outcome === 'error' ? { message: 'Synthetic late failure' } : null });
    await submitting;
    assert.equal(f.mode(), 'signup'); assert.equal(f.status.textContent, ''); assert.equal(f.document.activeElement.id, 'signupName');
    assert.equal(f.calls.length, 1, 'already-issued synthetic request is not claimed cancelled');
  });
}
test('SDK completion after leaving reset does not start a reset request', async () => {
  const f = fixture({ delaySdk: true }); f.click('reset'); const submitting = f.submit(); f.back(); f.releaseSdk(); await submitting;
  assert.equal(f.calls.length, 0); assert.equal(f.status.textContent, ''); assert.equal(f.document.activeElement.id, 'signupName');
});
test('Back then Forward invalidates an old result even when reset returns', async () => {
  const response = deferred(), f = fixture({ reset: () => response.promise });
  f.click('reset'); const submitting = f.submit(); await f.callsReach(1); f.back(); f.forward();
  response.resolve({ error: { message: 'Synthetic obsolete response' } }); await submitting;
  assert.equal(f.mode(), 'reset'); assert.equal(f.status.textContent, ''); assert.equal(f.document.activeElement.id, 'resetEmail');
});
test('only the latest same-form request may announce its result', async () => {
  const old = deferred(), newest = deferred(), f = fixture({ reset: n => n === 1 ? old.promise : newest.promise });
  f.click('reset'); const first = f.submit(); await f.callsReach(1); const second = f.submit(); await f.callsReach(2);
  newest.resolve({ error: { message: 'Synthetic current failure' } }); await second;
  old.resolve({ error: null }); await first;
  assert.equal(f.status.textContent, 'Synthetic current failure'); assert.match(f.status.className, /error/);
});
test('a current reset retains feedback, return URL and optional-consent defaults', async () => {
  const f = fixture({ reset: async () => ({ error: null }) }); f.click('reset'); await f.submit();
  assert.match(f.status.textContent, /Password reset email sent/); assert.match(f.status.className, /success/);
  assert.equal(f.calls[0].config.redirectTo, 'https://synthetic.invalid/auth/?mode=login&next=%2Ftools%2Fjson-formatter%2F');
  assert.equal(f.nodes.signupEmailDigest.checked, false); assert.equal(f.nodes.signupEmailWeekly.checked, false); assert.equal(f.nodes.signupEmailWeekly.disabled, true);
});
