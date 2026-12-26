# CV Pose Detection Troubleshooting Guide

## Current Implementation Status
✅ **CV/pose detection IS implemented** in `frontend/app/scan/page.tsx` (lines 52-627)  
✅ **MediaPipe squat counter** is working on-device with MediaPipe (`@mediapipe/tasks-vision@0.10.35`)

## Why Pose Might Not Be Detected or Showing

### 1. Camera Not Active
**Symptom:** Message "Camera is off. Tap Start Camera below." appears  
**Cause:** `cameraActive` state is false (line 59 in page.tsx)  
**Check:**
- Are you on the **Squat Counter tab**? (Line 432: `setTab("squats")`)
- Has the camera been started with **Start Camera** button?

### 2. Insecure Context (HTTP vs HTTPS)
**Symptom:** Error about secure browser connection  
**Check:** Look at line 198 in page.tsx:
```typescript
if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
```
- Must run on **HTTPS** OR **localhost** (http://localhost:3000)
- Phone Link mirroring may not work reliably

### 3. MediaPipe Model Loading Issues
**Symptom:** No skeleton drawn after starting camera  
**Check:** Lines 259-276 in page.tsx show model loading logic
- First call to `startSquatCamera()` loads the MediaPipe model (line 265)
- Model is cached in `landmarkerRef.current` for subsequent calls

### 4. No Person Detected / Visibility Threshold Not Met
**Symptom:** Camera active but no pose drawn  
**Cause:** The person in camera frame doesn't meet visibility requirements  
**Check lines 137-143 in squatCounter.ts:**
```typescript
if (bestVis < SQUAT_THRESHOLDS.minVisibility) { // minVisibility = 0.5
  return { ...prev, visible: false, warning: "Poor visibility or low light..." };
}
```

### 5. Lighting / Position Issues
**Symptom:** Warning about lighting or poor visibility  
**Check squatCounter.ts line 69:**
- Stand back so shoulders, hips, knees, and ankles are visible
- Good lighting is needed for MediaPipe landmarks to work

## Debugging Steps

1. **Open browser DevTools Console** (F12)
2. **Start Camera** button click
3. Check for errors in console:
   - Model loading errors from MediaPipe
   - Permission denied messages
   - Network errors when fetching pose model

4. **Verify camera is requesting correctly:**
   - Should see "Camera is off" message initially (if `cameraActive === false`)
   - After successful start, should see video + optional skeleton overlay

## Expected Behavior

Once camera starts and MediaPipe model loads:
- Video feed should play from rear/facing camera (line 245)
- Skeleton should draw over person if detected (lines 328-353 in page.tsx)
- Count increments with full reps
- Posture cues appear as needed

## Known Issues from bugs.md

- **BUG-004:** Fixed `originCheck` to allow localhost origins, fixed STT MIME + camera issues  
- Line 200-207: Phone Link mirroring may have camera issues  
- Model loading happens in background on first camera start

## Files Involved
- `frontend/app/scan/page.tsx` - Main CV implementation (P2 feature per prd.md)
- `frontend/lib/vision/squatCounter.ts` - Pose detection logic with visibility thresholds
- `backend/services/sarvam/client.js` - For `/api/tts` voice coach integration

## Testing Checklist
- [ ] Running on http://localhost:3000 or HTTPS
- [ ] On Squat Counter tab (not Equipment Scan)
- [ ] Camera permission granted in browser
- [ ] Adequate lighting and person fully visible in frame
- [ ] Browser DevTools console shows no errors
