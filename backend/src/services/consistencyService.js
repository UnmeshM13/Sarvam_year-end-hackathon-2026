const WEEKDAY_ORDER = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const MON_FIRST_INDEX = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 };

function safeTimeZone(tz) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return tz;
  } catch {
    return "Asia/Kolkata";
  }
}

/**
 * Returns { dateKey: "YYYY-MM-DD", weekday: "mon".."sun" } in the given IANA timezone.
 */
function getLocalDateParts(dateInput, timeZone) {
  const tz = safeTimeZone(timeZone);
  const d = new Date(dateInput);
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const parts = formatter.formatToParts(d);
  const map = {};
  for (const p of parts) {
    map[p.type] = p.value;
  }
  const dateKey = `${map.year}-${map.month}-${map.day}`;
  const shortDay = String(map.weekday || "").slice(0, 3).toLowerCase();
  const weekday = WEEKDAY_ORDER.includes(shortDay) ? shortDay : "mon";
  return { dateKey, weekday };
}

function addDaysToDateKey(dateKey, deltaDays) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = utc.getUTCFullYear();
  const mm = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(utc.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function getWeekdayForDateKey(dateKey) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAY_ORDER[utc.getUTCDay()];
}

function computeConsistencySummary({ profile = {}, workouts = [], now = new Date() } = {}) {
  const timezone = safeTimeZone(profile.timezone || "Asia/Kolkata");
  const preferredTime =
    typeof profile.preferredTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(profile.preferredTime)
      ? profile.preferredTime
      : "18:00";
  const rawDays = Array.isArray(profile.workoutDays) && profile.workoutDays.length > 0
    ? profile.workoutDays
    : ["mon", "wed", "fri"];
  const workoutDays = Array.from(new Set(rawDays.filter((d) => MON_FIRST_INDEX[d] !== undefined)));
  const plannedSet = new Set(workoutDays);
  const weeklyGoal = Math.max(1, workoutDays.length);

  const doneWorkouts = (Array.isArray(workouts) ? workouts : []).filter((w) => w && w.status === "done");
  const completedDates = new Set();
  for (const w of doneWorkouts) {
    const stamp = w.completedAt || w.createdAt;
    if (!stamp) continue;
    completedDates.add(getLocalDateParts(stamp, timezone).dateKey);
  }

  const todayParts = getLocalDateParts(now, timezone);
  const todayKey = todayParts.dateKey;
  const todayMonOffset = MON_FIRST_INDEX[todayParts.weekday] ?? 0;
  const weekStartKey = addDaysToDateKey(todayKey, -todayMonOffset);

  // Current week completed count
  let completedThisWeek = 0;
  for (let i = 0; i <= todayMonOffset; i += 1) {
    const key = addDaysToDateKey(weekStartKey, i);
    if (completedDates.has(key)) completedThisWeek += 1;
  }

  // Streak calculation: planned rest days do NOT break the streak.
  // Today as an uncompleted planned day does not break the streak yet.
  let streakWorkouts = 0;
  let streakDays = 0;
  for (let offset = 0; offset < 365; offset += 1) {
    const key = addDaysToDateKey(todayKey, -offset);
    const wd = getWeekdayForDateKey(key);
    const didWorkout = completedDates.has(key);
    const isPlanned = plannedSet.has(wd);

    if (didWorkout) {
      streakWorkouts += 1;
      streakDays += 1;
      continue;
    }

    if (!isPlanned) {
      // Planned rest day: never breaks streak (only count streakDays once at least 1 workout is in the streak or keep walking)
      if (streakWorkouts > 0) streakDays += 1;
      continue;
    }

    if (offset === 0) {
      // Today isn't over yet
      continue;
    }

    // Past planned workout day was missed -> streak ends
    break;
  }

  // Check if the previous completed week (Mon..Sun before weekStartKey) was missed
  const prevWeekStartKey = addDaysToDateKey(weekStartKey, -7);
  let prevWeekWorkouts = 0;
  for (let i = 0; i < 7; i += 1) {
    if (completedDates.has(addDaysToDateKey(prevWeekStartKey, i))) {
      prevWeekWorkouts += 1;
    }
  }

  // Also check if user has prior workouts before this week (so brand-new users aren't told they "missed a week")
  let hasPriorWorkoutBeforeThisWeek = false;
  for (const dk of completedDates) {
    if (dk < weekStartKey) {
      hasPriorWorkoutBeforeThisWeek = true;
      break;
    }
  }

  const missedWeek = hasPriorWorkoutBeforeThisWeek && prevWeekWorkouts === 0 && completedThisWeek === 0;

  return {
    schedule: {
      workoutDays,
      preferredTime,
      timezone,
    },
    weeklyGoal,
    thisWeek: {
      completed: completedThisWeek,
      goal: weeklyGoal,
      remaining: Math.max(0, weeklyGoal - completedThisWeek),
    },
    streakWorkouts,
    streakDays,
    missedWeek,
    easierRestart: missedWeek
      ? {
          active: true,
          suggestedMinutes: 10,
          headline: "Welcome back — easy restart",
          message:
            "Life gets busy. Want to start with a gentle 10-minute session today to get moving again?",
        }
      : {
          active: false,
          suggestedMinutes: null,
          headline: null,
          message: null,
        },
  };
}

