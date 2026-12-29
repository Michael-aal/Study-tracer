"use strict";

const crypto = require("node:crypto");
const { prisma } = require("../prisma");
const { readAdminCredentials, safeEqual } = require("../admin-env-auth");

function adminCredentialVersion(password) {
  return crypto.createHmac("sha256", process.env.JWT_SECRET).update(password, "utf8").digest("hex");
}

async function requireAdmin(req, res, next) {
  try {
    const configured = readAdminCredentials();
    if (!configured) {
      return res.status(503).json({
        error: "Administrator access is not configured on the API server.",
        code: "ADMIN_AUTH_NOT_CONFIGURED"
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { role: true, email: true }
    });
    const expectedVersion = adminCredentialVersion(configured.password);
    const tokenVersion = typeof req.tokenPayload?.av === "string" ? req.tokenPayload.av : "";
    const isConfiguredOwner = user &&
      String(user.email || "").trim().toLowerCase() === configured.email;
    const isAdminRole = user &&
      ["ADMIN", "DEVELOPER", "DEV"].includes(String(user.role || "").toUpperCase());

    // Only the Render-configured owner identity and a token issued against the
    // current ADMIN_PASSWORD may use administrative APIs. Rotating the Render
    // password immediately invalidates every previously issued admin token.
    if (!isConfiguredOwner || !isAdminRole || !safeEqual(tokenVersion, expectedVersion)) {
      return res.status(403).json({ error: "Administrator access is required.", code: "ADMIN_SESSION_INVALID" });
    }
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requireAdmin, adminCredentialVersion };
