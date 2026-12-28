# Gym Buddy ("Aaj Kya Karna Hai?")

Multilingual voice-first fitness coach for **both Gym and Home workouts** (with or without equipment), built around Sarvam AI and on-device MediaPipe pose tracking.

## Problem

Most fitness apps assume fluent English typing, rigid 60-minute gym routines, and constant screen tapping between sets. People working out at home with limited gear, switching between gym and home, or more comfortable speaking Hindi, Hinglish, Tamil, Bengali, or Marathi often quit because planning, logging sets, and checking posture feel tedious or unsafe.

Gym Buddy solves this in under 3 minutes:
- **Voice-First Start:** Say whether you are at the **gym** or **home**, your **time** (10–60 min), **equipment**, and any **pain** — Sarvam transcribes, extracts fields, runs safety checks first, lets you confirm, builds a time-fitted plan, and reads it aloud.
- **Gym & Home Modes:** Switch anytime between gym machines/weights and home equipment (including bodyweight-only), with confirmable **equipment photo scan**.
- **Voice Set Logging & Camera Pose Tracking:** Log sets by voice (`"40 kg, 10 reps"`) or track reps/holds on-device with MediaPipe (`auto_count`, `timed_hold`, `manual_only`).
- **Offline-First Safety:** Hard stops for chest pain, sharp/stabbing pain, joint instability, dizziness, or breathing trouble run deterministically before any AI call and cannot be overridden.

## Demo Link & Try Demo Account

- **Live Web App (Vercel):** `[Add deployed Vercel URL here]`
- **Backend Health (Render):** `https://sarvam-year-end-hackathon-2026.onrender.com/api/health` *(pending latest push/deploy verification)*
- **Instant Judge Flow (< 3 min):** Open `/login` or `/register` -> click **Try demo (Gym + Home history)** (`POST /api/auth/demo`).
  - Pre-loaded with sample **Gym** and **Home** workout history.
  - Includes a one-tap **Reset demo data** button on `/` and `/settings` (resets only the demo account).
  - Demo AI endpoints are rate-limited to **10 requests/min** (30/min for registered accounts).

## Video Demo

- **15–60s Walkthrough Video:** `[Add YouTube / Loom / Drive video link here]`

## Screenshots

| Today & Voice-First Start | Active Workout & Voice Log | Camera Pose Tracker | Gym & Home History |
|---|---|---|---|
| `![Today](docs/screenshots/today.png)` | `![Workout](docs/screenshots/workout.png)` | `![Camera](docs/screenshots/scan.png)` | `![History](docs/screenshots/history.png)` |

*(Replace placeholder paths above with captured screenshots before final submission.)*

## Where Each Sarvam API Is Used

All Sarvam keys, base URLs, models, and voices live strictly on the backend (`backend/.env`, never exposed to the browser).

