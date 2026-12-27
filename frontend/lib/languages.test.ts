import { describe, it, expect } from "vitest";
import {
  LANGUAGE_OPTIONS,
  getLanguageOption,
  isBulbulSupported,
  isVoiceSafetyVerified,
  getReviewedSafetyCopy,
  resolveCueForLanguage,
  resolveRepSpokenText,
} from "./languages";

describe("Phase 4: Languages & voice safety gating", () => {
  it("includes all 23 Saaras v4 BCP-47 languages and exactly 11 Bulbul v4 languages", () => {
    const bcp47 = LANGUAGE_OPTIONS.filter((l) => l.code.endsWith("-IN"));
    expect(bcp47.length).toBe(23);
    const bulbulCodes = new Set(
      LANGUAGE_OPTIONS.filter((l) => l.bulbulSupported).map((l) => l.ttsCode)
    );
    expect(bulbulCodes.size).toBe(11);
  });

  it("enables voice safety commands ONLY for tested languages (EN, HI, Hinglish, TA, BN, MR)", () => {
    expect(isVoiceSafetyVerified("en")).toBe(true);
    expect(isVoiceSafetyVerified("en-IN")).toBe(true);
    expect(isVoiceSafetyVerified("hi")).toBe(true);
    expect(isVoiceSafetyVerified("hi-IN")).toBe(true);
    expect(isVoiceSafetyVerified("hinglish")).toBe(true);
    expect(isVoiceSafetyVerified("ta-IN")).toBe(true);
    expect(isVoiceSafetyVerified("bn-IN")).toBe(true);
    expect(isVoiceSafetyVerified("mr-IN")).toBe(true);

    expect(isVoiceSafetyVerified("gu-IN")).toBe(false);
    expect(isVoiceSafetyVerified("as-IN")).toBe(false);
    expect(isVoiceSafetyVerified("auto")).toBe(false);
  });

  it("marks non-Bulbul languages as text-only (no TTS)", () => {
    expect(isBulbulSupported("ta-IN")).toBe(true);
    expect(isBulbulSupported("as-IN")).toBe(false);
    expect(getLanguageOption("ur-IN").ttsCode).toBeNull();
  });

  it("returns fixed reviewed safety copy", () => {
    expect(getReviewedSafetyCopy("hi-IN").stopTitle).toMatch(/व्यायाम बंद/);
    expect(getReviewedSafetyCopy("ta-IN").stopTitle).toMatch(/நிறுத்துங்கள்/);
    expect(getReviewedSafetyCopy("bn-IN").stopTitle).toMatch(/বন্ধ করুন/);
    expect(getReviewedSafetyCopy("mr-IN").stopTitle).toMatch(/थांबवा/);
    expect(getReviewedSafetyCopy("en-IN").stopTitle).toMatch(/Stop Exercising/);
    expect(getReviewedSafetyCopy("gu-IN").voiceSafetyUnavailable).toMatch(/Stop button/i);
  });

  it("Bug 2: speaks reviewed form cues and falls back to silent English when unreviewed", () => {
    const cue = {
      id: "forward_lean",
      message: "Keep your chest up — avoid leaning too far forward.",
      hinglish: "Seena upar rakho — zyada aage mat jhuko.",
    };

    const hi = resolveCueForLanguage(cue, "hi-IN");
    expect(hi.hasReviewedTranslation).toBe(true);
    expect(hi.shouldSpeak).toBe(true);
    expect(hi.ttsLanguageCode).toBe("hi-IN");
    expect(hi.displayText).toMatch(/सीना ऊपर/);

    // Tamil has Bulbul TTS, but NO reviewed form cue translations yet -> show English, do NOT speak
    const ta = resolveCueForLanguage(cue, "ta-IN");
    expect(ta.hasReviewedTranslation).toBe(false);
    expect(ta.displayText).toBe(cue.message);
    expect(ta.shouldSpeak).toBe(false);
    expect(ta.ttsText).toBeNull();
    expect(ta.ttsLanguageCode).toBeNull();

    expect(resolveRepSpokenText(3, "ta-IN").shouldSpeak).toBe(false);
    expect(resolveRepSpokenText(3, "hi-IN").shouldSpeak).toBe(true);
  });
});
