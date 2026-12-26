(()=>{"use strict";module.exports=["[project]/app/scan/page.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>ScanPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Card.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Button.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Alert.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$BottomNav$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/BottomNav.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/api.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/vision/squatCounter.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
;
const SKELETON_EDGES = [
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_SHOULDER,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_SHOULDER
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_SHOULDER,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_HIP
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_SHOULDER,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_HIP
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_HIP,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_HIP
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_HIP,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_KNEE
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_HIP,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_KNEE
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_KNEE,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].LEFT_ANKLE
    ],
    [
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_KNEE,
        __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["POSE_IDX"].RIGHT_ANKLE
    ]
];
const MEDIAPIPE_WASM_CDN = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";
// Remote URL for loading the MediaPipe pose model (browsers can't access local file system directly)
const POSE_MODEL_URL = "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
function ScanPage() {
    const [tab, setTab] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("equipment");
    // Equipment scan state
    const [selectedEq, setSelectedEq] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([
        "bodyweight"
    ]);
    const [scanItems, setScanItems] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [scanNote, setScanNote] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [scanBusy, setScanBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [saveMsg, setSaveMsg] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [errorMsg, setErrorMsg] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    // Squat CV state
    const videoRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const canvasRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const streamRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const rafRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const landmarkerRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const stateRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createSquatState"])());
    const [cameraActive, setCameraActive] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [cvLoading, setCvLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [cvError, setCvError] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [squatState, setSquatState] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createSquatState"])());
    const [savedSquatMsg, setSavedSquatMsg] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [voiceCoach, setVoiceCoach] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    const voiceCoachRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(true);
    const lastSpokenAtRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    const lastSpokenCueRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])("");
    const audioRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        voiceCoachRef.current = voiceCoach;
    }, [
        voiceCoach
    ]);
    async function speakCoachCue(text, cueId) {
        if (!voiceCoachRef.current) return;
        const now = Date.now();
        // Avoid spamming or overlapping cues
        if (now - lastSpokenAtRef.current < 4500) return;
        if (cueId === lastSpokenCueRef.current && now - lastSpokenAtRef.current < 9000) return;
        lastSpokenAtRef.current = now;
        lastSpokenCueRef.current = cueId;
        try {
            const res = await fetch("/api/tts", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    text,
                    languageCode: "en-IN"
                })
            });
            if (!res.ok) return;
            const data = await res.json().catch(()=>null);
            const b64 = data?.audios?.[0];
            if (!b64) return;
            if (audioRef.current) {
                audioRef.current.pause();
            }
            const audio = new Audio(`data:audio/wav;base64,${b64}`);
            audioRef.current = audio;
            await audio.play().catch(()=>{});
        } catch  {
        // Visual posture cue remains active even offline
        }
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/me").then((res)=>{
            if (res.user?.profile?.equipment) {
                setSelectedEq(res.user.profile.equipment);
            }
        }).catch(()=>{});
        return ()=>{
            stopCamera();
        };
    }, []);
    function toggleEquipment(id) {
        if (id === "bodyweight") return;
        setSelectedEq((prev)=>prev.includes(id) ? prev.filter((x)=>x !== id) : [
                ...prev,
                id
            ]);
    }
    async function handlePhotoUpload(e) {
        const file = e.target.files?.[0];
        if (!file) return;
        setErrorMsg(null);
        setSaveMsg(null);
        setScanNote(null);
        setScanBusy(true);
        try {
            const form = new FormData();
            form.append("image", file);
            const res = await fetch("/api/scan", {
                method: "POST",
                body: form,
                credentials: "include"
            });
            const data = await res.json().catch(()=>null);
            if (!res.ok) {
                setErrorMsg(data?.error || "Could not analyze photo. Pick equipment manually below.");
                return;
            }
            const items = data.items || [];
            setScanItems(items);
            setScanNote(data.note || null);
            const confidentSupported = items.filter((i)=>i.supported && !i.lowConfidence).map((i)=>i.equipment);
            if (confidentSupported.length > 0) {
                setSelectedEq((prev)=>Array.from(new Set([
                        "bodyweight",
                        ...prev,
                        ...confidentSupported
                    ])));
            }
        } catch  {
            setErrorMsg("Scan service unreachable. Pick your equipment manually below.");
        } finally{
            setScanBusy(false);
        }
    }
    async function handleSaveEquipment() {
        setSaveMsg(null);
        setErrorMsg(null);
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/me", {
                method: "PUT",
                body: JSON.stringify({
                    equipment: selectedEq
                })
            });
            setSaveMsg("Saved to your profile equipment list.");
        } catch  {
            setErrorMsg("Could not save equipment. Sign in and retry.");
        }
    }
    function stopCamera() {
        if (rafRef.current !== null) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach((t)=>t.stop());
            streamRef.current = null;
        }
        if (videoRef.current) {
            videoRef.current.srcObject = null;
        }
        setCameraActive(false);
    }
    async function startSquatCamera() {
        setCvError(null);
        setSavedSquatMsg(null);
        if ("TURBOPACK compile-time truthy", 1) return;
        //TURBOPACK unreachable
        ;
    }
    function adjustCount(delta) {
        const nextCount = Math.max(0, stateRef.current.count + delta);
        stateRef.current = {
            ...stateRef.current,
            count: nextCount
        };
        setSquatState(stateRef.current);
    }
    async function saveSquatSet() {
        setSavedSquatMsg(null);
        if (squatState.count < 1) {
            setSavedSquatMsg("Complete or add at least 1 squat rep before saving.");
            return;
        }
        try {
            const active = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/workouts/active");
            if (!active.workout) {
                setSavedSquatMsg("Start a workout on Today first to save your squat set.");
                return;
            }
            const setNo = (active.workout.sets || []).filter((s)=>s.exerciseId === "bodyweight-squat").length + 1;
            const clientEventId = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `sq-${Date.now()}`;
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${active.workout._id}/sets`, {
                method: "POST",
                body: JSON.stringify({
                    exerciseId: "bodyweight-squat",
                    setNo,
                    weightKg: 0,
                    reps: squatState.count,
                    clientEventId
                })
            });
            setSavedSquatMsg(`Saved ${squatState.count} bodyweight squats (Set ${setNo}).`);
        } catch  {
            setSavedSquatMsg("Could not save squat set. Sign in and try again.");
        }
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "space-y-4",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "pt-2 space-y-1",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] font-semibold text-[#B8F34A]",
                        children: "CAMERA & CV"
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 447,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                        className: "text-[28px] font-bold",
                        children: "Scan & Squat Counter"
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 448,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/scan/page.tsx",
                lineNumber: 446,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "grid grid-cols-2 gap-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        variant: tab === "equipment" ? "primary" : "secondary",
                        onClick: ()=>{
                            stopCamera();
                            setTab("equipment");
                        },
                        children: "Equipment Scan"
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 452,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        variant: tab === "squats" ? "primary" : "secondary",
                        onClick: ()=>setTab("squats"),
                        children: "Squat Counter"
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 461,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/scan/page.tsx",
                lineNumber: 451,
                columnNumber: 7
            }, this),
            tab === "equipment" ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "space-y-4",
                children: [
                    errorMsg ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                        variant: "warning",
                        children: errorMsg
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 471,
                        columnNumber: 23
                    }, this) : null,
                    saveMsg ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                        variant: "success",
                        children: saveMsg
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 472,
                        columnNumber: 22
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                        className: "space-y-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[16px] font-semibold",
                                children: "Take or upload an equipment photo"
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 475,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[13px] text-[#A7B0BE]",
                                children: "Photos are analyzed in memory and never stored."
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 476,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-[12px] border border-dashed border-[#B8F34A] bg-[#0F1115] px-4 py-3 text-[15px] font-semibold text-[#B8F34A]",
                                children: [
                                    scanBusy ? "Analyzing photo..." : "Choose / Capture Photo",
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "file",
                                        accept: "image/jpeg,image/png,image/webp",
                                        capture: "environment",
                                        disabled: scanBusy,
                                        onChange: handlePhotoUpload,
                                        className: "hidden"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 481,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 479,
                                columnNumber: 13
                            }, this),
                            scanNote ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                                variant: "info",
                                children: scanNote
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 490,
                                columnNumber: 25
                            }, this) : null,
                            scanItems && scanItems.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "space-y-2 pt-1",
                                children: scanItems.map((item, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "flex items-center justify-between rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 py-2 text-[14px]",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                children: [
                                                    item.label,
                                                    " ",
                                                    !item.supported ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "text-[#FF6B6B]",
                                                        children: "(unsupported)"
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/scan/page.tsx",
                                                        lineNumber: 501,
                                                        columnNumber: 25
                                                    }, this) : item.lowConfidence ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                        className: "text-[#A7B0BE]",
                                                        children: "(low confidence)"
                                                    }, void 0, false, {
                                                        fileName: "[project]/app/scan/page.tsx",
                                                        lineNumber: 503,
                                                        columnNumber: 25
                                                    }, this) : null
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 498,
                                                columnNumber: 21
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "font-semibold text-[#B8F34A] tabular-nums",
                                                children: [
                                                    Math.round(item.confidence * 100),
                                                    "%"
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 506,
                                                columnNumber: 21
                                            }, this)
                                        ]
                                    }, `${item.equipment}-${idx}`, true, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 494,
                                        columnNumber: 19
                                    }, this))
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 492,
                                columnNumber: 15
                            }, this) : null
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 474,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                        className: "space-y-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[16px] font-semibold",
                                children: "Confirm your equipment list"
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 516,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex flex-wrap gap-2",
                                children: __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["EQUIPMENT_OPTIONS"].map((opt)=>{
                                    const active = selectedEq.includes(opt.id);
                                    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>toggleEquipment(opt.id),
                                        className: `min-h-[48px] rounded-[12px] border px-3 text-[14px] font-medium ${active ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]" : "border-[#2C323D] bg-[#0F1115] text-[#F5F7FA]"}`,
                                        children: opt.label
                                    }, opt.id, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 521,
                                        columnNumber: 19
                                    }, this);
                                })
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 517,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                fullWidth: true,
                                onClick: handleSaveEquipment,
                                children: "Save equipment list"
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 536,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 515,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/scan/page.tsx",
                lineNumber: 470,
                columnNumber: 9
            }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "space-y-4",
                children: [
                    cvError ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                        variant: "warning",
                        children: cvError
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 543,
                        columnNumber: 22
                    }, this) : null,
                    savedSquatMsg ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                        variant: "info",
                        children: savedSquatMsg
                    }, void 0, false, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 544,
                        columnNumber: 28
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                        className: "space-y-3",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[13px] text-[#A7B0BE]",
                                                children: "Full squats counted"
                                            }, void 0, false, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 549,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[40px] font-bold leading-none tabular-nums text-[#B8F34A]",
                                                children: squatState.count
                                            }, void 0, false, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 550,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 548,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "text-right",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[12px] uppercase font-bold text-[#F5F7FA]",
                                                children: [
                                                    "Phase: ",
                                                    squatState.phase
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 555,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[13px] text-[#A7B0BE] tabular-nums",
                                                children: [
                                                    "Knee: ",
                                                    squatState.lastAngle !== null ? `${squatState.lastAngle}°` : "—",
                                                    squatState.torsoAngle !== null ? ` · Torso: ${squatState.torsoAngle}°` : ""
                                                ]
                                            }, void 0, true, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 558,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 554,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 547,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: `rounded-[12px] border p-3 flex items-start justify-between gap-2 ${squatState.cue.severity === "warn" ? "border-[#FF6B6B] bg-[#2A1719]" : "border-[#B8F34A]/60 bg-[#192413]"}`,
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "space-y-0.5",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[12px] font-bold uppercase text-[#F5F7FA]",
                                                children: squatState.cue.severity === "warn" ? "POSTURE FIX" : "POSTURE OK"
                                            }, void 0, false, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 573,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[14px] font-medium text-[#F5F7FA]",
                                                children: squatState.cue.message
                                            }, void 0, false, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 576,
                                                columnNumber: 17
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                className: "text-[12px] text-[#A7B0BE]",
                                                children: squatState.cue.hinglish
                                            }, void 0, false, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 579,
                                                columnNumber: 17
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 572,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>setVoiceCoach((v)=>!v),
                                        className: `shrink-0 rounded-[10px] border px-2.5 py-2 text-[12px] font-semibold min-h-[40px] ${voiceCoach ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]" : "border-[#2C323D] bg-[#0F1115] text-[#A7B0BE]"}`,
                                        children: voiceCoach ? "Voice ON" : "Voice OFF"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 581,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 565,
                                columnNumber: 13
                            }, this),
                            squatState.warning ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                                variant: "warning",
                                children: squatState.warning
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 595,
                                columnNumber: 15
                            }, this) : null,
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "relative overflow-hidden rounded-[12px] border border-[#2C323D] bg-[#0F1115]",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("video", {
                                        ref: videoRef,
                                        playsInline: true,
                                        muted: true,
                                        className: "w-full h-auto max-h-[60vh]",
                                        style: {
                                            objectFit: "contain"
                                        }
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 599,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("canvas", {
                                        ref: canvasRef,
                                        className: "pointer-events-none absolute inset-0 h-full w-full object-cover"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 606,
                                        columnNumber: 15
                                    }, this),
                                    !cameraActive ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                        className: "absolute inset-0 flex items-center justify-center p-4 text-center text-[14px] text-[#A7B0BE]",
                                        children: [
                                            "Camera is off. Tap Start Camera below. Video stays on your device.",
                                            navigator.standalone || window.location.protocol === 'file:' ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                className: "mt-2 text-[12px] text-[#FF6B6B]",
                                                children: "💡 Tip: If camera doesn't work, use the website URL in browser — don't add to Home Screen / Install as App."
                                            }, void 0, false, {
                                                fileName: "[project]/app/scan/page.tsx",
                                                lineNumber: 614,
                                                columnNumber: 21
                                            }, this) : null
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 611,
                                        columnNumber: 17
                                    }, this) : null
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 598,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "grid grid-cols-2 gap-2",
                                children: [
                                    cameraActive ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "danger",
                                        onClick: stopCamera,
                                        children: "Stop Camera"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 624,
                                        columnNumber: 17
                                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                        disabled: cvLoading,
                                        onClick: startSquatCamera,
                                        children: cvLoading ? "Starting..." : "Start Camera"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 628,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "secondary",
                                        onClick: saveSquatSet,
                                        children: "Save as set"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 632,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 622,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "grid grid-cols-3 gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "secondary",
                                        onClick: ()=>adjustCount(-1),
                                        children: "-1"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 638,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "secondary",
                                        onClick: ()=>adjustCount(1),
                                        children: "+1"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 641,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                        variant: "secondary",
                                        onClick: ()=>{
                                            stateRef.current = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$vision$2f$squatCounter$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["createSquatState"])();
                                            setSquatState(stateRef.current);
                                        },
                                        children: "Reset"
                                    }, void 0, false, {
                                        fileName: "[project]/app/scan/page.tsx",
                                        lineNumber: 644,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 637,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[12px] text-[#A7B0BE]",
                                children: "Runs on-device with MediaPipe. Only full reps (hip below parallel then standing tall) are counted; video never leaves your device."
                            }, void 0, false, {
                                fileName: "[project]/app/scan/page.tsx",
                                lineNumber: 655,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/scan/page.tsx",
                        lineNumber: 546,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/scan/page.tsx",
                lineNumber: 542,
                columnNumber: 9
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$BottomNav$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BottomNav"], {}, void 0, false, {
                fileName: "[project]/app/scan/page.tsx",
                lineNumber: 662,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/scan/page.tsx",
        lineNumber: 445,
        columnNumber: 5
    }, this);
}
}),"[project]/components/Alert.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Alert",
    ()=>Alert
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
;
const STYLES = {
    info: {
        box: "border-[#2C323D] bg-[#1A1E26] text-[#F5F7FA]",
        tag: "INFO"
    },
    warning: {
        box: "border-[#B8F34A]/50 bg-[#1A1E26] text-[#F5F7FA]",
        tag: "NOTE"
    },
    danger: {
        box: "border-[#FF6B6B] bg-[#2A1719] text-[#F5F7FA]",
        tag: "STOP"
    },
    success: {
        box: "border-[#B8F34A] bg-[#192413] text-[#F5F7FA]",
        tag: "DONE"
    }
};
function Alert({ variant = "info", title, children, className = "" }) {
    const s = STYLES[variant];
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        role: variant === "danger" ? "alert" : "status",
        className: `rounded-[12px] border p-3 text-[14px] leading-relaxed ${s.box} ${className}`,
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "flex items-start gap-2",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                    className: `mt-0.5 shrink-0 rounded px-1.5 py-0.5 text-[11px] font-bold tracking-wide ${variant === "danger" ? "bg-[#FF6B6B] text-[#0F1115]" : variant === "success" || variant === "warning" ? "bg-[#B8F34A] text-[#0F1115]" : "bg-[#2C323D] text-[#F5F7FA]"}`,
                    children: s.tag
                }, void 0, false, {
                    fileName: "[project]/components/Alert.tsx",
                    lineNumber: 27,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "min-w-0 flex-1",
                    children: [
                        title ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "font-semibold text-[14px] mb-1",
                            children: title
                        }, void 0, false, {
                            fileName: "[project]/components/Alert.tsx",
                            lineNumber: 39,
                            columnNumber: 20
                        }, this) : null,
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            children: children
                        }, void 0, false, {
                            fileName: "[project]/components/Alert.tsx",
                            lineNumber: 40,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/components/Alert.tsx",
                    lineNumber: 38,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/Alert.tsx",
            lineNumber: 26,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/Alert.tsx",
        lineNumber: 22,
        columnNumber: 5
    }, this);
}
}),"[project]/components/BottomNav.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "BottomNav",
    ()=>BottomNav
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
"use client";
;
;
;
const ITEMS = [
    {
        href: "/",
        label: "Today"
    },
    {
        href: "/workout",
        label: "Workout"
    },
    {
        href: "/scan",
        label: "Scan"
    },
    {
        href: "/history",
        label: "History"
    },
    {
        href: "/settings",
        label: "Settings"
    }
];
function BottomNav() {
    const pathname = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["usePathname"])();
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("nav", {
        "aria-label": "Primary",
        className: "fixed bottom-0 left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 border-t border-[#2C323D] bg-[#0F1115]/95 backdrop-blur px-2 py-2",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "grid grid-cols-5 gap-1",
            children: ITEMS.map((item)=>{
                const active = pathname === item.href;
                return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                    href: item.href,
                    className: `min-h-[48px] rounded-[12px] flex items-center justify-center text-[13px] font-medium transition ${active ? "bg-[#1A1E26] text-[#B8F34A] border border-[#2C323D]" : "text-[#A7B0BE] hover:text-[#F5F7FA]"}`,
                    children: item.label
                }, item.href, false, {
                    fileName: "[project]/components/BottomNav.tsx",
                    lineNumber: 25,
                    columnNumber: 13
                }, this);
            })
        }, void 0, false, {
            fileName: "[project]/components/BottomNav.tsx",
            lineNumber: 21,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/BottomNav.tsx",
        lineNumber: 17,
        columnNumber: 5
    }, this);
}
}),"[project]/components/Button.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Button",
    ()=>Button
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
"use client";
;
const variantClasses = {
    primary: "bg-[#B8F34A] text-[#0F1115] font-semibold hover:brightness-95",
    secondary: "bg-[#1A1E26] text-[#F5F7FA] border border-[#2C323D] hover:bg-[#232833]",
    danger: "bg-[#FF6B6B] text-[#0F1115] font-semibold hover:brightness-95",
    ghost: "bg-transparent text-[#A7B0BE] hover:text-[#F5F7FA]"
};
function Button({ variant = "primary", fullWidth = false, className = "", type = "button", ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
        type: type,
        className: `min-h-[48px] rounded-[12px] px-4 py-3 text-[16px] transition disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.99] inline-flex items-center justify-center gap-2 ${variantClasses[variant]} ${fullWidth ? "w-full" : ""} ${className}`,
        ...props
    }, void 0, false, {
        fileName: "[project]/components/Button.tsx",
        lineNumber: 27,
        columnNumber: 5
    }, this);
}
}),"[project]/components/Card.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Card",
    ()=>Card
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
;
function Card({ children, className = "" }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: `rounded-[12px] border border-[#2C323D] bg-[#1A1E26] p-4 ${className}`,
        children: children
    }, void 0, false, {
        fileName: "[project]/components/Card.tsx",
        lineNumber: 10,
        columnNumber: 5
    }, this);
}
}),"[project]/lib/api.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "ApiError",
    ()=>ApiError,
    "EQUIPMENT_OPTIONS",
    ()=>EQUIPMENT_OPTIONS,
    "apiFetch",
    ()=>apiFetch
]);
class ApiError extends Error {
    status;
    constructor(message, status){
        super(message);
        this.status = status;
    }
}
// Use NEXT_PUBLIC_API_URL environment variable for production builds,
// fallback to localhost:4000 for local development
const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");
async function apiFetch(path, options = {}) {
    const headers = {
        ...options.headers
    };
    if (options.body && !(options.body instanceof FormData) && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    const res = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers,
        credentials: "include"
    });
    const text = await res.text();
    let data = null;
    try {
        data = text ? JSON.parse(text) : null;
    } catch  {
        data = null;
    }
    if (!res.ok) {
        throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
    }
    return data;
}
const EQUIPMENT_OPTIONS = [
    {
        id: "bodyweight",
        label: "Bodyweight"
    },
    {
        id: "dumbbells",
        label: "Dumbbells"
    },
    {
        id: "barbell",
        label: "Barbell"
    },
    {
        id: "bench",
        label: "Bench"
    },
    {
        id: "cable",
        label: "Cable Machine"
    },
    {
        id: "machine",
        label: "Gym Machines"
    },
    {
        id: "pullup_bar",
        label: "Pull-up Bar"
    },
    {
        id: "kettlebell",
        label: "Kettlebell"
    }
];
}),"[project]/lib/vision/squatCounter.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "POSE_IDX",
    ()=>POSE_IDX,
    "SQUAT_THRESHOLDS",
    ()=>SQUAT_THRESHOLDS,
    "computeKneeAngle",
    ()=>computeKneeAngle,
    "computeTorsoLeanAngle",
    ()=>computeTorsoLeanAngle,
    "createSquatState",
    ()=>createSquatState,
    "processPoseLandmarks",
    ()=>processPoseLandmarks
]);
const SQUAT_THRESHOLDS = {
    minVisibility: 0.5,
    standingAngleDeg: 155,
    partialAngleDeg: 135,
    bottomAngleDeg: 105,
    maxTorsoLeanDeg: 45,
    maxHipTiltRatio: 0.08,
    minKneeToAnkleWidthRatio: 0.72
};
const POSE_IDX = {
    LEFT_SHOULDER: 11,
    RIGHT_SHOULDER: 12,
    LEFT_HIP: 23,
    RIGHT_HIP: 24,
    LEFT_KNEE: 25,
    RIGHT_KNEE: 26,
    LEFT_ANKLE: 27,
    RIGHT_ANKLE: 28
};
const GOOD_CUE = {
    id: "good",
    severity: "ok",
    message: "Good posture — keep moving smoothly.",
    hinglish: "Sahi posture hai — aaram se rep poora karo.",
    highlightJoints: []
};
function createSquatState() {
    return {
        count: 0,
        phase: "up",
        reachedBottom: false,
        reachedPartial: false,
        lastAngle: null,
        torsoAngle: null,
        visible: false,
        warning: "Stand back so your shoulders, hips, knees, and ankles are visible.",
        cue: GOOD_CUE
    };
}
function computeKneeAngle(hip, knee, ankle) {
    const v1x = hip.x - knee.x;
    const v1y = hip.y - knee.y;
    const v2x = ankle.x - knee.x;
    const v2y = ankle.y - knee.y;
    const mag1 = Math.hypot(v1x, v1y);
    const mag2 = Math.hypot(v2x, v2y);
    if (mag1 === 0 || mag2 === 0) return 180;
    const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (mag1 * mag2)));
    return Math.acos(cos) * 180 / Math.PI;
}
function computeTorsoLeanAngle(shoulder, hip) {
    const dx = Math.abs(shoulder.x - hip.x);
    const dy = Math.abs(hip.y - shoulder.y);
    if (dy === 0 && dx === 0) return 0;
    return Math.atan2(dx, dy) * 180 / Math.PI;
}
function sideVisibility(landmarks, indices) {
    const values = indices.map((i)=>landmarks[i]?.visibility ?? 0);
    return Math.min(...values);
}
function processPoseLandmarks(prev, landmarks) {
    if (!landmarks) {
        return {
            ...prev,
            visible: false,
            warning: "No person detected. Make sure you're facing the camera with good lighting."
        };
    }
    // MediaPipe returns exactly 33 landmarks per detected person (0-32)
    // We require at least 29 to avoid false negatives from partial detections
    if (landmarks.length < 29) {
        return {
            ...prev,
            visible: false,
            warning: "Body not clearly visible. Check lighting and step back into frame."
        };
    }
    const leftVis = sideVisibility(landmarks, [
        POSE_IDX.LEFT_HIP,
        POSE_IDX.LEFT_KNEE,
        POSE_IDX.LEFT_ANKLE
    ]);
    const rightVis = sideVisibility(landmarks, [
        POSE_IDX.RIGHT_HIP,
        POSE_IDX.RIGHT_KNEE,
        POSE_IDX.RIGHT_ANKLE
    ]);
    const useLeft = leftVis >= rightVis;
    const bestVis = Math.max(leftVis, rightVis);
    if (bestVis < SQUAT_THRESHOLDS.minVisibility) {
        return {
            ...prev,
            visible: false,
            warning: "Poor visibility or low light — make sure hips, knees, and ankles are in view."
        };
    }
    const hip = landmarks[useLeft ? POSE_IDX.LEFT_HIP : POSE_IDX.RIGHT_HIP];
    const knee = landmarks[useLeft ? POSE_IDX.LEFT_KNEE : POSE_IDX.RIGHT_KNEE];
    const ankle = landmarks[useLeft ? POSE_IDX.LEFT_ANKLE : POSE_IDX.RIGHT_ANKLE];
    const shoulder = landmarks[useLeft ? POSE_IDX.LEFT_SHOULDER : POSE_IDX.RIGHT_SHOULDER];
    const angle = Math.round(computeKneeAngle(hip, knee, ankle));
    const shoulderVis = shoulder?.visibility ?? 0;
    const torsoAngle = shoulder && shoulderVis >= SQUAT_THRESHOLDS.minVisibility ? Math.round(computeTorsoLeanAngle(shoulder, hip)) : null;
    let { count, phase, reachedBottom, reachedPartial } = prev;
    let cue = GOOD_CUE;
    if (angle <= SQUAT_THRESHOLDS.bottomAngleDeg) {
        phase = "down";
        reachedBottom = true;
        reachedPartial = false;
    } else if (angle >= SQUAT_THRESHOLDS.standingAngleDeg) {
        if (reachedBottom) {
            count += 1;
            cue = {
                id: "good",
                severity: "ok",
                message: "Clean full rep! Stay steady on the next one.",
                hinglish: "Badhiya full rep! Agla bhi control se karo.",
                highlightJoints: []
            };
        } else if (reachedPartial) {
            cue = {
                id: "shallow_depth",
                severity: "warn",
                message: "Go a bit deeper — bend closer to knee height before standing up.",
                hinglish: "Thoda aur neeche jaao, phir khade ho.",
                highlightJoints: [
                    POSE_IDX.LEFT_HIP,
                    POSE_IDX.RIGHT_HIP,
                    POSE_IDX.LEFT_KNEE,
                    POSE_IDX.RIGHT_KNEE
                ]
            };
        }
        phase = "up";
        reachedBottom = false;
        reachedPartial = false;
    } else {
        phase = "transition";
        if (!reachedBottom && angle <= SQUAT_THRESHOLDS.partialAngleDeg) {
            reachedPartial = true;
        }
    }
    // Real-time posture checks while descending / at bottom / mid-rep
    if (phase !== "up") {
        const bothSidesVisible = leftVis >= SQUAT_THRESHOLDS.minVisibility && rightVis >= SQUAT_THRESHOLDS.minVisibility;
        if (torsoAngle !== null && torsoAngle > SQUAT_THRESHOLDS.maxTorsoLeanDeg) {
            cue = {
                id: "forward_lean",
                severity: "warn",
                message: "Keep your chest up — avoid leaning too far forward.",
                hinglish: "Seena upar rakho — zyada aage mat jhuko.",
                highlightJoints: [
                    POSE_IDX.LEFT_SHOULDER,
                    POSE_IDX.RIGHT_SHOULDER,
                    POSE_IDX.LEFT_HIP,
                    POSE_IDX.RIGHT_HIP
                ]
            };
        } else if (bothSidesVisible) {
            const lHip = landmarks[POSE_IDX.LEFT_HIP];
            const rHip = landmarks[POSE_IDX.RIGHT_HIP];
            const lKnee = landmarks[POSE_IDX.LEFT_KNEE];
            const rKnee = landmarks[POSE_IDX.RIGHT_KNEE];
            const lAnkle = landmarks[POSE_IDX.LEFT_ANKLE];
            const rAnkle = landmarks[POSE_IDX.RIGHT_ANKLE];
            const ankleWidth = Math.abs(lAnkle.x - rAnkle.x);
            const kneeWidth = Math.abs(lKnee.x - rKnee.x);
            const hipTilt = Math.abs(lHip.y - rHip.y);
            // Front-view check: meaningful ankle width means user is facing the camera
            if (ankleWidth > 0.08 && kneeWidth < ankleWidth * SQUAT_THRESHOLDS.minKneeToAnkleWidthRatio) {
                cue = {
                    id: "knee_cave",
                    severity: "warn",
                    message: "Push your knees gently outward over your toes.",
                    hinglish: "Ghutne bahar ki taraf rakho, andar mat girne do.",
                    highlightJoints: [
                        POSE_IDX.LEFT_KNEE,
                        POSE_IDX.RIGHT_KNEE
                    ]
                };
            } else if (hipTilt > SQUAT_THRESHOLDS.maxHipTiltRatio) {
                cue = {
                    id: "uneven_hips",
                    severity: "warn",
                    message: "Keep both hips level and share weight evenly on both feet.",
                    hinglish: "Dono pairon par barabar wazan rakho.",
                    highlightJoints: [
                        POSE_IDX.LEFT_HIP,
                        POSE_IDX.RIGHT_HIP
                    ]
                };
            }
        }
    }
    return {
        count,
        phase,
        reachedBottom,
        reachedPartial,
        lastAngle: angle,
        torsoAngle,
        visible: true,
        warning: null,
        cue
    };
}
})];})()

//# sourceMappingURL=_0lvvbao0-xwag._.js.map