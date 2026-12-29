"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

test("admin login declares and uses its own administrator role allowlist", () => {
  const source = fs.readFileSync(path.resolve(__dirname, "../../admin-login.js"), "utf8");

  assert.match(
    source,
    /const ADMIN_ROLES\s*=\s*new Set\(\["ADMIN",\s*"DEVELOPER",\s*"DEV"\]\)/
  );
  assert.match(source, /ADMIN_ROLES\.has\(role\)/);
  assert.doesNotMatch(source, /!roles\.has\(role\)/);
});
