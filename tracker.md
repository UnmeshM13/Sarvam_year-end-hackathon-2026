# Tracker

**Current phase:** Step 1 (P0) completed; ready for Step 2 (P0: session save, resume, duplicate prevention).
**Today:** Implemented Step 1 (P0): pure configurable progression engine (`backend/src/progression/{config,engine}.js`), `GET /api/progression`, `GET /api/progression/:exerciseId`, `PATCH /api/workouts/:id/sets/:setId`, planner integration using real `SetLog` + `Workout` history + comeback mode, workout UI progression badge/target + skippable once-per-exercise RPE/RIR input, and History UI exercise progression trend chart + expandable session details. Logged/fixed `BUG-002`. 16/16 backend tests, 4/4 frontend Vitest tests, and Next.js production build passed.
**Blockers:** Confirm Bulbul v4 Pro is enabled; confirm which hackathon track; trainer review of progression defaults (`bugs.md` R3).

## Decisions
| Date | Decision | Why |
|---|---|---|
| 2026-12-25 | MediaPipe for pose | Runs in the browser |

| 2026-12-25 | Expanded scope approved; Base step added before P0 | No app exists yet |

| 2026-12-25 | Backend changed to Express, MongoDB, JWT, bcrypt per AGENTS.md; replaces Supabase | User instruction |
| 2026-12-25 | Model names read from .env | User instruction |
