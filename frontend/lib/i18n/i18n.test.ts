import { describe, it, expect } from "vitest";
import { getUiCopy, UI_LANGUAGE_CODES } from "./index";

function flattenValues(obj: Record<string, unknown>, prefix = ""): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (typeof v === "string") {
      out.push([key, v]);
    } else if (v && typeof v === "object") {
      out.push(...flattenValues(v as Record<string, unknown>, key));
    }
  }
  return out;
}

describe("Step 4: Per-language UI files & fallback", () => {
  it("provides non-empty UI strings for English, Hindi, Tamil, Bengali, and Marathi", () => {
    const enKeys = flattenValues(getUiCopy("en-IN").copy as unknown as Record<string, unknown>).map(
      ([k]) => k
    );
    expect(enKeys.length).toBeGreaterThan(30);

    for (const code of UI_LANGUAGE_CODES) {
      const { copy, isFallback } = getUiCopy(code);
      expect(isFallback, `${code} should not be a fallback`).toBe(false);
      const entries = flattenValues(copy as unknown as Record<string, unknown>);
      expect(entries.map(([k]) => k)).toEqual(enKeys);
      for (const [k, val] of entries) {
        expect(val.trim().length, `${code}:${k} should be non-empty`).toBeGreaterThan(0);
      }
    }
  });

  it("falls back to English with isFallback=true for languages without a UI file", () => {
    const gu = getUiCopy("gu-IN");
    expect(gu.isFallback).toBe(true);
    expect(gu.copy.nav.today).toBe("Today");
    expect(gu.copy.common.fallbackBanner).toMatch(/English/i);

    const asRes = getUiCopy("as-IN");
    expect(asRes.isFallback).toBe(true);
  });
});
