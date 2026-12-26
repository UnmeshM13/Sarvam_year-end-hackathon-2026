const { loadConfig } = require("./config/env");
const { connectDb } = require("./config/db");
const { createApp } = require("./app");

async function start() {
  // Stops startup immediately if any required env/model variable is missing
  const config = loadConfig();

  try {
    await connectDb(config.mongoUri);

    const app = createApp();

    // Listen on process.env.PORT for Render deployment, with fallback to config.port for local dev
    const server = app.listen(process.env.PORT || config.port, "0.0.0.0", () => {
      const portNumber = server.address().port;
      console.log(`Gym Buddy backend listening on port ${portNumber}`);

      if (config.isProd) {
        console.log(`✓ Production mode enabled`);
        console.log(`  Environment: ${config.nodeEnv}`);
        console.log(`  CORS configured for: ${config.frontendOrigin}`);
      } else {
        console.log(`  Development mode - localhost:3000 allowed for camera/microphone APIs`);
      }
    });

    // Graceful shutdown handler
    const gracefulShutdown = (signal) => {
      console.log(`\n${signal} received. Initializing graceful shutdown...`);

      // Close database connection first
      disconnectDb().then(() => {
        console.log("MongoDB connection closed");

        // Close server after a brief delay
        setTimeout(() => {
          server.close(() => {
            process.exit(0);
          });
        }, 2000);
      }).catch((err) => {
        console.error("Error closing database:", err);
        process.exit(1);
      });
    };

    // Listen for shutdown signals
    process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
    process.on("SIGINT", () => gracefulShutdown("SIGINT"));

  } catch (err) {
    console.error("Startup failed:", err.message);
    if (err.code === "ENV_CONFIG_ERROR") {
      console.error("Missing environment variables - see .env.example for required variables");
    }
    process.exit(1);
  }
}

// Disconnect database on process termination if not already handled
const disconnectDb = require("./config/db").disconnectDb;

start().catch((err) => {
  console.error("Startup failed:", err.message);
  if (err.code === "ENV_CONFIG_ERROR") {
    console.error("\nRequired environment variables:");
    const { REQUIRED_MODEL_VARS } = require("./config/env");
    REQUIRED_MODEL_VARS.forEach((varName) => {
      console.error(`  - ${varName}: ${process.env[varName] || "(not set)"}`.substring(0, 60));
    });
    process.exit(1);
  }
});
