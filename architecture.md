# Architecture

## Stack (pin exactly)
| Part | Packages |
|---|---|
| frontend | next 16.5.1, react and react-dom 19.3.1, typescript 5.9.3, tailwindcss 4.3.5, recharts 3.11.3, @mediapipe/tasks-vision 0.10.35 (stretch) |
| backend | Node.js (current LTS), express 5.3.0, mongoose 9.13.6, jsonwebtoken 9.0.3, bcrypt 6.0.0, zod 4.6.7, multer 2.5.0, cookie-parser 1.4.7, express-rate-limit 8.7.6 |
| tests | node:test (backend), vitest 5.1.2 (frontend) |

Database: MongoDB Atlas. Hosting: Vercel (frontend), Render or similar (backend).

## Folders
```
frontend/   app/ components/ lib/{safety,offline,vision}/
backend/    src/{config,models,routes,controllers,middleware,services/sarvam,planner,progression,safety}/
            data/exercises.json  tests/  .env.example
```
The safety rules exist in both apps; the same test phrases must pass in each.

## APIs (all under /api)
| Route | Access | Model variable |
|---|---|---|
| POST /auth/register, /auth/login | public | none |
| POST /auth/logout, GET/PUT/DELETE /me | user, admin | none |
| POST /stt | user, admin | SARVAM_STT_MODEL |
| POST /safety | user, admin | SARVAM_DECISION_MODEL |
| POST /plan, /explain | user, admin | SARVAM_CHAT_MODEL |
| POST /intent | user, admin | SARVAM_INTENT_MODEL |
| POST /tts | user, admin | SARVAM_TTS_MODEL |
| POST /scan | user, admin | SARVAM_VISION_MODEL |
| GET/POST/PATCH /workouts, POST /sync | user, admin (own data only) | none |
| POST/PUT /admin/exercises | admin | none |

## Model settings (`backend/.env.example`)
```
SARVAM_API_KEY=
SARVAM_BASE_URL=https://api.sarvam.ai
SARVAM_STT_MODEL=saaras:v4
SARVAM_CHAT_MODEL=sarvam-105b
SARVAM_INTENT_MODEL=sarvam-105b-conversations
SARVAM_DECISION_MODEL=sarvam-prism
SARVAM_TTS_MODEL=bulbul:v4-flash
SARVAM_TTS_VOICE=simran_en_customer
SARVAM_TTS_CLIP_MODEL=bulbul:v4-pro
SARVAM_TTS_CLIP_VOICE=aparna_en_companion
SARVAM_VISION_MODEL=gemma4
MONGODB_URI=
JWT_SECRET=
JWT_EXPIRES_IN=7d
FRONTEND_ORIGIN=http://localhost:3000
PORT=4000
```
One config file reads these and stops startup if any is missing. Changing a name needs no code change only if the new model accepts the same request format; test after switching. Voices must suit the TTS model.

## Rules of the design
- Code decides time, rest, allowed exercises and hard stops. The model picks IDs from the allowed list and explains them.
- Validate every model response with zod. On failure, use a template plan.

## Security
- Passwords are hashed with bcrypt. A JWT in an httpOnly, Secure, SameSite cookie authenticates requests.
- Next.js rewrites /api to the backend, so the cookie stays same-origin. State-changing requests also check Origin.
- User ID and role come only from the verified JWT. Sign-up always creates `user`.
- Every query filters by the owner. Rate limit login and AI routes; limit upload size.
- Do not store photos or raw audio. Pose video stays in the browser.

## Expanded design
| Module | Job |
|---|---|
| lib/safety | Keyword rules; runs on phone and server; works offline |
| lib/progression | Pure functions with settings in one config file |
| lib/voice | Saaras transcript → intent → validation → action |
| lib/offline | Native IndexedDB cache and event queue; service worker for app screens |
| lib/vision | Squat counting (MediaPipe), on device |

**Voice order:** safety rules first, then simple patterns, then the model. No voice command can lift a safety stop.

**Progression defaults (configurable, to be reviewed by a trainer):**
- Increase by the smallest step (2.5 kg by default) only if every set reached the top of the rep range in 2 sessions, with no discomfort and RIR, if given, of 2 or more.
- Reduce about 10%, rounded to available weights, after missing the minimum reps twice or a 7+ day break.
- Otherwise keep the load. The model only explains the result.

**Sync:** each event has a `client_event_id`. The server ignores repeats. A safety stop always wins a conflict; differing edits of one set are shown to the user.

**AI providers:** hosted AI calls go only to Sarvam, including open models it hosts. MediaPipe runs on the device.
