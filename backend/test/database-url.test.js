const test = require("node:test");
const assert = require("node:assert/strict");
const { directDatabaseUrl, isNeonPooledUrl, runtimeDatabaseUrl } = require("../src/database-url");

const pooledUrl = "postgresql://test-user:test-pass@ep-test-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require";

test("detects Neon pooled endpoints without exposing connection credentials", () => {
  assert.equal(isNeonPooledUrl(pooledUrl), true);
  assert.equal(isNeonPooledUrl("postgresql://test-user:test-pass@ep-test.us-east-2.aws.neon.tech/neondb"), false);
  assert.equal(isNeonPooledUrl("postgresql://test-user:test-pass@db.example.test/neondb"), false);
});

test("expires idle Prisma pool connections before Neon's default idle suspension", () => {
  const url = new URL(runtimeDatabaseUrl(pooledUrl));
  assert.equal(url.hostname, "ep-test-pooler.us-east-2.aws.neon.tech");
  assert.equal(url.searchParams.get("max_idle_connection_lifetime"), "240");
  assert.equal(url.searchParams.get("connect_timeout"), "30");
  assert.equal(url.username, "test-user");
  assert.equal(url.password, "test-pass");
});

test("preserves a shorter configured idle lifetime and non-Neon URLs", () => {
  const configured = new URL(runtimeDatabaseUrl(pooledUrl + "&max_idle_connection_lifetime=90&connect_timeout=12"));
  assert.equal(configured.searchParams.get("max_idle_connection_lifetime"), "90");
  assert.equal(configured.searchParams.get("connect_timeout"), "12");
  const otherProvider = "postgresql://test-user:test-pass@db.example.test/neondb";
  assert.equal(runtimeDatabaseUrl(otherProvider), otherProvider);
});

test("uses DIRECT_URL for migrations or derives the direct Neon hostname", () => {
  const explicit = "postgresql://migration-user:migration-pass@direct.example.test/neondb";
  assert.equal(directDatabaseUrl({ databaseUrl: pooledUrl, directUrl: explicit }), explicit);
  const derived = new URL(directDatabaseUrl({ databaseUrl: pooledUrl }));
  assert.equal(derived.hostname, "ep-test.us-east-2.aws.neon.tech");
  assert.equal(derived.username, "test-user");
  assert.equal(derived.password, "test-pass");
});
