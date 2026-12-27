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

module.exports = {
  getLocalDateParts,
  addDaysToDateKey,
  computeConsistencySummary,
};
