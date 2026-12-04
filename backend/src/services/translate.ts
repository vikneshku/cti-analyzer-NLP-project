import { SupportedLanguage, LANGUAGE_ISO_CODE } from "../types";

// REAL translation, via MyMemory's free, keyless translation API
// (https://mymemory.translated.net/doc/spec.php). No account or API key needed, which is why
// this was chosen (per project decision: no translation API key available). Honest limits,
// stated plainly rather than discovered the hard way:
//   - ~500 characters per request (anonymous tier) -> this module chunks longer text
//   - ~5,000 words/day per IP address (anonymous tier) -> can be hit on a busy day; when the
//     API's own rate-limit message comes back instead of a real translation, this module
//     falls back to leaving that chunk untranslated rather than inserting an error message
//     into the output
//   - Translation quality is "good enough for a working demo", not professional-grade -
//     nowhere near NLLB-200/IndicTrans2 (the real spec's recommendation), which require a
//     trained model and real compute this environment cannot provide without a paid API key
//
// PLUG-IN POINT: to upgrade, replace the body of `translateChunk` below with a call to a paid
// provider (Google Cloud Translation, DeepL, Azure Translator, or a hosted NLLB-200/
// IndicTrans2 endpoint). Every call site in this file stays the same.

const MAX_CHUNK_CHARS = 450;
const REQUEST_TIMEOUT_MS = 8000;
const DELAY_BETWEEN_REQUESTS_MS = 200;

const translationCache = new Map<string, string>();

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Splits on whitespace boundaries only, so a contiguous run of characters (including a
// protected indicator token, which never contains whitespace) is never split mid-way.
function splitIntoChunks(text: string, maxLen = MAX_CHUNK_CHARS): string[] {
  const parts = text.split(/(\s+)/);
  const chunks: string[] = [];
  let current = "";
  for (const part of parts) {
    if (current.length > 0 && current.length + part.length > maxLen) {
      chunks.push(current);
      current = part;
    } else {
      current += part;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

async function translateChunk(chunk: string, sourceCode: string, targetCode: string): Promise<string> {
  if (!chunk.trim()) return chunk;

  const cacheKey = `${sourceCode}|${targetCode}|${chunk}`;
  const cached = translationCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${sourceCode}|${targetCode}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Translation API HTTP ${res.status}`);
    const data: any = await res.json();
    const translated = data?.responseData?.translatedText;
    const looksLikeRateLimitMessage =
      typeof translated === "string" && /MYMEMORY WARNING|QUOTA|LIMIT/i.test(translated);

    if (typeof translated === "string" && translated.length > 0 && !looksLikeRateLimitMessage) {
      translationCache.set(cacheKey, translated);
      return translated;
    }
    console.warn(`[translate] no usable translation for chunk (${sourceCode}->${targetCode}); keeping original text`);
    return chunk;
  } catch (err) {
    console.warn(`[translate] request failed (${sourceCode}->${targetCode}): ${(err as Error).message}; keeping original text`);
    return chunk;
  } finally {
    clearTimeout(timeout);
  }
}

/** Translates arbitrary text between any two of the 6 locked languages. Never throws -
 * falls back to the original (untranslated) text for any chunk that fails, so a translation
 * outage degrades gracefully instead of breaking the pipeline or an export. */
export async function translateText(
  text: string,
  sourceLanguage: SupportedLanguage,
  targetLanguage: SupportedLanguage
): Promise<string> {
  if (sourceLanguage === targetLanguage) return text;
  if (!text || !text.trim()) return text;

  const sourceCode = LANGUAGE_ISO_CODE[sourceLanguage];
  const targetCode = LANGUAGE_ISO_CODE[targetLanguage];
  const chunks = splitIntoChunks(text);
  const translatedChunks: string[] = [];

  for (let i = 0; i < chunks.length; i += 1) {
    translatedChunks.push(await translateChunk(chunks[i], sourceCode, targetCode));
    if (i < chunks.length - 1) await sleep(DELAY_BETWEEN_REQUESTS_MS);
  }

  return translatedChunks.join("");
}

/** Normalizes a file's (indicator-protected) text to English, the common internal working
 * representation. Indicators must already be protected (as opaque ASCII tokens) before this
 * runs - see utils/protectIndicators.ts - so only natural-language prose is actually sent to
 * the translation API. */
export async function normalizeToEnglish(protectedText: string, sourceLanguage: SupportedLanguage): Promise<string> {
  if (sourceLanguage === "english") return protectedText;
  return translateText(protectedText, sourceLanguage, "english");
}

/** Translates narrative/rationale text into the chosen export output language. Entity
 * VALUES are never routed through this function - only prose (severity rationale, etc.). */
export async function translateProseToOutputLanguage(prose: string, outputLanguage: SupportedLanguage): Promise<string> {
  if (outputLanguage === "english") return prose;
  return translateText(prose, "english", outputLanguage);
}
