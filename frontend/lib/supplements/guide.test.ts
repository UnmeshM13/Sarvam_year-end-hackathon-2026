import { describe, it, expect } from "vitest";
import { FOOD_FIRST_BANNER, SUPPLEMENT_GUIDE } from "./guide";

describe("Phase 3 Supplements guide", () => {
  it("contains food-first banner and sourced entries with required fields", () => {
    expect(FOOD_FIRST_BANNER.title.toLowerCase()).toContain("food first");
    expect(SUPPLEMENT_GUIDE.length).toBeGreaterThanOrEqual(4);

    for (const item of SUPPLEMENT_GUIDE) {
      expect(item.whatItIs.length).toBeGreaterThan(20);
      expect(item.foodReplacement.length).toBeGreaterThan(15);
      expect(item.roughCost.toLowerCase()).toContain("estimate");
      expect(item.cautions.length).toBeGreaterThan(15);
      expect(item.sources.length).toBeGreaterThanOrEqual(1);
      for (const src of item.sources) {
        expect(src.url.startsWith("https://")).toBe(true);
      }
    }
  });

  it("excludes brands, sales links, steroids, and personal doses", () => {
    const allText = JSON.stringify(SUPPLEMENT_GUIDE).toLowerCase();
    const forbidden = [
      "amazon",
      "flipkart",
      "coupon",
      "affiliate",
      "steroid",
      "anavar",
      "trenbolone",
      "sarms",
      "mg/kg",
      "take 5g",
      "take 10g",
    ];
    for (const term of forbidden) {
      expect(allText).not.toContain(term);
    }
  });
});
