const MILD_PAIN_AVOID_MAP = {
  shoulder: {
    movements: ["vertical_push"],
    muscles: [],
    note: "Avoided overhead pressing to protect your shoulder.",
  },
  knee: {
    movements: ["squat", "lunge"],
    muscles: [],
    note: "Avoided knee-dominant squats and lunges.",
  },
  back: {
    movements: ["hinge"],
    muscles: [],
    slugs: ["barbell-bent-over-row", "barbell-back-squat", "kettlebell-swing"],
    note: "Avoided heavy lower-back loading exercises.",
  },
  wrist: {
    movements: [],
    muscles: [],
    slugs: ["push-up", "barbell-bench-press", "plank"],
    note: "Avoided wrist-loading presses and floor planks.",
  },
  elbow: {
    movements: ["elbow_extension", "elbow_flexion"],
    muscles: [],
    note: "Avoided direct elbow isolation work.",
  },
  ankle: {
    movements: ["calf_raise", "lunge"],
    muscles: [],
    note: "Avoided ankle-loading movements.",
  },
  hip: {
    movements: ["hinge", "lunge"],
    muscles: [],
    note: "Avoided deep hip loading.",
  },
  neck: {
    movements: ["vertical_push"],
    muscles: [],
    note: "Avoided overhead neck strain.",
  },
};

const WORK_SECONDS_PER_SET = 40;
const TRANSITION_SECONDS = 30;
const RAMP_UP_SECONDS_PER_COMPOUND = 60;

function normalizeEquipmentList(list) {
  const set = new Set(["bodyweight"]);
  if (Array.isArray(list)) {
    for (const item of list) {
      const clean = String(item || "").trim().toLowerCase();
      if (clean) set.add(clean);
    }
  }
  return set;
}

function getActiveUnavailableSet(unavailableEntries, now = new Date()) {
  const blocked = new Set();
  if (!Array.isArray(unavailableEntries)) return blocked;
  for (const entry of unavailableEntries) {
    if (!entry) continue;
    const name = typeof entry === "string" ? entry : entry.equipment;
    const expiresAt = typeof entry === "string" ? null : entry.expiresAt;
    if (!name) continue;
    if (expiresAt && new Date(expiresAt).getTime() <= now.getTime()) {
      continue; // Expired — ignore
    }
    const clean = String(name).trim().toLowerCase();
    if (clean !== "bodyweight") {
      blocked.add(clean);
    }
  }
  return blocked;
}

function isExerciseAllowed(exercise, availableSet, blockedSet, painAreas = []) {
  const reqEq = Array.isArray(exercise.equipment) && exercise.equipment.length > 0
    ? exercise.equipment.map((e) => String(e).trim().toLowerCase())
    : ["bodyweight"];

  for (const eq of reqEq) {
    if (eq === "bodyweight") continue;
    if (!availableSet.has(eq) || blockedSet.has(eq)) {
      return false;
    }
  }

  for (const area of painAreas) {
    const rule = MILD_PAIN_AVOID_MAP[area];
    if (!rule) continue;
    if (rule.movements.includes(exercise.movement)) return false;
    if (Array.isArray(rule.slugs) && rule.slugs.includes(exercise.slug)) return false;
    if (rule.muscles.some((m) => (exercise.muscles || []).includes(m))) return false;
  }

  return true;
}

function computeWarmupMinutes(minutesAvailable) {
  if (minutesAvailable <= 12) return 3;
  if (minutesAvailable <= 20) return 3;
  if (minutesAvailable <= 35) return 5;
  if (minutesAvailable <= 50) return 6;
  return 7;
}

function computeExerciseSeconds(sets, restSeconds, isCompound, isFirstCompound) {
  const work = sets * WORK_SECONDS_PER_SET;
  const rest = Math.max(0, sets - 1) * restSeconds;
  const ramp = isCompound && isFirstCompound ? RAMP_UP_SECONDS_PER_COMPOUND : 0;
  return work + rest + TRANSITION_SECONDS + ramp;
}

function estimateTotalMinutes(warmupMinutes, items) {
  const workSeconds = items.reduce((sum, item, idx) => {
    const isFirstCompound = item.compound && items.findIndex((x) => x.compound) === idx;
    return sum + computeExerciseSeconds(item.sets, item.restSeconds, item.compound, isFirstCompound);
  }, 0);
  return Math.ceil(warmupMinutes + workSeconds / 60);
}

