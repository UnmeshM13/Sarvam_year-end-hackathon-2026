# PRD: Gym Buddy ("Aaj Kya Karna Hai?")

## Problem (to confirm with 5 gym-goers)
Beginners at local gyms often have no trainer, find English fitness apps hard to use and drop off after a break.

## Users
Adults (18+) training at a gym, comfortable in Hindi, English or Hinglish. Two roles: `user` and `admin` (manages the exercise list). Email and password sign-in.

## MVP
Profile, time-fitted plan with warm-up, voice set logging, rest timer, equipment swaps, pain hard stop, comeback mode, history.

**Stretch:** equipment photo scan, squat counter, more languages.
**Out of scope:** payments, social feed, wearables, medical advice, form checks beyond squats.

## Coaching rules
- Plan fits the available time, including warm-up and rest. Trim volume if needed and say why.
- Short session: one focus or full body. Long: one or two complementary groups, considering recovery.
- Warm-up: 3–7 minutes plus ramp-up sets.
- Rest: longer for heavy compounds, shorter for isolation.
- Swaps use only available equipment or bodyweight, with short form cues.
- Mild pain: avoid or modify the affected exercises.
- Chest pain, sharp or stabbing pain, joint instability, dizziness: stop, tell the user to seek medical help, offer no alternative.
- Food: simple pre/post guidance. No calorie numbers if disordered eating signs appear.
- Missing information: at most 2 questions, or state the assumption and give a plan.

## Acceptance criteria
1. A 20-minute request gives a plan estimated at 20 minutes or less.
2. "Bench 40 kilo 10 reps" is shown for confirmation, then saved.
3. "Bench is busy" returns a swap using listed equipment.
4. "Chest pain" ends the session, even if the AI services are down.
5. After 7+ days away, the next plan has fewer sets and a welcome message.

## Expanded scope (approved, not built)
Base first: the MVP above. Priorities below build on it.

| Priority | Feature | Accepted when |
|---|---|---|
| P0 | Adaptive progression with optional RPE/RIR | Uses real history, gives a reason, never raises load just for finishing |
| P0 | Resume and recovery | Refresh or closing the app keeps saved sets and position; resume or discard offered |
| P0 | Voice intents and correction | Hindi, English, Hinglish; unclear values confirmed; retries make no duplicates |
| P1 | Equipment availability memory | Busy equipment not suggested; expires after 2 hours or when session ends; can be undone |
| P1 | RPE/RIR input | Voice or tap, skippable, asked at most once per exercise |
| P1 | Offline workout | Active plan, logging, timer and safety rules work offline; sync makes no duplicates. AI features need internet |
| P1 | Beginner mode | Short explanation with steps and a picture; nothing long during a set |
| P2 | Equipment recognition | Shows confidence, user can correct, unsupported items handled |
| P2 | Squat counter | Counts full cycles only, manual correction, video stays on device |

RPE/RIR are personal estimates, not medical measurements.