| Sarvam Capability | Env Variable(s) | Where Used | Purpose |
|---|---|---|---|
| **Saaras v4 (STT)** | `SARVAM_STT_MODEL` | [client.js](backend/src/services/sarvam/client.js), [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/stt`) | Transcribes mic audio (in-memory only, 5 MB limit; never stored) across 23 Indian languages + `auto` |
| **Sarvam 105B (Chat)** | `SARVAM_CHAT_MODEL` | [planController.js](backend/src/controllers/planController.js) (`POST /api/plan`), [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/explain`) | Generates short beginner-friendly exercise explanations and motivational `speechText` plan summaries (planner math stays deterministic) |
| **Sarvam 105B Conversations (Intent)** | `SARVAM_INTENT_MODEL` | [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/intent`, `POST /api/voice/start`) | Fallback extraction for voice set logging and Voice-First Start after offline safety rules & deterministic parsing run |
| **Sarvam Prism (Safety Decision)** | `SARVAM_DECISION_MODEL` | [safetyController.js](backend/src/controllers/safetyController.js) (`POST /api/safety`) | Secondary safety triage for ambiguous pain notes (cannot override deterministic `stop` rules) |
| **Bulbul v4 (TTS)** | `SARVAM_TTS_MODEL`, `SARVAM_TTS_VOICE`, `SARVAM_TTS_CLIP_MODEL` | [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/tts`) | Reads workout plans, rep counts, and pre-written form/safety cues aloud in the 11 Bulbul-supported languages |
| **Gemma 4 (Vision)** | `SARVAM_VISION_MODEL` | [scanController.js](backend/src/controllers/scanController.js) (`POST /api/scan`) | Identifies gym/home equipment from an in-memory photo (5 MB limit; never stored) for user confirmation |
| **Translation (Mayura / Sarvam Translate)** *(optional)* | `SARVAM_TRANSLATE_ENABLED`, `SARVAM_TRANSLATE_MODEL`, `SARVAM_TRANSLATE_FALLBACK_MODEL` | [translationService.js](backend/src/services/translationService.js) | Translates progress notes & diet explanations (`mayura:v1` code-mixed for Hinglish, 1000 chars; `sarvam-translate:v1` for 23 langs, 2000 chars) preserving all numbers; never translates safety stops |
| **Dictate** *(optional)* | `SARVAM_DICTATE_ENABLED`, `SARVAM_DICTATE_MODEL` | [journalController.js](backend/src/controllers/journalController.js) (`POST /api/workouts/:id/journal/dictate`) | Post-workout journal dictation (`POST /v2/dictate`, no trailing slash, `or-IN` for Odia); safety rules run on both raw & edited text |
| **Document AI** *(optional)* | `SARVAM_DOC_AI_ENABLED` | [physioController.js](backend/src/controllers/physioController.js) (`POST /api/physio/extract`) | Extracts movements to avoid from PDF/photo physio notes (in-memory only, explicit consent); only user-confirmed items add planner restrictions |
| **Content Studio / Dubbing** *(manual CLI)* | `SARVAM_DUBBING_ENABLED` | [dubDemos.js](backend/scripts/dubDemos.js) | Manually dubs local licensed `.mp4` demos into `hi-IN`, `ta-IN`, `bn-IN`, `mr-IN` (`api-subscription-key`, `editor_flow: false`) |
| **Weekly Check-In (Managed Agents)** *(optional)* | `SARVAM_MANAGED_AGENTS_BASE_URL`, `SARVAM_WEEKLY_AGENT_ID` | [checkinController.js](backend/src/controllers/checkinController.js) (`POST /api/checkin/weekly`) | Opt-in weekly summary using `https://chat.sarvamclaw.sarvam.ai` (`Authorization: Bearer` + `X-Panja-Origin: managed_agents`), sending anonymized stats only |

## Tested Languages