function getDaysInMonth(year, month1Based) {
  return new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
}

function evaluateWorkoutCompletion(workout, sets = []) {
  if (!workout) return "rest";
  const plannedExercises = Array.isArray(workout?.plan?.exercises)
    ? workout.plan.exercises
    : [];
  const plannedTotal = plannedExercises.reduce(
    (sum, ex) => sum + (typeof ex?.sets === "number" ? ex.sets : 0),
    0
  );

  if (workout.status === "done") {
    if (plannedTotal > 0 && sets.length < plannedTotal) {
      return "partly_done";
    }
    return "done";
  }

  if (sets.length > 0) {
    return "partly_done";
  }
  return "partly_done";
}

const OFFLINE_SYNC_MAX_MS = 48 * 60 * 60 * 1000;

/**
 * Checks whether a workout day (YYYY-MM-DD in user's timezone) can be added or edited
 * at `now` (server clock). Allowed until 11:59 pm the next day in the user's timezone.
 * Offline sets logged on time may sync up to 48 hours late.
 */
function getEditWindowStatus({
  dateKey,
  timezone = "Asia/Kolkata",
  now = new Date(),
  isOfflineSync = false,
  loggedAt = null,
}) {
  const tz = safeTimeZone(timezone);
  const todayKey = getLocalDateParts(now, tz).dateKey;
  const deadlineDateKey = addDaysToDateKey(dateKey, 1);
  const deadlineText = `${deadlineDateKey} 23:59 (${tz})`;

  if (dateKey > todayKey) {
    return {
      allowed: false,
      reason: "future_date",
      message: "Future workout dates are not allowed.",
      deadlineDateKey,
      deadlineText,
    };
  }

  // Allowed on dateKey itself or the next day (until 23:59 in user's timezone)
  if (todayKey <= deadlineDateKey) {
    return {
      allowed: true,
      reason: "within_deadline",
      message: `Editable until ${deadlineText}`,
      deadlineDateKey,
      deadlineText,
    };
  }

  if (isOfflineSync && loggedAt) {
    const loggedMs = new Date(loggedAt).getTime();
    const nowMs = new Date(now).getTime();
    if (Number.isFinite(loggedMs) && loggedMs <= nowMs + 60000) {
      const loggedDateKey = getLocalDateParts(new Date(loggedMs), tz).dateKey;
      const loggedOnTime = loggedDateKey >= dateKey && loggedDateKey <= deadlineDateKey;
      const within48Hours = nowMs - loggedMs <= OFFLINE_SYNC_MAX_MS;
      if (loggedOnTime && within48Hours) {
        return {
          allowed: true,
          reason: "offline_sync_grace",
          message: "Synced within 48-hour offline grace window.",
          deadlineDateKey,
          deadlineText,
        };
      }
      return {
        allowed: false,
        reason: "offline_sync_expired",
        message: "Offline sync expired (must be logged on time and synced within 48 hours).",
        deadlineDateKey,
        deadlineText,
      };
    }
  }

  return {
    allowed: false,
    reason: "locked_after_deadline",
    message: `Locked (editable only until ${deadlineText}).`,
    deadlineDateKey,
    deadlineText,
  };
}

