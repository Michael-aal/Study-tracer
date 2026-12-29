"use strict";

const crypto = require("node:crypto");

function readAdminCredentials(env = process.env) {
  const email = typeof env.ADMIN_EMAIL === "string" ? env.ADMIN_EMAIL.trim().toLowerCase() : "";
  const password = typeof env.ADMIN_PASSWORD === "string" ? env.ADMIN_PASSWORD : "";
  const validEmail = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
  return validEmail && password.length > 0 ? { email, password } : null;
}

function safeEqual(left, right) {
  if (typeof left !== "string" || typeof right !== "string") return false;
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function matchesAdminCredentials(input, env = process.env) {
  const configured = readAdminCredentials(env);
  if (!configured) return false;
  const email = typeof input?.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input?.password === "string" ? input.password : "";
  return safeEqual(email, configured.email) && safeEqual(password, configured.password);
}

module.exports = { readAdminCredentials, safeEqual, matchesAdminCredentials };
