# Gym Buddy ("Aaj Kya Karna Hai?")

A multilingual, voice-first fitness coach for **Gym and Home workouts** (with or without equipment), powered by Sarvam AI and on-device MediaPipe pose tracking.

- **Track:** Hit the Gym, Resolution 02 (build a fitness or health habit app)
- **Live App:** https://sarvam-year-end-hackathon-2026.vercel.app/
- **Demo Video:** https://youtu.be/-YgSUSoHrxs

---

## Problem

Most fitness apps assume fluent English typing, rigid 60-minute gym routines, and constant screen tapping between sets. People working out at home with minimal gear, switching between gym and home, or preferring Hindi, Hinglish, Tamil, Bengali, or Marathi often quit when planning, logging sets, and checking form feel slow or unsafe.

## What It Does

- **Voice-First Start:** Say where you are (**gym** or **home**), how much **time** you have (10–60 min), available **equipment**, and any **pain**. Sarvam transcribes and extracts fields, safety rules run first, you confirm, and the app builds a time-fitted plan and reads it aloud.
- **Gym & Home Modes:** Switch anytime between gym machines/weights and home equipment (including bodyweight-only), plus a confirmable **equipment photo scan**.
- **Active Workout & Voice Logging:** Log sets by voice (`"40 kg, 10 reps"`) or tap, swap exercises with server-side persistence, view progression advice, dictate a post-workout journal, and trigger a visible **Stop** button anytime.
- **On-Device Camera Pose Tracking:** MediaPipe tracks 38 exercises (`auto_count`, `timed_hold`, or `manual_only`) with automatic set saving, undo, and prioritized spoken form cues.
- **Budget Diet Plan & Supplements:** Computes Indian protein targets, costs, and totals from default estimates or private local price overrides (latest plan saved per user), respects `hideCalories`, and includes a food-first supplements guide.
- **Offline-First Safety & 18+ Gate:** Deterministic safety rules stop workouts on chest pain, sharp/stabbing pain, joint instability, dizziness, or breathing trouble before any AI call, and cannot be overridden. Product routes enforce an 18+ check from the database.
- **Dark & Light Themes:** Dark default with a Light mode toggle in Settings.
- **Beta Feedback (write-only):** Signed-in non-demo users can send up to 500 characters of feedback from Settings (`POST /api/feedback`, rate-limited, never exposed via API).
- **Feedback Triage CLI:** Run `node backend/scripts/summariseFeedback.js` to send anonymised feedback text (no names, emails, or user IDs) as untrusted data to Sarvam 105B and print a prioritised list of fixes.

## How It Builds a Fitness Habit

- **Weekly Goal, Streaks & Rest Days:** Pick workout days, preferred time, and time zone. Planned rest days never break your streak.
- **Missed-Week Comeback:** After a missed week, the app offers an easier 10-minute restart without shaming.
- **In-App Missed-Workout Reminders:** Reminds you of missed planned days with a quick 10-minute start or dismiss option.
- **History Calendar & Edit Window:** Month grid showing done, partly done, missed, and rest days (icons + legend, not color alone). Missed days can be logged or edited until 11:59 pm the next day in your time zone.
- **Progress Stats & AI Notes:** Automatically saves structured workout stats, updates charts, suggests adaptive progression (reps/weight for weighted moves, seconds for timed holds), and generates a short progress note.
- **Weekly Check-In *(optional)*:** Opt-in weekly summary using anonymized workout stats only.

## Try the Demo Account

1. Open `/login` or `/register` on the live app.
2. Click **Try demo (Gym + Home history)** (`POST /api/auth/demo`).
3. Explore **Today**, **Workout**, **Scan**, **Diet**, **Supplements**, **History**, and **Settings** with pre-loaded Gym and Home workout history.
4. Use **Reset demo data** on `/` or `/settings` anytime to reset only the demo account.
5. Demo AI requests are rate-limited to **10 requests/min** (registered accounts get **30 requests/min**).

## Sarvam Products & Models Used

All Sarvam API keys, base URLs, models, and voices stay strictly on the backend (`backend/.env`).

### Core (Active)

