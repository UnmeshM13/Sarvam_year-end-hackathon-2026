const { loadConfig } = require("./config/env");
const { connectDb, disconnectDb } = require("./config/db");
const { createApp } = require("./app");
const { startEmptyWorkoutCleanupJob } = require("./services/workoutCleanup");

const SHUTDOWN_TIMEOUT_MS = 10000;

function closeHttpServer(server) {
  return new Promise((resolve, reject) => {
    if (!server) return resolve();

    // Stop idle keep-alive sockets immediately so shutdown does not stall waiting for browsers.
    if (typeof server.closeIdleConnections === "function") {
      server.closeIdleConnections();
    }

    server.close((err) => {
      if (err) return reject(err);
      return resolve();
    });
  });
}

function registerGracefulShutdown(server) {
  let isShuttingDown = false;

  const shutdown = async (signal) => {
    if (isShuttingDown) {
      return;
    }
    isShuttingDown = true;

    console.log(`\n${signal} received.`);
    console.log("Stopping HTTP server...");
    console.log("Waiting for ongoing requests...");

    const forceTimer = setTimeout(() => {
      console.error("Graceful shutdown timed out. Forcing exit.");
      if (typeof server.closeAllConnections === "function") {
        server.closeAllConnections();
      }
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);
    forceTimer.unref();

    let exitCode = 0;
    try {
      await closeHttpServer(server);
      console.log("Closing MongoDB connections...");
      await disconnectDb();
      console.log("MongoDB disconnected successfully.");
      console.log("Application shutdown complete.");
    } catch (err) {
      exitCode = 1;
      const safeName = err && err.name ? err.name : "Error";
      console.error(`Error during graceful shutdown: ${safeName}`);
    } finally {
      clearTimeout(forceTimer);
      process.exit(exitCode);
    }
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

async function start() {
  // Stops startup immediately if any required env/model variable is missing.
  const config = loadConfig();

  await connectDb(config.mongoUri);
  startEmptyWorkoutCleanupJob();

  const app = createApp();
  const listenPort = Number(process.env.PORT) || config.port;

  const server = app.listen(listenPort, "0.0.0.0", () => {
    const portNumber = server.address().port;
    console.log(`Gym Buddy backend listening on port ${portNumber}`);
    console.log(`Environment: ${config.nodeEnv}`);
    console.log(`Allowed CORS origins: ${config.allowedOrigins.join(", ")}`);
  });

  server.on("error", async (err) => {
    const safeCode = err && err.code ? ` (${err.code})` : "";
    console.error(`HTTP server error${safeCode}`);
    try {
      await disconnectDb();
    } catch {
      // Best-effort cleanup on listen failure
    }
    process.exit(1);
  });

  registerGracefulShutdown(server);
}

start().catch(async (err) => {
  if (err && err.code === "ENV_CONFIG_ERROR") {
    console.error("Startup failed:", err.message);
    console.error("See backend/.env.example for required variables.");
  } else {
    const safeName = err && err.name ? err.name : "Error";
    const safeCode = err && err.code ? ` (${err.code})` : "";
    console.error(`Startup failed: ${safeName}${safeCode}`);
  }
  try {
    await disconnectDb();
  } catch {
    // Ignore cleanup errors during failed startup
  }
  process.exit(1);
});
