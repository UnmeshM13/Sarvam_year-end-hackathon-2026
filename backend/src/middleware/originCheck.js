const { getConfig } = require("../config/env");

const STATE_CHANGING_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

function normalizeOrigin(origin) {
  return String(origin || "").trim().replace(/\/+$/, "");
}

function isOriginAllowed(origin, config) {
  if (!origin) return true;
  const cleanOrigin = normalizeOrigin(origin);
  if (!cleanOrigin || cleanOrigin === "null") return false;

  const allowedList = Array.isArray(config.allowedOrigins) && config.allowedOrigins.length > 0
    ? config.allowedOrigins
    : [config.frontendOrigin];

  // Exact match only (never use wildcard or endsWith with credentials)
  if (allowedList.includes(cleanOrigin)) {
    return true;
  }

  // In non-production, also allow localhost/127.0.0.1 on the configured frontend port
  // because browsers require localhost or HTTPS for microphone and camera APIs.
  if (!config.isProd) {
    try {
      const reqUrl = new URL(cleanOrigin);
      const isLocal = reqUrl.hostname === "localhost" || reqUrl.hostname === "127.0.0.1";
      if (!isLocal || reqUrl.protocol !== "http:") {
        return false;
      }
      return allowedList.some((allowed) => {
        try {
          const cfgUrl = new URL(allowed);
          return (reqUrl.port || "80") === (cfgUrl.port || "80");
        } catch {
          return false;
        }
      });
    } catch {
      return false;
    }
  }

  return false;
}

function checkOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  if (!origin) {
    return next();
  }

  if (!isOriginAllowed(origin, getConfig())) {
    return res.status(403).json({
      error: "Origin not allowed",
    });
  }

  return next();
}

module.exports = {
  isOriginAllowed,
  checkOrigin,
};
