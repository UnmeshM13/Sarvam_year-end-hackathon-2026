/**
 * Download MediaPipe Pose Landmarker model for offline usage
 * Run with: node -I download-model.js
 */

const https = require('https');

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const OUTPUT_PATH = "D:/Unmesh/Hackathon/frontend/models/pose_landmarker_full.task";

console.log("[Model Download] Starting download from:", MODEL_URL);

https.get(MODEL_URL, (res) => {
  if (res.statusCode !== 200) {
    console.error("[Model Download] Failed to fetch model. Status:", res.statusCode);
    process.exit(1);
  }

  console.log("[Model Download] Fetching model data...");

  const chunks = [];
  res.on('data', (chunk) => {
    chunks.push(chunk);
  });

  res.on('end', () => {
    const modelData = Buffer.concat(chunks);
    console.log(`[Model Download] Received ${modelData.length} bytes`);

    // Write to file synchronously
    const fs = require('fs');
    fs.writeFileSync(OUTPUT_PATH, modelData);
    console.log(`[Model Download] Model saved to: ${OUTPUT_PATH}`);
    console.log("[Model Download] Ready to use with createFromModelPath");
  });
});

res.on('error', (err) => {
  console.error("[Model Download] Download error:", err.message);
  console.error("[Model Download] Tip: Make sure you have internet connection and the URL is accessible");
  process.exit(1);
});
