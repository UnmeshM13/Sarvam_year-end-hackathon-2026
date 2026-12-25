"use client";

import React, { useRef, useState } from "react";
import { Button } from "./Button";

interface MicButtonProps {
  label?: string;
  disabled?: boolean;
  onTranscript: (transcript: string) => void;
  onFallbackMessage?: (msg: string) => void;
}

export function MicButton({
  label = "Speak",
  disabled = false,
  onTranscript,
  onFallbackMessage,
}: MicButtonProps) {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  async function startRecording() {
    if (disabled || busy) return;
    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      onFallbackMessage?.("Microphone not supported here. Please type instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setBusy(true);
        try {
          const form = new FormData();
          form.append("audio", blob, "voice.webm");
          const res = await fetch("/api/stt", {
            method: "POST",
            body: form,
            credentials: "include",
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data?.transcript) {
            onFallbackMessage?.(
              data?.error || "Could not transcribe voice right now. Please type instead."
            );
          } else {
            onTranscript(data.transcript);
          }
        } catch {
          onFallbackMessage?.("Voice service unreachable. Please type instead.");
        } finally {
          setBusy(false);
        }
      };

      recorder.start();
      setRecording(true);
    } catch {
      onFallbackMessage?.("Microphone permission denied. You can type your message below.");
    }
  }

  function stopRecording() {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  }

  return (
    <Button
      variant={recording ? "danger" : "secondary"}
      disabled={disabled || busy}
      onClick={recording ? stopRecording : startRecording}
      aria-pressed={recording}
    >
      {busy ? "Listening..." : recording ? "Stop Mic" : label}
    </Button>
  );
}
