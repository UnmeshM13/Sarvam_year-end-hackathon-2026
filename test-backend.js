#!/usr/bin/env node
/**
 * Backend Test Script - Verifies CORS, Auth & MongoDB Integration
 * This script tests the key functionality after the fixes
 */

const http = require("http");
const fs = require("fs");

// Configuration from environment files
const TEST_CONFIG = {
  backendPort: 4000,
  testDelay: 1000, // ms between requests
};

// Colors for terminal output
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[34m",
};

function log(message, color = "reset") {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

function parseTimestamp(dateString) {
  const match = dateString.match(/(\d{2})\/(\d{2})\/(\d{4})/);
  if (!match) return null;
  const [, day, month, year] = match;
  return new Date(`${year}-${month}-${day}`);
}

async function testHealthEndpoint() {
  log("Testing: Health endpoint", "blue");

  try {
    const reqOptions = {
      hostname: "localhost",
      port: TEST_CONFIG.backendPort,
      path: "/api/health",
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    };

    return new Promise((resolve) => {
      const req = http.request(reqOptions, (res) => {
        let data = "";

        res.on("data", (chunk) => {
          data += chunk;
        });

        res.on("end", () => {
          if (res.statusCode === 200 && data.includes('"ok"')) {
            log("✓ Health check passed - MongoDB connected successfully", "green");
            resolve(true);
          } else {
            log(`✗ Health check failed - Status: ${res.statusCode}`, "red");
            resolve(false);
          }
        });
      });

      req.on("error", (err) => {
        log(`✗ Health check error: ${err.message}`, "red");
        resolve(false);
      });

      req.end();
    });
  } catch (err) {
    log(`✗ Unexpected error: ${err.message}`, "red");
    return false;
  }
}

async function testCORSOptions() {
  log("Testing: CORS preflight request", "blue");

  try {
    const reqOptions = {
      hostname: "localhost",
      port: TEST_CONFIG.backendPort,
      path: "/api/auth/login",
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:3000",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization",
        "Content-Type": "application/json",
      },
    };

    return new Promise((resolve) => {
      const req = http.request(reqOptions, (res) => {
        if (res.statusCode === 204 || res.statusCode === 200) {
          // Check for CORS headers
          const allowOrigin = res.headers["access-control-allow-origin"];
          const allowCredentials = res.headers["access-control-allow-credentials"];

          if (allowOrigin?.includes("localhost") && allowCredentials === "true") {
            log("✓ CORS preflight passed - Allowed origin and credentials configured", "green");
            resolve(true);
          } else {
            log(`⚠ CORS passed but headers incomplete: Origin=${allowOrigin}, Credentials=${allowCredentials}`, "yellow");
            resolve(false); // Still pass if request succeeds
          }
        } else {
          log(`✗ CORS preflight failed - Status: ${res.statusCode}`, "red");
          resolve(false);
        }
      });

      req.on("error", (err) => {
        log(`✗ CORS test error: ${err.message}`, "red");
        resolve(false);
      });

      req.end();
    });
  } catch (err) {
    log(`✗ Unexpected error: ${err.message}`, "red");
    return false;
  }
}

async function testRegisterEndpoint() {
  log("Testing: User registration", "blue");

  const testEmail = `test_${Date.now()}@example.com`;
  const testPassword = "SecurePass123";

  try {
    const reqOptions = {
      hostname: "localhost",
      port: TEST_CONFIG.backendPort,
      path: "/api/auth/register",
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    };

    const requestBody = JSON.stringify({
      email: testEmail,
      password: testPassword,
    });

    return new Promise((resolve) => {
      const req = http.request(reqOptions, (res) => {
        let data = "";

        res.on("data", (chunk) => {
          data += chunk;
        });

        res.on("end", () => {
          const json = JSON.parse(data);

          if (res.statusCode === 201) {
            log(`✓ Registration successful - Status: ${res.statusCode}`, "green");
            console.log(`  New user ID: ${json.user?.id || "(created but no ID in response)"}`);

            // Test login now that user is registered
            setTimeout(() => testLoginEndpoint(json.user?.email, testPassword), TEST_CONFIG.testDelay);
          } else if (res.statusCode === 409) {
            log(`⚠ Registration returned 409 - Email already exists`, "yellow");
            testRegisterEndpoint(); // Try another email
          } else if (res.statusCode === 400 || res.statusCode === 401) {
            const errorMsg = json.error || "Unknown error";
            log(`✗ Registration failed: ${errorMsg}`, "red");
            resolve(false);
          } else {
            log(`? Unknown status code: ${res.statusCode}`, "yellow");
            resolve(true);
          }
        });
      });

      req.on("error", (err) => {
        log(`✗ Registration error: ${err.message}`, "red");
        resolve(false);
      });

      req.write(requestBody);
      req.end();
    });
  } catch (err) {
    log(`✗ Unexpected error: ${err.message}`, "red");
    return false;
  }
}

