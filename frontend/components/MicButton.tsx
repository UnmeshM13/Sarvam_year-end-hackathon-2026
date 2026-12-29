"use client";

import React, { useRef, useState } from "react";
import { Button } from "./Button";
import { redirectIfAdultRequired } from "@/lib/api";

interface MicButtonProps {
  label?: string;
  languageCode?: string;
  disabled?: boolean;
  variant?: "primary" | "secondary";
  fullWidth?: boolean;
  className?: string;
  onStateChange?: (state: "idle" | "listening" | "processing") => void;
  onTranscript: (transcript: string) => void;
  onFallbackMessage?: (msg: string) => void;
}

function encodeWavMono16k(audioBuffer: AudioBuffer): Blob {
  const targetRate = 16000;
  const input = audioBuffer.getChannelData(0);
  const ratio = audioBuffer.sampleRate / targetRate;
  const outLength = Math.max(1, Math.round(input.length / ratio));
  const buffer = new ArrayBuffer(44 + outLength * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + outLength * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, outLength * 2, true);

  let offset = 44;
  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(input.length - 1, Math.floor(i * ratio));
    const sample = Math.max(-1, Math.min(1, input[srcIdx]));
    view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

async function normalizeToUploadAudio(blob: Blob): Promise<{ file: Blob; filename: string }> {
  try {
    const arrayBuf = await blob.arrayBuffer();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
        return { file: encodeWavMono16k(decoded), filename: "voice.wav" };
      } finally {
        await ctx.close().catch(() => {});
      }
    }
  } catch {
    // Fall back to cleaned raw blob if decodeAudioData is unsupported
  }

  const baseType = (blob.type || "audio/webm").split(";")[0].trim() || "audio/webm";
  const ext = baseType.includes("mp4") ? "mp4" : baseType.includes("ogg") ? "ogg" : "webm";
  return { file: new Blob([blob], { type: baseType }), filename: `voice.${ext}` };
}

export function MicButton({
  label = "Speak",
  languageCode,
  disabled = false,
  variant = "secondary",
  fullWidth = false,
  className = "",
  onStateChange,
  onTranscript,
  onFallbackMessage,
}: MicButtonProps) {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);

  async function startRecording() {
    if (disabled || busy) return;
    if (typeof window === "undefined") return;

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      onFallbackMessage?.(
        `Microphone requires HTTPS or localhost. On this page (${window.location.origin}), browsers block mic access. Open http://localhost:3000 or type your command below.`
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
      const supportedType = preferredTypes.find(
        (t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)
      );
      const recorder = supportedType
        ? new MediaRecorder(stream, { mimeType: supportedType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      recorderRef.current = recorder;
      startedAtRef.current = Date.now();

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const elapsedMs = Date.now() - startedAtRef.current;
        const rawBlob = new Blob(chunksRef.current, {
          type: recorder.mimeType || supportedType || "audio/webm",
        });

        if (rawBlob.size === 0 || elapsedMs < 250) {
          onStateChange?.("idle");
          onFallbackMessage?.("Recording was too short. Hold/speak for at least 1 second and try again.");
          return;
        }

        setBusy(true);
        onStateChange?.("processing");
        try {
          const { file, filename } = await normalizeToUploadAudio(rawBlob);
          const form = new FormData();
          form.append("audio", file, filename);
          if (languageCode) {
            form.append("languageCode", languageCode);
          }
          const res = await fetch("/api/stt", {
            method: "POST",
            body: form,
            credentials: "include",
          });
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            if (redirectIfAdultRequired(res.status, data)) return;
            onFallbackMessage?.(
              data?.error || "Could not transcribe voice right now. Please type instead."
            );
          } else if (!data?.transcript || !String(data.transcript).trim()) {
            onFallbackMessage?.("No speech detected. Speak clearly closer to the mic or type below.");
          } else {
            onTranscript(String(data.transcript).trim());
          }
        } catch {
          onFallbackMessage?.("Voice service unreachable. Please type instead.");
        } finally {
          setBusy(false);
          onStateChange?.("idle");
        }
      };

      recorder.start();
      setRecording(true);
      onStateChange?.("listening");
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotFoundError") {
        onFallbackMessage?.("No microphone detected. Please type your command below.");
      } else {
        onFallbackMessage?.("Microphone permission denied. Allow mic access or type your message below.");
      }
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
      variant={recording ? "danger" : variant}
      fullWidth={fullWidth}
      className={className}
      disabled={disabled || busy}
      onClick={recording ? stopRecording : startRecording}
      aria-pressed={recording}
      aria-label={busy ? "Transcribing voice" : recording ? "Stop microphone recording" : label}
    >
      {recording ? (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="currentColor" aria-hidden="true">
          <rect x="6" y="6" width="12" height="12" rx="2" />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5 10a7 7 0 0014 0M12 17v4M8 21h8" />
        </svg>
      )}
      <span className="break-words">{busy ? "Listening..." : recording ? "Stop Mic" : label}</span>
    </Button>
  );
}
