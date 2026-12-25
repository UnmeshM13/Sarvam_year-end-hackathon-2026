const { getConfig } = require("../config/env");

const STATE_CHANGING_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

function checkOrigin(req, res, next) {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    return next();
  }

  const origin = req.get("origin");

  if (!origin) {
    return next();
  }

  const { frontendOrigin } = getConfig();

  if (origin.replace(/\/+$/, "") !== frontendOrigin) {
    return res.status(403).json({
      error: "Origin not allowed",
    });
  }

  return next();
}

module.exports = { checkOrigin };