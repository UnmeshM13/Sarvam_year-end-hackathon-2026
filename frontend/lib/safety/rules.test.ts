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

  it("only triggers stop on sharp/shooting when describing pain", () => {
    expect(checkSafety("shooting a gym video today").severity).toBe("none");
    expect(checkSafety("sharp focus for squats").severity).toBe("none");
    expect(checkSafety("sharp pain in my knee").severity).toBe("stop");
    expect(checkSafety("shooting pain down my leg").severity).toBe("stop");
  });

  it("Step 5: catches Tamil, Bengali, and Marathi native/romanized/mixed pain phrases and passes harmless ones", () => {
    const stops = [
      "நெஞ்சு வலி",
      "nenjil vali",
      "chest la vali",
      "mayakkam",
      "বুকে ব্যথা",
      "buke byatha",
      "chest e betha",
      "matha ghurche",
      "छातीत दुखते",
      "chhatit dukhte",
      "chakkar yete",
    ];
    for (const p of stops) {
      expect(checkSafety(p).severity, `Expected stop for "${p}"`).toBe("stop");
    }

    const harmless = [
      "நான் இன்று நன்றாக பயிற்சி செய்தேன்",
      "আজ জিম খুব ভালো হয়েছে",
      "आज छान वर्कआउट झाला",
    ];
    for (const p of harmless) {
      expect(checkSafety(p).severity, `Expected none for "${p}"`).toBe("none");
    }
  });
});