function buildFoodGuidance({ dietPref = "any", hideCalories = false, minutesAvailable }) {
  const pre =
    dietPref === "vegan"
      ? "Banana or soaked almonds 30–45 min before training."
      : dietPref === "veg"
        ? "Banana with a handful of roasted chana or light poha 30–45 min before training."
        : "Banana or toast with peanut butter 30–45 min before training.";

  const post =
    dietPref === "vegan"
      ? "Dal-chawal, tofu, or chana with water within 2 hours."
      : dietPref === "veg"
        ? "Paneer, dal-chawal, curd, or milk with water within 2 hours."
        : "Eggs, chicken, paneer, or dal-chawal with water within 2 hours.";

  return {
    preWorkout: minutesAvailable <= 20 ? `Light snack if hungry: ${pre}` : pre,
    postWorkout: post,
    hydration: "Sip water between sets.",
    // Never include calorie numbers when hideCalories is true
    caloriesShown: !hideCalories,
  };
}

function buildWorkoutPlan({
  exercises,
  minutesAvailable,
  mode = "gym",
  equipment = ["bodyweight"],
  unavailableEquipment = [],
  goal = "general",
  mildPainAreas = [],
  comebackDaysAway = 0,
  dietPref = "any",
  hideCalories = false,
  progressionByExercise = {},
  now = new Date(),
}) {
  const limitMinutes = Math.max(10, Math.min(180, Math.round(Number(minutesAvailable) || 20)));
  const isComeback = comebackDaysAway >= 7;
  const availableSet = normalizeEquipmentList(equipment);
  const blockedSet = getActiveUnavailableSet(unavailableEquipment, now);

  const allowed = (exercises || []).filter((ex) =>
    isExerciseAllowed(ex, availableSet, blockedSet, mildPainAreas)
  );

  const warmupMinutes = Math.min(computeWarmupMinutes(limitMinutes), Math.max(2, Math.floor(limitMinutes * 0.25)));
  const isShort = limitMinutes <= 25;

  // Choose preferred movement order for balanced session
  const preferredOrder = isShort
    ? ["horizontal_push", "squat", "horizontal_pull", "hinge", "core_brace"]
    : [
        "squat",
        "horizontal_push",
        "horizontal_pull",
        "hinge",
        "vertical_push",
        "vertical_pull",
        "lunge",
        "elbow_flexion",
        "elbow_extension",
        "lateral_raise",
        "core_brace",
        "calf_raise",
      ];

  const picked = [];
  const usedSlugs = new Set();

  for (const movement of preferredOrder) {
    const candidates = allowed.filter(
      (ex) => ex.movement === movement && !usedSlugs.has(ex.slug)
    );
    if (candidates.length === 0) continue;
    // Prefer equipment-using exercises over pure bodyweight when user has gear
    candidates.sort((a, b) => {
      const aGear = (a.equipment || []).some((e) => e !== "bodyweight") ? 1 : 0;
      const bGear = (b.equipment || []).some((e) => e !== "bodyweight") ? 1 : 0;
      if (aGear !== bGear) return bGear - aGear;
      return (b.compound ? 1 : 0) - (a.compound ? 1 : 0);
    });
    const chosen = candidates[0];
    usedSlugs.add(chosen.slug);
    picked.push(chosen);
  }

  // Fallback if pain/equipment filters left fewer than 2 exercises
  if (picked.length === 0) {
    for (const ex of allowed) {
      if (!usedSlugs.has(ex.slug)) {
        usedSlugs.add(ex.slug);
        picked.push(ex);
      }
      if (picked.length >= 4) break;
    }
  }

  const baseSets = isComeback ? 2 : goal === "strength" ? 4 : 3;
  const maxExercises = isShort ? 3 : limitMinutes <= 40 ? 5 : 6;
  const repRange =
    goal === "strength"
      ? { min: 6, max: 8 }
      : goal === "muscle"
        ? { min: 8, max: 12 }
        : { min: 10, max: 12 };

  let items = picked.slice(0, maxExercises).map((ex) => {
    const eq = ex.equipment || ["bodyweight"];
    const isBodyweight = eq.length === 1 && eq[0] === "bodyweight";
    const prog = progressionByExercise?.[ex.slug];
    return {
      exerciseId: ex.slug,
      name: ex.name,
      muscles: ex.muscles || [],
      equipment: eq,
      movement: ex.movement || "general",
      compound: Boolean(ex.compound),
      sets: ex.compound ? baseSets : Math.min(baseSets, isComeback ? 2 : 3),
      repRange: ex.movement === "core_brace" ? { min: 20, max: 40 } : repRange,
      restSeconds: ex.compound
        ? Math.max(75, Math.min(120, Number(ex.restSeconds) || 90))
        : Math.max(45, Math.min(60, Number(ex.restSeconds) || 60)),
      cues: (ex.cues || []).slice(0, 3),
      rampUpNote: ex.compound && !isComeback ? "Do 1 light warm-up set before working sets." : null,
      lastWeightKg: prog?.lastWeightKg ?? null,
      suggestedWeightKg: prog?.suggestedWeightKg ?? (isBodyweight ? 0 : null),
      progressionAction: prog?.action ?? "baseline",
      progressionReason:
        prog?.reason ??
        (isBodyweight
          ? "No history yet — focus on clean, controlled reps."
          : "No history yet — pick a light weight you can control cleanly."),
    };
  });

  let trimmedReason = null;
  // Strictly fit within minutesAvailable
  while (items.length > 0 && estimateTotalMinutes(warmupMinutes, items) > limitMinutes) {
    // First try trimming sets down to 2, then 1
    const reducible = items.find((i) => i.sets > 2);
    if (reducible) {
      reducible.sets -= 1;
      trimmedReason = `Volume trimmed so the workout fits inside ${limitMinutes} minutes.`;
      continue;
    }
    if (items.length > 1) {
      items = items.slice(0, items.length - 1);
      trimmedReason = `Picked fewer exercises so warm-up, sets, and rest stay within ${limitMinutes} minutes.`;
      continue;
    }
    if (items[0].sets > 1) {
      items[0].sets -= 1;
      trimmedReason = `Kept 1 focused set so the session fits inside ${limitMinutes} minutes.`;
      continue;
    }
    // Last resort: shorten rest slightly
    if (items[0].restSeconds > 30) {
      items[0].restSeconds = Math.max(30, items[0].restSeconds - 15);
      continue;
    }
    break;
  }

  const estimatedMinutes = Math.min(limitMinutes, estimateTotalMinutes(warmupMinutes, items));
  const modifications = mildPainAreas
    .map((a) => MILD_PAIN_AVOID_MAP[a]?.note)
    .filter(Boolean);

  return {
    mode: mode === "home" ? "home" : "gym",
    title: isComeback
      ? "Welcome Back — Easy Restart"
      : mode === "home"
        ? isShort
          ? "Quick Home Session"
          : "Home Workout"
        : isShort
          ? "Quick Full-Body Session"
          : "Balanced Gym Session",
    focus: isShort ? "Full Body (compact)" : "Full Body (complementary push, pull & legs)",
    minutesAvailable: limitMinutes,
    estimatedMinutes,
    warmup: {
      minutes: warmupMinutes,
      steps: [
        "1–2 min easy marching, brisk walk, or arm swings",
        "1–2 min shoulder circles, hip hinges, and bodyweight half-squats",
        "1 light ramp-up set on your first compound lift",
      ],
    },
    exercises: items,
    comebackMode: isComeback,
    comebackMessage: isComeback
      ? `Welcome back after ${Math.floor(comebackDaysAway)} days! Today is lighter with fewer sets so you ease in smoothly.`
      : null,
    trimmedReason,
    modifications,
    foodGuidance: buildFoodGuidance({ dietPref, hideCalories, minutesAvailable: limitMinutes }),
    source: "template",
  };
}

