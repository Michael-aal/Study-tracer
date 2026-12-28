const { PrismaClient } = require("@prisma/client");
const { runtimeDatabaseUrl } = require("./database-url");

const globalForPrisma = globalThis;
const prisma = globalForPrisma.__academicTrackerPrisma || new PrismaClient({
  ...(process.env.DATABASE_URL ? { datasourceUrl: runtimeDatabaseUrl(process.env.DATABASE_URL) } : {}),
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
});

globalForPrisma.__academicTrackerPrisma = prisma;

module.exports = { prisma };
