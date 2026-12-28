"use strict";

const path = require("node:path");
const { spawnSync } = require("node:child_process");
const dotenv = require("dotenv");
const { directDatabaseUrl } = require("./database-url");

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const args = process.argv.slice(2);
if (args[0] === "migrate" && args[1] === "deploy") {
  const directUrl = directDatabaseUrl({
    databaseUrl: process.env.DATABASE_URL,
    directUrl: process.env.DIRECT_URL
  });
  if (!directUrl) {
    console.error("Prisma migrations need DATABASE_URL or DIRECT_URL configured.");
    process.exit(1);
  }
  // Prisma CLI uses DATABASE_URL from the datasource block for migrations.
  // Keep the application process on its pooled runtime URL.
  process.env.DATABASE_URL = directUrl;
}

const prismaCli = path.resolve(__dirname, "../node_modules/prisma/build/index.js");
const result = spawnSync(process.execPath, [prismaCli, ...args], {
  stdio: "inherit",
  env: process.env
});

if (result.error) {
  console.error("Could not start the Prisma CLI.", { code: result.error.code || "UNKNOWN" });
  process.exit(1);
}
process.exit(result.status ?? 1);
