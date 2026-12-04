// FAQ-style chatbot: no external AI API key available, so this answers from a curated
// knowledge base using keyword matching, not a trained language model. Every topic below
// documents one real part of the app (same depth as a human walkthrough would give).
// PLUG-IN POINT: if an API key for a real LLM (Anthropic/OpenAI/Gemini) becomes available
// later, wrap this module's `answerQuestion` to first try a real API call, falling back to
// this knowledge base on failure or when no key is configured - the call site (routes/chat.ts)
// does not need to change.

interface Topic {
  id: string;
  keywords: string[];
  answer: string;
}

const TOPICS: Topic[] = [
  {
    id: "greeting",
    keywords: ["hello", "hi", "hey", "help", "what can you do"],
    answer:
      "Hi! I can explain how any part of this app works - try asking about the Dashboard, New Analysis, Processing Monitor, Correlation View, Severity & Explainability, Export, entity types (IP, domain, CVE, malware, etc.), or how extraction, translation, or correlation actually work under the hood.",
  },
  {
    id: "dashboard",
    keywords: ["dashboard", "overview", "stat card", "recent analyses", "delete", "remove", "trash", "activity", "history"],
    answer:
      "The Dashboard aggregates every analysis run in this session: total files processed, successfully extracted, rejected/failed, verified entities, and high/critical batches, plus charts for entity counts and language distribution. The 'Recent Analyses' list shows each batch's name, date, and time - click the trash icon next to any entry to delete that specific analysis (you'll be asked to confirm first, since deleting is permanent).",
  },
  {
    id: "upload",
    keywords: ["upload", "new analysis", "drag", "drop", "file limit", "10 files", "ten files"],
    answer:
      "New Analysis lets you drag-and-drop or browse for 1-10 report files (.txt, .pdf, .docx, .csv, .log). The 10-file cap is enforced on the server, not just the UI, so it can't be bypassed. Each file you add gets processed completely independently of the others once you click Run Analysis.",
  },
  {
    id: "processing",
    keywords: ["processing", "monitor", "pipeline", "stage", "state", "uploaded", "validating"],
    answer:
      "The Processing Monitor shows each file moving through the pipeline stage by stage: Uploaded, Validating, Language Detected, Protected, Normalizing, Extracting, Validating CTI, Confidence Calculated, then Verifying. Every file does this independently. Only once ALL files finish Verifying does the whole batch move together into Correlating, Severity Assessment, and finally Ready for Export.",
  },
  {
    id: "entity",
    keywords: ["entity", "entities"],
    answer:
      "An entity is one specific, meaningful fact pulled out of a report's text - an IP address, a malware name, a CVE ID, etc. Turning a paragraph of prose into a clean list of these typed facts is the whole point of this app: that list is what every other screen (Report Detail, Correlation, Severity, Export) is built from.",
  },
  {
    id: "extraction",
    keywords: ["extraction", "extract", "how does extraction work", "find entities"],
    answer:
      "Extraction scans the cleaned, normalized text and pulls out every recognizable fact. Technical indicators (IP, domain, URL, hash, CVE, filename) are found by regex pattern-matching - fixed character shapes that look the same in any language. Malware and threat-actor names are found by checking against a curated dictionary of known names, since they have no fixed shape a regex could catch. Extraction only finds and labels facts - it doesn't judge their importance or accuracy; that happens in later stages.",
  },
  {
    id: "correlation",
    keywords: ["correlation", "cross-report", "cross report", "shared indicator", "relationship", "graph"],
    answer:
      "Correlation runs only after every file in the batch finishes extraction. It compares every file's entity list against every other file's, and draws a connection whenever the exact same value (same IP, same malware name, same CVE, etc.) shows up in two different files. This surfaces cases where multiple reports describe the same underlying campaign without anyone having to notice it by hand. It's exact-match only, not fuzzy/semantic matching.",
  },
  {
    id: "severity",
    keywords: ["severity", "risk score", "critical", "how is severity calculated"],
    answer:
      "Severity is a 0-100 score calculated after correlation finishes, based on project-defined rules: how many high-risk entities were found (malware/actor/CVE/ATT&CK), how many were independently verified, how many cross-report correlations exist, and the average extraction confidence. The score is then compared against configurable thresholds (editable in Settings) to assign Critical/High/Medium/Low/Informational.",
  },
  {
    id: "rationale",
    keywords: ["rationale", "evidence chain", "why this score", "explainability"],
    answer:
      "Rationale is the plain-English list of reasons behind the severity score, so you're never just handed a bare number. The Evidence Chain below it shows the full path the system took to reach its conclusion: Evidence -> Confidence -> Verification -> Correlation -> Severity - each step explained in one sentence, so you can sanity-check the reasoning instead of blindly trusting it.",
  },
  {
    id: "confidence",
    keywords: ["confidence", "calibration", "calibrated"],
    answer:
      "Confidence is how much the system trusts a specific extraction (0-100%) - higher for strict-format matches like CVE IDs, lower for cruder methods like dictionary lookups. 'Calibrated' means that raw number gets adjusted by a fixed formula per extraction method. Important honesty note: this is NOT scientifically validated calibration (which would require testing against real labeled data) - it's a reasonable fixed adjustment, not a measured probability.",
  },
  {
    id: "verification",
    keywords: ["verification", "verified", "unverified", "conflicting"],
    answer:
      "Verification checks an extracted entity against independent reference knowledge - separate from confidence entirely. A CVE's year is checked for plausibility, an ATT&CK ID is checked against a small local reference list, and malware/actor names are auto-verified if they matched the known dictionary. This only confirms format plausibility, not real-world malicious reputation - that would need a live threat-intel feed, which isn't connected in this build.",
  },
  {
    id: "export",
    keywords: ["export", "download", "output language", "translate export", "json", "csv"],
    answer:
      "Export bundles every file's entities, the correlation results, and the severity assessment into one JSON or CSV file. You can choose the output language independently of what language the source files were written in - the narrative/rationale text gets genuinely translated via a real (free, keyless) translation API, while every technical indicator value is always copied through unchanged, never translated, regardless of language choice.",
  },
  {
    id: "languages",
    keywords: ["language", "languages", "supported language", "which languages", "hindi", "tamil", "telugu", "bengali", "kannada"],
    answer:
      "The locked language set is English, Hindi, Tamil, Telugu, Bengali, and Kannada - chosen for South Asian CTI relevance, each with its own distinct script (no ambiguity between any two), and roughly mapped to India's major IT/cybersecurity hubs (Chennai/Tamil, Hyderabad/Telugu, Kolkata/Bengali, Bangalore/Kannada). Every file is detected independently using script-range and keyword heuristics, and translation now uses a real external translation API in both directions.",
  },
  {
    id: "regex",
    keywords: ["regex", "regular expression", "pattern matching"],
    answer:
      "Regex (regular expression) is a way of describing a fixed shape of characters so the system can find anything matching that shape in text, without understanding meaning. It's used here to find IPs, domains, URLs, hashes, CVE IDs, and ATT&CK IDs, since all of those have a rigid, predictable format. It can't find malware or threat-actor names, since those have no fixed shape - that's why a dictionary lookup is used for those instead.",
  },
  {
    id: "ner",
    keywords: ["ner", "named entity recognition"],
    answer:
      "NER (Named Entity Recognition) is a trained NLP technique that identifies named things in a sentence - like a malware name it's never seen before - purely from context. This project does NOT use real NER; it uses a simpler hardcoded dictionary lookup instead, which can only recognize names already typed into its list. A real NER model (used in published research systems like Vulcan or CTiKG) would generalize to new, unseen names - this build can't.",
  },
  {
    id: "ocr",
    keywords: ["ocr", "optical character recognition", "scanned", "image text"],
    answer:
      "OCR (Optical Character Recognition) reads text out of an image - a scanned document has no real text in it, just pixels that look like text. This build does NOT include OCR, so a scanned image report would fail extraction (no readable text found). The original spec recommends Tesseract for this; it's a known, documented gap in the current build.",
  },
  {
    id: "techstack",
    keywords: ["tech stack", "technology", "built with", "framework", "library"],
    answer:
      "Frontend: React + TypeScript + Vite + Tailwind CSS, with Framer Motion, React Router, Recharts, Cytoscape.js, React Flow, three.js, and 3d-force-graph. Backend: Node.js + Express + TypeScript, with Multer, pdf-parse, and mammoth for file handling, and a real external translation API call for language translation. There is no Python, Docker, or database in this build - storage is in-memory and resets when the server restarts.",
  },
  {
    id: "accuracy",
    keywords: ["accuracy", "how accurate", "reliable", "trust", "limitation"],
    answer:
      "Honest answer: there's no measured accuracy number. Technical indicator extraction (regex) is reliable at syntax level but can produce false positives/negatives. Malware/actor detection only recognizes a small hardcoded list of names - anything else is invisible to it. Confidence scores are hand-assigned, not statistically calibrated. It's a solid rules-based first pass for turning reports into structured data, not a substitute for a trained ML model or a human analyst.",
  },
  {
    id: "translation",
    keywords: ["translation", "translate", "translator", "normalize", "normalization", "output language"],
    answer:
      "Translation happens in two places. (1) On the way in, each non-English file is translated to English so every file can be analysed in one common working language. (2) On the way out, Export translates the narrative text (the severity rationale) into the output language you choose. Both use a real free online translation service, in chunks of about 450 characters. Technical indicators are protected first, so they are never sent for translation. If the free service is rate-limited or offline, the original text is kept instead of failing - so a very busy day may leave some text untranslated.",
  },
  {
    id: "protection",
    keywords: ["protect", "protection", "placeholder", "token", "locked", "lock indicators"],
    answer:
      "Indicator protection is the step that guarantees technical facts survive translation unchanged. Before any translation, every IP, URL, hash, CVE ID, ATT&CK ID, and domain is swapped for a placeholder token (like XCTITOKEN0X) and the real values are parked in a lookup table. The surrounding prose is translated freely, then the original values are put back exactly. The Report Detail page shows the original, protected, and normalized text side by side so you can see it happen. Limitation: it relies on the translator leaving the placeholder alone, which is likely but not contractually guaranteed by a free service.",
  },
  {
    id: "graphhelp",
    keywords: ["2d", "3d", "graph", "node", "zoom", "fit", "layout", "hub", "how to use correlation", "shared entities"],
    answer:
      "In the Correlation view, each report file is a rounded hub and each coloured dot is an indicator, malware, actor, CVE, or technique that appears in more than one file - the lines show which reports share it. Hover a node to highlight its connections, click it to see its full value and the files it appears in. Use the buttons on the graph to zoom, fit to screen, or re-arrange the layout. Tick 'Also show entities found in only one file' to see everything. The 3D button shows the same graph in 3D (drag to rotate, scroll to zoom); it needs WebGL, and shows a clear message if your browser has it disabled.",
  },
  {
    id: "settings",
    keywords: ["settings", "threshold", "thresholds", "configure", "configuration", "model provider"],
    answer:
      "Settings lets you change the project-defined severity thresholds - the minimum 0-100 score needed to reach Critical, High, Medium, and Low. Saving re-scores the current analysis immediately, so you can check the Severity page right after. The model provider option is informational: this build runs on local rules, and the external-LLM option is a documented plug-in point, not connected.",
  },
  {
    id: "report",
    keywords: ["report detail", "view report", "unstructured", "structured", "convert", "structure"],
    answer:
      "Report Detail (open it from a finished file on the Processing Monitor) shows how one unstructured report became structured data: the original text, the protected text, the normalized English text, and a table of every extracted entity with its type, value, extraction method, confidence, and verification status. That table is the 'structured' output of the whole pipeline.",
  },
  {
    id: "ip",
    keywords: ["ip", "ips", "ip address", "ip addresses"],
    answer: "An IP address (like 192.168.1.5) identifies a specific device or server on a network - usually marking where an attack came from or where malware communicated with.",
  },
  {
    id: "domain",
    keywords: ["domain", "domains"],
    answer: "A domain (like malicious-update.com) is a human-readable website/server name, used instead of a raw IP address.",
  },
  {
    id: "url",
    keywords: ["url", "urls", "link"],
    answer: "A URL (like https://malicious-update.com/payload.exe) is a full web link - a domain plus the specific path being pointed to.",
  },
  {
    id: "hash",
    keywords: ["hash", "hashes", "md5", "sha256", "sha-256", "sha1", "sha-1"],
    answer: "A hash is a short fixed-length fingerprint of a specific file (MD5, SHA-1, or SHA-256). Identical files always produce the identical hash, so it identifies a specific piece of malware without needing the file itself.",
  },
  {
    id: "cve",
    keywords: ["cve", "cves", "cve id", "vulnerability", "vulnerabilities"],
    answer: "A CVE ID (like CVE-2023-1234) is the official standardized reference number for a known, publicly documented software vulnerability - like a serial number for a specific security bug.",
  },
  {
    id: "malware",
    keywords: ["malware", "ransomware", "trojan"],
    answer: "Malware is the name of a specific piece of malicious software (like Emotet, Ryuk, LockBit) - the actual program used to carry out an attack.",
  },
  {
    id: "threatactor",
    keywords: ["threat actor", "threat actors", "apt", "hacker group"],
    answer: "A threat actor is the name of the group believed responsible for an attack (like APT28, Lazarus Group) - the 'who', as opposed to malware, which is the 'what'.",
  },
  {
    id: "attackid",
    keywords: ["attack id", "att&ck", "mitre", "technique id", "technique"],
    answer: "An ATT&CK ID (like T1566) is a technique ID from the MITRE ATT&CK framework - a standardized catalog of attacker behaviors/methods (T1566 = phishing). It describes the method used, not a specific tool or group.",
  },
];

