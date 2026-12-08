"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeBdPhone } = require("../server");

test("normalizes valid Bangladesh mobile numbers", () => {
  assert.equal(normalizeBdPhone("01712345678"), "01712345678");
  assert.equal(normalizeBdPhone("+8801712345678"), "01712345678");
  assert.equal(normalizeBdPhone("880 1712-345678"), "01712345678");
});

test("rejects invalid Bangladesh mobile numbers", () => {
  assert.equal(normalizeBdPhone("0212345678"), null);
  assert.equal(normalizeBdPhone("0171234567"), null);
  assert.equal(normalizeBdPhone("not-a-number"), null);
  assert.equal(normalizeBdPhone(""), null);
});
