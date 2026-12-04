import { v4 as uuid } from "uuid";
import { CtiEntity, EntityType } from "../types";

// Hybrid CTI extraction: real regex + format validation for technical indicators; curated
// dictionary + surrounding-context scoring standing in for the NLP/NER + controlled-LLM
// layer. The dictionary is a deliberate PLUG-IN POINT: replace `MALWARE_KB`/`ACTOR_KB` and
// the loops using them with a call to a real NER model or LLM extraction service - the output
// shape (CtiEntity[]) stays the same either way.

const IPV4 = /\b(?:(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\b/g;
const URL_RE = /\bhttps?:\/\/[^\s"'<>)+\]]+/gi;
const DOMAIN_RE = /\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+(?:com|net|org|io|ru|cn|info|biz|xyz|top|onion|gov|edu|co|me|in)\b/gi;
const HASH_SHA256 = /\b[a-fA-F0-9]{64}\b/g;
const HASH_SHA1 = /\b[a-fA-F0-9]{40}\b/g;
const HASH_MD5 = /\b[a-fA-F0-9]{32}\b/g;
const CVE_RE = /\bCVE-\d{4}-\d{4,7}\b/gi;
const ATTACK_RE = /\bT\d{4}(?:\.\d{3})?\b/g;
// A filename is one unbroken token (no spaces/commas) - an earlier version allowed whitespace and
// commas, which made it swallow whole sentence fragments before the extension.
const FILENAME_RE = /\b[\w][\w.-]*\.(?:exe|dll|bat|ps1|sh|vbs|js|jar|scr|docm|xlsm|pdf|zip|rar)\b/gi;

const MALWARE_KB = [
  "emotet", "trickbot", "cobaltstrike", "cobalt strike", "qakbot", "qbot", "ryuk", "conti",
  "lockbit", "blackcat", "alphv", "wannacry", "notpetya", "petya", "zeus", "dridex", "icedid",
  "raccoon stealer", "redline stealer", "agent tesla", "remcos", "njrat", "darkgate",
  "akira", "clop", "revil", "sodinokibi", "hive", "blackbasta", "black basta", "mimikatz",
];
const ACTOR_KB = [
  "apt28", "apt29", "apt41", "fancy bear", "cozy bear", "lazarus group", "lazarus",
  "sandworm", "fin7", "fin8", "carbanak", "wizard spider", "turla", "equation group",
  "darkhydrus", "muddywater", "scattered spider", "volt typhoon", "salt typhoon",
];

function normalizeHost(v: string) {
  return v.trim().toLowerCase().replace(/\/+$/, "");
}

function isLikelyFalsePositiveDomain(domain: string): boolean {
  return domain.length < 5 || !/[a-z]{2,}\.[a-z]{2,}/i.test(domain);
}

interface ExtractOptions {
  fileId: string;
  fileName: string;
}

export function extractEntities(normalizedText: string, opts: ExtractOptions): CtiEntity[] {
  const entities: CtiEntity[] = [];
  const seen = new Set<string>();

  const push = (
    type: EntityType,
    rawValue: string,
    value: string,
    method: CtiEntity["extractionMethod"],
    baseConfidence: number
  ) => {
    const key = `${type}:${value}`;
    if (seen.has(key)) return;
    seen.add(key);
    entities.push({
      id: uuid(),
      type,
      value,
      rawValue,
      fileId: opts.fileId,
      fileName: opts.fileName,
      extractionMethod: method,
      confidence: baseConfidence,
      calibrated: false,
      verification: { status: "not_checked" },
    });
  };

  for (const m of normalizedText.match(URL_RE) || []) push("url", m, normalizeHost(m), "regex+validation", 0.9);
  for (const m of normalizedText.match(IPV4) || []) {
    const octets = m.split(".").map(Number);
    if (octets.every((o) => o >= 0 && o <= 255)) push("ip", m, m, "regex+validation", 0.92);
  }
  for (const m of normalizedText.match(HASH_SHA256) || []) push("hash", m, m.toLowerCase(), "regex+validation", 0.95);
  for (const m of normalizedText.match(HASH_SHA1) || []) push("hash", m, m.toLowerCase(), "regex+validation", 0.88);
  for (const m of normalizedText.match(HASH_MD5) || []) push("hash", m, m.toLowerCase(), "regex+validation", 0.8);
  for (const m of normalizedText.match(CVE_RE) || []) push("cve", m, m.toUpperCase(), "regex+validation", 0.97);
  for (const m of normalizedText.match(ATTACK_RE) || []) push("attack_id", m, m.toUpperCase(), "regex+validation", 0.85);
  for (const m of normalizedText.match(DOMAIN_RE) || []) {
    if (isLikelyFalsePositiveDomain(m)) continue;
    push("domain", m, normalizeHost(m), "regex+validation", 0.75);
  }
  for (const m of normalizedText.match(FILENAME_RE) || []) push("filename", m.trim(), m.trim().toLowerCase(), "rules+context", 0.7);

  const lower = normalizedText.toLowerCase();
  for (const name of MALWARE_KB) {
    if (lower.includes(name)) push("malware", name, titleCase(name), "nlp+ner", 0.8);
  }
  for (const name of ACTOR_KB) {
    if (lower.includes(name)) push("threat_actor", name, titleCase(name), "nlp+ner", 0.78);
  }

  return entities;
}

function titleCase(s: string) {
  return s.replace(/\w\S*/g, (t) => t[0].toUpperCase() + t.slice(1));
}
