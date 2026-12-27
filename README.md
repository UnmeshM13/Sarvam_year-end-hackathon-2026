# Gym Buddy ("Aaj Kya Karna Hai?")

Voice-first, time-fitted gym coach for adults (18+) comfortable in English, Hindi, or Hinglish.

Gym Buddy builds workouts that strictly fit your available time (including warm-up and rest), adapts training loads using real logged history, supports voice set logging and equipment swaps, runs on-device MediaPipe squat pose tracking, and enforces offline-first safety hard stops.

## Stack

- **Frontend (`frontend/`):** Next.js `16.5.1`, React `19.3.1`, TypeScript `5.9.3`, Tailwind CSS `4.3.5`, Recharts `3.11.3`, `@mediapipe/tasks-vision` `0.10.35`, Vitest `5.1.2`.
- **Backend (`backend/`):** Node.js, Express `5.3.0`, Mongoose `9.13.6` (MongoDB / Atlas), `jsonwebtoken` `9.0.3`, `bcrypt` `6.0.0`, `zod` `4.6.7`, `multer` `2.5.0`, `cookie-parser` `1.4.7`, `cors` `2.8.6`, `express-rate-limit` `8.7.6`, `node:test`.
- **AI Provider (backend only):** Sarvam AI REST APIs. Every model and voice name is read from `backend/.env` (never hardcoded). MediaPipe runs entirely on the user's device.

## Project Structure

```text
frontend/
  app/                  Next.js routes: /, /login, /register, /onboarding, /workout, /scan, /history, /settings
  components/           Button, Card, Alert, Timer, SetRow, MicButton, SafetyStopOverlay, BottomNav
  lib/safety/           Offline keyword safety rules (mirrored with backend)
  lib/vision/           On-device MediaPipe squat counter & aspect-ratio-aware posture checks
  lib/offline/          Local active workout snapshot storage
  lib/api.ts            Relative /api/* fetch wrapper (same-origin cookie auth via Next.js rewrite)
backend/
  src/config/           env.js (strict startup validation), db.js (singleton pool), seedExercises.js
  src/models/           User, Workout, SetLog, Exercise (all with timestamps: true)
  src/routes/           index.js (all endpoints under /api)
  src/controllers/      auth, exercise, safety, plan, workout, voice, progression, scan
  src/middleware/       auth (JWT httpOnly cookie + RBAC), originCheck, rateLimit, errorHandler
  src/services/sarvam/  client.js, intentParser.js
  src/planner/          planner.js (time-fitted plan & equipment swap logic)
  src/progression/      config.js, engine.js (pure load progression rules)
  src/safety/           rules.js (offline hard stops & mild pain modification)
  data/exercises.json   38 exercises across 13 movement types (seed source)
  tests/                base.test.js, progression.test.js, p0_session_voice.test.js, cors_db_health.test.js
```

## Setup (Local Development)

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

Open **`http://localhost:3000`** on desktop so browsers allow microphone and camera permissions. Plain HTTP LAN IPs (e.g. `http://192.168.x.x:3000`) block `getUserMedia`; use HTTPS when testing on a phone.

## Environment Variables

### Backend (`backend/.env` — validated at startup by `src/config/env.js`)

| Variable | Required | Purpose |
|---|---|---|
| `MONGODB_URI` | Yes | MongoDB / Atlas connection string |
| `JWT_SECRET` | Yes | Signing secret (min 16 characters; never commit) |
| `JWT_EXPIRES_IN` | Yes | Token lifetime (e.g. `7d`) |
| `PORT` | Yes | HTTP port (e.g. `4000`; Render overrides automatically) |
| `NODE_ENV` | Optional | `development`, `test`, or `production` (default `development`) |
| `FRONTEND_ORIGIN` / `FRONTEND_URL` | Yes | Allowed CORS origin(s), comma-separated. Wildcard `*` is rejected |
| `SARVAM_API_KEY` | Yes | Sarvam subscription key |
| `SARVAM_BASE_URL` | Yes | e.g. `https://api.sarvam.ai` |
| `SARVAM_STT_MODEL` | Yes | Speech-to-text model (e.g. `saaras:v4`) |
| `SARVAM_CHAT_MODEL` | Yes | Chat / summary / explain model (e.g. `sarvam-105b`) |
| `SARVAM_INTENT_MODEL` | Yes | Intent fallback model (e.g. `sarvam-105b-conversations`) |
| `SARVAM_DECISION_MODEL` | Yes | Secondary safety check model (e.g. `sarvam-prism`) |
| `SARVAM_TTS_MODEL` | Yes | Text-to-speech model (e.g. `bulbul:v4-flash`) |
| `SARVAM_TTS_VOICE` | Yes | Speaker voice matching `SARVAM_TTS_MODEL` |
| `SARVAM_TTS_CLIP_MODEL` | Yes | Optional clip TTS model (e.g. `bulbul:v4-pro`) |
| `SARVAM_TTS_CLIP_VOICE` | Yes | Speaker voice matching `SARVAM_TTS_CLIP_MODEL` |
| `SARVAM_VISION_MODEL` | Yes | Equipment photo vision model (e.g. `gemma4`) |