function computeCalendarMonth({
  user = {},
  workouts = [],
  setLogs = [],
  month,
  now = new Date(),
} = {}) {
  const profile = user.profile || {};
  const timezone = safeTimeZone(profile.timezone || "Asia/Kolkata");
  const rawDays =
    Array.isArray(profile.workoutDays) && profile.workoutDays.length > 0
      ? profile.workoutDays
      : ["mon", "wed", "fri"];
  const plannedSet = new Set(rawDays.filter((d) => MON_FIRST_INDEX[d] !== undefined));

  const todayKey = getLocalDateParts(now, timezone).dateKey;
  const signupDateKey = user.createdAt
    ? getLocalDateParts(user.createdAt, timezone).dateKey
    : todayKey;

  const targetMonth =
    typeof month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(month)
      ? month
      : todayKey.slice(0, 7);

  const [year, monthNum] = targetMonth.split("-").map(Number);
  const daysCount = getDaysInMonth(year, monthNum);

  const setsByWorkout = new Map();
  for (const s of setLogs || []) {
    const wid = String(s.workoutId);
    if (!setsByWorkout.has(wid)) setsByWorkout.set(wid, []);
    setsByWorkout.get(wid).push(s);
  }

  const workoutsByDay = new Map();
  for (const w of workouts || []) {
    const stamp = w.completedAt || w.createdAt;
    if (!stamp) continue;
    const dk = getLocalDateParts(stamp, timezone).dateKey;
    if (!dk.startsWith(`${targetMonth}-`)) continue;
    const wSets = setsByWorkout.get(String(w._id)) || [];
    if (!workoutsByDay.has(dk)) workoutsByDay.set(dk, []);
    workoutsByDay.get(dk).push({
      _id: String(w._id),
      title: w.plan?.title || `${w.minutesAvailable}-min Workout`,
      mode: w.mode || w.plan?.mode || "gym",
      status: w.status,
      minutesAvailable: w.minutesAvailable,
      addedManually: Boolean(w.addedManually),
      progressNote: w.progressNote || null,
      progressStats: w.progressStats || null,
      sets: wSets,
    });
  }

  const firstWeekday = getWeekdayForDateKey(`${targetMonth}-01`);
  const leadingEmptyDays = MON_FIRST_INDEX[firstWeekday] ?? 0;

  const days = [];
  for (let d = 1; d <= daysCount; d += 1) {
    const dd = String(d).padStart(2, "0");
    const dateKey = `${targetMonth}-${dd}`;
    const weekday = getWeekdayForDateKey(dateKey);
    const dayWorkouts = workoutsByDay.get(dateKey) || [];
    const isPlanned = plannedSet.has(weekday);

    let state = "rest";
    if (dayWorkouts.length > 0) {
      const states = dayWorkouts.map((dw) => evaluateWorkoutCompletion(dw, dw.sets));
      state = states.includes("done") ? "done" : "partly_done";
    } else if (dateKey >= signupDateKey && dateKey < todayKey && isPlanned) {
      state = "missed";
    }

    const editWindow = getEditWindowStatus({ dateKey, timezone, now });

    days.push({
      dateKey,
      dayOfMonth: d,
      weekday,
      isPlanned,
      state,
      editable: editWindow.allowed,
      deadlineText: editWindow.deadlineText,
      lockMessage: editWindow.message,
      workouts: dayWorkouts,
    });
  }

  return {
    month: targetMonth,
    timezone,
    signupDateKey,
    todayKey,
    leadingEmptyDays,
    days,
  };
}

module.exports = {
  getLocalDateParts,
  addDaysToDateKey,
  getEditWindowStatus,
  computeConsistencySummary,
  computeCalendarMonth,
};
