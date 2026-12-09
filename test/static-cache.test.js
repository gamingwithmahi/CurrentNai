"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

process.env.NODE_ENV = "production";
const { app } = require("../server");

let server;
let baseUrl;

test.before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = "http://127.0.0.1:" + server.address().port;
});

test.after(async () => {
  if (server) await new Promise(resolve => server.close(resolve));
});

test("storefront HTML is revalidated instead of cached as a long-lived asset", async () => {
  const response = await fetch(baseUrl + "/");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") || "", /no-cache/);
});

test("admin HTML is explicitly revalidated", async () => {
  const response = await fetch(baseUrl + "/admin");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("cache-control") || "", /no-cache/);
  assert.equal(response.headers.get("pragma"), "no-cache");
});

test("static CSS and JavaScript use bounded production caching and validators", async () => {
  for (const asset of ["/styles.css", "/app.js"]) {
    const response = await fetch(baseUrl + asset);
    assert.equal(response.status, 200, asset);
    assert.match(response.headers.get("cache-control") || "", /max-age=3600/, asset);
    const etag = response.headers.get("etag");
    assert.ok(etag || response.headers.get("last-modified"), asset + " should expose a cache validator");
    if (etag) {
      const conditional = await fetch(baseUrl + asset, { headers: { "If-None-Match": etag } });
      assert.equal(conditional.status, 304, asset);
    }
  }
});