If any required variable is missing, the backend refuses to start.

### Frontend (`frontend/.env.local` / Vercel)

| Variable | Required | Purpose |
|---|---|---|
| `BACKEND_URL` | Production | Server-only target for Next.js `/api/:path*` rewrite (never exposed to browser). Defaults to `http://localhost:4000`. |

## API Routes (all under `/api`)

| Route | Auth | Purpose |
|---|---|---|
| `GET /api/health` | Public | Server + live MongoDB ping (`200` connected, `503` disconnected) |
| `POST /api/auth/register`, `/login` | Public | Email/password auth; `bcrypt` hashing; JWT in `httpOnly` cookie; signup always creates role `user` |
| `POST /api/auth/logout` | `user`, `admin` | Clear auth cookie |
| `GET / PUT / DELETE /api/me` | `user`, `admin` | Read, update profile, or delete account + workouts + set logs |
| `GET /api/exercises` | `user`, `admin` | List exercise catalog |
| `POST /api/admin/exercises`, `PUT /api/admin/exercises/:id` | `admin` | Manage exercise catalog |
| `POST /api/safety` | `user`, `admin` | Offline keyword rules first, optional `SARVAM_DECISION_MODEL` refinement |
| `POST /api/plan` | `user`, `admin` | Deterministic time-fitted plan + real history progression + optional summary |
| `POST /api/swaps`, `POST /api/workouts/:id/swaps` | `user`, `admin` | Equipment- & pain-filtered exercise swaps |
| `POST /api/explain` | `user`, `admin` | Short beginner-friendly exercise explanation |
| `POST /api/stt` | `user`, `admin` | Speech-to-text (in-memory only, 5 MB limit; audio never stored) |
| `POST /api/intent` | `user`, `admin` | Safety-first deterministic voice intent parsing + model fallback |
| `POST /api/tts` | `user`, `admin` | Text-to-speech synthesis |
| `POST /api/scan` | `user`, `admin` | Equipment photo scan via `SARVAM_VISION_MODEL` (in-memory only, 5 MB limit; photos never stored) |
| `GET /api/workouts/active` | `user`, `admin` | Resume unfinished workout (`>= 12h` idle auto-marked `abandoned`) |
| `GET / POST /api/workouts` | `user`, `admin` | List or create own workouts |
| `GET / PATCH /api/workouts/:id` | `user`, `admin` | Read/update own workout (`stopped` workouts cannot be resumed) |
| `POST /api/workouts/:id/sets`, `PATCH /api/workouts/:id/sets/:setId` | `user`, `admin` | Duplicate-safe set logging (`userId` + `clientEventId` unique index) and corrections/RPE/RIR edits |
| `GET /api/progression`, `GET /api/progression/:exerciseId` | `user`, `admin` | Per-exercise progression recommendations and history trend |

## Running Tests & Build

```powershell
# Backend tests (node:test)
cd backend
node --test tests/base.test.js tests/progression.test.js tests/p0_session_voice.test.js tests/cors_db_health.test.js

# Frontend tests (Vitest) & production build
cd frontend
npx vitest run
npx next build
```

## Safety, Auth & Design Rules

- **Auth:** JWT in an `httpOnly` cookie (`SameSite=Lax`, `Secure` in production). No server sessions. Passwords hashed with `bcrypt` (12 rounds); `passwordHash` is `select: false` and never returned. Roles are strictly `user` and `admin`.
- **Ownership:** Every workout, set log, and progression query filters by `req.user.id` from the verified JWT.
- **Offline safety hard stops:** Chest pain, sharp/stabbing pain, joint instability, dizziness/fainting/trouble breathing immediately end the session with a full-screen warning to seek medical help — even if Sarvam is unreachable. No voice command can lift a safety stop.
- **Mild pain (`modify`):** Avoids/lightens affected areas and offers safer swaps on `/workout` (including via `report_discomfort` voice intent).
- **Deterministic planning & progression:** Code decides time budget, rest, allowed exercises, comeback mode (7+ days away reduces volume and ~10% load), and load progression (never raises load just for finishing; default step `2.5 kg` after 2 clean top-rep sessions with `RIR >= 2` if given and no discomfort). The model never writes to the database or sets training loads.
- **Privacy:** Audio and photos are processed in memory only; pose video stays on the device.

