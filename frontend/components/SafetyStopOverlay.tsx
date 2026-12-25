"use client";

import React from "react";
import { Button } from "./Button";

interface SafetyStopOverlayProps {
  reason?: string | null;
  message?: string | null;
  onEndSession: () => void;
}

export function SafetyStopOverlay({
  reason,
  message,
  onEndSession,
}: SafetyStopOverlayProps) {
  return (
    <div
      role="alertdialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F1115] p-6"
    >
      <div className="w-full max-w-[440px] rounded-[12px] border-2 border-[#FF6B6B] bg-[#2A1719] p-6 text-center space-y-4">
        <div className="inline-block rounded bg-[#FF6B6B] px-3 py-1 text-[14px] font-bold text-[#0F1115]">
          SAFETY STOP
        </div>
        <h1 className="text-[28px] font-bold leading-tight text-[#F5F7FA]">
          Stop Exercising Now
        </h1>
        {reason ? (
          <p className="text-[16px] font-medium text-[#FF6B6B]">{reason}</p>
        ) : null}
        <p className="text-[16px] leading-relaxed text-[#F5F7FA]">
          {message ||
            "Please stop exercising right away and seek medical help. Do not try another exercise until a doctor says it is safe. (कृपया तुरंत व्यायाम बंद करें और डॉक्टर से संपर्क करें।)"}
        </p>
        <div className="pt-2">
          <Button variant="danger" fullWidth onClick={onEndSession}>
            End session
          </Button>
        </div>
      </div>
    </div>
  );
}
