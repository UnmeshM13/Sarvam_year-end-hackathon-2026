const express = require("express");
const cookieParser = require("cookie-parser");
const apiRoutes = require("./routes");
const { checkOrigin } = require("./middleware/originCheck");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(express.json({ limit: "256kb" }));
  app.use(cookieParser());
  app.use(checkOrigin);

  app.use("/api", apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
