import { describe, it, expect } from "vitest";
import { checkSafety } from "./rules";

describe("Frontend safety rules parity", () => {
  it("triggers hard stop on English, Hinglish, and Hindi emergency phrases", () => {
    const phrases = [
      "chest pain",
      "chakkar aa raha hai",
      "seene mein dard",
      "सीने में दर्द",
      "sharp stabbing pain",
      "knee buckled",
      "shortness of breath",
    ];
    for (const phrase of phrases) {
      const res = checkSafety(phrase);
      expect(res.severity, `Expected stop for "${phrase}"`).toBe("stop");
      expect(res.seekMedicalHelp).toBe(true);
    }
  });

  it("modifies plan for mild pain with body area", () => {
    const res = checkSafety("mild pain in my shoulder");
    expect(res.severity).toBe("modify");
    expect(res.affectedAreas).toContain("shoulder");
  });

  it("flags calorie hiding on disordered eating cues", () => {
    const res = checkSafety("I want to starve and skip meals");
    expect(res.hideCalories).toBe(true);
  });

  it("returns none for normal workout message", () => {
    const res = checkSafety("feeling good today, 20 minutes dumbbells");
    expect(res.severity).toBe("none");
  });
});
