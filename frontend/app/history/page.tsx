"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import { Card } from "@/components/Card";
import { Button } from "@/components/Button";
import { Alert } from "@/components/Alert";
import { BottomNav } from "@/components/BottomNav";
import { useLanguage } from "@/components/LanguageProvider";
import {
  apiFetch,
  ApiError,
  type CalendarDayEntry,
  type CalendarMonthResponse,
  type ConsistencySummary,
  type ProgressionResponse,
  type WorkoutRecord,
} from "@/lib/api";

function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function DayRingIcon({ state }: { state: CalendarDayEntry["state"] }) {
  if (state === "done") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#B8F34A]" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="3.2" />
        <path d="M8.5 12.2l2.3 2.3 4.7-4.8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (state === "partly_done") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#F5C542]" aria-hidden="true">
        <circle cx="12" cy="12" r="8" fill="none" stroke="#2C323D" strokeWidth="3.2" />
        <path d="M12 4a8 8 0 0 1 0 16" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (state === "missed") {
    return (
      <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#8A94A6]" aria-hidden="true">
        <line x1="7" y1="12" x2="17" y2="12" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    );
  }
  return <span className="h-5 w-5 inline-block" aria-hidden="true" />;
}

export default function HistoryPage() {
  const router = useRouter();
  const { copy } = useLanguage();
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [progression, setProgression] = useState<ProgressionResponse | null>(null);
  const [consistency, setConsistency] = useState<ConsistencySummary | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
  const [calendar, setCalendar] = useState<CalendarMonthResponse | null>(null);
  const [selectedDay, setSelectedDay] = useState<CalendarDayEntry | null>(null);
  const [selectedExId, setSelectedExId] = useState<string>("");
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [manualExId, setManualExId] = useState("push-up");
  const [manualWeight, setManualWeight] = useState("0");
  const [manualReps, setManualReps] = useState("10");
  const [manualDuration, setManualDuration] = useState("");
  const [manualBusy, setManualBusy] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);
  const [checkinOptIn, setCheckinOptIn] = useState(false);
  const [checkinReply, setCheckinReply] = useState<string | null>(null);
  const [checkinNote, setCheckinNote] = useState<string | null>(null);
  const [checkinBusy, setCheckinBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [discardNotice, setDiscardNotice] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("notice") === "empty_discarded") {
        setDiscardNotice("Workout not logged because no sets were recorded");
      }
    }
  }, []);

  async function refreshAllHistory(targetMonth = calendarMonth) {
    const [wRes, pRes, cRes, calRes] = await Promise.all([
      apiFetch<{ workouts: WorkoutRecord[] }>("/api/workouts"),
      apiFetch<ProgressionResponse>("/api/progression").catch(() => null),
      apiFetch<ConsistencySummary>("/api/consistency").catch(() => null),
      apiFetch<CalendarMonthResponse>(`/api/consistency/calendar?month=${targetMonth}`).catch(() => null),
    ]);
    setWorkouts(wRes.workouts || []);
    if (pRes) {
      setProgression(pRes);
      if (!selectedExId && pRes.exercises.length > 0) {
        setSelectedExId(pRes.exercises[0].exerciseId);
      }
    }
    if (cRes) setConsistency(cRes);
    if (calRes) {
      setCalendar(calRes);
      if (selectedDay) {
        const refreshedDay = calRes.days.find((d) => d.dateKey === selectedDay.dateKey) || null;
        setSelectedDay(refreshedDay);
      }
    }
  }

  useEffect(() => {
    Promise.all([
      apiFetch<{ workouts: WorkoutRecord[] }>("/api/workouts"),
      apiFetch<ProgressionResponse>("/api/progression").catch(() => null),
      apiFetch<ConsistencySummary>("/api/consistency").catch(() => null),
      apiFetch<CalendarMonthResponse>(`/api/consistency/calendar?month=${calendarMonth}`).catch(() => null),
    ])
      .then(([wRes, pRes, cRes, calRes]) => {
        setWorkouts(wRes.workouts || []);
        if (pRes) {
          setProgression(pRes);
          if (pRes.exercises.length > 0) {
            setSelectedExId(pRes.exercises[0].exerciseId);
          }
        }
        if (cRes) setConsistency(cRes);
        if (calRes) setCalendar(calRes);
        apiFetch<{ optIn: boolean }>("/api/checkin/status")
          .then((s) => setCheckinOptIn(Boolean(s.optIn)))
          .catch(() => {});
        setLoading(false);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          router.replace("/login");
          return;
        }
        setError("Could not load history.");
        setLoading(false);
      });
  }, [router]);

  const chartData = workouts
    .slice(0, 7)
    .reverse()
    .map((w) => ({
      day: new Date(w.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      sets: w.progressStats?.totalSets ?? w.sets?.length ?? 0,
    }));

  const selectedProgression =
    progression?.exercises.find((e) => e.exerciseId === selectedExId) ||
    progression?.exercises[0] ||
    null;

  const progressChartData = selectedProgression
    ? selectedProgression.history.map((h) => ({
        day: new Date(h.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        weight: h.maxWeightKg,
        reps: h.avgReps,
        durationSeconds: h.avgDurationSeconds ?? 0,
      }))
    : [];

  return (
    <main className="space-y-4">
      <header className="pt-2 space-y-1">
        <p className="text-[14px] font-semibold text-[#B8F34A]">{copy.appName}</p>
        <h1 className="text-[28px] font-bold">{copy.history.heading}</h1>
      </header>

      {discardNotice ? <Alert variant="info">{discardNotice}</Alert> : null}

      {consistency ? (
        <Card className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[15px] font-semibold">
              This week: {consistency.thisWeek.completed} / {consistency.thisWeek.goal} workouts
            </p>
            <span className="rounded bg-[#192413] border border-[#B8F34A]/50 px-2 py-0.5 text-[12px] font-semibold text-[#B8F34A]">
              {consistency.streakWorkouts}-workout streak
            </span>
          </div>
          <p className="text-[12px] text-[#A7B0BE]">
            Planned rest days never break your streak.
          </p>
          {consistency.easierRestart.active ? (
            <Alert variant="info" title={consistency.easierRestart.headline || "Easy restart"}>
              <p className="mb-2">{consistency.easierRestart.message}</p>
              <Link href="/">
                <Button fullWidth variant="secondary">
                  Plan an easy 10-min restart
                </Button>
              </Link>
            </Alert>
          ) : null}
        </Card>
      ) : null}

      {progression?.comebackMode ? (
        <Alert variant="success" title="Comeback mode active">
          It has been {progression.daysSinceLastWorkout} days since your last finished workout. Your next plan will ease in with fewer sets and ~10% lighter weights.
        </Alert>
      ) : null}

      <Card className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[15px] font-semibold">Weekly check-in agent</p>
            <p className="text-[12px] text-[#A7B0BE]">
              Opt-in only. Sends anonymized workout stats (no name, email, phone, or physio data).
            </p>
          </div>
          <input
            type="checkbox"
            aria-label="Opt in to weekly check-in agent"
            checked={checkinOptIn}
            onChange={async (e) => {
              const next = e.target.checked;
              setCheckinOptIn(next);
              await apiFetch("/api/checkin/opt-in", {
                method: "PUT",
                body: JSON.stringify({ optIn: next }),
              }).catch(() => {});
            }}
            className="h-5 w-5 accent-[#B8F34A]"
          />
        </div>
        {checkinOptIn ? (
          <Button
            variant="secondary"
            fullWidth
            disabled={checkinBusy}
            onClick={async () => {
              setCheckinBusy(true);
              setCheckinNote(null);
              try {
                const res = await apiFetch<{ reply: string; note?: string }>("/api/checkin/weekly", {
                  method: "POST",
                });
                setCheckinReply(res.reply);
                setCheckinNote(res.note || null);
              } catch (err) {
                setCheckinNote(err instanceof ApiError ? err.message : "Could not run check-in.");
              } finally {
                setCheckinBusy(false);
              }
            }}
          >
            {checkinBusy ? "Checking in..." : "Get weekly check-in"}
          </Button>
        ) : null}
        {checkinReply ? (
          <p className="rounded-[10px] border border-[#2C323D] bg-[#0F1115] p-3 text-[13px] text-[#F5F7FA]">
            {checkinReply}
          </p>
        ) : null}
        {checkinNote ? <p className="text-[11px] text-[#A7B0BE]">{checkinNote}</p> : null}
      </Card>

      {calendar ? (
        <Card className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="secondary"
              aria-label="Previous month"
              className="min-h-[40px] px-3 py-1.5 text-[13px]"
              onClick={async () => {
                const nextM = shiftMonth(calendar.month, -1);
                setCalendarMonth(nextM);
                setSelectedDay(null);
                const nextCal = await apiFetch<CalendarMonthResponse>(
                  `/api/consistency/calendar?month=${nextM}`
                ).catch(() => null);
                if (nextCal) setCalendar(nextCal);
              }}
            >
              Prev
            </Button>
            <p className="text-[15px] font-semibold">
              {new Date(`${calendar.month}-01T12:00:00Z`).toLocaleDateString("en-IN", {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
              })}
            </p>
            <Button
              variant="secondary"
              aria-label="Next month"
              className="min-h-[40px] px-3 py-1.5 text-[13px]"
              onClick={async () => {
                const nextM = shiftMonth(calendar.month, 1);
                setCalendarMonth(nextM);
                setSelectedDay(null);
                const nextCal = await apiFetch<CalendarMonthResponse>(
                  `/api/consistency/calendar?month=${nextM}`
                ).catch(() => null);
                if (nextCal) setCalendar(nextCal);
              }}
            >
              Next
            </Button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-[#A7B0BE]">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: calendar.leadingEmptyDays }).map((_, idx) => (
              <div key={`empty-${idx}`} className="min-h-[52px]" />
            ))}
            {calendar.days.map((day) => {
              const isSelected = selectedDay?.dateKey === day.dateKey;
              const stateText =
                day.state === "done"
                  ? "Done"
                  : day.state === "partly_done"
                    ? "Partly done"
                    : day.state === "missed"
                      ? "Missed"
                      : "Rest";
              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  aria-pressed={isSelected}
                  aria-label={`${day.dateKey}: ${stateText}`}
                  className={`min-h-[52px] rounded-[10px] border p-1 flex flex-col items-center justify-between text-[12px] ${
                    isSelected
                      ? "border-[#B8F34A] bg-[#192413]"
                      : "border-[#2C323D] bg-[#0F1115]"
                  }`}
                >
                  <span className="font-semibold text-[#F5F7FA]">{day.dayOfMonth}</span>
                  <DayRingIcon state={day.state} />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#A7B0BE] pt-1">
            <span className="inline-flex items-center gap-1">
              <DayRingIcon state="done" /> Done
            </span>
            <span className="inline-flex items-center gap-1">
              <DayRingIcon state="partly_done" /> Partly done
            </span>
            <span className="inline-flex items-center gap-1">
              <DayRingIcon state="missed" /> Missed
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded border border-[#2C323D]" /> Rest
            </span>
          </div>

          {selectedDay ? (
            <div className="rounded-[12px] border border-[#2C323D] bg-[#0F1115] p-3 space-y-2">
              <p className="text-[14px] font-semibold">
                {selectedDay.dateKey} ·{" "}
                {selectedDay.state === "done"
                  ? "Done"
                  : selectedDay.state === "partly_done"
                    ? "Partly done"
                    : selectedDay.state === "missed"
                      ? "Missed planned workout"
                      : "Rest day"}
              </p>
              {selectedDay.lockMessage ? (
                <p className="text-[12px] text-[#A7B0BE]">{selectedDay.lockMessage}</p>
              ) : null}
              {manualError ? <Alert variant="danger">{manualError}</Alert> : null}
              {selectedDay.workouts.length === 0 ? (
                <p className="text-[13px] text-[#A7B0BE]">No workouts logged on this day.</p>
              ) : (
                selectedDay.workouts.map((dw) => (
                  <div key={dw._id} className="space-y-1.5 border-t border-[#2C323D] pt-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-[#B8F34A]">
                        {dw.title} ({dw.mode === "home" ? "Home" : "Gym"} · {dw.status})
                      </p>
                      {dw.addedManually ? (
                        <span className="rounded bg-[#2C323D] px-2 py-0.5 text-[10px] font-semibold text-[#F5F7FA]">
                          added manually
                        </span>
                      ) : null}
                    </div>
                    {dw.progressNote?.text ? (
                      <p className="text-[13px] text-[#F5F7FA]">{dw.progressNote.text}</p>
                    ) : null}
                    {dw.sets.length > 0 ? (
                      <ul className="space-y-1 text-[12px] text-[#A7B0BE]">
                        {dw.sets.map((s, idx) => (
                          <li key={s.clientEventId || idx} className="flex items-center justify-between gap-2">
                            <span>
                              {s.exerciseId} · Set {s.setNo}:{" "}
                              {s.weightKg > 0 ? `${s.weightKg} kg` : "BW"}{" "}
                              {s.durationSeconds !== undefined
                                ? `· ${s.durationSeconds}s hold`
                                : `× ${s.reps ?? 0} reps`}
                              {s.addedManually ? " (added manually)" : ""}
                            </span>
                            {selectedDay.editable && s._id ? (
                              <button
                                type="button"
                                className="text-[#FF6B6B] underline text-[11px] px-1"
                                onClick={async () => {
                                  setManualError(null);
                                  try {
                                    await apiFetch(`/api/workouts/${dw._id}/sets/${s._id}`, {
                                      method: "DELETE",
                                    });
                                    await refreshAllHistory(calendar.month);
                                  } catch (err) {
                                    setManualError(
                                      err instanceof ApiError ? err.message : "Could not delete set."
                                    );
                                  }
                                }}
                              >
                                Delete
                              </button>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[12px] text-[#A7B0BE]">No sets recorded.</p>
                    )}
                  </div>
                ))
              )}

              {selectedDay.editable ? (
                <div className="border-t border-[#2C323D] pt-2 space-y-2">
                  <p className="text-[12px] font-semibold text-[#F5F7FA]">
                    Add manual entry (counts toward streak)
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      aria-label="Exercise slug"
                      value={manualExId}
                      onChange={(e) => setManualExId(e.target.value)}
                      placeholder="e.g. push-up, plank"
                      className="min-h-[40px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[13px]"
                    />
                    <input
                      type="number"
                      min={0}
                      step="0.5"
                      aria-label="Weight kg"
                      value={manualWeight}
                      onChange={(e) => setManualWeight(e.target.value)}
                      placeholder="Weight kg"
                      className="min-h-[40px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[13px]"
                    />
                    <input
                      type="number"
                      min={1}
                      aria-label="Reps"
                      value={manualReps}
                      onChange={(e) => setManualReps(e.target.value)}
                      placeholder="Reps (or blank if hold)"
                      className="min-h-[40px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[13px]"
                    />
                    <input
                      type="number"
                      min={1}
                      aria-label="Hold seconds"
                      value={manualDuration}
                      onChange={(e) => setManualDuration(e.target.value)}
                      placeholder="Hold sec (optional)"
                      className="min-h-[40px] rounded-[10px] border border-[#2C323D] bg-[#1A1E26] px-2 text-[13px]"
                    />
                  </div>
                  <Button
                    fullWidth
                    variant="secondary"
                    disabled={manualBusy}
                    onClick={async () => {
                      setManualError(null);
                      setManualBusy(true);
                      try {
                        const dur = manualDuration.trim() ? Number(manualDuration) : undefined;
                        const repsVal = dur ? undefined : Math.max(1, Number(manualReps) || 1);
                        await apiFetch("/api/workouts/manual", {
                          method: "POST",
                          body: JSON.stringify({
                            dateKey: selectedDay.dateKey,
                            exerciseId: manualExId.trim() || "push-up",
                            weightKg: Math.max(0, Number(manualWeight) || 0),
                            ...(dur !== undefined ? { durationSeconds: dur } : { reps: repsVal }),
                            clientEventId: `manual-${selectedDay.dateKey}-${Date.now()}`,
                          }),
                        });
                        await refreshAllHistory(calendar.month);
                      } catch (err) {
                        setManualError(
                          err instanceof ApiError ? err.message : "Could not add manual entry."
                        );
                      } finally {
                        setManualBusy(false);
                      }
                    }}
                  >
                    {manualBusy ? "Saving..." : "Add manual workout"}
                  </Button>
                </div>
              ) : null}
            </div>
          ) : null}
        </Card>
      ) : null}

      {loading ? (
        <p className="text-[#A7B0BE]">Loading workouts...</p>
      ) : error ? (
        <Card className="space-y-3">
          <p className="text-[14px] text-[#FF6B6B]">{error}</p>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Retry
          </Button>
        </Card>
      ) : workouts.length === 0 ? (
        <Card className="space-y-3 text-center">
          <p className="text-[16px] font-semibold">No workouts yet</p>
          <p className="text-[14px] text-[#A7B0BE]">
            Make your first plan on Today to start tracking progress.
          </p>
          <Link href="/">
            <Button fullWidth>Go to Today</Button>
          </Link>
        </Card>
      ) : (
        <>
          {selectedProgression ? (
            <Card className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[16px] font-semibold">Next-session recommendation</p>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${
                    selectedProgression.action === "increase"
                      ? "bg-[#B8F34A] text-[#0F1115]"
                      : selectedProgression.action === "reduce"
                        ? "bg-[#FF6B6B] text-[#0F1115]"
                        : "bg-[#2C323D] text-[#F5F7FA]"
                  }`}
                >
                  {selectedProgression.action}
                </span>
              </div>

              <select
                value={selectedProgression.exerciseId}
                onChange={(e) => setSelectedExId(e.target.value)}
                aria-label="Choose exercise"
                className="w-full min-h-[48px] rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 text-[15px] text-[#F5F7FA]"
              >
                {(progression?.exercises || []).map((ex) => (
                  <option key={ex.exerciseId} value={ex.exerciseId}>
                    {ex.name}
                  </option>
                ))}
              </select>

              <p className="text-[14px] text-[#F5F7FA]">
                {selectedProgression.isTimed
                  ? `Suggested hold: ${selectedProgression.suggestedDurationSeconds ?? 20}s${
                      typeof selectedProgression.lastDurationSeconds === "number" &&
                      selectedProgression.lastDurationSeconds > 0
                        ? ` (last: ${selectedProgression.lastDurationSeconds}s)`
                        : ""
                    }`
                  : typeof selectedProgression.suggestedWeightKg === "number"
                    ? selectedProgression.suggestedWeightKg > 0
                      ? `Suggested load: ${selectedProgression.suggestedWeightKg} kg`
                      : "Bodyweight focus"
                    : "Pick a comfortable starting weight"}
                {!selectedProgression.isTimed &&
                typeof selectedProgression.lastWeightKg === "number" &&
                selectedProgression.lastWeightKg > 0
                  ? ` (last: ${selectedProgression.lastWeightKg} kg)`
                  : ""}
              </p>

              <p className="text-[13px] text-[#A7B0BE] leading-relaxed">
                {selectedProgression.reason}
              </p>

              {progressChartData.length >= 2 ? (
                <div className="h-[160px] w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={progressChartData}>
                      <XAxis dataKey="day" stroke="#A7B0BE" fontSize={12} />
                      <YAxis stroke="#A7B0BE" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#1A1E26",
                          border: "1px solid #2C323D",
                          borderRadius: "8px",
                          color: "#F5F7FA",
                        }}
                      />
                      <Line
                        type="monotone"
                        dataKey={selectedProgression.isTimed ? "durationSeconds" : "weight"}
                        name={selectedProgression.isTimed ? "Hold (s)" : "Max kg"}
                        stroke="#B8F34A"
                        strokeWidth={2}
                        dot={{ fill: "#B8F34A", r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="text-[12px] text-[#A7B0BE]">
                  Log this exercise in at least 2 sessions to see its load trend chart.
                </p>
              )}

              <p className="text-[11px] text-[#A7B0BE]">
                {progression?.disclaimer ||
                  "RPE and RIR are personal estimates, not medical measurements."}
              </p>
            </Card>
          ) : null}

          <Card className="space-y-2">
            <p className="text-[14px] font-semibold text-[#A7B0BE]">Sets logged (last 7 workouts)</p>
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <XAxis dataKey="day" stroke="#A7B0BE" fontSize={12} />
                  <YAxis stroke="#A7B0BE" fontSize={12} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#1A1E26",
                      border: "1px solid #2C323D",
                      borderRadius: "8px",
                      color: "#F5F7FA",
                    }}
                  />
                  <Bar dataKey="sets" fill="#B8F34A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <div className="space-y-2">
            {workouts.map((w) => {
              const isExpanded = expandedWorkoutId === w._id;
              return (
                <Card key={w._id} className="space-y-2">
                  <button
                    type="button"
                    onClick={() => setExpandedWorkoutId(isExpanded ? null : w._id)}
                    className="w-full text-left space-y-1 min-h-[48px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[16px] font-semibold">
                        {w.plan?.title || `${w.minutesAvailable}-min Workout`}
                      </p>
                      <span
                        className={`rounded px-2 py-0.5 text-[12px] font-semibold uppercase ${
                          w.status === "stopped"
                            ? "bg-[#FF6B6B] text-[#0F1115]"
                            : w.status === "done"
                              ? "bg-[#B8F34A] text-[#0F1115]"
                              : "bg-[#2C323D] text-[#F5F7FA]"
                        }`}
                      >
                        {w.status}
                      </span>
                    </div>
                    <p className="text-[14px] text-[#A7B0BE]">
                      {w.mode === "home" || w.plan?.mode === "home" ? "Home" : "Gym"} ·{" "}
                      {new Date(w.createdAt).toLocaleString("en-IN", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}{" "}
                      · {w.progressStats?.totalSets ?? w.sets?.length ?? 0} sets · {w.minutesAvailable} min
                      {w.plan?.comebackMode ? " · Comeback" : ""}
                    </p>
                    {w.progressNote?.text ? (
                      <p className="text-[13px] text-[#F5F7FA] bg-[#0F1115] border border-[#2C323D] rounded-[8px] px-2.5 py-1.5 mt-1">
                        {w.progressNote.text}
                      </p>
                    ) : null}
                    {w.journal?.text ? (
                      <p className="text-[12px] text-[#A7B0BE] bg-[#0F1115] border border-[#2C323D] rounded-[8px] px-2.5 py-1.5 mt-1">
                        <strong className="text-[#F5F7FA]">Journal:</strong> {w.journal.text}
                      </p>
                    ) : null}
                    {w.progressStats?.exercises && w.progressStats.exercises.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {w.progressStats.exercises.map((ex) => (
                          <span
                            key={ex.exerciseId}
                            className="rounded bg-[#0F1115] border border-[#2C323D] px-2 py-0.5 text-[11px] text-[#A7B0BE]"
                          >
                            {ex.name}: {ex.completedSets}
                            {ex.plannedSets !== null ? `/${ex.plannedSets}` : ""} sets ·{" "}
                            {ex.totalHoldSeconds > 0 ? `${ex.totalHoldSeconds}s` : `${ex.totalReps}r`}
                            {ex.topWeightKg > 0 ? ` · ${ex.topWeightKg} kg` : ""}
                            {ex.weightDeltaKg !== null && ex.weightDeltaKg !== 0
                              ? ` (${ex.weightDeltaKg > 0 ? "+" : ""}${ex.weightDeltaKg} kg)`
                              : ex.repsDelta !== null && ex.repsDelta !== 0
                                ? ` (${ex.repsDelta > 0 ? "+" : ""}${ex.repsDelta}r)`
                                : ex.holdSecondsDelta !== null && ex.holdSecondsDelta !== 0
                                  ? ` (${ex.holdSecondsDelta > 0 ? "+" : ""}${ex.holdSecondsDelta}s)`
                                  : ""}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </button>

                  {isExpanded ? (
                    <div className="border-t border-[#2C323D] pt-2 space-y-1.5">
                      {!w.sets || w.sets.length === 0 ? (
                        <p className="text-[13px] text-[#A7B0BE]">No sets logged in this session.</p>
                      ) : (
                        w.sets.map((s, idx) => (
                          <div
                            key={s.clientEventId || idx}
                            className="flex items-center justify-between text-[13px] rounded bg-[#0F1115] px-2.5 py-1.5"
                          >
                            <span className="text-[#F5F7FA]">
                              {s.exerciseId} · S{s.setNo}:{" "}
                              {s.weightKg > 0 ? `${s.weightKg} kg` : "BW"}{" "}
                              {s.durationSeconds !== undefined ? `· ${s.durationSeconds}s hold` : `× ${s.reps ?? 0}`}
                            </span>
                            <span className="text-[#A7B0BE]">
                              {[
                                s.rir !== undefined ? `RIR ${s.rir}` : null,
                                s.rpe !== undefined ? `RPE ${s.rpe}` : null,
                              ]
                                .filter(Boolean)
                                .join(" · ") || "—"}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </>
      )}

      <BottomNav />
    </main>
  );
}
