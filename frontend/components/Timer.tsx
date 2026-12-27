"use client";

import React, { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

interface TimerProps {
  restEndsAt: string | null;
  defaultSeconds: number;
  onStart: (seconds: number) => void;
  onSkip: () => void;
}

export function Timer({ restEndsAt, defaultSeconds, onStart, onSkip }: TimerProps) {
  const [remaining, setRemaining] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const prevRemainingRef = useRef(0);
  const lastAnnouncedRef = useRef<number | null>(null);

  useEffect(() => {
    if (!restEndsAt) {
      if (prevRemainingRef.current > 0) {
        setAnnouncement("Rest timer finished. Ready for next set.");
      }
      prevRemainingRef.current = 0;
      lastAnnouncedRef.current = null;
      setRemaining(0);
      return;
    }

    const update = () => {
      const diff = Math.max(0, Math.ceil((new Date(restEndsAt).getTime() - Date.now()) / 1000));
      setRemaining(diff);

      if (diff === 0 && prevRemainingRef.current > 0) {
        setAnnouncement("Rest timer finished. Ready for next set.");
        lastAnnouncedRef.current = 0;
      } else if (diff > 0 && lastAnnouncedRef.current === null) {
        setAnnouncement(`Rest timer started: ${diff} seconds remaining.`);
        lastAnnouncedRef.current = diff;
      } else if (
        diff > 0 &&
        lastAnnouncedRef.current !== diff &&
        (diff % 15 === 0 || diff <= 5)
      ) {
        setAnnouncement(`${diff} seconds remaining.`);
        lastAnnouncedRef.current = diff;
      }
      prevRemainingRef.current = diff;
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
        <p
          aria-hidden="true"
          className="text-[40px] font-bold leading-none tabular-nums mt-1 text-[#B8F34A]"
        >
          {remaining > 0 ? formatted : `${defaultSeconds}s`}
        </p>
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {announcement}
        </span>
      </div>
      <div className="flex flex-col gap-2 min-w-[120px]">
        {remaining > 0 ? (
          <Button variant="secondary" aria-label="Skip rest timer" onClick={onSkip}>
            Skip rest
          </Button>
        ) : (
          <Button
            variant="primary"
            aria-label={`Start ${defaultSeconds} second rest timer`}
            onClick={() => onStart(defaultSeconds)}
          >
            Start rest
          </Button>
        )}
      </div>
    </div>
  );
}
