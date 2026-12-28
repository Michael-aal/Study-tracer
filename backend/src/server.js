"use strict";

async function startServer() {
  console.log("[startup] Academic Tracker API booting.", {
    node: process.version,
    environment: process.env.NODE_ENV || "development"
  });

  try {
    console.log("[startup] Loading environment configuration...");
    const { validateEnvironment } = require("./config");
    validateEnvironment();
    console.log("[startup] Required environment variables are present.");

    console.log("[startup] Loading Express application and route modules...");
    const { app, closeDatabase, verifyDatabaseConnection } = require("./app");
    console.log("[startup] Express application loaded.");

    console.log("[startup] Checking PostgreSQL connectivity...");
    await verifyDatabaseConnection();
    console.log("[startup] PostgreSQL connection verified.");

    const port = Number(process.env.PORT) || 4000;
    const server = app.listen(port, "0.0.0.0", () => {
      console.log(`Academic Tracker API listening on port ${port}`);
    });

    server.on("error", (error) => {
      console.error("[startup] HTTP listener failed:", {
        code: error.code || "UNKNOWN",
        message: error.message
      });
      process.exitCode = 1;
    });

    let shuttingDown = false;
    async function shutdown(signal) {
      if (shuttingDown) return;
      shuttingDown = true;
      console.log(`${signal} received; shutting down gracefully.`);
      server.close(async () => {
        try {
          await closeDatabase();
          console.log("[shutdown] Prisma disconnected cleanly.");
          process.exit(0);
        } catch (error) {
          console.error("[shutdown] Prisma disconnect failed:", {
            name: error?.name || "Error",
            code: error?.code || "UNKNOWN"
          });
          process.exit(1);
        }
      });
      setTimeout(() => process.exit(1), 10000).unref();
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("[startup] API failed before the HTTP listener started:", {
      name: error?.name || "Error",
      code: error?.code || null,
      message: error?.message || "Unknown startup error"
    });
    process.exitCode = 1;
  }
}

startServer();
