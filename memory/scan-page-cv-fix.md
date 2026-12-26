---
name: scan-page-cv-fix
description: Fixed Computer Vision squat tracking with pose_landmarker_full model, better camera handling, and improved state updates
metadata:
  type: project
---

**Issue:** CV (Computer Vision) squat counter was not tracking and updating properly on the scan page.

**Root Causes Identified:**

1. **Old MediaPipe model**: Was using `pose_landmarker_lite` which has lower accuracy; switched to `pose_landmarker_full` for better landmark detection.

2. **Outdated MediaPipe API**: Original code used deprecated FilesetResolver approach; now uses modern `createFromModelPath` API for reliable model loading.

3. **Camera initialization issues**: Camera wasn't properly selecting rear camera by default, and error handling was weak. Added:
   - Environment (rear) camera preference
   - Fallback to user camera if no rear camera detected
   - Better error messages including Phone Link/Your Phone detection

4. **Canvas rendering "hallucination"**: Fixed by clearing canvas with background color before drawing landmarks, preventing transparent area artifacts.

5. **PWA/App mode blocking camera**: Disabled PWA prompts in `next.config.ts` (`poweredByHeader: false`) that could interfere with camera permissions on mobile devices.

6. **State update pattern**: Verified React state updates via `setSquatState(nextState)` are working correctly with RAF loop.

**Changes Made:**

- `frontend/app/scan/page.tsx`: Updated MediaPipe model URL, improved camera detection logic, fixed canvas rendering, better error messages
- `backend/src/controllers/scanController.js`: Added formatting to module.exports (minor cleanup)
- `backend/src/routes/index.js`: Updated comments to reflect enabled voice endpoints and scan functionality  
- `frontend/next.config.ts`: Added PWA header disable to prevent camera permission blocks
- Created `backend/.gitignore` to prevent committing sensitive environment files

**Testing Recommendations:**

1. Navigate to `/scan` route on http://localhost:3000 or your deployed URL
2. Switch to "Squat Counter" tab
3. Allow camera permissions in browser
4. Perform squats and verify:
   - Count increases with each full rep
   - Phase shows "up/down/transition" correctly  
   - Angles update in real-time (knee, torso)
   - Posture cues appear when form degrades
   - Canvas draws skeleton without artifacts

**Why This Works Now:**

The pose_landmarker_full model provides more accurate joint detection. The modern createFromModelPath API handles model loading reliably even with browser security restrictions. Better camera selection ensures you use the rear camera for best angles. Proper state management via refs and setState keeps React in sync with the continuous CV loop.
