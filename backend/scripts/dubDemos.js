#!/usr/bin/env node
/**
 * Manual CLI script to dub user-supplied exercise demo videos via Sarvam Dubbing API.
 * NEVER downloads videos from the internet — supply your own licensed MP4 files.
 *
 * Usage:
 *   cd backend
 *   node scripts/dubDemos.js <input-folder> [output-folder]
 *
 * Default output-folder: ../frontend/public/demos
 *
 * Docs verified:
 *   POST https://api.sarvam.ai/dubbing/jobs (api-subscription-key header, NOT Bearer)
 *   PUT  <upload_url> with Content-Type: video/mp4 and x-ms-blob-type: BlockBlob
 *   POST https://api.sarvam.ai/dubbing/jobs/{job_id}/start
 *   GET  https://api.sarvam.ai/dubbing/jobs/{job_id}/live-status
 *   GET  https://api.sarvam.ai/dubbing/jobs/{job_id}/export-status
 */

const fs = require("fs");
const path = require("path");
const { loadConfig } = require("../src/config/env");

const TARGET_LANGS = ["hi-IN", "ta-IN", "bn-IN", "mr-IN"];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function dubApiRequest(baseUrl, apiKey, endpoint, options = {}) {
  const res = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers: {
      "api-subscription-key": apiKey,
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    throw new Error(`Dubbing API ${endpoint} failed with HTTP ${res.status}`);
  }
  return res.json();
}

async function dubSingleVideo({ filePath, baseUrl, apiKey, outDir, targetLangs = TARGET_LANGS }) {
  const filename = path.basename(filePath);
  const slug = path.basename(filePath, path.extname(filePath)).toLowerCase().replace(/[^a-z0-9-]+/g, "-");
  const bytes = fs.readFileSync(filePath);

  console.log(`Creating dubbing job for ${filename} (${slug}) -> ${targetLangs.join(", ")}`);
  const createRes = await dubApiRequest(baseUrl, apiKey, "/dubbing/jobs", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      src_lang: "en-IN",
      target_langs: targetLangs,
      export_options: ["video"],
      editor_flow: false, // Keep false to avoid double editor-flow billing
      job_name: filename,
    }),
  });

  const jobId = createRes?.data?.job_id;
  const uploadUrl = createRes?.data?.upload_url;
  if (!jobId || !uploadUrl) {
    throw new Error(`Missing job_id or upload_url for ${filename}`);
  }

  console.log(`Uploading ${filename} to signed URL...`);
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": "video/mp4",
      "x-ms-blob-type": "BlockBlob",
    },
    body: bytes,
  });
  if (!uploadRes.ok) {
    throw new Error(`Signed upload failed (${uploadRes.status}) for ${filename}`);
  }

  console.log(`Starting job ${jobId}...`);
  await dubApiRequest(baseUrl, apiKey, `/dubbing/jobs/${jobId}/start`, {
    method: "POST",
  });

  // Poll live-status until completed/failed
  let status = "queued";
  for (let i = 0; i < 60; i += 1) {
    await sleep(10000);
    const live = await dubApiRequest(baseUrl, apiKey, `/dubbing/jobs/${jobId}/live-status`);
    status = live?.data?.status || "in_progress";
    const pct = live?.data?.progress ?? 0;
    console.log(`  [${slug}] status=${status} progress=${pct}%`);
    if (status === "completed" || status === "partial_failure" || status === "failed") {
      break;
    }
  }

  if (status === "failed") {
    throw new Error(`Dubbing job ${jobId} failed for ${filename}`);
  }

  const exportRes = await dubApiRequest(
    baseUrl,
    apiKey,
    `/dubbing/jobs/${jobId}/export-status?limit=20`
  );
  const exportsList = exportRes?.data?.exports || [];

  const saved = {};
  for (const exp of exportsList) {
    if (exp.status !== "completed" || !exp.download_url) continue;
    const lang = exp.target_language || exp.lang;
    if (!lang) continue;
    const langDir = path.join(outDir, lang);
    fs.mkdirSync(langDir, { recursive: true });
    const outFile = path.join(langDir, `${slug}.mp4`);
    const dl = await fetch(exp.download_url);
    if (!dl.ok) continue;
    const buf = Buffer.from(await dl.arrayBuffer());
    fs.writeFileSync(outFile, buf);
    saved[lang] = `/demos/${lang}/${slug}.mp4`;
    console.log(`  Saved ${outFile}`);
  }

  return { slug, saved };
}

function updateManifest(outDir, entries) {
  fs.mkdirSync(outDir, { recursive: true });
  const manifestPath = path.join(outDir, "manifest.json");
  let manifest = {};
  if (fs.existsSync(manifestPath)) {
    try {
      manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    } catch {
      manifest = {};
    }
  }
  for (const { slug, saved } of entries) {
    manifest[slug] = { ...(manifest[slug] || {}), ...saved };
  }
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));
  console.log(`Updated manifest: ${manifestPath}`);
}

async function main() {
  const inputDir = process.argv[2];
  const outDir = process.argv[3]
    ? path.resolve(process.argv[3])
    : path.resolve(__dirname, "../../frontend/public/demos");

  if (!inputDir) {
    console.error("Usage: node scripts/dubDemos.js <local-mp4-folder> [output-folder]");
    process.exit(1);
  }

  const resolvedInput = path.resolve(inputDir);
  if (!fs.existsSync(resolvedInput)) {
    console.error(`Input folder not found: ${resolvedInput}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(resolvedInput)
    .filter((f) => f.toLowerCase().endsWith(".mp4"))
    .map((f) => path.join(resolvedInput, f));

  if (files.length === 0) {
    console.log(`No .mp4 files found in ${resolvedInput}. Nothing to dub.`);
    return;
  }

  const cfg = loadConfig();
  const entries = [];
  for (const filePath of files) {
    entries.push(
      await dubSingleVideo({
        filePath,
        baseUrl: cfg.sarvam.baseUrl,
        apiKey: cfg.sarvam.apiKey,
        outDir,
      })
    );
  }
  updateManifest(outDir, entries);
}

if (require.main === module) {
  main().catch((err) => {
    console.error("Dubbing script failed:", err.message);
    process.exit(1);
  });
}

module.exports = {
  TARGET_LANGS,
  dubSingleVideo,
  updateManifest,
};
