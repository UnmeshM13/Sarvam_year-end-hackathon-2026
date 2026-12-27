import React from "react";

interface SetRowProps {
  setNo: number;
  weightKg: number;
  reps?: number;
  durationSeconds?: number;
  rpe?: number;
  rir?: number;
  done?: boolean;
}

export function SetRow({ setNo, weightKg, reps, durationSeconds, rpe, rir, done = true }: SetRowProps) {
  return (
    <div className="flex items-center justify-between rounded-[12px] border border-[#2C323D] bg-[#0F1115] px-3 py-2 min-h-[48px]">
      <div className="flex items-center gap-3">
        <span className="text-[14px] font-semibold text-[#A7B0BE]">Set {setNo}</span>
        <span className="text-[16px] font-semibold text-[#F5F7FA] tabular-nums">
          {weightKg > 0 ? `${weightKg} kg` : "Bodyweight"}{" "}
          {durationSeconds !== undefined ? `· ${durationSeconds}s hold` : `× ${reps ?? 0}`}
        </span>
      </div>
      <div className="flex items-center gap-2 text-[14px]">
        {rir !== undefined ? <span className="text-[#A7B0BE]">RIR {rir}</span> : null}
        {rpe !== undefined ? <span className="text-[#A7B0BE]">RPE {rpe}</span> : null}
        <span className="rounded px-2 py-0.5 text-[12px] font-semibold bg-[#B8F34A] text-[#0F1115]">
          {done ? "Saved" : "Pending"}
        </span>
      </div>
    </div>
  );
}
