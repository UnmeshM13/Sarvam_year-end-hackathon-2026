# Bug log

## BUG-000: title
- Status: open / fixed
- Device and browser:
- Steps to reproduce:
- Expected / actual:
- Console or server error (no keys or personal data):
- Sarvam request_id:
- Affected files:
- Root cause and fix:

## Known design risks (no code bugs yet)
- R1, open: safety keywords need more Hindi and regional phrases, plus handling of speech-to-text mistakes.
- R2, open: offline safety covers typed or tapped reports; Saaras voice needs internet.
- R3, open: progression defaults need review by a qualified trainer.
- R4, resolved (2026-12-25): `bulbul:v4-pro` (`aparna_en_companion`) returned HTTP 200 on `/text-to-speech`.

## BUG-003: Exercises collection empty in local MongoDB
- Status: fixed
- Device and browser: Windows / local MongoDB `localhost:27017`
- Steps to reproduce: Connect to local MongoDB without seeding.
- Expected / actual: Expected 38 exercises in DB; found `0`.
- Console or server error (no keys or personal data): n/a
- Sarvam request_id: n/a
- Affected files: `backend/src/config/seedExercises.js`
- Root cause and fix: Seed script had not been run against local MongoDB. Ran `node src/config/seedExercises.js` (seeded 38 exercises).

## BUG-004: Voice STT/mic & camera fail on insecure HTTP LAN origin + `originCheck` blocks `localhost` + Sarvam `v1` vs `v2` mismatch
- Status: fixed
- Device and browser: Windows / browser at `http://192.168.1.2:3000` and `http://localhost:3000`
- Steps to reproduce: Open app over `http://192.168.1.2:3000` and tap Mic or Camera; or open `http://localhost:3000` while `FRONTEND_ORIGIN=http://192.168.1.2:3000`; or call Sarvam `gemma4` / `sarvam-prism` on `/v1/chat/completions`.
- Expected / actual: Voice transcription, chat summary, vision scan, and CV squat counter should work. Instead: (a) browsers disable `navigator.mediaDevices.getUserMedia` on non-localhost HTTP; (b) `originCheck` returned 403 for `localhost:3000`; (c) `MicButton` sent raw WebM/Opus without WAV normalization or secure-context warning; (d) `sarvam-105b` returned `content: null` when `max_tokens` was too small; (e) `gemma4` returned HTTP 400 on `/v1/chat/completions`; (f) `/scan` CV page and `POST /api/scan` were not built yet.
- Console or server error (no keys or personal data): `body.model : Value error, Input 'gemma4' should be one of sarvam-105b, sarvam-105b-conversations`
- Sarvam request_id: `20261225_f761a2db-0634-48e6-a9c3-ee354e98899f`
- Affected files: `backend/src/services/sarvam/client.js`, `backend/src/controllers/scanController.js`, `backend/src/controllers/planController.js`, `backend/src/controllers/voiceController.js`, `backend/src/middleware/originCheck.js`, `frontend/components/MicButton.tsx`, `frontend/components/BottomNav.tsx`, `frontend/lib/vision/squatCounter.ts`, `frontend/app/scan/page.tsx`
- Root cause and fix: Fixing all of the above: switching vision/decision to verified Sarvam endpoint, increasing `max_tokens` for reasoning model `sarvam-105b`, converting mic audio to 16 kHz mono WAV in browser with clear secure-context fallback guidance, allowing `localhost`/`127.0.0.1` origins in non-prod only, adding `POST /api/scan` (no photo stored), and implementing `/scan` with on-device MediaPipe squat counter + equipment scan.

## BUG-001: Next.js 16 Turbopack build fails due to `"type": "commonjs"` from `npm init -y`
- Status: fixed
- Device and browser: Windows / Node v24.22.1 / npm 11.19.1
- Steps to reproduce: Run `npx next build` in `frontend/` after `npm init -y`.
- Expected / actual: Expected clean production build; actual failed with 19 errors saying `Specified module format (CommonJs) is not matching the module format of the source code (EcmaScript Modules)`.
- Console or server error (no keys or personal data): `Error: Specified module format (CommonJs) is not matching the module format of the source code (EcmaScript Modules)`
- Sarvam request_id: n/a
- Affected files: `frontend/package.json`
- Root cause and fix: npm 11 writes `"type": "commonjs"` by default on `npm init -y`. Switched `frontend/package.json` to `"type": "module"` using `npm pkg set type=module`.

## BUG-002: `base.test.js` timed out on `POST /api/plan` after adding real `SetLog` history lookup
- Status: fixed
- Device and browser: Windows / Node v24.22.1
- Steps to reproduce: Run `node --test tests/base.test.js tests/progression.test.js` in `backend/`.
- Expected / actual: Expected `POST /api/plan` to return 200; actual returned 500 after 10s Mongoose buffering timeout on `setlogs.find()`.
- Console or server error (no keys or personal data): `MongooseError: Operation setlogs.find() buffering timed out after 10000ms`
- Sarvam request_id: n/a
- Affected files: `backend/tests/base.test.js`
- Root cause and fix: `planController.generatePlan` now queries `SetLog.find` for real progression history, but the in-memory stub in `base.test.js` only stubbed `SetLog.findOne` and `SetLog.create`. Adding `SetLog.find` to the stub and restoring it in `finally`.
