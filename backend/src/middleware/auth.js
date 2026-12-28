const jwt = require("jsonwebtoken");
const { getConfig } = require("../config/env");
const User = require("../models/User");

const AUTH_COOKIE_NAME = "gb_token";

function parseExpiresToMs(expiresIn) {
  if (typeof expiresIn === "number") return expiresIn * 1000;
  const match = /^(\d+)\s*(s|m|h|d)$/i.exec(String(expiresIn).trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return value * multipliers[unit];
}

function signToken(user) {
  const config = getConfig();
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      isDemo: Boolean(user.isDemo),
    },
    config.jwtSecret,
    {
      expiresIn: config.jwtExpiresIn,
      algorithm: "HS256",
    }
  );
}

function setAuthCookie(res, token) {
  const config = getConfig();
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: "lax",
    path: "/",
    maxAge: parseExpiresToMs(config.jwtExpiresIn),
  });
}

function clearAuthCookie(res) {
  const config = getConfig();
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: config.isProd,
    sameSite: "lax",
    path: "/",
  });
}

function extractToken(req) {
  if (req.cookies && typeof req.cookies[AUTH_COOKIE_NAME] === "string") {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  return null;
}

function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: "Authentication required" });
  }
  try {
    const config = getConfig();
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
    if (!payload || !payload.sub || (payload.role !== "user" && payload.role !== "admin")) {
      return res.status(401).json({ error: "Invalid token" });
    }
    req.user = {
      id: String(payload.sub),
      role: payload.role,
      isDemo: Boolean(payload.isDemo),
    };
    return next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: "Authentication required" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    return next();
  };
}

async function requireAdult(req, res, next) {
  try {
    if (!req.user?.id) {
      return res.status(401).json({ error: "Authentication required" });
    }
    const query = User.findById(req.user.id);
    const user =
      query && typeof query.select === "function"
        ? await query.select("profile.isAdult").lean()
        : query && typeof query.lean === "function"
          ? await query.lean()
          : await query;
    if (!user) {
      return res.status(401).json({ error: "Account not found" });
    }
    if (!user.profile?.isAdult) {
      return res.status(403).json({
        error: "Please confirm you are 18 or older to use this feature.",
        code: "ADULT_REQUIRED",
      });
    }
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  AUTH_COOKIE_NAME,
  signToken,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
  requireRole,
  requireAdult,
};
