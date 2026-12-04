// Guardrail: "Never silently modify protected technical indicators during translation."
// Strategy: find every technical indicator pattern BEFORE any normalization/translation step,
// replace each occurrence with an opaque, order-preserving token, and restore the exact
// original substring afterward. Natural language around the tokens is free to be
// translated/normalized; the tokens themselves are meant to never be touched by that process.
//
// TOKEN FORMAT, and an honest limitation: tokens are plain uppercase alphanumeric strings
// (e.g. XCTITOKEN0X) rather than invisible Unicode markers, specifically because this project
// now calls a REAL external translation API (see services/translate.ts) - a real translation
// engine is far more likely to pass an unfamiliar all-caps alphanumeric "word" through
// unchanged than it is to preserve invisible private-use Unicode characters, which some
// engines strip or normalize away. This is a heuristic, not a guarantee: a free, keyless
// translation API provides no contractual guarantee it won't alter an unrecognized token.
// If a token is altered, the restore step below will simply fail to find it and the
// placeholder will be left in the output - verifiable by checking the output for stray
// "XCTITOKEN" fragments. A production deployment with a real translation vendor API would
// typically use that vendor's "do not translate" / glossary feature instead of a placeholder
// trick for a stronger guarantee.

const INDICATOR_PATTERNS: RegExp[] = [
  // URLs (must run before bare domains so the full URL is captured as one token)
  /\bhttps?:\/\/[^\s"'<>)+\]]+/gi,
  // IPv4
  /\b(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\b/g,
  // Hashes (sha256 / sha1 / md5)
  /\b[a-fA-F0-9]{64}\b/g,
  /\b[a-fA-F0-9]{40}\b/g,
  /\b[a-fA-F0-9]{32}\b/g,
  // CVE IDs
  /\bCVE-\d{4}-\d{4,7}\b/gi,
  // MITRE ATT&CK technique / sub-technique IDs
  /\bT\d{4}(?:\.\d{3})?\b/g,
  // Domains (best-effort; runs after URLs so it only catches bare domains)
  /\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:com|net|org|io|ru|cn|info|biz|xyz|top|onion|gov|edu|co|me|in)\b/gi,
];

export interface ProtectionResult {
  protectedText: string;
  tokenMap: Map<string, string>;
  protectedCount: number;
}

export function protectIndicators(sourceText: string): ProtectionResult {
  let working = sourceText;
  const tokenMap = new Map<string, string>();
  let counter = 0;

  for (const pattern of INDICATOR_PATTERNS) {
    working = working.replace(pattern, (match) => {
      if (/^XCTITOKEN\d+X$/.test(match)) return match;
      const token = `XCTITOKEN${counter}X`;
      tokenMap.set(token, match);
      counter += 1;
      return token;
    });
  }

  return { protectedText: working, tokenMap, protectedCount: tokenMap.size };
}

export function restoreIndicators(text: string, tokenMap: Map<string, string>): string {
  let restored = text;
  for (const [token, original] of tokenMap) {
    restored = restored.split(token).join(original);
  }
  return restored;
}

// Defensive check: after restoration, verify no placeholder survived mangled by translation.
// Used to log a warning (never to throw) - see the honesty note above this file.
export function findStrayTokens(text: string): string[] {
  return text.match(/XCTITOKEN\d*X?/gi) || [];
}