function findSwaps({
  exercises,
  targetSlug,
  equipment = ["bodyweight"],
  unavailableEquipment = [],
  mildPainAreas = [],
  now = new Date(),
}) {
  const target = (exercises || []).find((ex) => ex.slug === targetSlug);
  const availableSet = normalizeEquipmentList(equipment);
  const blockedSet = getActiveUnavailableSet(unavailableEquipment, now);

  const candidates = (exercises || []).filter(
    (ex) =>
      ex.slug !== targetSlug &&
      isExerciseAllowed(ex, availableSet, blockedSet, mildPainAreas)
  );

  if (!target) {
    return candidates.slice(0, 4).map(formatSwap);
  }

  const targetMuscles = new Set(target.muscles || []);

  candidates.sort((a, b) => {
    const aSameMove = a.movement === target.movement ? 1 : 0;
    const bSameMove = b.movement === target.movement ? 1 : 0;
    if (aSameMove !== bSameMove) return bSameMove - aSameMove;

    const aOverlap = (a.muscles || []).filter((m) => targetMuscles.has(m)).length;
    const bOverlap = (b.muscles || []).filter((m) => targetMuscles.has(m)).length;
    return bOverlap - aOverlap;
  });

  const matching = candidates.filter(
    (ex) =>
      ex.movement === target.movement ||
      (ex.muscles || []).some((m) => targetMuscles.has(m))
  );

  return (matching.length > 0 ? matching : candidates).slice(0, 4).map(formatSwap);
}

function formatSwap(ex) {
  return {
    exerciseId: ex.slug,
    name: ex.name,
    muscles: ex.muscles || [],
    equipment: ex.equipment || ["bodyweight"],
    movement: ex.movement || "general",
    compound: Boolean(ex.compound),
    restSeconds: ex.restSeconds || 60,
    cues: (ex.cues || []).slice(0, 3),
  };
}

module.exports = {
  buildWorkoutPlan,
  findSwaps,
  isExerciseAllowed,
  getActiveUnavailableSet,
  estimateTotalMinutes,
};
