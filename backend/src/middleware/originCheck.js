const { getConfig } = require("../config/env");

const STATE_CHANGING_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

function isAllowedOrigin(origin, config) {
  const cleanOrigin = origin.replace(/\/+$/, "");
  if (cleanOrigin === config.frontendOrigin) {
    return true;
  }
  // In non-production, also allow localhost/127.0.0.1 on the frontend port
  // because browsers require localhost or HTTPS for microphone and camera APIs.
  if (!config.isProd) {
    try {
      const reqUrl = new URL(cleanOrigin);
      const cfgUrl = new URL(config.frontendOrigin);
      const isLocal = reqUrl.hostname === "localhost" || reqUrl.hostname === "127.0.0.1";
      if (isLocal && reqUrl.protocol === "http:" && reqUrl.port === cfgUrl.port) {
        return true;
      }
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

  if (!isAllowedOrigin(origin, getConfig())) {
    return res.status(403).json({
      error: "Origin not allowed",
    });
  }

  return next();
}

module.exports = { checkOrigin };