const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const apiRoutes = require("./routes");
const { checkOrigin } = require("./middleware/originCheck");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  app.disable("x-powered-by");

  // Load environment configuration
  const { getConfig } = require("./config/env");
  const config = getConfig();

  // CORS configuration - must be before all other middleware
  // Properly handle preflight requests and allow credentials with specific origins
  const corsOptions = {
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);

      // Allow production frontend origin
      if (origin === config.frontendOrigin || origin.endsWith(config.frontendOrigin)) {
        return callback(null, true);
      }

      // In development, allow localhost on the frontend port for camera/microphone APIs
      if (!config.isProd) {
        try {
          const reqUrl = new URL(origin);
          const cfgUrl = new URL(config.frontendOrigin);
          // Allow localhost/127.0.0.1 requests in development
          if (reqUrl.hostname === "localhost" || reqUrl.hostname === "127.0.0.1") {
            return callback(null, true);
          }
        } catch {
          // Invalid URL, deny by default
          return callback(new Error("Invalid origin"));
        }
      }

      // For any other non-matching origin in production, deny
      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
    allowedHeaders: ["Content-Type", "Authorization", "Origin", "Accept", "Accept-Language"],
    credentials: true,
    exposedHeaders: [],
    optionsSuccessStatus: 204, // Standard status code for CORS preflight success
    maxAge: 86400, // Cache preflight requests for 24 hours
    variants: []
  };

  app.use(cors(corsOptions));

  // Body parsing middleware - must come before routes
  app.use(express.json({ limit: "256kb" }));
  app.use(cookieParser());

  // Origin check middleware for security (CSRF protection)
  app.use(checkOrigin);

  // Mount API routes
  app.use("/api", apiRoutes);

  // Error handlers - must be after all routes
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
