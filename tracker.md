# Tracker

**Current phase:** All P0 steps complete (Base, 1, 2, 3)! Ready for Step 4 (P1: equipment memory, beginner mode) or Step 7 (validation, deploy, demo).
**Today:** Completed Step 2 (P0: session save, pause/resume/discard, 12h auto-abandon, `restEndsAt` & position restore, stable `clientEventId` duplicate prevention) and Step 3 (P0: Devanagari Hindi/Hinglish/English intents, ambiguous value warnings, safety-override block, old-vs-new correction confirmation sheet). 18/18 backend tests, 4/4 frontend Vitest tests, and Next.js production build passed.
**Blockers:** Confirm Bulbul v4 Pro is enabled; confirm which hackathon track; trainer review of progression defaults (`bugs.md` R3).

## Decisions
| Date | Decision | Why |
|---|---|---|
| 2026-12-25 | MediaPipe for pose | Runs in the browser |

| 2026-12-25 | Expanded scope approved; Base step added before P0 | No app exists yet |

| 2026-12-25 | Backend changed to Express, MongoDB, JWT, bcrypt per AGENTS.md; replaces Supabase | User instruction |
| 2026-12-25 | Model names read from .env | User instruction |
