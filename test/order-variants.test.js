"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeVariantSelection } = require("../lib/order-variants");

const variants = [
  { name: "Color", options: ["Black", "Silver"] },
  { name: "Storage", options: ["128GB", "256GB"] }
];

test("normalizes all configured product variant selections", () => {
  assert.deepEqual(normalizeVariantSelection([
    { name: "Color", option: "black" },
    { name: "Storage", option: "256gb" }
  ], variants), {
    selections: [{ name: "Color", option: "Black" }, { name: "Storage", option: "256GB" }],
    label: "Color: Black / Storage: 256GB"
  });
});

test("rejects missing, duplicate and unknown variant selections", () => {
  assert.match(normalizeVariantSelection([{ name: "Color", option: "Black" }], variants).error, /every product variant/);
  assert.match(normalizeVariantSelection([
    { name: "Color", option: "Black" }, { name: "Color", option: "Silver" }
  ], variants).error, /one valid option/);
  assert.match(normalizeVariantSelection([
    { name: "Color", option: "Blue" }, { name: "Storage", option: "128GB" }
  ], variants).error, /unavailable/);
});

test("allows products without variants only when selection is empty", () => {
  assert.deepEqual(normalizeVariantSelection([], []), { selections: [], label: "" });
  assert.ok(normalizeVariantSelection([{ name: "Color", option: "Black" }], []).error);
});
