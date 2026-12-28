export type CoachSpeechPriority = "warn" | "rep";

export const WARN_REPEAT_COOLDOWN_MS = 9000;
export const WARN_MIN_GAP_MS = 2500;

export interface CoachSpeechState {
  activeGeneration: number;
  activePriority: CoachSpeechPriority | null;
  activeCueId: string | null;
  isPlaying: boolean;
  lastWarnAt: number;
  warnLastPlayedAt: Record<string, number>;
}

export interface CoachSpeechInput {
  priority: CoachSpeechPriority;
  cueId: string;
  now: number;
}

export type CoachSpeechDecision =
  | {
      speak: true;
      interrupt: boolean;
      generation: number;
      reason: "play" | "interrupt_rep";
      nextState: CoachSpeechState;
    }
  | {
      speak: false;
      interrupt: false;
      reason:
        | "warning_active"
        | "warning_recent"
        | "warn_in_flight"
        | "warn_min_gap"
        | "warn_repeat_cooldown";
      nextState: CoachSpeechState;
    };

export function createCoachSpeechState(): CoachSpeechState {
  return {
    activeGeneration: 0,
    activePriority: null,
    activeCueId: null,
    isPlaying: false,
    lastWarnAt: 0,
    warnLastPlayedAt: {},
  };
}

/**
 * Pure priority scheduler for camera coaching speech.
 * - Posture warnings ("warn") can interrupt rep announcements ("rep").
 * - Rep announcements never interrupt or delay warnings.
 * - Identical warnings are suppressed for WARN_REPEAT_COOLDOWN_MS (9s).
 * - Different warnings keep at least WARN_MIN_GAP_MS (2.5s) apart.
 * - Cooldowns are only recorded when playback actually starts, so failed or
 *   empty TTS responses never block subsequent cues.
 */
export function decideCoachSpeech(
  state: CoachSpeechState,
  input: CoachSpeechInput
): CoachSpeechDecision {
  const { priority, cueId, now } = input;

  if (priority === "rep") {
    if (state.activePriority === "warn") {
      return { speak: false, interrupt: false, reason: "warning_active", nextState: state };
    }
    if (state.lastWarnAt > 0 && now - state.lastWarnAt < WARN_MIN_GAP_MS) {
      return { speak: false, interrupt: false, reason: "warning_recent", nextState: state };
    }
    const nextGen = state.activeGeneration + 1;
    return {
      speak: true,
      interrupt: false,
      generation: nextGen,
      reason: "play",
      nextState: {
        ...state,
        activeGeneration: nextGen,
        activePriority: "rep",
        activeCueId: cueId,
        isPlaying: false,
      },
    };
  }

  // priority === "warn"
  if (state.activePriority === "warn") {
    return { speak: false, interrupt: false, reason: "warn_in_flight", nextState: state };
  }
  const lastSameWarnAt = state.warnLastPlayedAt[cueId];
  if (lastSameWarnAt !== undefined && now - lastSameWarnAt < WARN_REPEAT_COOLDOWN_MS) {
    return { speak: false, interrupt: false, reason: "warn_repeat_cooldown", nextState: state };
  }
  if (state.lastWarnAt > 0 && now - state.lastWarnAt < WARN_MIN_GAP_MS) {
    return { speak: false, interrupt: false, reason: "warn_min_gap", nextState: state };
  }

  const interrupt = state.activePriority === "rep";
  const nextGen = state.activeGeneration + 1;
  return {
    speak: true,
    interrupt,
    generation: nextGen,
    reason: interrupt ? "interrupt_rep" : "play",
    nextState: {
      ...state,
      activeGeneration: nextGen,
      activePriority: "warn",
      activeCueId: cueId,
      isPlaying: false,
    },
  };
}

/**
 * Returns true only if the async TTS response still matches the current
 * active generation (neither superseded by a newer warning nor cancelled).
 */
export function canPlaySpeechResponse(
  state: CoachSpeechState,
  generation: number
): boolean {
  return state.activePriority !== null && state.activeGeneration === generation;
}

export function markSpeechStarted(
  state: CoachSpeechState,
  generation: number,
  now: number
): CoachSpeechState {
  if (!canPlaySpeechResponse(state, generation)) return state;
  if (state.activePriority === "warn" && state.activeCueId) {
    return {
      ...state,
      isPlaying: true,
      lastWarnAt: now,
      warnLastPlayedAt: {
        ...state.warnLastPlayedAt,
        [state.activeCueId]: now,
      },
    };
  }
  return { ...state, isPlaying: true };
}

export function markSpeechEnded(
  state: CoachSpeechState,
  generation: number
): CoachSpeechState {
  if (state.activeGeneration !== generation) return state;
  return {
    ...state,
    activePriority: null,
    activeCueId: null,
    isPlaying: false,
  };
}

export function markSpeechFailed(
  state: CoachSpeechState,
  generation: number
): CoachSpeechState {
  if (state.activeGeneration !== generation) return state;
  return {
    ...state,
    activePriority: null,
    activeCueId: null,
    isPlaying: false,
  };
}

export function cancelCoachSpeech(
  state: CoachSpeechState,
  options: { resetCooldowns?: boolean } = {}
): CoachSpeechState {
  return {
    activeGeneration: state.activeGeneration + 1,
    activePriority: null,
    activeCueId: null,
    isPlaying: false,
    lastWarnAt: options.resetCooldowns ? 0 : state.lastWarnAt,
    warnLastPlayedAt: options.resetCooldowns ? {} : state.warnLastPlayedAt,
  };
}