| Sarvam Product / Model | Env Variable(s) | Where Used | What It Does |
|---|---|---|---|
| **Saaras v4 (STT)** | `SARVAM_STT_MODEL` | [client.js](backend/src/services/sarvam/client.js), [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/stt`) | Transcribes mic audio (in-memory only, 5 MB limit; never stored) across 23 Indian languages + `auto` |
| **Sarvam 105B (Chat)** | `SARVAM_CHAT_MODEL` | [planController.js](backend/src/controllers/planController.js) (`POST /api/plan`), [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/explain`) | Generates beginner-friendly exercise explanations, plan speech summaries, and progress notes (planner math stays deterministic) |
| **Sarvam 105B Conversations (Intent)** | `SARVAM_INTENT_MODEL` | [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/intent`, `POST /api/voice/start`) | Fallback extraction for voice set logging and Voice-First Start after offline safety rules and deterministic parsing |
| **Sarvam Prism (Decisions API `/v2/systemone`)** | `SARVAM_DECISION_MODEL` | [evaluate.js](backend/src/safety/evaluate.js), [safetyController.js](backend/src/controllers/safetyController.js), [planController.js](backend/src/controllers/planController.js), [workoutController.js](backend/src/controllers/workoutController.js) | Secondary safety triage on pain notes (`POST /v2/systemone`); can only escalate to `stop`, never override local `stop` rules |
| **Bulbul v4 (TTS)** | `SARVAM_TTS_MODEL`, `SARVAM_TTS_VOICE`, `SARVAM_TTS_CLIP_MODEL`, `SARVAM_TTS_CLIP_VOICE` | [voiceController.js](backend/src/controllers/voiceController.js) (`POST /api/tts`) | Reads workout plans, rep counts, and form/safety cues aloud in the 11 Bulbul-supported languages |
| **Gemma 4 (Vision)** | `SARVAM_VISION_MODEL` | [scanController.js](backend/src/controllers/scanController.js) (`POST /api/scan`) | Identifies gym/home equipment from an in-memory photo (5 MB limit; never stored) for user confirmation |

### Optional (Disabled Unless Env Vars Are Set)

| Sarvam Product / Model | Env Variable(s) | Where Used | What It Does |
|---|---|---|---|
| **Translation (Mayura / Sarvam Translate)** | `SARVAM_TRANSLATE_ENABLED`, `SARVAM_TRANSLATE_MODEL`, `SARVAM_TRANSLATE_FALLBACK_MODEL` | [translationService.js](backend/src/services/translationService.js) | Translates progress notes and diet explanations (`mayura:v1` / `sarvam-translate:v1`) preserving numbers; never translates safety messages |
| **Dictate** | `SARVAM_DICTATE_ENABLED`, `SARVAM_DICTATE_MODEL` | [journalController.js](backend/src/controllers/journalController.js) (`POST /api/workouts/:id/journal/dictate`) | Post-workout journal dictation; safety rules run on both raw and edited text |
| **Document AI** | `SARVAM_DOC_AI_ENABLED` | [physioController.js](backend/src/controllers/physioController.js) (`POST /api/physio/extract`) | Extracts movements to avoid from PDF/photo physio notes (in-memory only, explicit consent); only user-confirmed items add restrictions |
| **Content Studio / Dubbing** *(manual CLI)* | `SARVAM_DUBBING_ENABLED` | [dubDemos.js](backend/scripts/dubDemos.js) | Manually dubs local licensed `.mp4` demos into `hi-IN`, `ta-IN`, `bn-IN`, `mr-IN` |
| **Weekly Check-In (Managed Agents)** | `SARVAM_MANAGED_AGENTS_BASE_URL`, `SARVAM_WEEKLY_AGENT_ID` | [checkinController.js](backend/src/controllers/checkinController.js) (`POST /api/checkin/weekly`) | Opt-in weekly summary sending anonymized workout stats only |

### Disabled

- **Missed-workout outbound phone calls (Voice Agents):** Disabled (`OUTBOUND_CALLS_COMING_SOON = true` in [reminderService.js](backend/src/services/reminderService.js)). Users see it marked as coming soon, and in-app reminders handle missed days instead.

## Languages

- **UI Localization:** English (`en-IN`), Hindi (`hi-IN`), Hinglish (`hinglish`), Tamil (`ta-IN`), Bengali (`bn-IN`), and Marathi (`mr-IN`). Other languages fall back to English with a visible note.
- **STT (`saaras:v4`):** 23 Indian languages + `auto`.
- **TTS (`bulbul:v4`):** 11 languages (`en-IN`, `hi-IN`, `bn-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `mr-IN`, `od-IN`, `pa-IN`, `ta-IN`, `te-IN`); other languages show on-screen text.
- **Safety-Gated Voice Commands & Spoken Camera Form Cues:** Enabled for English, Hindi, Hinglish, Tamil, Bengali, and Marathi. Other languages keep voice commands off and display a visible **Stop** button. Pre-written safety messages are never live-translated.

