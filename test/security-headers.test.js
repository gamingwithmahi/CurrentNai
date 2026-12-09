"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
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

test("admin session responses are never cached, including unauthenticated responses", async () => {
  const response = await fetch(baseUrl + "/api/admin/session", { headers: { "Cache-Control": "no-cache" } });
  assert.equal(response.status, 401);
  assert.match(response.headers.get("cache-control") || "", /no-store/);
  assert.match(response.headers.get("cache-control") || "", /private/);
  assert.equal(response.headers.get("pragma"), "no-cache");
  assert.equal(response.headers.get("expires"), "0");
});

test("Helmet security headers are present on storefront responses", async () => {
  const response = await fetch(baseUrl + "/");
  assert.equal(response.headers.get("x-content-type-options"), "nosniff");
  assert.ok(response.headers.get("content-security-policy"));
  assert.ok(response.headers.get("referrer-policy"));
  assert.ok(response.headers.get("x-frame-options"));
});