- **UI Localization (`frontend/lib/i18n/`):** Per-language UI copy for **English (`en-IN`)**, **Hindi (`hi-IN`)**, **Hinglish (`hinglish`)**, **Tamil (`ta-IN`)**, **Bengali (`bn-IN`)**, and **Marathi (`mr-IN`)**; other languages fall back to English with a visible banner.
- **Speech-to-Text (`saaras:v4`):** Supports all **23** Saaras v4 languages + `auto` (`unknown`).
- **Text-to-Speech (`bulbul:v4-flash`):** Supports the **11** Bulbul languages (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`); the other 12 languages return `textOnly` on-screen text.
- **Safety-Gated Voice Commands:** Voice commands and mic logging are enabled **only** for languages whose pain/stop phrases (native script, romanized, and mixed speech) pass automated backend + frontend tests:
  - **Active & tested:** English (`en-IN`), Hindi (`hi-IN`), Hinglish (`hinglish`), Tamil (`ta-IN`), Bengali (`bn-IN`), Marathi (`mr-IN`).
  - **Other languages:** Voice commands are gated off, a "voice safety unavailable" notice is shown, and a visible **Stop** button stays on screen.
- **Pre-written Safety Messages:** Stored in `frontend/lib/languages.ts` (never live-translated).
- **Spoken Camera Form Cues & Rep Announcements:** Spoken cues are enabled for **English (`en-IN`)**, **Hindi (`hi-IN`)**, **Hinglish (`hinglish`)**, **Tamil (`ta-IN`)**, **Bengali (`bn-IN`)**, and **Marathi (`mr-IN`)** (*Tamil, Bengali, and Marathi phrasing is pending native-speaker review*). Other languages show English text on screen with audio muted.
- **Safety Phrases for Native-Speaker Review:**
  - **Hindi / Hinglish:** `सीने में दर्द` / `seene mein dard`, `तेज़ दर्द` / `tez dard`, `चक्कर` / `chakkar aa raha hai`, `उतर गया` / `लचक गया`, `सांस नहीं`
  - **Tamil (`ta-IN`):** `நெஞ்சு வலி` / `nenjil vali` / `chest la vali`, `கடுமையான வலி` / `kuthum vali`, `மூட்டு விலகியது` / `muttu vilagiyathu`, `மயக்கம்` / `mayakkam` / `மூச்சு திணறல்`
  - **Bengali (`bn-IN`):** `বুকে ব্যথা` / `buke byatha` / `chest e betha`, `তীব্র ব্যথা` / `tibro betha`, `জয়েন্ট সরে গেছে` / `pa mochke geche`, `মাথা ঘুরছে` / `matha ghurche` / `শ্বাসকষ্ট`
  - **Marathi (`mr-IN`):** `छातीत दुखते` / `chhatit dukhte`, `तीव्र वेदना` / `jorat dukhte`, `सांधा निखळला` / `pay murgalala`, `चक्कर येते` / `chakkar yete` / `श्वास घ्यायला त्रास`

## How to Run Locally

### 1. Backend
```powershell
cd backend
npm install
Copy-Item .env.example .env   # fill in MONGODB_URI, JWT_SECRET, SARVAM_API_KEY
node src/config/seedExercises.js
npm run dev
```

### 2. Frontend
```powershell
cd frontend
npm install
Copy-Item .env.example .env.local   # default BACKEND_URL=http://localhost:4000
npm run dev
```

Open **`http://localhost:3000`** on desktop so browsers allow mic/camera permissions (plain HTTP LAN IPs block `getUserMedia`; use HTTPS on phones).

### 3. Tests & Build
```powershell
cd backend; npm test
cd frontend; npx vitest run; npx next build
```

## Environment Variables & Deployment

- **Backend (`backend/.env`):** `MONGODB_URI`, `JWT_SECRET` (>=16 chars), `JWT_EXPIRES_IN`, `PORT`, `NODE_ENV`, `FRONTEND_ORIGIN` (no `*` wildcard), `SARVAM_API_KEY`, `SARVAM_BASE_URL`, `SARVAM_STT_MODEL`, `SARVAM_CHAT_MODEL`, `SARVAM_INTENT_MODEL`, `SARVAM_DECISION_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_VOICE`, `SARVAM_TTS_CLIP_MODEL`, `SARVAM_TTS_CLIP_VOICE`, `SARVAM_VISION_MODEL`. Missing any required var refuses startup.
- **Frontend (`frontend/.env.local` / Vercel):** `BACKEND_URL` (server-side only; rewrites `/api/:path*` so `httpOnly` JWT cookies stay same-origin).
- **Render + Vercel + Atlas M0:** Use [render.yaml](render.yaml) for Render (`rootDir: backend`, `healthCheckPath: /api/health`), MongoDB Atlas with shared singleton pool (`maxPoolSize: 10`), and Vercel (`rootDir: frontend`).

## Limitations & Untested Items

- **Live deployment verification:** Local `main` must be pushed and deployed to Render/Vercel before the live URLs can be end-to-end verified (the older Render health probe timed out during a 10s check).
- **Missed-workout phone calls:** **Planned / coming soon in a paid plan (not working).** Outbound call code is kept in place behind a disabled flag (`OUTBOUND_CALLS_COMING_SOON`); in-app missed-workout reminders are active and used for all users (including anyone who previously opted into calls).
- **Live Sarvam API calls:** Automated tests run with mocked/local endpoints; live browser mic recording (`saaras:v4`), live audio playback (`bulbul:v4`), and live `sarvam-prism` (`/v2/systemone`) responses were not executed in automated tests.
- **Rep counting accuracy:** MediaPipe pose tracking is implemented for `auto_count`, `timed_hold`, and `manual_only` across 38 exercises, but has **not** yet been benchmarked on recorded videos of 3 people (target: within 1 in 20 reps).
- **Physical mobile HTTPS QA:** Touch flow, mic permissions, and camera framing on physical Android/iOS devices over HTTPS were not tested in this environment.
- **Offline sync queue:** Active workout snapshots are cached in `localStorage`, but a full IndexedDB/service-worker background sync queue is not implemented yet.
- **Security hygiene:** A previously committed `SARVAM_API_KEY` was removed in Phase 0; ensure that old key is revoked in the Sarvam dashboard.
