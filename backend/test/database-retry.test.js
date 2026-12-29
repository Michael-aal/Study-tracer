const test = require("node:test");
const assert = require("node:assert/strict");
const { isTransientDatabaseError, retryTransientDatabaseRead } = require("../src/database-retry");

test("recognizes PostgreSQL connection reset errors as transient", () => {
  assert.equal(isTransientDatabaseError(new Error("Error in PostgreSQL connection: code 10054 connection reset")), true);
  assert.equal(isTransientDatabaseError(new Error("Error in PostgreSQL connection: Error { kind: Closed, cause: None }")), true);
  assert.equal(isTransientDatabaseError({ code: "P1017", message: "Server has closed the connection." }), true);
});

test("retries a safe database read with bounded backoff", async () => {
  let calls = 0;
  const delays = [];
  const result = await retryTransientDatabaseRead(async () => {
    calls += 1;
    if (calls < 3) throw Object.assign(new Error("connection reset"), { code: "ECONNRESET" });
    return "connected";
  }, { sleep: async (delay) => delays.push(delay) });

  assert.equal(result, "connected");
  assert.equal(calls, 3);
  assert.deepEqual(delays, [200, 400]);
});

test("does not retry non-transient errors or exceed three attempts", async () => {
  let nonTransientCalls = 0;
  await assert.rejects(retryTransientDatabaseRead(async () => {
    nonTransientCalls += 1;
    throw Object.assign(new Error("constraint failed"), { code: "P2002" });
  }, { sleep: async () => {} }));
  assert.equal(nonTransientCalls, 1);

  let transientCalls = 0;
  await assert.rejects(retryTransientDatabaseRead(async () => {
    transientCalls += 1;
    throw Object.assign(new Error("connection reset"), { code: "ECONNRESET" });
  }, { attempts: 10, sleep: async () => {} }));
  assert.equal(transientCalls, 3);
});
