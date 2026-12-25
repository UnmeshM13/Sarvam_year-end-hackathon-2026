# User flows

| Route | Screen | Empty state | Error state |
|---|---|---|---|
| /register | Email and password | n/a | Show reason, keep email |
| /login | Email and password | n/a | "Email or password is wrong" |
| /onboarding | Age 18+, goal, equipment, diet | Preset equipment list | Keep typed values |
| / | Today: time, pain, mic | "Make your first plan" | Offer template plan |
| /workout | Warm-up, sets, timer, swap, stop | Link back to Today | Type the set if voice fails |
| /history | Past sessions, chart | "No workouts yet" + Today button | Retry |
| /settings | Edit profile, delete data | n/a | Retry |
| /scan (stretch) | Photo, confirm list | Manual checklist | Manual checklist |

## Main flow
Register or sign in → onboarding (once) → Today → safety check → plan → workout → confirm each set → finish → history.

## Special cases
- Hard stop: full-screen message to stop and seek medical help. Only button: End session.
- Mic denied: show text input.
- Under 18: explain the app is for adults.
- Every button must have a working action. Hide unfinished features.

## Added flows
- **Progression:** plan request → read history → rules pick load → show reason → user may change it.
- **Recovery:** open app → unfinished session found → Resume or Discard. Paused means the user chose to pause; abandoned means discarded or untouched for 12 hours. Sets are kept. Rest timer is recalculated from its saved end time.
- **Voice correction:** "Nahi, 8 reps the" → show old and new value for the latest set → confirm → update.
- **Equipment busy:** mark unavailable → offer swap with the same movement → "Mark available" undoes it.
- **Offline:** banner shows Offline → log and time as usual → AI buttons disabled with a note → sync on reconnect.
- **Beginner:** tap "What is this?" or ask → short steps and picture → back to workout.
- **Recognition:** photo → result with confidence → confirm or correct → compatible exercises.
- **Squats:** camera permission → body visible check → count → edit count → save.
- **Safety:** any screen or command → stop screen → End session only.

Admin has no separate screen in the MVP; exercise changes use the admin API. An expired token returns to /login and keeps unsynced offline data.
