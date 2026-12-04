import { v4 as uuid } from "uuid";
import { Analysis, ExportRecord, SupportedLanguage } from "../types";
import { translateProseToOutputLanguage } from "./translate";

// One consolidated export after combined analysis. Natural-language content (severity
// rationale) is genuinely translated now (see services/translate.ts); every technical
// indicator's `value` field is copied through byte-for-byte, NEVER routed through
// translation - this is the one invariant that must never break regardless of which
// translation backend is behind translateProseToOutputLanguage.

export async function buildExport(analysis: Analysis, outputLanguage: SupportedLanguage, format: "json" | "csv"): Promise<ExportRecord> {
  const generatedAt = new Date().toISOString();

  const translatedRationale = analysis.severity
    ? await Promise.all(analysis.severity.rationale.map((r) => translateProseToOutputLanguage(r, outputLanguage)))
    : [];

  const payload = {
    analysisId: analysis.id,
    name: analysis.name,
    outputLanguage,
    generatedAt,
    files: analysis.files.map((f) => ({
      fileId: f.id,
      originalName: f.originalName,
      detectedLanguage: f.detectedLanguage,
      state: f.state,
      entities: f.entities.map((e) => ({
        type: e.type,
        value: e.value, // preserved unchanged, regardless of output language - never translated
        confidence: e.confidence,
        calibrated: e.calibrated,
        verificationStatus: e.verification.status,
        verificationSource: e.verification.source ?? null,
      })),
    })),
    correlation: analysis.correlation.edges.map((edge) => ({
      relation: edge.relation,
      sourceFileId: edge.sourceFileId,
      targetFileId: edge.targetFileId,
      strength: edge.strength,
    })),
    severity: analysis.severity
      ? { level: analysis.severity.level, score: analysis.severity.score, rationale: translatedRationale }
      : null,
  };

  let content: string;
  let fileName: string;

  if (format === "json") {
    content = JSON.stringify(payload, null, 2);
    fileName = `cti-export-${analysis.id}-${outputLanguage}.json`;
  } else {
    const rows: string[] = ["file_id,file_name,entity_type,value,confidence,calibrated,verification_status"];
    for (const f of analysis.files) {
      for (const e of f.entities) {
        rows.push([f.id, csvSafe(f.originalName), e.type, csvSafe(e.value), e.confidence.toFixed(3), e.calibrated, e.verification.status].join(","));
      }
    }
    content = rows.join("\n");
    fileName = `cti-export-${analysis.id}-${outputLanguage}.csv`;
  }

  return { id: uuid(), analysisId: analysis.id, outputLanguage, format, createdAt: generatedAt, fileName, content };
}

function csvSafe(v: string) {
  if (v.includes(",") || v.includes('"') || v.includes("\n")) return `"${v.replace(/"/g, '""')}"`;
  return v;
}
