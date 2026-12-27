import { enCopy } from "./en";
import { hiCopy } from "./hi";
import { taCopy } from "./ta";
import { bnCopy } from "./bn";
import { mrCopy } from "./mr";
import type { UiCopy } from "./types";

export type { UiCopy };

const UI_DICTIONARIES: Record<string, UiCopy> = {
  en: enCopy,
  "en-IN": enCopy,
  hinglish: enCopy,
  hi: hiCopy,
  "hi-IN": hiCopy,
  ta: taCopy,
  "ta-IN": taCopy,
  bn: bnCopy,
  "bn-IN": bnCopy,
  mr: mrCopy,
  "mr-IN": mrCopy,
};

export const UI_LANGUAGE_CODES = ["en-IN", "hi-IN", "hinglish", "ta-IN", "bn-IN", "mr-IN"];

export function getUiCopy(languageCode?: string | null): {
  copy: UiCopy;
  isFallback: boolean;
  languageCode: string;
} {
  const clean = String(languageCode || "hinglish").trim().replace(/_/g, "-");
  const exact = UI_DICTIONARIES[clean];
  if (exact) {
    return { copy: exact, isFallback: false, languageCode: clean };
  }
  return { copy: enCopy, isFallback: true, languageCode: clean };
}
