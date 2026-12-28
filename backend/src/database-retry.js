"use strict";

const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1017", "ECONNRESET", "ETIMEDOUT", "EPIPE"]);
const TRANSIENT_MESSAGE = /connection reset|connection reset by peer|code 10054|server closed the connection|error in postgres(?:ql)? connection|econnreset|etimedout|epipe|can't reach database server/i;

function isTransientDatabaseError(error) {
  for (let current = error, depth = 0; current && depth < 4; current = current.cause, depth += 1) {
    if (TRANSIENT_CODES.has(String(current.code || "").toUpperCase())) return true;
    if (TRANSIENT_MESSAGE.test(String(current.message || ""))) return true;
  }
  return false;
}

async function retryTransientDatabaseRead(operation, {
  attempts = 3,
  baseDelayMs = 200,
  sleep = (delay) => new Promise((resolve) => setTimeout(resolve, delay))
} = {}) {
  if (typeof operation !== "function") throw new TypeError("A database read operation is required.");
  const maxAttempts = Math.max(1, Math.min(3, Number.isInteger(attempts) ? attempts : 3));

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (attempt >= maxAttempts || !isTransientDatabaseError(error)) throw error;
      await sleep(Math.max(0, baseDelayMs) * attempt);
    }
  }
}

module.exports = { isTransientDatabaseError, retryTransientDatabaseRead };
