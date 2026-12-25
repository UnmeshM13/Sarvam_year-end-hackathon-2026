# Tracker

**Current phase:** Base, P0 (1–3), and P2 (6: equipment scan & MediaPipe squat counter) complete; P1 (4, 5) and Step 7 remain.
**Today:** Seeded local MongoDB (38 exercises). Fixed Sarvam endpoints (`gemma4` on `/v2/chat/completions`, `sarvam-prism` on `/v2/systemone`, higher `max_tokens` for reasoning model `sarvam-105b`, clean STT MIME + `mode`). Confirmed `bulbul:v4-pro`, `bulbul:v4-flash`, `saaras:v4`, `sarvam-105b`, `sarvam-105b-conversations`, and `gemma4` all return HTTP 200. Allowed `localhost`/`127.0.0.1` in dev `originCheck.js`. Upgraded `MicButton` to encode 16 kHz mono WAV + detect insecure HTTP context. Built `/scan` with `POST /api/scan` (`gemma4`, no photo storage) and on-device MediaPipe squat counter (`@mediapipe/tasks-vision@0.10.35`). Fixed `BUG-003`, `BUG-004`, resolved `R4`. 18/18 backend tests, 7/7 Vitest tests, and Next.js build (9 routes) passed.
**Blockers:** Phone testing over LAN needs HTTPS (or `localhost` on PC) for browser Mic/Camera permissions; confirm hackathon track; trainer review of progression defaults (`bugs.md` R3).

## Decisions
| Date | Decision | Why |
|---|---|---|
| 2026-12-25 | MediaPipe for pose | Runs in the browser |

| 2026-12-25 | Expanded scope approved; Base step added before P0 | No app exists yet |

| 2026-12-25 | Backend changed to Express, MongoDB, JWT, bcrypt per AGENTS.md; replaces Supabase | User instruction |
| 2026-12-25 | Model names read from .env | User instruction |
