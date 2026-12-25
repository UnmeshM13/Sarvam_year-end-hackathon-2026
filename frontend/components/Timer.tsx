"use client";

import React, { useEffect, useState } from "react";
import { Button } from "./Button";

interface TimerProps {
  restEndsAt: string | null;
  defaultSeconds: number;
  onStart: (seconds: number) => void;
  onSkip: () => void;
}

export function Timer({ restEndsAt, defaultSeconds, onStart, onSkip }: TimerProps) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!restEndsAt) {
      setRemaining(0);
      return;
    }

    const update = () => {
      const diff = Math.max(0, Math.ceil((new Date(restEndsAt).getTime() - Date.now()) / 1000));
      setRemaining(diff);
    };
    update();
    const id = window.setInterval(update, 500);
    return () => window.clearInterval(id);
  }, [restEndsAt]);

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const formatted = `${mins}:${String(secs).padStart(2, "0")}`;

  return (
    <div className="rounded-[12px] border border-[#2C323D] bg-[#1A1E26] p-4 flex items-center justify-between gap-3">
      <div>
        <p className="text-[14px] text-[#A7B0BE]">
          {remaining > 0 ? "Rest timer running" : "Ready for next set"}
        </p>
        <p className="text-[40px] font-bold leading-none tabular-nums mt-1 text-[#B8F34A]">
          {remaining > 0 ? formatted : `${defaultSeconds}s`}
        </p>
      </div>
      <div className="flex flex-col gap-2 min-w-[120px]">
        {remaining > 0 ? (
          <Button variant="secondary" onClick={onSkip}>
            Skip rest
          </Button>
        ) : (
          <Button variant="primary" onClick={() => onStart(defaultSeconds)}>
            Start rest
          </Button>
        )}
      </div>
    </div>
  );
}
