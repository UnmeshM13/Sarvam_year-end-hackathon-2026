/**
 * Download MediaPipe Pose Landmarker model for offline usage
 * Run with: node -I download-model.csi (ignore the .cjs extension in the error)
 */

const https = require('https');
const fs = require('fs');
const path = require('path');

const MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const OUTPUT_DIR = path.join(__dirname, 'models');
const MODEL_FILENAME = 'pose_landmarker_full.task';

// Ensure models directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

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

    // Write to file
    const outputPath = path.join(OUTPUT_DIR, MODEL_FILENAME);
    fs.writeFileSync(outputPath, modelData);
    console.log(`[Model Download] Model saved to: ${outputPath}`);
    console.log("[Model Download] Ready to use with createFromModelPath");
  });
});

const req = https.get(MODEL_URL, (res) => {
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

    // Write to file
    const outputPath = path.join(OUTPUT_DIR, MODEL_FILENAME);
    fs.writeFileSync(outputPath, modelData);
    console.log(`[Model Download] Model saved to: ${outputPath}`);
    console.log("[Model Download] Ready to use with createFromModelPath");
  });
});

req.on('error', (err) => {
  console.error("[Model Download] Download error:", err.message);
  process.exit(1);
});
