import { SupportedLanguage } from "../types";

// Real, dependency-free heuristic detector for the 6 LOCKED languages: English, Hindi,
// Tamil, Telugu, Bengali, Kannada. Each non-English language has its own distinct Unicode
// script block with zero overlap between any two of them, so (unlike an earlier draft that
// included Marathi, which shares Devanagari with Hindi) no word-level disambiguation is
// needed here - script alone is enough to tell all five scripted languages apart.
// Runs independently per file, as required by the frozen architecture.

const SCRIPT_RANGES: { lang: SupportedLanguage; regex: RegExp }[] = [
  { lang: "hindi", regex: /[\u0900-\u097F]/ }, // Devanagari
  { lang: "tamil", regex: /[\u0B80-\u0BFF]/ },
  { lang: "telugu", regex: /[\u0C00-\u0C7F]/ },
  { lang: "bengali", regex: /[\u0980-\u09FF]/ },
  { lang: "kannada", regex: /[\u0C80-\u0CFF]/ },
];

const ENGLISH_MARKERS = [
  " the ", " and ", " is ", " with ", " for ", " in ", " to ", " of ", " report ", " threat ",
  " was ", " were ", " that ", " this ", " from ", " on ", " at ", " by ",
];

export interface LanguageDetectionResult {
  language: SupportedLanguage;
  confidence: number; // 0-1
  supported: true;
}

export interface LanguageRejection {
  supported: false;
  reason: string;
}

export function detectLanguage(text: string): LanguageDetectionResult | LanguageRejection {
  const sample = text.slice(0, 20000);

  for (const { lang, regex } of SCRIPT_RANGES) {
    const matches = sample.match(new RegExp(regex, "g")) || [];
    const ratio = matches.length / Math.max(sample.length, 1);
    if (ratio > 0.04) {
      return { language: lang, confidence: Math.min(0.95, 0.55 + ratio * 4), supported: true };
    }
  }

  // No scripted-language characters found in meaningful quantity - treat as English (the
  // only remaining locked language), using stop-word density to set a believable confidence.
  const lower = ` ${sample.toLowerCase()} `;
  const englishScore = ENGLISH_MARKERS.reduce((acc, m) => acc + (lower.split(m).length - 1), 0);

  if (sample.trim().length === 0) {
    return { supported: false, reason: "File contains no readable text." };
  }

  if (/[^\x00-\x7F]/.test(sample) && englishScore === 0) {
    // Non-ASCII content present but didn't match any of the 5 known scripts, and no English
    // stop-words either - likely a language outside the locked set.
    return {
      supported: false,
      reason: "Could not identify text as one of the six locked languages (English, Hindi, Tamil, Telugu, Bengali, Kannada).",
    };
  }

  return { language: "english", confidence: Math.min(0.95, 0.45 + englishScore / 25), supported: true };
}
