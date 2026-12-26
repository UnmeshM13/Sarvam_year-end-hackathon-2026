const mongoose = require("mongoose");

// Conservative pool configuration for MongoDB Atlas Free Tier (M0: 500 max connections shared across all apps/instances).
// Each backend process maintains ONE shared pool of up to `maxPoolSize` sockets.
// Multiply `maxPoolSize` by the number of deployed backend instances to estimate peak connections.
const POOL_OPTIONS = Object.freeze({
  maxPoolSize: 10,
  minPoolSize: 0,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  connectTimeoutMS: 10000,
  heartbeatFrequencyMS: 10000,
  maxIdleTimeMS: 30000,
});

const READY_STATE_LABELS = Object.freeze({
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
});

// Cache on globalThis to prevent opening duplicate pools during dev reloads or repeated imports.
const cache =
  globalThis.__gymBuddyMongo ||
  (globalThis.__gymBuddyMongo = {
    connectPromise: null,
    listenersAttached: false,
  });

function attachConnectionListeners() {
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;

  const conn = mongoose.connection;

  conn.on("connected", () => {
    console.log("MongoDB connected successfully.");
  });

  conn.on("reconnected", () => {
    console.log("MongoDB reconnected.");
  });

  conn.on("disconnected", () => {
    console.log("MongoDB disconnected.");
  });

  conn.on("error", (err) => {
    // Never log connection strings or credentials.
    const safeName = err && err.name ? err.name : "Error";
    const safeCode = err && err.code ? ` (${err.code})` : "";
    console.error(`MongoDB connection error: ${safeName}${safeCode}`);
  });
}

async function connectDb(mongoUri) {
  if (!mongoUri || typeof mongoUri !== "string") {
    throw new Error("MONGODB_URI is required to connect to MongoDB");
  }

  mongoose.set("strictQuery", true);
  attachConnectionListeners();

  // Reuse active shared connection pool
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Reuse in-flight connection attempt
  if (cache.connectPromise) {
    await cache.connectPromise;
    return mongoose.connection;
  }

  console.log(
    `Connecting to MongoDB (pool maxPoolSize=${POOL_OPTIONS.maxPoolSize}, minPoolSize=${POOL_OPTIONS.minPoolSize})...`
  );

  cache.connectPromise = mongoose
    .connect(mongoUri, POOL_OPTIONS)
    .then(() => mongoose.connection)
    .catch((err) => {
      cache.connectPromise = null;
      throw err;
    });

  return cache.connectPromise;
}

async function checkDbHealth() {
  const readyState = mongoose.connection.readyState;
  const status = READY_STATE_LABELS[readyState] || "disconnected";

  if (readyState !== 1 || !mongoose.connection.db) {
    return { connected: false, status };
  }

  try {
    await mongoose.connection.db.admin().command({ ping: 1 });
    return { connected: true, status: "connected" };
  } catch {
    return { connected: false, status: "unreachable" };
  }
}

async function disconnectDb() {
  // Wait for any in-flight connect attempt to settle before disconnecting.
  if (cache.connectPromise) {
    try {
      await cache.connectPromise;
    } catch {
      // Failed initial connect has nothing left to close.
    }
    cache.connectPromise = null;
  }

  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
}

module.exports = {
  POOL_OPTIONS,
  connectDb,
  checkDbHealth,
  disconnectDb,
};
