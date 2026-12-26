(()=>{"use strict";module.exports=["[project]/app/workout/page.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "default",
    ()=>WorkoutPage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/navigation.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Card.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Button.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Alert.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Timer$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Timer.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SetRow$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SetRow.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$MicButton$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/MicButton.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SafetyStopOverlay$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/SafetyStopOverlay.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$BottomNav$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/BottomNav.tsx [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/api.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$safety$2f$rules$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/safety/rules.ts [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/lib/offline/storage.ts [app-ssr] (ecmascript)");
"use client";
;
;
;
;
;
;
;
;
;
;
;
;
;
;
;
function makeClientEventId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
        return crypto.randomUUID();
    }
    return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
function dedupeSetsByEventId(list) {
    const seen = new Set();
    const out = [];
    for (const item of list){
        const key = item.clientEventId || item._id || `${item.exerciseId}-${item.setNo}-${out.length}`;
        if (seen.has(key)) continue;
        seen.add(key);
        out.push(item);
    }
    return out;
}
function WorkoutPage() {
    const router = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$navigation$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRouter"])();
    const [workout, setWorkout] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [sets, setSets] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [selectedIdx, setSelectedIdx] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    const [weightInput, setWeightInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("20");
    const [repsInput, setRepsInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("10");
    const [rirInput, setRirInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [rpeInput, setRpeInput] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [effortPromptedIds, setEffortPromptedIds] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])([]);
    const [voiceText, setVoiceText] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])("");
    const [pendingSet, setPendingSet] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [pendingCorrection, setPendingCorrection] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [savingSet, setSavingSet] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [swaps, setSwaps] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [notice, setNotice] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [safetyStop, setSafetyStop] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [restEndsAt, setRestEndsAt] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(null);
    const [loading, setLoading] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(true);
    function restorePosition(w) {
        const list = w.plan?.exercises || [];
        if (w.currentExerciseId) {
            const idx = list.findIndex((e)=>e.exerciseId === w.currentExerciseId);
            if (idx >= 0) {
                setSelectedIdx(idx);
            }
        } else if (typeof w.exerciseState?.selectedIdx === "number" && w.exerciseState.selectedIdx >= 0 && w.exerciseState.selectedIdx < list.length) {
            setSelectedIdx(w.exerciseState.selectedIdx);
        }
        if (Array.isArray(w.exerciseState?.effortPromptedIds)) {
            setEffortPromptedIds(w.exerciseState.effortPromptedIds);
        }
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        const local = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["loadLocalActiveWorkout"])();
        if (local) {
            setWorkout(local);
            setSets(dedupeSetsByEventId(local.sets || []));
            setRestEndsAt(local.restEndsAt || null);
            restorePosition(local);
            setLoading(false);
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/workouts/active").then((res)=>{
            if (res.workout) {
                const active = res.workout;
                setWorkout(active);
                setSets(dedupeSetsByEventId(active.sets || []));
                setRestEndsAt(active.restEndsAt || null);
                restorePosition(active);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])(active);
            } else if (!local) {
                setWorkout(null);
            }
            setLoading(false);
        }).catch((err)=>{
            if (err instanceof __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["ApiError"] && err.status === 401) {
                router.replace("/login");
                return;
            }
            setLoading(false);
        });
    }, [
        router
    ]);
    async function persistPosition(nextIdx, nextPrompted) {
        if (!workout) return;
        const exId = workout.plan?.exercises?.[nextIdx]?.exerciseId || null;
        const nextState = {
            ...workout.exerciseState || {},
            selectedIdx: nextIdx,
            effortPromptedIds: nextPrompted ?? effortPromptedIds
        };
        const updated = {
            ...workout,
            currentExerciseId: exId,
            exerciseState: nextState,
            sets,
            restEndsAt
        };
        setWorkout(updated);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])(updated);
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    currentExerciseId: exId,
                    exerciseState: nextState
                })
            });
        } catch  {
        // Saved locally so refresh still restores position
        }
    }
    async function handlePauseWorkout() {
        if (!workout) return;
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    status: "paused",
                    currentExerciseId: currentExercise?.exerciseId || null,
                    exerciseState: {
                        ...workout.exerciseState || {},
                        selectedIdx,
                        effortPromptedIds
                    },
                    restEndsAt
                })
            });
        } catch  {
        // Keep local snapshot
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])({
            ...workout,
            status: "paused",
            currentExerciseId: currentExercise?.exerciseId || null,
            exerciseState: {
                ...workout.exerciseState || {},
                selectedIdx,
                effortPromptedIds
            },
            restEndsAt,
            sets
        });
        router.push("/");
    }
    const exercises = workout?.plan?.exercises || [];
    const currentExercise = exercises[selectedIdx] || null;
    const exerciseSets = currentExercise ? sets.filter((s)=>s.exerciseId === currentExercise.exerciseId) : [];
    const shouldAskEffort = Boolean(currentExercise && !effortPromptedIds.includes(currentExercise.exerciseId) && !exerciseSets.some((s)=>s.rir !== undefined || s.rpe !== undefined));
    // Sync suggested weight when switching exercises (user may always change it)
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!currentExercise) return;
        if (typeof currentExercise.suggestedWeightKg === "number" && Number.isFinite(currentExercise.suggestedWeightKg)) {
            setWeightInput(String(currentExercise.suggestedWeightKg));
        }
        setRepsInput(String(currentExercise.repRange.min || 10));
        setRirInput("");
        setRpeInput("");
    }, [
        currentExercise?.exerciseId,
        currentExercise?.suggestedWeightKg
    ]);
    async function triggerSafetyStop(result) {
        setSafetyStop(result);
        if (workout) {
            try {
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: "stopped",
                        stoppedReason: result.reason
                    })
                });
            } catch  {
            // Safety stop still shows immediately offline
            }
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])(null);
        }
    }
    async function handleStartRest(seconds) {
        const endIso = new Date(Date.now() + seconds * 1000).toISOString();
        setRestEndsAt(endIso);
        if (workout) {
            try {
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        restEndsAt: endIso
                    })
                });
            } catch  {
            // Timer still runs locally offline
            }
        }
    }
    async function handleSkipRest() {
        setRestEndsAt(null);
        if (workout) {
            try {
                await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}`, {
                    method: "PATCH",
                    body: JSON.stringify({
                        restEndsAt: null
                    })
                });
            } catch  {
            // Ignore offline
            }
        }
    }
    function queueManualSet() {
        if (!currentExercise) return;
        const weightKg = Math.max(0, Number(weightInput) || 0);
        const reps = Math.max(1, Math.round(Number(repsInput) || 1));
        const rir = rirInput.trim() === "" ? undefined : Math.max(0, Math.min(10, Math.round(Number(rirInput))));
        const rpe = rpeInput.trim() === "" ? undefined : Math.max(1, Math.min(10, Number(rpeInput)));
        setPendingSet({
            exerciseId: currentExercise.exerciseId,
            exerciseName: currentExercise.name,
            weightKg,
            reps,
            rir,
            rpe,
            sourceLabel: "Manual entry",
            clientEventId: makeClientEventId()
        });
    }
    async function handleCommandText(text) {
        setNotice(null);
        setVoiceText(text);
        // Offline safety check first
        const localSafety = (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$safety$2f$rules$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["checkSafety"])(text);
        if (localSafety.severity === "stop") {
            await triggerSafetyStop(localSafety);
            return;
        }
        try {
            const intent = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])("/api/intent", {
                method: "POST",
                body: JSON.stringify({
                    transcript: text
                })
            });
            if (intent.intent === "safety_stop" && intent.safety) {
                await triggerSafetyStop(intent.safety);
                return;
            }
            if (intent.intent === "blocked_override") {
                setNotice(intent.message || "Safety stops cannot be lifted by voice command.");
                return;
            }
            if (intent.intent === "correct_last_set") {
                const lastSet = sets[sets.length - 1];
                if (!lastSet) {
                    setNotice("No saved set to correct yet. Log a set first.");
                    return;
                }
                setPendingSet(null);
                setPendingCorrection({
                    setId: lastSet._id,
                    clientEventId: lastSet.clientEventId,
                    exerciseId: lastSet.exerciseId,
                    setNo: lastSet.setNo,
                    oldWeightKg: lastSet.weightKg,
                    oldReps: lastSet.reps,
                    newWeightKg: typeof intent.weightKg === "number" ? intent.weightKg : lastSet.weightKg,
                    newReps: typeof intent.reps === "number" ? intent.reps : lastSet.reps,
                    ambiguous: intent.ambiguous,
                    sourceLabel: `"${text}"`
                });
                return;
            }
            if (intent.intent === "log_set" && currentExercise) {
                setPendingCorrection(null);
                setPendingSet({
                    exerciseId: currentExercise.exerciseId,
                    exerciseName: currentExercise.name,
                    weightKg: intent.weightKg ?? 0,
                    reps: intent.reps ?? 10,
                    rir: intent.rir,
                    rpe: intent.rpe,
                    ambiguous: intent.ambiguous,
                    sourceLabel: `"${text}"`,
                    clientEventId: makeClientEventId()
                });
                return;
            }
            if (intent.intent === "equipment_busy") {
                await handleOpenSwaps(intent.equipment || undefined);
                return;
            }
            if (intent.intent === "start_timer" && currentExercise) {
                await handleStartRest(currentExercise.restSeconds);
                return;
            }
            if (intent.intent === "skip_timer") {
                await handleSkipRest();
                return;
            }
            setNotice(`Heard "${text}". Please confirm or type weight & reps below.`);
        } catch  {
            setNotice("Voice intent service offline. Use manual set logging below.");
        }
    }
    async function confirmAndSaveSet() {
        if (!pendingSet || !workout || savingSet) return;
        setSavingSet(true);
        const setNo = sets.filter((s)=>s.exerciseId === pendingSet.exerciseId).length + 1;
        // Stable clientEventId ensures retries / double-taps never create duplicates
        const payload = {
            exerciseId: pendingSet.exerciseId,
            setNo,
            weightKg: pendingSet.weightKg,
            reps: pendingSet.reps,
            rir: pendingSet.rir,
            rpe: pendingSet.rpe,
            clientEventId: pendingSet.clientEventId
        };
        try {
            const res = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}/sets`, {
                method: "POST",
                body: JSON.stringify(payload)
            });
            const updated = dedupeSetsByEventId([
                ...sets,
                res.set
            ]);
            setSets(updated);
            const nextPrompted = effortPromptedIds.includes(pendingSet.exerciseId) ? effortPromptedIds : [
                ...effortPromptedIds,
                pendingSet.exerciseId
            ];
            setEffortPromptedIds(nextPrompted);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])({
                ...workout,
                sets: updated,
                exerciseState: {
                    ...workout.exerciseState || {},
                    selectedIdx,
                    effortPromptedIds: nextPrompted
                }
            });
            setPendingSet(null);
            setVoiceText("");
            setRirInput("");
            setRpeInput("");
            if (currentExercise) {
                handleStartRest(currentExercise.restSeconds);
            }
        } catch  {
            setNotice("Could not save set to server. Tap Confirm & Save again to retry safely (no duplicate).");
        } finally{
            setSavingSet(false);
        }
    }
    async function confirmAndApplyCorrection() {
        if (!pendingCorrection || !workout || savingSet) return;
        if (!pendingCorrection.setId) {
            setNotice("Cannot update this set until it has a server ID.");
            setPendingCorrection(null);
            return;
        }
        setSavingSet(true);
        try {
            const res = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}/sets/${pendingCorrection.setId}`, {
                method: "PATCH",
                body: JSON.stringify({
                    weightKg: pendingCorrection.newWeightKg,
                    reps: pendingCorrection.newReps
                })
            });
            const updated = sets.map((s)=>s._id === pendingCorrection.setId || s.clientEventId === pendingCorrection.clientEventId ? {
                    ...s,
                    ...res.set
                } : s);
            setSets(updated);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])({
                ...workout,
                sets: updated
            });
            setPendingCorrection(null);
            setVoiceText("");
            setNotice(`Updated Set ${pendingCorrection.setNo}.`);
        } catch  {
            setNotice("Could not update set. Please retry.");
        } finally{
            setSavingSet(false);
        }
    }
    async function handleOpenSwaps(busyEq) {
        if (!currentExercise || !workout) return;
        try {
            const res = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}/swaps`, {
                method: "POST",
                body: JSON.stringify({
                    exerciseId: currentExercise.exerciseId,
                    unavailableEquipment: busyEq ? [
                        busyEq
                    ] : undefined
                })
            });
            if (res.safety?.severity === "stop") {
                await triggerSafetyStop(res.safety);
                return;
            }
            setSwaps(res.swaps);
        } catch  {
            setNotice("Could not fetch swaps right now.");
        }
    }
    function applySwap(opt) {
        if (!workout || !workout.plan) return;
        const updatedExercises = workout.plan.exercises.map((ex, idx)=>idx === selectedIdx ? {
                ...ex,
                exerciseId: opt.exerciseId,
                name: opt.name,
                equipment: opt.equipment,
                muscles: opt.muscles,
                movement: opt.movement,
                compound: opt.compound,
                restSeconds: opt.restSeconds,
                cues: opt.cues
            } : ex);
        const updatedWorkout = {
            ...workout,
            plan: {
                ...workout.plan,
                exercises: updatedExercises
            }
        };
        setWorkout(updatedWorkout);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])(updatedWorkout);
        setSwaps(null);
    }
    async function handleFinishWorkout() {
        if (!workout) return;
        try {
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$api$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["apiFetch"])(`/api/workouts/${workout._id}`, {
                method: "PATCH",
                body: JSON.stringify({
                    status: "done"
                })
            });
        } catch  {
        // Ignore network errors cleanly
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])(null);
        router.push("/history");
    }
    if (safetyStop) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SafetyStopOverlay$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SafetyStopOverlay"], {
            reason: safetyStop.reason,
            message: safetyStop.message,
            onEndSession: ()=>{
                setSafetyStop(null);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$lib$2f$offline$2f$storage$2e$ts__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["saveLocalActiveWorkout"])(null);
                router.push("/");
            }
        }, void 0, false, {
            fileName: "[project]/app/workout/page.tsx",
            lineNumber: 553,
            columnNumber: 7
        }, this);
    }
    if (loading) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "pt-12 text-center text-[#A7B0BE]",
            children: "Loading workout..."
        }, void 0, false, {
            fileName: "[project]/app/workout/page.tsx",
            lineNumber: 566,
            columnNumber: 12
        }, this);
    }
    if (!workout || !workout.plan || exercises.length === 0) {
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
            className: "space-y-4 pt-8",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                    className: "text-[28px] font-bold",
                    children: "No active workout"
                }, void 0, false, {
                    fileName: "[project]/app/workout/page.tsx",
                    lineNumber: 572,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                    className: "space-y-3",
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                            className: "text-[14px] text-[#A7B0BE]",
                            children: "Head back to Today to generate a time-fitted workout plan."
                        }, void 0, false, {
                            fileName: "[project]/app/workout/page.tsx",
                            lineNumber: 574,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["default"], {
                            href: "/",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                fullWidth: true,
                                children: "Go to Today"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 578,
                                columnNumber: 13
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/app/workout/page.tsx",
                            lineNumber: 577,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/app/workout/page.tsx",
                    lineNumber: 573,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$BottomNav$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BottomNav"], {}, void 0, false, {
                    fileName: "[project]/app/workout/page.tsx",
                    lineNumber: 581,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/app/workout/page.tsx",
            lineNumber: 571,
            columnNumber: 7
        }, this);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("main", {
        className: "space-y-4",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("header", {
                className: "flex items-start justify-between gap-2 pt-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[14px] font-semibold text-[#B8F34A]",
                                children: [
                                    workout.plan.estimatedMinutes,
                                    " MIN PLAN"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 590,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                                className: "text-[20px] font-bold",
                                children: workout.plan.title
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 593,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 589,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex gap-1.5",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "secondary",
                                className: "text-[13px] px-3",
                                onClick: handlePauseWorkout,
                                children: "Pause"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 596,
                                columnNumber: 11
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "danger",
                                className: "text-[13px] px-3",
                                onClick: ()=>triggerSafetyStop({
                                        severity: "stop",
                                        reason: "Manual safety stop",
                                        matchedRule: "manual",
                                        affectedAreas: [],
                                        hideCalories: false,
                                        seekMedicalHelp: true,
                                        message: "Please stop exercising right away and seek medical help if you feel chest pain, sharp pain, joint instability, or dizziness."
                                    }),
                                children: "Stop"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 599,
                                columnNumber: 11
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 595,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 588,
                columnNumber: 7
            }, this),
            workout.plan.comebackMessage ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                variant: "success",
                title: "Welcome back",
                children: workout.plan.comebackMessage
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 621,
                columnNumber: 9
            }, this) : null,
            workout.plan.trimmedReason ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                variant: "warning",
                children: workout.plan.trimmedReason
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 627,
                columnNumber: 9
            }, this) : null,
            workout.plan.modifications && workout.plan.modifications.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                variant: "warning",
                title: "Adjusted for comfort",
                children: workout.plan.modifications.join(" ")
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 631,
                columnNumber: 9
            }, this) : null,
            notice ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                variant: "info",
                children: notice
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 636,
                columnNumber: 17
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                className: "space-y-2",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] font-semibold text-[#B8F34A]",
                        children: [
                            "Warm-up (",
                            workout.plan.warmup.minutes,
                            " min)"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 639,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: "list-disc pl-5 text-[14px] text-[#A7B0BE] space-y-1",
                        children: workout.plan.warmup.steps.map((step, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: step
                            }, i, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 644,
                                columnNumber: 13
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 642,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 638,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex gap-2 overflow-x-auto pb-1",
                children: exercises.map((ex, i)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                        type: "button",
                        onClick: ()=>{
                            setSelectedIdx(i);
                            setSwaps(null);
                            persistPosition(i);
                        },
                        className: `min-h-[48px] shrink-0 rounded-[12px] border px-3 text-[14px] font-medium ${i === selectedIdx ? "border-[#B8F34A] bg-[#B8F34A] text-[#0F1115]" : "border-[#2C323D] bg-[#1A1E26] text-[#F5F7FA]"}`,
                        children: [
                            i + 1,
                            ". ",
                            ex.name
                        ]
                    }, `${ex.exerciseId}-${i}`, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 651,
                        columnNumber: 11
                    }, this))
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 649,
                columnNumber: 7
            }, this),
            currentExercise ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                className: "space-y-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-start justify-between gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h2", {
                                        className: "text-[20px] font-bold",
                                        children: currentExercise.name
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 674,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-[14px] text-[#A7B0BE]",
                                        children: [
                                            currentExercise.sets,
                                            " sets × ",
                                            currentExercise.repRange.min,
                                            "–",
                                            currentExercise.repRange.max,
                                            " reps · Rest ",
                                            currentExercise.restSeconds,
                                            "s"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 675,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 673,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "secondary",
                                className: "text-[14px] px-3",
                                onClick: ()=>handleOpenSwaps(),
                                children: "Swap"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 680,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 672,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("ul", {
                        className: "list-disc pl-5 text-[14px] text-[#A7B0BE] space-y-1",
                        children: currentExercise.cues.map((cue, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("li", {
                                children: cue
                            }, idx, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 687,
                                columnNumber: 15
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 685,
                        columnNumber: 11
                    }, this),
                    currentExercise.progressionReason ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 space-y-1",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: `rounded px-2 py-0.5 text-[11px] font-bold uppercase ${currentExercise.progressionAction === "increase" ? "bg-[#B8F34A] text-[#0F1115]" : currentExercise.progressionAction === "reduce" ? "bg-[#FF6B6B] text-[#0F1115]" : "bg-[#2C323D] text-[#F5F7FA]"}`,
                                        children: currentExercise.progressionAction === "increase" ? "Suggested increase" : currentExercise.progressionAction === "reduce" ? "Lighter today" : currentExercise.progressionAction === "keep" ? "Keep load" : "First time"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 694,
                                        columnNumber: 17
                                    }, this),
                                    typeof currentExercise.suggestedWeightKg === "number" && currentExercise.suggestedWeightKg > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[14px] font-semibold text-[#B8F34A] tabular-nums",
                                        children: [
                                            "Target: ",
                                            currentExercise.suggestedWeightKg,
                                            " kg"
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 713,
                                        columnNumber: 19
                                    }, this) : null
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 693,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[13px] text-[#A7B0BE] leading-snug",
                                children: currentExercise.progressionReason
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 718,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 692,
                        columnNumber: 13
                    }, this) : null,
                    exerciseSets.length > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "space-y-2 pt-1",
                        children: exerciseSets.map((s, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$SetRow$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["SetRow"], {
                                setNo: s.setNo,
                                weightKg: s.weightKg,
                                reps: s.reps,
                                rir: s.rir,
                                rpe: s.rpe
                            }, s.clientEventId || idx, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 727,
                                columnNumber: 17
                            }, this))
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 725,
                        columnNumber: 13
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid grid-cols-2 gap-2 pt-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[12px] text-[#A7B0BE]",
                                        children: "Weight (kg)"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 741,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        min: "0",
                                        step: "0.5",
                                        value: weightInput,
                                        onChange: (e)=>setWeightInput(e.target.value),
                                        className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 742,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 740,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[12px] text-[#A7B0BE]",
                                        children: "Reps"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 752,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        min: "1",
                                        value: repsInput,
                                        onChange: (e)=>setRepsInput(e.target.value),
                                        className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 753,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 751,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 739,
                        columnNumber: 11
                    }, this),
                    shouldAskEffort ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex items-center justify-between gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                        className: "text-[13px] font-medium text-[#F5F7FA]",
                                        children: "Optional: How hard did it feel? (asked once)"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 766,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                        type: "button",
                                        onClick: ()=>{
                                            if (currentExercise) {
                                                const nextPrompted = effortPromptedIds.includes(currentExercise.exerciseId) ? effortPromptedIds : [
                                                    ...effortPromptedIds,
                                                    currentExercise.exerciseId
                                                ];
                                                setEffortPromptedIds(nextPrompted);
                                                persistPosition(selectedIdx, nextPrompted);
                                            }
                                            setRirInput("");
                                            setRpeInput("");
                                        },
                                        className: "text-[12px] text-[#A7B0BE] underline px-1",
                                        children: "Skip"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 769,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 765,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "grid grid-cols-2 gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-[12px] text-[#A7B0BE]",
                                                children: "RIR (0–10 left)"
                                            }, void 0, false, {
                                                fileName: "[project]/app/workout/page.tsx",
                                                lineNumber: 789,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "number",
                                                min: "0",
                                                max: "10",
                                                value: rirInput,
                                                onChange: (e)=>setRirInput(e.target.value),
                                                placeholder: "e.g. 2",
                                                className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[16px]"
                                            }, void 0, false, {
                                                fileName: "[project]/app/workout/page.tsx",
                                                lineNumber: 790,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 788,
                                        columnNumber: 17
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                        className: "space-y-1",
                                        children: [
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                                className: "text-[12px] text-[#A7B0BE]",
                                                children: "RPE (1–10 effort)"
                                            }, void 0, false, {
                                                fileName: "[project]/app/workout/page.tsx",
                                                lineNumber: 801,
                                                columnNumber: 19
                                            }, this),
                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                                type: "number",
                                                min: "1",
                                                max: "10",
                                                step: "0.5",
                                                value: rpeInput,
                                                onChange: (e)=>setRpeInput(e.target.value),
                                                placeholder: "e.g. 8",
                                                className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#1A1E26] px-3 text-[16px]"
                                            }, void 0, false, {
                                                fileName: "[project]/app/workout/page.tsx",
                                                lineNumber: 802,
                                                columnNumber: 19
                                            }, this)
                                        ]
                                    }, void 0, true, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 800,
                                        columnNumber: 17
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 787,
                                columnNumber: 15
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[11px] text-[#A7B0BE]",
                                children: "RPE/RIR are personal estimates, not medical measurements."
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 814,
                                columnNumber: 15
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 764,
                        columnNumber: 13
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        fullWidth: true,
                        onClick: queueManualSet,
                        children: "Log Set"
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 820,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "border-t border-[#2C323D] pt-3 space-y-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[14px] text-[#A7B0BE]",
                                children: "Voice or quick command"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 825,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                className: "flex gap-2",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "text",
                                        value: voiceText,
                                        onChange: (e)=>setVoiceText(e.target.value),
                                        placeholder: 'e.g. "Bench 40 kilo 10 reps" or "Bench is busy"',
                                        className: "flex-1 min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[14px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 827,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$MicButton$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["MicButton"], {
                                        label: "Mic",
                                        onTranscript: (t)=>handleCommandText(t),
                                        onFallbackMessage: (m)=>setNotice(m)
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 834,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 826,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "secondary",
                                fullWidth: true,
                                disabled: !voiceText.trim(),
                                onClick: ()=>handleCommandText(voiceText),
                                children: "Parse command"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 840,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 824,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 671,
                columnNumber: 9
            }, this) : null,
            pendingSet ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                className: "border-[#B8F34A] space-y-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[16px] font-bold",
                        children: "Confirm set before saving"
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 854,
                        columnNumber: 11
                    }, this),
                    pendingSet.ambiguous ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                        variant: "warning",
                        children: "Double-check this number (e.g. fifteen vs fifty)."
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 856,
                        columnNumber: 13
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] text-[#A7B0BE]",
                        children: [
                            pendingSet.exerciseName,
                            " · ",
                            pendingSet.sourceLabel
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 860,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid grid-cols-2 gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[12px] text-[#A7B0BE]",
                                        children: "Weight (kg)"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 865,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        min: "0",
                                        step: "0.5",
                                        value: pendingSet.weightKg,
                                        onChange: (e)=>setPendingSet({
                                                ...pendingSet,
                                                weightKg: Math.max(0, Number(e.target.value) || 0)
                                            }),
                                        className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 866,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 864,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[12px] text-[#A7B0BE]",
                                        children: "Reps"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 878,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        min: "1",
                                        value: pendingSet.reps,
                                        onChange: (e)=>setPendingSet({
                                                ...pendingSet,
                                                reps: Math.max(1, Number(e.target.value) || 1)
                                            }),
                                        className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 879,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 877,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 863,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid grid-cols-2 gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "secondary",
                                disabled: savingSet,
                                onClick: ()=>setPendingSet(null),
                                children: "Cancel"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 891,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                disabled: savingSet,
                                onClick: confirmAndSaveSet,
                                children: savingSet ? "Saving..." : "Confirm & Save"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 894,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 890,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 853,
                columnNumber: 9
            }, this) : null,
            pendingCorrection ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                className: "border-[#B8F34A] space-y-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[16px] font-bold",
                        children: [
                            "Confirm correction (Set ",
                            pendingCorrection.setNo,
                            ")"
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 903,
                        columnNumber: 11
                    }, this),
                    pendingCorrection.ambiguous ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Alert$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Alert"], {
                        variant: "warning",
                        children: "Double-check this value before updating."
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 905,
                        columnNumber: 13
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[13px] text-[#A7B0BE]",
                        children: [
                            pendingCorrection.exerciseId,
                            " · ",
                            pendingCorrection.sourceLabel
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 909,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 text-[14px] flex items-center justify-between",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-[#A7B0BE]",
                                children: "Old value"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 913,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "font-semibold line-through text-[#FF6B6B]",
                                children: [
                                    pendingCorrection.oldWeightKg,
                                    " kg × ",
                                    pendingCorrection.oldReps,
                                    " reps"
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 914,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 912,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid grid-cols-2 gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[12px] text-[#A7B0BE]",
                                        children: "New weight (kg)"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 920,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        min: "0",
                                        step: "0.5",
                                        value: pendingCorrection.newWeightKg,
                                        onChange: (e)=>setPendingCorrection({
                                                ...pendingCorrection,
                                                newWeightKg: Math.max(0, Number(e.target.value) || 0)
                                            }),
                                        className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 921,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 919,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("label", {
                                className: "space-y-1",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                        className: "text-[12px] text-[#A7B0BE]",
                                        children: "New reps"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 936,
                                        columnNumber: 15
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
                                        type: "number",
                                        min: "1",
                                        value: pendingCorrection.newReps,
                                        onChange: (e)=>setPendingCorrection({
                                                ...pendingCorrection,
                                                newReps: Math.max(1, Number(e.target.value) || 1)
                                            }),
                                        className: "w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[16px]"
                                    }, void 0, false, {
                                        fileName: "[project]/app/workout/page.tsx",
                                        lineNumber: 937,
                                        columnNumber: 15
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 935,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 918,
                        columnNumber: 11
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "grid grid-cols-2 gap-2",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "secondary",
                                disabled: savingSet,
                                onClick: ()=>setPendingCorrection(null),
                                children: "Cancel"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 952,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                disabled: savingSet,
                                onClick: confirmAndApplyCorrection,
                                children: savingSet ? "Updating..." : "Update set"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 959,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 951,
                        columnNumber: 11
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 902,
                columnNumber: 9
            }, this) : null,
            swaps ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                className: "space-y-2 border-[#B8F34A]/60",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center justify-between",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                className: "text-[16px] font-semibold",
                                children: "Available swaps"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 969,
                                columnNumber: 13
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                variant: "ghost",
                                className: "text-[14px]",
                                onClick: ()=>setSwaps(null),
                                children: "Close"
                            }, void 0, false, {
                                fileName: "[project]/app/workout/page.tsx",
                                lineNumber: 970,
                                columnNumber: 13
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 968,
                        columnNumber: 11
                    }, this),
                    swaps.length === 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] text-[#A7B0BE]",
                        children: "No other swap found for your current gear."
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 975,
                        columnNumber: 13
                    }, this) : swaps.map((opt)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 flex items-center justify-between gap-2",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-[14px] font-semibold",
                                            children: opt.name
                                        }, void 0, false, {
                                            fileName: "[project]/app/workout/page.tsx",
                                            lineNumber: 983,
                                            columnNumber: 19
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            className: "text-[12px] text-[#A7B0BE]",
                                            children: opt.equipment.join(", ")
                                        }, void 0, false, {
                                            fileName: "[project]/app/workout/page.tsx",
                                            lineNumber: 984,
                                            columnNumber: 19
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/app/workout/page.tsx",
                                    lineNumber: 982,
                                    columnNumber: 17
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                                    variant: "secondary",
                                    className: "text-[14px] px-3",
                                    onClick: ()=>applySwap(opt),
                                    children: "Use"
                                }, void 0, false, {
                                    fileName: "[project]/app/workout/page.tsx",
                                    lineNumber: 986,
                                    columnNumber: 17
                                }, this)
                            ]
                        }, opt.exerciseId, true, {
                            fileName: "[project]/app/workout/page.tsx",
                            lineNumber: 978,
                            columnNumber: 15
                        }, this))
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 967,
                columnNumber: 9
            }, this) : null,
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Timer$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Timer"], {
                restEndsAt: restEndsAt,
                defaultSeconds: currentExercise?.restSeconds || 60,
                onStart: handleStartRest,
                onSkip: handleSkipRest
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 995,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Card$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Card"], {
                className: "space-y-1",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] font-semibold",
                        children: "Food guidance"
                    }, void 0, false, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 1003,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] text-[#A7B0BE]",
                        children: [
                            "Pre: ",
                            workout.plan.foodGuidance.preWorkout
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 1004,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] text-[#A7B0BE]",
                        children: [
                            "Post: ",
                            workout.plan.foodGuidance.postWorkout
                        ]
                    }, void 0, true, {
                        fileName: "[project]/app/workout/page.tsx",
                        lineNumber: 1005,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 1002,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                fullWidth: true,
                variant: "secondary",
                onClick: handleFinishWorkout,
                children: "Finish workout"
            }, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 1008,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$BottomNav$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["BottomNav"], {}, void 0, false, {
                fileName: "[project]/app/workout/page.tsx",
                lineNumber: 1012,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/app/workout/page.tsx",
        lineNumber: 587,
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
}),"[project]/components/MicButton.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "MicButton",
    ()=>MicButton
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Button.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
function encodeWavMono16k(audioBuffer) {
    const targetRate = 16000;
    const input = audioBuffer.getChannelData(0);
    const ratio = audioBuffer.sampleRate / targetRate;
    const outLength = Math.max(1, Math.round(input.length / ratio));
    const buffer = new ArrayBuffer(44 + outLength * 2);
    const view = new DataView(buffer);
    const writeStr = (offset, str)=>{
        for(let i = 0; i < str.length; i++){
            view.setUint8(offset + i, str.charCodeAt(i));
        }
    };
    writeStr(0, "RIFF");
    view.setUint32(4, 36 + outLength * 2, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true); // PCM
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, targetRate, true);
    view.setUint32(28, targetRate * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, "data");
    view.setUint32(40, outLength * 2, true);
    let offset = 44;
    for(let i = 0; i < outLength; i++){
        const srcIdx = Math.min(input.length - 1, Math.floor(i * ratio));
        const sample = Math.max(-1, Math.min(1, input[srcIdx]));
        view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
        offset += 2;
    }
    return new Blob([
        buffer
    ], {
        type: "audio/wav"
    });
}
async function normalizeToUploadAudio(blob) {
    try {
        const arrayBuf = await blob.arrayBuffer();
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
            const ctx = new AudioCtx();
            try {
                const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
                return {
                    file: encodeWavMono16k(decoded),
                    filename: "voice.wav"
                };
            } finally{
                await ctx.close().catch(()=>{});
            }
        }
    } catch  {
    // Fall back to cleaned raw blob if decodeAudioData is unsupported
    }
    const baseType = (blob.type || "audio/webm").split(";")[0].trim() || "audio/webm";
    const ext = baseType.includes("mp4") ? "mp4" : baseType.includes("ogg") ? "ogg" : "webm";
    return {
        file: new Blob([
            blob
        ], {
            type: baseType
        }),
        filename: `voice.${ext}`
    };
}
function MicButton({ label = "Speak", disabled = false, onTranscript, onFallbackMessage }) {
    const [recording, setRecording] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const [busy, setBusy] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(false);
    const recorderRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(null);
    const chunksRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])([]);
    const startedAtRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useRef"])(0);
    async function startRecording() {
        if (disabled || busy) return;
        if ("TURBOPACK compile-time truthy", 1) return;
        //TURBOPACK unreachable
        ;
    }
    function stopRecording() {
        if (recorderRef.current && recorderRef.current.state !== "inactive") {
            recorderRef.current.stop();
        }
        setRecording(false);
    }
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
        variant: recording ? "danger" : "secondary",
        disabled: disabled || busy,
        onClick: recording ? stopRecording : startRecording,
        "aria-pressed": recording,
        children: busy ? "Listening..." : recording ? "Stop Mic" : label
    }, void 0, false, {
        fileName: "[project]/components/MicButton.tsx",
        lineNumber: 174,
        columnNumber: 5
    }, this);
}
}),"[project]/components/SafetyStopOverlay.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "SafetyStopOverlay",
    ()=>SafetyStopOverlay
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Button.tsx [app-ssr] (ecmascript)");
"use client";
;
;
function SafetyStopOverlay({ reason, message, onEndSession }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        role: "alertdialog",
        "aria-modal": "true",
        className: "fixed inset-0 z-50 flex items-center justify-center bg-[#0F1115] p-6",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "w-full max-w-[440px] rounded-[12px] border-2 border-[#FF6B6B] bg-[#2A1719] p-6 text-center space-y-4",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "inline-block rounded bg-[#FF6B6B] px-3 py-1 text-[14px] font-bold text-[#0F1115]",
                    children: "SAFETY STOP"
                }, void 0, false, {
                    fileName: "[project]/components/SafetyStopOverlay.tsx",
                    lineNumber: 24,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("h1", {
                    className: "text-[28px] font-bold leading-tight text-[#F5F7FA]",
                    children: "Stop Exercising Now"
                }, void 0, false, {
                    fileName: "[project]/components/SafetyStopOverlay.tsx",
                    lineNumber: 27,
                    columnNumber: 9
                }, this),
                reason ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-[16px] font-medium text-[#FF6B6B]",
                    children: reason
                }, void 0, false, {
                    fileName: "[project]/components/SafetyStopOverlay.tsx",
                    lineNumber: 31,
                    columnNumber: 11
                }, this) : null,
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                    className: "text-[16px] leading-relaxed text-[#F5F7FA]",
                    children: message || "Please stop exercising right away and seek medical help. Do not try another exercise until a doctor says it is safe. (कृपया तुरंत व्यायाम बंद करें और डॉक्टर से संपर्क करें।)"
                }, void 0, false, {
                    fileName: "[project]/components/SafetyStopOverlay.tsx",
                    lineNumber: 33,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                    className: "pt-2",
                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                        variant: "danger",
                        fullWidth: true,
                        onClick: onEndSession,
                        children: "End session"
                    }, void 0, false, {
                        fileName: "[project]/components/SafetyStopOverlay.tsx",
                        lineNumber: 38,
                        columnNumber: 11
                    }, this)
                }, void 0, false, {
                    fileName: "[project]/components/SafetyStopOverlay.tsx",
                    lineNumber: 37,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/components/SafetyStopOverlay.tsx",
            lineNumber: 23,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/components/SafetyStopOverlay.tsx",
        lineNumber: 18,
        columnNumber: 5
    }, this);
}
}),"[project]/components/SetRow.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "SetRow",
    ()=>SetRow
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
;
function SetRow({ setNo, weightKg, reps, rpe, rir, done = true }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "flex items-center justify-between rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 py-2 min-h-[48px]",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-center gap-3",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-[14px] font-semibold text-[#A7B0BE]",
                        children: [
                            "Set ",
                            setNo
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/SetRow.tsx",
                        lineNumber: 16,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-[16px] font-semibold text-[#F5F7FA] tabular-nums",
                        children: [
                            weightKg > 0 ? `${weightKg} kg` : "Bodyweight",
                            " × ",
                            reps
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/SetRow.tsx",
                        lineNumber: 17,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/SetRow.tsx",
                lineNumber: 15,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex items-center gap-2 text-[14px]",
                children: [
                    rir !== undefined ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-[#A7B0BE]",
                        children: [
                            "RIR ",
                            rir
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/SetRow.tsx",
                        lineNumber: 22,
                        columnNumber: 30
                    }, this) : null,
                    rpe !== undefined ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "text-[#A7B0BE]",
                        children: [
                            "RPE ",
                            rpe
                        ]
                    }, void 0, true, {
                        fileName: "[project]/components/SetRow.tsx",
                        lineNumber: 23,
                        columnNumber: 30
                    }, this) : null,
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                        className: "rounded px-2 py-0.5 text-[12px] font-semibold bg-[#B8F34A] text-[#0F1115]",
                        children: done ? "Saved" : "Pending"
                    }, void 0, false, {
                        fileName: "[project]/components/SetRow.tsx",
                        lineNumber: 24,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/SetRow.tsx",
                lineNumber: 21,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/SetRow.tsx",
        lineNumber: 14,
        columnNumber: 5
    }, this);
}
}),"[project]/components/Timer.tsx [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "Timer",
    ()=>Timer
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react-jsx-dev-runtime.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/server/route-modules/app-page/vendored/ssr/react.js [app-ssr] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/components/Button.tsx [app-ssr] (ecmascript)");
"use client";
;
;
;
function Timer({ restEndsAt, defaultSeconds, onStart, onSkip }) {
    const [remaining, setRemaining] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useState"])(0);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["useEffect"])(()=>{
        if (!restEndsAt) {
            setRemaining(0);
            return;
        }
        const update = ()=>{
            const diff = Math.max(0, Math.ceil((new Date(restEndsAt).getTime() - Date.now()) / 1000));
            setRemaining(diff);
        };
        update();
        const id = window.setInterval(update, 500);
        return ()=>window.clearInterval(id);
    }, [
        restEndsAt
    ]);
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const formatted = `${mins}:${String(secs).padStart(2, "0")}`;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "rounded-[12px] border border-[#2C323D] bg-[#1A1E26] p-4 flex items-center justify-between gap-3",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[14px] text-[#A7B0BE]",
                        children: remaining > 0 ? "Rest timer running" : "Ready for next set"
                    }, void 0, false, {
                        fileName: "[project]/components/Timer.tsx",
                        lineNumber: 38,
                        columnNumber: 9
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                        className: "text-[40px] font-bold leading-none tabular-nums mt-1 text-[#B8F34A]",
                        children: remaining > 0 ? formatted : `${defaultSeconds}s`
                    }, void 0, false, {
                        fileName: "[project]/components/Timer.tsx",
                        lineNumber: 41,
                        columnNumber: 9
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/components/Timer.tsx",
                lineNumber: 37,
                columnNumber: 7
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "flex flex-col gap-2 min-w-[120px]",
                children: remaining > 0 ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                    variant: "secondary",
                    onClick: onSkip,
                    children: "Skip rest"
                }, void 0, false, {
                    fileName: "[project]/components/Timer.tsx",
                    lineNumber: 47,
                    columnNumber: 11
                }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$server$2f$route$2d$modules$2f$app$2d$page$2f$vendored$2f$ssr$2f$react$2d$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$components$2f$Button$2e$tsx__$5b$app$2d$ssr$5d$__$28$ecmascript$29$__["Button"], {
                    variant: "primary",
                    onClick: ()=>onStart(defaultSeconds),
                    children: "Start rest"
                }, void 0, false, {
                    fileName: "[project]/components/Timer.tsx",
                    lineNumber: 51,
                    columnNumber: 11
                }, this)
            }, void 0, false, {
                fileName: "[project]/components/Timer.tsx",
                lineNumber: 45,
                columnNumber: 7
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/components/Timer.tsx",
        lineNumber: 36,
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
}),"[project]/lib/offline/storage.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "loadLocalActiveWorkout",
    ()=>loadLocalActiveWorkout,
    "saveLocalActiveWorkout",
    ()=>saveLocalActiveWorkout
]);
const ACTIVE_WORKOUT_KEY = "gb_active_workout_v1";
function saveLocalActiveWorkout(workout) {
    if ("TURBOPACK compile-time truthy", 1) return;
    //TURBOPACK unreachable
    ;
}
function loadLocalActiveWorkout() {
    if ("TURBOPACK compile-time truthy", 1) return null;
    //TURBOPACK unreachable
    ;
}
}),"[project]/lib/safety/rules.ts [app-ssr] (ecmascript)",((__turbopack_context__) => {


__turbopack_context__.s([
    "HARD_STOP_RULES",
    ()=>HARD_STOP_RULES,
    "STOP_MESSAGE",
    ()=>STOP_MESSAGE,
    "checkSafety",
    ()=>checkSafety
]);
const HARD_STOP_RULES = [
    {
        id: "chest_pain",
        label: "Chest pain or tightness",
        patterns: [
            /\bchest\s*(pain|tight(ness)?|pressure|heaviness|hurt(s|ing)?|burning)\b/i,
            /\bheart\s*(pain|racing|pounding|attack)\b/i,
            /\bseene\s*(mein|me|main)?\s*(dard|jalk?an|bharipan|pressure)\b/i,
            /\bchhati\s*(mein|me|main)?\s*(dard|bharipan|pressure)\b/i,
            /\bsine\s*(mein|me|main)?\s*dard\b/i,
            /सीने\s*में\s*दर्द/u,
            /छाती\s*में\s*दर्द/u
        ]
    },
    {
        id: "sharp_stabbing_pain",
        label: "Sharp or stabbing pain",
        patterns: [
            /\b(sharp|stabbing|shooting|sudden\s+severe|piercing)\s*(pain|ache)?\b/i,
            /\b(tez|teekha|tikha|bhayankar|achanak)\s*dard\b/i,
            /ते[ज़ज]\s*दर्द/u,
            /तीखा\s*दर्द/u,
            /चुभने\s*वाला\s*दर्द/u
        ]
    },
    {
        id: "joint_instability",
        label: "Joint instability",
        patterns: [
            /\bjoint\s*(instability|gave\s*way|giving\s*way|buckl(ed|ing)|popped|dislocat(ed|ion))\b/i,
            /\b(knee|ankle|shoulder|elbow|hip)\s*(buckl(ed|ing)|gave\s*way|giving\s*way|popped|dislocat(ed|ion)|slip(ped)?|twisted\s+badly)\b/i,
            /\b(jod|ghutna|kandha|takhna)\s*(hil|utar|lachak|fisal|mud)\b/i,
            /उतर\s*गया/u,
            /लचक\s*गया/u
        ]
    },
    {
        id: "dizziness_fainting",
        label: "Dizziness, fainting, or trouble breathing",
        patterns: [
            /\b(dizz(y|iness)|faint(ed|ing)?|light[\s-]?head(ed)?|black(ed)?\s*out|vertigo)\b/i,
            /\b(short(ness)?\s*of\s*breath|trouble\s*breathing|can'?t\s*breathe|hard\s*to\s*breathe|breathless)\b/i,
            /\bchakkar\s*(aa\s*raha|aa\s*rahi|aaraha|aaya|lag\s*raha)?\b/i,
            /\bbehosh(i)?\b/i,
            /\bsaans\s*(phool|nahi|ruk|lene\s*mein\s*dikkat)\b/i,
            /चक्कर/u,
            /बेहोश/u,
            /सांस\s*(नहीं|लेने\s*में\s*तकलीफ|फूल)/u
        ]
    }
];
const MILD_PAIN_PATTERNS = [
    /\b(mild\s*pain|little\s*pain|slight\s*pain|sore(ness)?|ach(e|ing)|stiff(ness)?|tight(ness)?|discomfort|tweak(ed)?)\b/i,
    /\b(halka|thoda|thodi|mamuli)\s*(dard|dukh)\b/i,
    /\bdukh\s*raha\b/i,
    /हल्का\s*दर्द/u,
    /थो[ड़ड]ा\s*दर्द/u
];
const BODY_AREA_RULES = [
    {
        area: "shoulder",
        patterns: [
            /\bshoulder(s)?\b/i,
            /\bkandha|kandhe\b/i,
            /कंध/u
        ]
    },
    {
        area: "knee",
        patterns: [
            /\bknee(s)?\b/i,
            /\bghutna|ghutne\b/i,
            /घुटने|घुटना/u
        ]
    },
    {
        area: "back",
        patterns: [
            /\b(lower\s*)?back\b/i,
            /\bkamar\b/i,
            /\bpeeth\b/i,
            /कमर|पीठ/u
        ]
    },
    {
        area: "wrist",
        patterns: [
            /\bwrist(s)?\b/i,
            /\bkalai\b/i,
            /कलाई/u
        ]
    },
    {
        area: "elbow",
        patterns: [
            /\belbow(s)?\b/i,
            /\bkohni\b/i,
            /कोहनी/u
        ]
    },
    {
        area: "ankle",
        patterns: [
            /\bankle(s)?\b/i,
            /\btakhna\b/i,
            /टखना/u
        ]
    },
    {
        area: "hip",
        patterns: [
            /\bhip(s)?\b/i,
            /\bkulha\b/i
        ]
    },
    {
        area: "neck",
        patterns: [
            /\bneck\b/i,
            /\bgardan\b/i,
            /गर्दन/u
        ]
    }
];
const DISORDERED_EATING_PATTERNS = [
    /\b(starv(e|ing)|skip(ping)?\s*meals|purge|purging|vomit(ing)?\s*after\s*eating|anorex|bulim|hate\s*my\s*body|eat\s*nothing)\b/i,
    /\b(bhukha|khana\s*chhod|ulti\s*kar)\b/i
];
const STOP_MESSAGE = "Please stop exercising right away and seek medical help. Do not try another exercise until a doctor says it is safe. (कृपया तुरंत व्यायाम बंद करें और डॉक्टर से संपर्क करें।)";
function checkSafety(inputText) {
    const text = String(inputText || "").trim().replace(/\s+/g, " ");
    if (!text) {
        return {
            severity: "none",
            reason: null,
            matchedRule: null,
            affectedAreas: [],
            hideCalories: false,
            seekMedicalHelp: false,
            message: null
        };
    }
    const hideCalories = DISORDERED_EATING_PATTERNS.some((re)=>re.test(text));
    for (const rule of HARD_STOP_RULES){
        if (rule.patterns.some((re)=>re.test(text))) {
            return {
                severity: "stop",
                reason: rule.label,
                matchedRule: rule.id,
                affectedAreas: [],
                hideCalories,
                seekMedicalHelp: true,
                message: STOP_MESSAGE
            };
        }
    }
    const affectedAreas = BODY_AREA_RULES.filter((b)=>b.patterns.some((re)=>re.test(text))).map((b)=>b.area);
    const hasMildPain = MILD_PAIN_PATTERNS.some((re)=>re.test(text));
    if (hasMildPain || affectedAreas.length > 0 && /\b(pain|hurt|dard|dukh)\b/i.test(text)) {
        const areaText = affectedAreas.length > 0 ? affectedAreas.join(", ") : "affected area";
        return {
            severity: "modify",
            reason: `Mild discomfort reported (${areaText})`,
            matchedRule: "mild_pain",
            affectedAreas,
            hideCalories,
            seekMedicalHelp: false,
            message: `We will avoid or lighten exercises that stress your ${areaText}. Stop immediately if it turns sharp.`
        };
    }
    return {
        severity: "none",
        reason: null,
        matchedRule: null,
        affectedAreas: [],
        hideCalories,
        seekMedicalHelp: false,
        message: null
    };
}
})];})()

//# sourceMappingURL=_0v5rp-i-a_0-5._.js.map