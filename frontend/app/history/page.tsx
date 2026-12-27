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
  type ConsistencySummary,
  type ProgressionResponse,
  type WorkoutRecord,
} from "@/lib/api";

export default function HistoryPage() {
  const router = useRouter();
  const { copy } = useLanguage();
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [progression, setProgression] = useState<ProgressionResponse | null>(null);
  const [consistency, setConsistency] = useState<ConsistencySummary | null>(null);
  const [selectedExId, setSelectedExId] = useState<string>("");
  const [expandedWorkoutId, setExpandedWorkoutId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<{ workouts: WorkoutRecord[] }>("/api/workouts"),
      apiFetch<ProgressionResponse>("/api/progression").catch(() => null),
      apiFetch<ConsistencySummary>("/api/consistency").catch(() => null),
    ])
      .then(([wRes, pRes, cRes]) => {
        setWorkouts(wRes.workouts || []);
        if (pRes) {
          setProgression(pRes);
          if (pRes.exercises.length > 0) {
            setSelectedExId(pRes.exercises[0].exerciseId);
          }
        }
        if (cRes) setConsistency(cRes);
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
