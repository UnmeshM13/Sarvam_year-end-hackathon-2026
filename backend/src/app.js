const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const apiRoutes = require("./routes");
const { getConfig } = require("./config/env");
const { isOriginAllowed, checkOrigin } = require("./middleware/originCheck");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function createCorsOptions() {
  return {
    origin(origin, callback) {
      // Allow requests with no Origin header (curl, server-to-server, mobile apps)
      if (!origin) {
        return callback(null, true);
      }
      if (isOriginAllowed(origin, getConfig())) {
        return callback(null, true);
      }
      const err = new Error("Not allowed by CORS");
      err.status = 403;
      err.publicMessage = "Origin not allowed";
      return callback(err);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Origin", "Accept", "Accept-Language"],
    credentials: true,
    optionsSuccessStatus: 204,
    maxAge: 86400,
  };
}

function createApp() {
  const app = express();

  app.disable("x-powered-by");

  // Single CORS middleware registered BEFORE parsers, CSRF origin checks, auth, and routes.
  // Automatically handles OPTIONS preflight requests and keeps CORS headers on error responses.
  app.use(cors(createCorsOptions()));

  app.use(
    express.json({
      limit: "256kb",
      verify(req, _res, buf) {
        req.rawBody = buf;
      },
    })
  );
  app.use(cookieParser());

  // Defense-in-depth CSRF Origin check for state-changing requests (shares isOriginAllowed).
  app.use(checkOrigin);

  app.use("/api", apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
