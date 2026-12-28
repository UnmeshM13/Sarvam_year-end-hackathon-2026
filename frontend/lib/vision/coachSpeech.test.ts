import { describe, it, expect } from "vitest";
import {
  WARN_MIN_GAP_MS,
  WARN_REPEAT_COOLDOWN_MS,
  canPlaySpeechResponse,
  cancelCoachSpeech,
  createCoachSpeechState,
  decideCoachSpeech,
  markSpeechEnded,
  markSpeechFailed,
  markSpeechStarted,
} from "./coachSpeech";

describe("coachSpeech priority scheduler", () => {
  it("allows a posture warning to immediately interrupt a rep announcement", () => {
    let state = createCoachSpeechState();

    const rep = decideCoachSpeech(state, { priority: "rep", cueId: "rep-1", now: 1000 });
    expect(rep.speak).toBe(true);
    if (!rep.speak) return;
    state = markSpeechStarted(rep.nextState, rep.generation, 1050);

    // Warning arrives 150ms after the rep started (well inside the old 4.5s window)
    const warn = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "forward_lean",
      now: 1200,
    });
    expect(warn.speak).toBe(true);
    expect(warn.interrupt).toBe(true);
    expect(warn.reason).toBe("interrupt_rep");
    if (!warn.speak) return;

    // Late response for the old rep must be discarded
    expect(canPlaySpeechResponse(warn.nextState, rep.generation)).toBe(false);
    expect(canPlaySpeechResponse(warn.nextState, warn.generation)).toBe(true);
  });

  it("never lets a rep announcement interrupt or play while a warning is active or recent", () => {
    let state = createCoachSpeechState();

    const warn = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "knee_cave",
      now: 1000,
    });
    expect(warn.speak).toBe(true);
    if (!warn.speak) return;

    // While warning TTS is still in flight
    const repInFlight = decideCoachSpeech(warn.nextState, {
      priority: "rep",
      cueId: "rep-2",
      now: 1200,
    });
    expect(repInFlight.speak).toBe(false);
    expect(repInFlight.reason).toBe("warning_active");

    // After warning finishes but within WARN_MIN_GAP_MS
    state = markSpeechStarted(warn.nextState, warn.generation, 1100);
    state = markSpeechEnded(state, warn.generation);
    const repTooSoon = decideCoachSpeech(state, {
      priority: "rep",
      cueId: "rep-2",
      now: 1100 + WARN_MIN_GAP_MS - 100,
    });
    expect(repTooSoon.speak).toBe(false);
    expect(repTooSoon.reason).toBe("warning_recent");

    // After WARN_MIN_GAP_MS, rep is allowed again
    const repLater = decideCoachSpeech(state, {
      priority: "rep",
      cueId: "rep-2",
      now: 1100 + WARN_MIN_GAP_MS,
    });
    expect(repLater.speak).toBe(true);
  });

  it("does not repeat the same warning within 9s, and enforces min gap between different warnings", () => {
    let state = createCoachSpeechState();

    const w1 = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "forward_lean",
      now: 10_000,
    });
    expect(w1.speak).toBe(true);
    if (!w1.speak) return;
    state = markSpeechStarted(w1.nextState, w1.generation, 10_000);
    state = markSpeechEnded(state, w1.generation);

    // Different warning inside min gap -> blocked
    const diffTooSoon = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "knee_cave",
      now: 10_000 + WARN_MIN_GAP_MS - 1,
    });
    expect(diffTooSoon.speak).toBe(false);
    expect(diffTooSoon.reason).toBe("warn_min_gap");

    // Different warning after min gap -> allowed
    const diffAllowed = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "knee_cave",
      now: 10_000 + WARN_MIN_GAP_MS,
    });
    expect(diffAllowed.speak).toBe(true);
    if (!diffAllowed.speak) return;
    state = markSpeechStarted(diffAllowed.nextState, diffAllowed.generation, 10_000 + WARN_MIN_GAP_MS);
    state = markSpeechEnded(state, diffAllowed.generation);

    // Same warning inside 9s -> blocked
    const sameTooSoon = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "forward_lean",
      now: 10_000 + WARN_REPEAT_COOLDOWN_MS - 1,
    });
    expect(sameTooSoon.speak).toBe(false);
    expect(sameTooSoon.reason).toBe("warn_repeat_cooldown");

    // Same warning at 9s -> allowed
    const sameAllowed = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "forward_lean",
      now: 10_000 + WARN_REPEAT_COOLDOWN_MS,
    });
    expect(sameAllowed.speak).toBe(true);
  });

  it("does not block the next cue when a TTS request fails or returns empty audio", () => {
    let state = createCoachSpeechState();

    const w1 = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "shallow_depth",
      now: 5000,
    });
    expect(w1.speak).toBe(true);
    if (!w1.speak) return;

    // Duplicate frame while request is in flight is skipped
    const dup = decideCoachSpeech(w1.nextState, {
      priority: "warn",
      cueId: "shallow_depth",
      now: 5016,
    });
    expect(dup.speak).toBe(false);
    expect(dup.reason).toBe("warn_in_flight");

    // Request fails / returns empty audio
    state = markSpeechFailed(w1.nextState, w1.generation);

    // Same warning can immediately retry on the next cue (no 9s or min-gap block)
    const retry = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "shallow_depth",
      now: 5200,
    });
    expect(retry.speak).toBe(true);
  });

  it("discards pending responses on cancel (camera stop or exercise change)", () => {
    let state = createCoachSpeechState();
    const w1 = decideCoachSpeech(state, {
      priority: "warn",
      cueId: "plank_sag",
      now: 2000,
    });
    expect(w1.speak).toBe(true);
    if (!w1.speak) return;

    // Camera stops / exercise changes while TTS is in flight
    state = cancelCoachSpeech(w1.nextState, { resetCooldowns: true });
    expect(canPlaySpeechResponse(state, w1.generation)).toBe(false);
    expect(state.activePriority).toBeNull();
    expect(state.lastWarnAt).toBe(0);
    expect(state.warnLastPlayedAt).toEqual({});
  });
});
