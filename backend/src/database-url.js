"use strict";

const NEON_HOST_SUFFIX = ".neon.tech";
const MAX_NEON_IDLE_CONNECTION_SECONDS = 240;

function parseUrl(value) {
  try { return new URL(value); } catch { return null; }
}

function isNeonPooledUrl(value) {
  const url = parseUrl(value);
  return Boolean(url && url.hostname.endsWith(NEON_HOST_SUFFIX) && /-pooler\./i.test(url.hostname));
}

function runtimeDatabaseUrl(databaseUrl) {
  const url = parseUrl(databaseUrl);
  if (!url || !isNeonPooledUrl(databaseUrl)) return databaseUrl;

  const configuredIdleLifetime = Number(url.searchParams.get("max_idle_connection_lifetime"));
  if (!Number.isFinite(configuredIdleLifetime) || configuredIdleLifetime <= 0 || configuredIdleLifetime > MAX_NEON_IDLE_CONNECTION_SECONDS) {
    url.searchParams.set("max_idle_connection_lifetime", String(MAX_NEON_IDLE_CONNECTION_SECONDS));
  }
  if (!url.searchParams.has("connect_timeout")) url.searchParams.set("connect_timeout", "30");
  return url.toString();
}

function directDatabaseUrl({ databaseUrl, directUrl } = {}) {
  if (typeof directUrl === "string" && directUrl.trim()) return directUrl.trim();
  const url = parseUrl(databaseUrl);
  if (!url) return databaseUrl;
  if (url.hostname.endsWith(NEON_HOST_SUFFIX)) {
    url.hostname = url.hostname.replace(/-pooler(?=\.)/i, "");
  }
  return url.toString();
}

module.exports = { directDatabaseUrl, isNeonPooledUrl, runtimeDatabaseUrl };
