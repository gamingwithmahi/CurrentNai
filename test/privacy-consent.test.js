"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const appSource = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");
const start = appSource.indexOf("/* Privacy-first consent controls.");
const end = appSource.indexOf("/* Accessible product detail controls:", start);
assert.notEqual(start, -1, "privacy consent controller must exist");
assert.notEqual(end, -1, "privacy consent controller must have a clear boundary");
const controller = appSource.slice(start, end);

function createHarness(initialValue = null) {
  const elements = new Map();
  for (const id of ["privacyConsent", "privacySettingsOpen", "privacyAnalytics", "privacyMarketing", "privacyReject", "privacyAccept", "privacySave"]) {
    elements.set(id, {
      id, hidden: id === "privacyConsent", checked: false, attributes: {}, handlers: {},
      addEventListener(type, handler) { this.handlers[type] = handler; },
      setAttribute(name, value) { this.attributes[name] = value; },
      focus() { this.focused = true; }
    });
  }
  let stored = initialValue;
  const localStorage = {
    getItem(key) { assert.equal(key, "cn-privacy-consent-v1"); return stored; },
    setItem(key, value) { assert.equal(key, "cn-privacy-consent-v1"); stored = value; }
  };
  const document = { getElementById(id) { return elements.get(id) || null; } };
  vm.runInNewContext(controller, { document, localStorage, Date, JSON });
  return { elements, localStorage, get stored() { return stored; } };
}

test("first visit opens privacy choices with optional categories disabled", () => {
  const h = createHarness();
  assert.equal(h.elements.get("privacyConsent").hidden, false);
  assert.equal(h.elements.get("privacyAnalytics").checked, false);
  assert.equal(h.elements.get("privacyMarketing").checked, false);
  assert.equal(h.elements.get("privacyReject").focused, true);
});

test("reject optional stores essential-only consent", () => {
  const h = createHarness();
  h.elements.get("privacyReject").handlers.click();
  const saved = JSON.parse(h.stored);
  assert.deepEqual(JSON.parse(JSON.stringify(saved)), {
    version: 1, essential: true, analytics: false, marketing: false, updatedAt: saved.updatedAt
  });
  assert.ok(Number.isFinite(Date.parse(saved.updatedAt)));
  assert.equal(h.elements.get("privacyConsent").hidden, true);
});

test("saved choices are restored and can be changed independently", () => {
  const h = createHarness(JSON.stringify({ version: 1, analytics: true, marketing: false }));
  assert.equal(h.elements.get("privacyConsent").hidden, true);
  h.elements.get("privacySettingsOpen").handlers.click();
  assert.equal(h.elements.get("privacyAnalytics").checked, true);
  assert.equal(h.elements.get("privacyMarketing").checked, false);
  h.elements.get("privacyAnalytics").checked = false;
  h.elements.get("privacyMarketing").checked = true;
  h.elements.get("privacySave").handlers.click();
  const saved = JSON.parse(h.stored);
  assert.equal(saved.analytics, false);
  assert.equal(saved.marketing, true);
  assert.equal(saved.essential, true);
});

test("accept all explicitly enables both optional categories", () => {
  const h = createHarness();
  h.elements.get("privacyAccept").handlers.click();
  const saved = JSON.parse(h.stored);
  assert.equal(saved.analytics, true);
  assert.equal(saved.marketing, true);
  assert.equal(saved.essential, true);
});

test("invalid or old consent records require a fresh choice", () => {
  const h = createHarness(JSON.stringify({ version: 99, analytics: true, marketing: true }));
  assert.equal(h.elements.get("privacyConsent").hidden, false);
  assert.equal(h.elements.get("privacyAnalytics").checked, false);
  assert.equal(h.elements.get("privacyMarketing").checked, false);
});
