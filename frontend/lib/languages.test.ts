import { describe, it, expect } from "vitest";
import {
  CUE_TRANSLATION_LANGUAGES,
  LANGUAGE_OPTIONS,
  REVIEWED_CUE_TRANSLATIONS,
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

  it("Bug 2: speaks form cues for all six supported languages and falls back to silent English otherwise", () => {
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

    const ta = resolveCueForLanguage(cue, "ta-IN");
    expect(ta.hasReviewedTranslation).toBe(true);
    expect(ta.shouldSpeak).toBe(true);
    expect(ta.ttsLanguageCode).toBe("ta-IN");
    expect(ta.displayText).toBe(REVIEWED_CUE_TRANSLATIONS.forward_lean["ta-IN"]);

    const bn = resolveCueForLanguage(cue, "bn-IN");
    expect(bn.hasReviewedTranslation).toBe(true);
    expect(bn.shouldSpeak).toBe(true);
    expect(bn.ttsLanguageCode).toBe("bn-IN");
    expect(bn.displayText).toBe(REVIEWED_CUE_TRANSLATIONS.forward_lean["bn-IN"]);

    const mr = resolveCueForLanguage(cue, "mr-IN");
    expect(mr.hasReviewedTranslation).toBe(true);
    expect(mr.shouldSpeak).toBe(true);
    expect(mr.ttsLanguageCode).toBe("mr-IN");
    expect(mr.displayText).toBe(REVIEWED_CUE_TRANSLATIONS.forward_lean["mr-IN"]);

    // Gujarati has Bulbul TTS, but NO form cue translations -> show English, do NOT speak
    const gu = resolveCueForLanguage(cue, "gu-IN");
    expect(gu.hasReviewedTranslation).toBe(false);
    expect(gu.displayText).toBe(cue.message);
    expect(gu.shouldSpeak).toBe(false);
    expect(gu.ttsText).toBeNull();
    expect(gu.ttsLanguageCode).toBeNull();

    expect(resolveRepSpokenText(3, "ta-IN")).toEqual({
      shouldSpeak: true,
      text: "நல்ல ரெப் 3",
      languageCode: "ta-IN",
    });
    expect(resolveRepSpokenText(3, "bn-IN")).toEqual({
      shouldSpeak: true,
      text: "ভালো রেপ 3",
      languageCode: "bn-IN",
    });
    expect(resolveRepSpokenText(3, "mr-IN")).toEqual({
      shouldSpeak: true,
      text: "चांगला रेप 3",
      languageCode: "mr-IN",
    });
    expect(resolveRepSpokenText(3, "hi-IN").shouldSpeak).toBe(true);
    expect(resolveRepSpokenText(3, "gu-IN").shouldSpeak).toBe(false);
  });

  it("includes all six languages for every cue ID in REVIEWED_CUE_TRANSLATIONS", () => {
    const cueIds = Object.keys(REVIEWED_CUE_TRANSLATIONS);
    expect(cueIds.length).toBeGreaterThan(0);
    for (const cueId of cueIds) {
      const entry = REVIEWED_CUE_TRANSLATIONS[cueId];
      for (const lang of CUE_TRANSLATION_LANGUAGES) {
        expect(entry[lang], `missing ${lang} translation for ${cueId}`).toBeTruthy();
        expect(typeof entry[lang]).toBe("string");
      }
    }
  });
});