const FALLBACK_ANSWER =
  "I don't have a specific answer for that yet - try asking about the Dashboard, New Analysis, Processing Monitor, Correlation View, Severity & Explainability, Export, supported languages, or any entity type (IP, domain, URL, hash, CVE, filename, malware, threat actor, ATT&CK ID).";

function escapeRegex(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Whole-word / whole-phrase matching, so short keywords like "hi" or "ip" can't fire inside
// unrelated words ("this", "description"). Multi-word keywords score higher than single words.
function scoreTopic(message: string, topic: Topic): number {
  const lower = message.toLowerCase();
  return topic.keywords.reduce((score, kw) => {
    const re = new RegExp(`(^|[^a-z0-9])${escapeRegex(kw.toLowerCase())}($|[^a-z0-9])`);
    return re.test(lower) ? score + kw.split(" ").length : score;
  }, 0);
}

export function answerQuestion(message: string): { answer: string; matchedTopic: string | null } {
  if (!message || !message.trim()) {
    return { answer: FALLBACK_ANSWER, matchedTopic: null };
  }

  let bestTopic: Topic | null = null;
  let bestScore = 0;

  for (const topic of TOPICS) {
    const score = scoreTopic(message, topic);
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }

  if (!bestTopic || bestScore === 0) {
    return { answer: FALLBACK_ANSWER, matchedTopic: null };
  }

  return { answer: bestTopic.answer, matchedTopic: bestTopic.id };
}
