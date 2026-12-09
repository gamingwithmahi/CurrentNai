"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("storefront prioritizes the hero image and lazy-loads supporting images", () => {
  const html = fs.readFileSync(path.join(__dirname, "..", "public", "index.html"), "utf8");
  const images = [...html.matchAll(/<img\b[^>]*>/gi)].map(match => match[0]);
  assert.ok(images.length >= 2, "expected hero and supporting storefront images");
  assert.match(images[0], /loading="eager"/i);
  assert.match(images[0], /fetchpriority="high"/i);
  assert.match(images[0], /decoding="async"/i);
  for (const image of images.slice(1)) {
    assert.match(image, /loading="lazy"/i);
    assert.match(image, /decoding="async"/i);
  }
});