## Deployment (Render + Vercel + MongoDB Atlas)

- **MongoDB Atlas (M0):** One shared Mongoose connection pool per backend process (`maxPoolSize: 10`, `minPoolSize: 0`, `serverSelectionTimeoutMS: 5000`, `socketTimeoutMS: 45000`). Peak connections ≈ `instances × 10`. Seed once with `node src/config/seedExercises.js`.
- **Render (backend):** Root dir `backend`, build `npm install`, start `npm start`, health check `/api/health`. Set `NODE_ENV=production`, `FRONTEND_ORIGIN=https://<your-vercel-domain>`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, and all `SARVAM_*` vars. Render sends `SIGTERM`; `server.js` stops accepting requests, drains ongoing ones (10s timeout), and disconnects MongoDB cleanly.
- **Vercel (frontend):** Root dir `frontend`. Set `BACKEND_URL=https://<your-render-backend-domain>` (no `NEXT_PUBLIC_` prefix). Next.js rewrites `/api/*` to Render so auth cookies stay same-origin.

## Known Limits & Untested Items

- **MediaPipe pose tracking:** Supports `auto_count`, `timed_hold`, and `manual_only` across all 38 exercises (`frontend/lib/vision/exerciseRegistry.ts`). Exercises with occluded/noisy single-camera joints remain `manual_only` rather than faking counts.
- **Rep counting accuracy** has **not** been validated on recorded videos of 3 people yet (target: within 1 in 20 reps).
- **Languages (Saaras v4 & Bulbul v4):**
  - Listen (`saaras:v4`): all **23** Saaras v4 languages (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`, `as-IN`, `ur-IN`, `ne-IN`, `kok-IN`, `ks-IN`, `sd-IN`, `sa-IN`, `sat-IN`, `mni-IN`, `brx-IN`, `mai-IN`, `doi-IN`) + `auto` (`unknown`).
  - Speak (`bulbul:v4-flash`): only the **11** Bulbul-supported languages (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`), using `SARVAM_TTS_VOICE` or optional `SARVAM_TTS_VOICE_<LANG>` env overrides; the other 12 languages display on-screen text only.
  - **Voice commands & safety gating:** Tested pain/stop phrases (native script, romanized, and mixed speech) are active for **English (`en-IN`)**, **Hindi (`hi-IN`)**, **Hinglish**, **Tamil (`ta-IN`)**, **Bengali (`bn-IN`)**, and **Marathi (`mr-IN`)**. All other languages disable voice commands, show a "voice safety unavailable" notice, and keep a visible **Stop** button on screen.
  - **Safety phrases for native-speaker review:**
    - **Hindi / Hinglish:** `सीने में दर्द` / `seene mein dard`, `तेज़ दर्द` / `tez dard`, `चक्कर` / `chakkar aa raha hai`, `उतर गया` / `लचक गया`, `सांस नहीं`
    - **Tamil (`ta-IN`):** `நெஞ்சு வலி` / `nenjil vali` / `chest la vali`, `கடுமையான வலி` / `kuthum vali`, `மூட்டு விலகியது` / `muttu vilagiyathu`, `மயக்கம்` / `mayakkam` / `மூச்சு திணறல்`
    - **Bengali (`bn-IN`):** `বুকে ব্যথা` / `buke byatha` / `chest e betha`, `তীব্র ব্যথা` / `tibro betha`, `জয়েন্ট সরে গেছে` / `pa mochke geche`, `মাথা ঘুরছে` / `matha ghurche` / `শ্বাসকষ্ট`
    - **Marathi (`mr-IN`):** `छातीत दुखते` / `chhatit dukhte`, `तीव्र वेदना` / `jorat dukhte`, `सांधा निखळला` / `pay murgalala`, `चक्कर येते` / `chakkar yete` / `श्वास घ्यायला त्रास`
- **`sarvam-prism` (`/v2/systemone`)** payload shape has not been verified live; offline keyword rules remain the primary safety guard.
- **Offline sync queue:** Active workout snapshot is stored locally, but a full IndexedDB event queue + service worker + `POST /api/sync` are not implemented yet.
- **Trainer review:** Progression defaults (`2.5 kg` step, `RIR >= 2`, `10%` deload) should be reviewed by a qualified trainer.
- **Phone / browser QA:** Live webcam/mic sessions on physical Android/iOS phones over HTTPS and live Vercel→Render cookie auth have not been executed in automated tests.
- **Key rotation:** A previously committed `SARVAM_API_KEY` was removed from tracked docs in Phase 0; revoke it in the Sarvam dashboard and rotate it in local `.env` files and Render.
