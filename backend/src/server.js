const { loadConfig } = require("./config/env");
const { connectDb } = require("./config/db");
const { createApp } = require("./app");

async function start() {
  // Stops startup immediately if any required env/model variable is missing
  const config = loadConfig();
  await connectDb(config.mongoUri);

  const app = createApp();
  app.listen(config.port, () => {
    console.log(`Gym Buddy backend listening on port ${config.port}`);
  });
}

start().catch((err) => {
  console.error("Startup failed:", err.message);
  process.exit(1);
});
