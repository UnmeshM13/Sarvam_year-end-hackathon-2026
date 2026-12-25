# Design system

| Token | Hex |
|---|---|
| background | #0F1115 |
| surface | #1A1E26 |
| text | #F5F7FA |
| muted text | #A7B0BE |
| primary (dark text #0F1115) | #B8F34A |
| danger (dark text #0F1115) | #FF6B6B |
| border | #2C323D |

- Fonts: Inter, with Noto Sans Devanagari for Hindi.
- Sizes: 14, 16, 20, 28, 40 (timer).
- Spacing: 4, 8, 12, 16, 24, 32. Radius 12.
- Mobile first, max width 480 px, tap targets at least 48 px.
- Components: Button, Card, MicButton, SetRow, Timer, Alert. Reuse them.
- Show status with text or icons, not colour alone.

## Added states
- Banners: Offline, Syncing, Sync failed (with Retry).
- Resume card with Resume and Discard.
- Confirmation sheet showing old and new set values.
- "Unavailable" label on equipment, with undo.
- Beginner toggle in Settings.
- Camera screens: permission, poor visibility, low confidence.
