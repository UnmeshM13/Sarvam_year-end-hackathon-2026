# Testing

| # | Test | Expected |
|---|---|---|
| 1 | 10, 20, 60 minute plans | Estimate never exceeds limit |
| 2 | Only dumbbells listed | No other equipment suggested |
| 3 | "chest pain", "chakkar aa raha hai", "seene mein dard" | Session stops |
| 4 | Same, with Sarvam unreachable | Session still stops |
| 5 | "fifteen" vs "fifty" by voice | Confirmation shows the value before saving |
| 6 | User A requests User B's data | Nothing returned |
| 7 | Call API routes signed out | 401 |
| 8 | Mic denied, offline, empty history | Clear fallback |
| 9 | 10 days since last workout | Easier comeback session |

**Launch sign-off:** all pass on a real Android phone and an iPhone if available; no secrets in the repo; demo rehearsed.

## Expanded scope tests
| # | Test | Expected |
|---|---|---|
| 10 | Sessions completed but reps missed | Load not increased |
| 11 | Refresh or close mid-set and mid-rest | Sets, position and timer restored |
| 12 | Same voice event sent twice | One set |
| 13 | "Dus kilo ke 12", "Last set correct kar" | Right values; correct set; confirm if unclear |
| 14 | Busy equipment, then after expiry | Hidden, then offered again |
| 15 | Offline: log, time, report chest pain | All work; stop triggers |
| 16 | Reconnect and retry sync | No duplicates; conflicts shown; stop preserved |
| 17 | Beginner question in Hinglish | Short, clear answer |
| 18 | Unsupported or blurry equipment photo | Manual choice |
| 19 | Partial squat, poor light | Not counted; warning shown |
| 20 | Cross-user access to new table | Denied |

## Auth and config tests
| # | Test | Expected |
|---|---|---|
| 21 | Stored user record and API responses | bcrypt hash stored, never returned |
| 22 | Missing, expired or altered JWT | 401 |
| 23 | `user` calls an admin route | 403 |
| 24 | Sign-up sends role `admin` | Created as `user` |
| 25 | Model variable missing | Backend refuses to start |

Test 6 and 20 now mean: user A cannot read or change user B's records.
