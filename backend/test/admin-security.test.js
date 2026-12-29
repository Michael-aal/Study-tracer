"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { prisma } = require("../src/prisma");
const { requireAdmin, adminCredentialVersion } = require("../src/middleware/admin");
const { sanitizeAuditMetadata } = require("../src/audit");

function makeResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}

function configureAdminEnv() {
  const previous = { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD, jwtSecret: process.env.JWT_SECRET };
  process.env.ADMIN_EMAIL = "owner@example.com";
  process.env.ADMIN_PASSWORD = "test-render-password";
  process.env.JWT_SECRET = "test-jwt-secret-for-admin-tests";
  return () => {
    if (previous.email === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = previous.email;
    if (previous.password === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previous.password;
    if (previous.jwtSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous.jwtSecret;
  };
}

function adminRequest(userId = "admin-1") {
  return {
    userId,
    tokenPayload: { av: adminCredentialVersion(process.env.ADMIN_PASSWORD) }
  };
}

test("allows only the configured owner with a current Render-bound admin token", async () => {
  const original = prisma.user.findUnique;
  const restoreEnv = configureAdminEnv();
  try {
    for (const role of ["ADMIN", "DEVELOPER", "DEV"]) {
      prisma.user.findUnique = async () => ({ role, email: "owner@example.com" });
      const res = makeResponse();
      let nextCalled = false;
      await requireAdmin(adminRequest(), res, () => { nextCalled = true; });
      assert.equal(nextCalled, true, role + " should be allowed");
      assert.equal(res.statusCode, 200);
    }
  } finally {
    prisma.user.findUnique = original;
    restoreEnv();
  }
});

test("rejects ordinary users, other admin emails and stale admin tokens", async () => {
  const original = prisma.user.findUnique;
  const restoreEnv = configureAdminEnv();
  try {
    const cases = [
      { user: { role: "USER", email: "owner@example.com" }, token: true },
      { user: { role: "ADMIN", email: "other@example.com" }, token: true },
      { user: { role: "ADMIN", email: "owner@example.com" }, token: false },
      { user: null, token: true }
    ];
    for (const item of cases) {
      prisma.user.findUnique = async () => item.user;
      const res = makeResponse();
      let nextCalled = false;
      const req = adminRequest("user-1");
      if (!item.token) req.tokenPayload.av = "stale-token-version";
      await requireAdmin(req, res, () => { nextCalled = true; });
      assert.equal(nextCalled, false);
      assert.equal(res.statusCode, 403);
      assert.match(res.body.error, /administrator access/i);
    }
  } finally {
    prisma.user.findUnique = original;
    restoreEnv();
  }
});

test("rejects admin access when Render credentials are missing", async () => {
  const oldEmail = process.env.ADMIN_EMAIL;
  const oldPassword = process.env.ADMIN_PASSWORD;
  delete process.env.ADMIN_EMAIL;
  delete process.env.ADMIN_PASSWORD;
  try {
    const res = makeResponse();
    let nextCalled = false;
    await requireAdmin({ userId: "admin-1" }, res, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 503);
  } finally {
    if (oldEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = oldEmail;
    if (oldPassword === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = oldPassword;
  }
});

test("forwards database errors to Express error handling", async () => {
  const original = prisma.user.findUnique;
  const restoreEnv = configureAdminEnv();
  const failure = new Error("database unavailable");
  prisma.user.findUnique = async () => { throw failure; };
  try {
    const res = makeResponse();
    let forwarded;
    await requireAdmin(adminRequest(), res, error => { forwarded = error; });
    assert.equal(forwarded, failure);
  } finally {
    prisma.user.findUnique = original;
    restoreEnv();
  }
});

test("audit metadata removes sensitive fields at every nesting level", () => {
  const safe = sanitizeAuditMetadata({
    action: "USER_UPDATED",
    password: "must-not-be-stored",
    nested: { accessToken: "must-not-be-stored", count: 3 },
    items: [{ api_key: "must-not-be-stored", ok: true }]
  });
  assert.deepEqual(safe, {
    action: "USER_UPDATED",
    nested: { count: 3 },
    items: [{ ok: true }]
  });
});
