// Types mirror the frozen architecture: processing states, entities, provenance.
// LOCKED LANGUAGE SET (final, per project decision): English, Hindi, Tamil, Telugu,
// Bengali, Kannada - chosen for South Asian CTI relevance (IT/cybersecurity hub coverage:
// Chennai/Tamil, Hyderabad/Telugu, Kolkata/Bengali, Bangalore/Kannada) with zero script-
// sharing ambiguity between any two of them (unlike Hindi/Marathi, which share Devanagari).

export type SupportedLanguage = "english" | "hindi" | "tamil" | "telugu" | "bengali" | "kannada";

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  "english",
  "hindi",
  "tamil",
  "telugu",
  "bengali",
  "kannada",
];

// ISO 639-1 codes, used for the real translation API calls (see services/translate.ts).
export const LANGUAGE_ISO_CODE: Record<SupportedLanguage, string> = {
  english: "en",
  hindi: "hi",
  tamil: "ta",
  telugu: "te",
  bengali: "bn",
  kannada: "kn",
};

// Processing states (frozen)
export type ProcessingState =
  | "UPLOADED"
  | "VALIDATING"
  | "LANGUAGE_DETECTED"
  | "PROTECTED"
  | "NORMALIZING"
  | "EXTRACTING"
  | "VALIDATING_CTI"
  | "CONFIDENCE_CALCULATED"
  | "VERIFYING"
  | "CORRELATING"
  | "SEVERITY_ASSESSMENT"
  | "READY_FOR_EXPORT"
  | "EXPORTED"
  | "REJECTED"
  | "FAILED";

export const PROCESSING_STATE_ORDER: ProcessingState[] = [
  "UPLOADED",
  "VALIDATING",
  "LANGUAGE_DETECTED",
  "PROTECTED",
  "NORMALIZING",
  "EXTRACTING",
  "VALIDATING_CTI",
  "CONFIDENCE_CALCULATED",
  "VERIFYING",
  "CORRELATING",
  "SEVERITY_ASSESSMENT",
  "READY_FOR_EXPORT",
];

export type EntityType =
  | "ip"
  | "domain"
  | "url"
  | "hash"
  | "cve"
  | "filename"
  | "malware"
  | "threat_actor"
  | "attack_id";

export interface CtiEntity {
  id: string;
  type: EntityType;
  value: string; // normalized value - NEVER translated, copied through unchanged always
  rawValue: string;
  fileId: string;
  fileName: string;
  extractionMethod: "regex+validation" | "nlp+ner" | "controlled-llm" | "rules+context";
  location?: string;
  confidence: number;
  calibrated: boolean;
  verification: {
    status: "verified" | "unverified" | "conflicting" | "not_checked";
    source?: string;
    evidence?: string;
  };
}

export interface FileRecord {
  id: string;
  analysisId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  state: ProcessingState;
  stageHistory: { state: ProcessingState; at: string }[];
  detectedLanguage?: SupportedLanguage;
  languageConfidence?: number;
  rejected: boolean;
  rejectionReason?: string;
  rawTextExcerpt?: string;
  protectedTextExcerpt?: string;
  normalizedTextExcerpt?: string;
  protectedIndicatorCount?: number;
  entities: CtiEntity[];
  errors: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CorrelationEdge {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  sourceFileId: string;
  targetFileId: string;
  relation: "same_indicator" | "same_actor" | "same_malware" | "same_cve" | "same_attack_id";
  strength: number;
}

export interface SeverityAssessment {
  level: "critical" | "high" | "medium" | "low" | "informational";
  score: number;
  rationale: string[];
  evidenceChain: { step: "evidence" | "confidence" | "verification" | "correlation" | "severity"; summary: string }[];
}

export interface AnalysisSettings {
  outputLanguage: SupportedLanguage;
  exportFormat: "json" | "csv";
  severityThresholds: { critical: number; high: number; medium: number; low: number };
  modelProvider: "simulated-local" | "external-llm-api";
}

export interface ExportRecord {
  id: string;
  analysisId: string;
  outputLanguage: SupportedLanguage;
  format: "json" | "csv";
  createdAt: string;
  fileName: string;
  content: string;
}

export interface Analysis {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  status: "processing" | "correlating" | "ready" | "exported" | "failed";
  files: FileRecord[];
  correlation: { edges: CorrelationEdge[]; computedAt?: string };
  severity?: SeverityAssessment;
  settings: AnalysisSettings;
  exports: ExportRecord[];
}
