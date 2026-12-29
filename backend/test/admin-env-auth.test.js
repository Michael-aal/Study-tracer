"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { readAdminCredentials, safeEqual, matchesAdminCredentials } = require("../src/admin-env-auth");

test("requires both valid Render administrator environment values", () => {
  assert.equal(readAdminCredentials({ ADMIN_EMAIL: "owner@example.com" }), null);
  assert.equal(readAdminCredentials({ ADMIN_PASSWORD: "secret" }), null);
  assert.equal(readAdminCredentials({ ADMIN_EMAIL: "not-an-email", ADMIN_PASSWORD: "secret" }), null);
  assert.deepEqual(
    readAdminCredentials({ ADMIN_EMAIL: " Owner@Example.com ", ADMIN_PASSWORD: " secret " }),
    { email: "owner@example.com", password: " secret " }
  );
});

test("matches only the configured email and exact password", () => {
  const env = { ADMIN_EMAIL: "Owner@Example.com", ADMIN_PASSWORD: "Correct horse battery staple!" };
  assert.equal(matchesAdminCredentials({ email: " owner@example.com ", password: "Correct horse battery staple!" }, env), true);
  assert.equal(matchesAdminCredentials({ email: "other@example.com", password: "Correct horse battery staple!" }, env), false);
  assert.equal(matchesAdminCredentials({ email: "owner@example.com", password: "correct horse battery staple!" }, env), false);
  assert.equal(matchesAdminCredentials({ email: "owner@example.com", password: "Correct horse battery staple! " }, env), false);
});

test("safeEqual rejects different values and handles unequal byte lengths", () => {
  assert.equal(safeEqual("same", "same"), true);
  assert.equal(safeEqual("same", "Same"), false);
  assert.equal(safeEqual("short", "longer"), false);
  assert.equal(safeEqual(null, "value"), false);
});
