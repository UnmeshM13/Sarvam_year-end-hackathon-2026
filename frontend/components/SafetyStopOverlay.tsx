"use client";

import React, { useEffect, useRef } from "react";
import { Button } from "./Button";
import { useLanguage } from "./LanguageProvider";
import { getReviewedSafetyCopy } from "@/lib/languages";
import { trapFocusOnTab } from "./focusTrap";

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
  const { language } = useLanguage();
  const safetyCopy = getReviewedSafetyCopy(language);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const previouslyFocused =
      typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    buttonRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!dialogRef.current) return;
      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      trapFocusOnTab(e, focusables, document.activeElement);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, []);

  return (
    <div
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="safety-stop-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-bg-deep p-6"
    >
      <div className="w-full max-w-[440px] rounded-[12px] border-2 border-danger bg-danger-soft p-6 text-center space-y-4">
        <div className="inline-block rounded bg-danger-solid px-3 py-1 text-[14px] font-bold text-on-primary">
          SAFETY STOP
        </div>
        <h1 id="safety-stop-title" className="text-[28px] font-bold leading-tight text-foreground">
          {safetyCopy.stopTitle}
        </h1>
        {reason ? (
          <p className="text-[16px] font-medium text-danger">{reason}</p>
        ) : null}
        <p className="text-[16px] leading-relaxed text-foreground">
          {safetyCopy.stopBody}
        </p>
        {message && message !== safetyCopy.stopBody ? (
          <p className="text-[13px] text-muted">{message}</p>
        ) : null}
        <div className="pt-2">
          <Button ref={buttonRef} variant="danger" fullWidth onClick={onEndSession}>
            {safetyCopy.stopButton}
          </Button>
        </div>
      </div>
    </div>
  );
}