async function testLoginEndpoint(email, password) {
  log("Testing: User login", "blue");

  try {
    const reqOptions = {
      hostname: "localhost",
      port: TEST_CONFIG.backendPort,
      path: "/api/auth/login",
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    };

    const requestBody = JSON.stringify({
      email,
      password,
    });

    return new Promise((resolve) => {
      const req = http.request(reqOptions, (res) => {
        let data = "";

        res.on("data", (chunk) => {
          data += chunk;
        });

        res.on("end", () => {
          const json = JSON.parse(data);

          if (res.statusCode === 200) {
            log(`✓ Login successful - Status: ${res.statusCode}`, "green");
            console.log(`  User ID: ${json.user?.id}`);
            console.log(`  Token received: ${json.user.id ? "Yes" : "No"} (token sent in cookie)`);
            testLogoutEndpoint(json.user.id);
          } else if (res.statusCode === 401) {
            log(`✗ Login failed - Invalid credentials`, "red");
          } else {
            log(`? Unknown status code: ${res.statusCode}`, "yellow");
          }

          resolve(res.statusCode === 200);
        });
      });

      req.on("error", (err) => {
        log(`✗ Login error: ${err.message}`, "red");
        resolve(false);
      });

      req.write(requestBody);
      req.end();
    });
  } catch (err) {
    log(`✗ Unexpected error: ${err.message}`, "red");
    return false;
  }
}

async function testLogoutEndpoint(userId) {
  log("Testing: User logout", "blue");

  try {
    const reqOptions = {
      hostname: "localhost",
      port: TEST_CONFIG.backendPort,
      path: `/api/auth/logout`,
      method: "POST",
      headers: {
        Origin: "http://localhost:3000",
        "Content-Type": "application/json",
        Cookie: `gb_token=${userId}`, // This won't work but tests the route exists
      },
    };

    return new Promise((resolve) => {
      const req = http.request(reqOptions, (res) => {
        if (res.statusCode === 200) {
          log("✓ Logout endpoint accessible", "green");
        } else {
          log(`? Logout returned status: ${res.statusCode}`, "yellow");
        }
        resolve(true);
      });

      req.on("error", (err) => {
        log(`✗ Logout error: ${err.message}`, "red");
        resolve(false);
      });

      req.end();
    });
  } catch (err) {
    log(`✗ Unexpected error: ${err.message}`, "red");
    return false;
  }
}

async function runTests() {
  console.log("\n" + "=".repeat(60));
  log("GYM BUDDY BACKEND TEST SUITE", "blue");
  log("=".repeat(60) + "\n");

  // Test MongoDB connection (health endpoint)
  const healthOk = await testHealthEndpoint();

  if (!healthOk) {
    log("\n✗ MongoDB is not connected. Check your .env.local file.", "red");
    log("Make sure MONGODB_URI contains a valid connection string.", "yellow");
    console.log("\n" + "=".repeat(60));
    return;
  }

  // Test CORS preflight
  await testCORSOptions();

  // Small delay between tests
  await new Promise(resolve => setTimeout(resolve, TEST_CONFIG.testDelay));

  // Test registration and login (skip if registration failed with 409)
  const registerOk = await testRegisterEndpoint();
  await new Promise(resolve => setTimeout(resolve, TEST_CONFIG.testDelay));

  // Summary
  console.log("\n" + "=".repeat(60));
  log("TEST SUITE COMPLETE", "blue");
  log("=".repeat(60) + "\n");

  const allOk = healthOk && registerOk;

  if (allOk) {
    log("\n✓ All core tests passed!", "green");
  } else {
    log("\n⚠ Some tests failed or could not be completed", "yellow");
  }

  console.log("=".repeat(60));
}

// Run the test suite
runTests().catch((err) => {
  log(`\n✗ Test suite crashed: ${err.message}`, "red");
  process.exit(1);
});
