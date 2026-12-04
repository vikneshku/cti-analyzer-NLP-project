export type SupportedLanguage = "english" | "hindi" | "tamil" | "telugu" | "bengali" | "kannada";

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = ["english", "hindi", "tamil", "telugu", "bengali", "kannada"];

export type ProcessingState =
  | "UPLOADED" | "VALIDATING" | "LANGUAGE_DETECTED" | "PROTECTED" | "NORMALIZING" | "EXTRACTING"
  | "VALIDATING_CTI" | "CONFIDENCE_CALCULATED" | "VERIFYING" | "CORRELATING" | "SEVERITY_ASSESSMENT"
  | "READY_FOR_EXPORT" | "EXPORTED" | "REJECTED" | "FAILED";

export const PROCESSING_STATE_ORDER: ProcessingState[] = [
  "UPLOADED", "VALIDATING", "LANGUAGE_DETECTED", "PROTECTED", "NORMALIZING", "EXTRACTING",
  "VALIDATING_CTI", "CONFIDENCE_CALCULATED", "VERIFYING", "CORRELATING", "SEVERITY_ASSESSMENT", "READY_FOR_EXPORT",
];

export type EntityType = "ip" | "domain" | "url" | "hash" | "cve" | "filename" | "malware" | "threat_actor" | "attack_id";

export interface CtiEntity {
  id: string;
  type: EntityType;
  value: string;
  rawValue: string;
  fileId: string;
  fileName: string;
  extractionMethod: "regex+validation" | "nlp+ner" | "controlled-llm" | "rules+context";
  location?: string;
  confidence: number;
  calibrated: boolean;
  verification: { status: "verified" | "unverified" | "conflicting" | "not_checked"; source?: string; evidence?: string };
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