## How to Run Locally

### Prerequisites

- Node.js 18+
- MongoDB (local or MongoDB Atlas)
- A Sarvam AI API key

### 1. Backend

**macOS / Linux:**
```bash
cd backend
npm install
cp .env.example .env   # fill in MONGODB_URI, JWT_SECRET, SARVAM_API_KEY
node src/config/seedExercises.js
npm run dev
```

**Windows (PowerShell):**
```powershell
cd backend
npm install
Copy-Item .env.example .env   # fill in MONGODB_URI, JWT_SECRET, SARVAM_API_KEY
node src/config/seedExercises.js
npm run dev
```

### 2. Frontend

**macOS / Linux:**
```bash
cd frontend
npm install
cp .env.example .env.local   # default BACKEND_URL=http://localhost:4000
npm run dev
```

**Windows (PowerShell):**
```powershell
cd frontend
npm install
Copy-Item .env.example .env.local   # default BACKEND_URL=http://localhost:4000
npm run dev
```

Open `http://localhost:3000` (browsers require `localhost` or HTTPS for mic/camera `getUserMedia` access).

### 3. Tests & Build

**macOS / Linux:**
```bash
(cd backend && npm test)
(cd frontend && npx vitest run && npx next build)
```

**Windows (PowerShell):**
```powershell
cd backend; npm test
cd ..\frontend; npx vitest run; npx next build
```

## Environment Variables & Deployment

- **Backend (`backend/.env`):** Required — `MONGODB_URI`, `JWT_SECRET` (16+ chars), `JWT_EXPIRES_IN`, `PORT`, `NODE_ENV`, `FRONTEND_ORIGIN` (no `*` wildcard), `SARVAM_API_KEY`, `SARVAM_BASE_URL`, `SARVAM_STT_MODEL`, `SARVAM_CHAT_MODEL`, `SARVAM_INTENT_MODEL`, `SARVAM_DECISION_MODEL`, `SARVAM_TTS_MODEL`, `SARVAM_TTS_VOICE`, `SARVAM_TTS_CLIP_MODEL`, `SARVAM_TTS_CLIP_VOICE`, `SARVAM_VISION_MODEL`. Optional feature flags are documented in `backend/.env.example`.
- **Frontend (`frontend/.env.local` / Vercel):** `BACKEND_URL` (server-side only; rewrites `/api/:path*` so `httpOnly` JWT cookies stay same-origin).
- **Hosting:** Backend on Render ([render.yaml](render.yaml), `healthCheckPath: /api/health`), database on MongoDB Atlas (`maxPoolSize: 10` shared pool), frontend on Vercel (`rootDir: frontend`).

## Limitations

- **Missed-workout phone calls are disabled:** Marked as coming soon (`OUTBOUND_CALLS_COMING_SOON = true`). In-app reminders are active for all users.
- **Full offline sync is not built:** Active workout snapshots are cached in `localStorage`, but there is no IndexedDB/service-worker background sync queue.
- **Pending review / benchmarking:** Tamil, Bengali, and Marathi camera form cues and safety phrases are pending native-speaker review. MediaPipe rep-counting accuracy has not yet been benchmarked on recorded videos of multiple people.
