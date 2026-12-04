import { v4 as uuid } from "uuid";
import { Analysis, FileRecord, ProcessingState } from "../types";
import { AnalysisStore } from "../store";
import { extractText } from "./textExtract";
import { detectLanguage } from "./languageDetect";
import { protectIndicators, restoreIndicators, findStrayTokens } from "../utils/protectIndicators";
import { normalizeToEnglish } from "./translate";
import { extractEntities } from "./extraction";
import { applyConfidenceCalibration } from "./confidence";
import { verifyEntities } from "./verification";
import { correlate } from "./correlation";
import { assessSeverity } from "./severity";

// Master end-to-end flow: UPLOAD -> VALIDATE -> (PER FILE INDEPENDENTLY: doc processing ->
// language detection -> indicator protection -> translate/normalize -> hybrid extraction ->
// schema validation -> confidence+calibration -> verification) -> (AFTER ALL FILES:
// correlation -> severity+explainability) -> dashboard.
//
// normalizeToEnglish is now a REAL async translation call (see services/translate.ts), so
// this stage can take noticeably longer than before for non-English files - that's expected,
// not a bug, since it's now actually calling an external translation API per chunk.

const STAGE_DELAY_MS = 400;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function setState(analysisId: string, fileId: string, state: ProcessingState, extra?: Partial<FileRecord>) {
  AnalysisStore.update(analysisId, (a) => {
    const f = a.files.find((x) => x.id === fileId);
    if (!f) return;
    f.state = state;
    f.stageHistory.push({ state, at: new Date().toISOString() });
    f.updatedAt = new Date().toISOString();
    if (extra) Object.assign(f, extra);
  });
}

function fail(analysisId: string, fileId: string, message: string) {
  AnalysisStore.update(analysisId, (a) => {
    const f = a.files.find((x) => x.id === fileId);
    if (!f) return;
    f.state = "FAILED";
    f.errors.push(message);
    f.stageHistory.push({ state: "FAILED", at: new Date().toISOString() });
  });
}

async function processOneFile(analysisId: string, fileId: string, buffer: Buffer, mimeType: string, originalName: string) {
  try {
    await wait(STAGE_DELAY_MS);
    setState(analysisId, fileId, "VALIDATING");

    const rawText = await extractText(buffer, mimeType, originalName);
    if (!rawText || rawText.trim().length === 0) {
      fail(analysisId, fileId, "No extractable text content found in file.");
      return;
    }

    await wait(STAGE_DELAY_MS);
    const detection = detectLanguage(rawText);
    if (detection.supported === false) {
      AnalysisStore.update(analysisId, (a) => {
        const f = a.files.find((x) => x.id === fileId);
        if (!f) return;
        f.rejected = true;
        f.rejectionReason = detection.reason;
      });
      setState(analysisId, fileId, "REJECTED");
      return;
    }
    setState(analysisId, fileId, "LANGUAGE_DETECTED", {
      detectedLanguage: detection.language,
      languageConfidence: detection.confidence,
      rawTextExcerpt: rawText.slice(0, 600),
    });

    await wait(STAGE_DELAY_MS);
    const { protectedText, tokenMap, protectedCount } = protectIndicators(rawText);
    setState(analysisId, fileId, "PROTECTED", {
      protectedTextExcerpt: protectedText.slice(0, 600),
      protectedIndicatorCount: protectedCount,
    });

    setState(analysisId, fileId, "NORMALIZING");
    const normalizedProtected = await normalizeToEnglish(protectedText, detection.language);
    const normalizedText = restoreIndicators(normalizedProtected, tokenMap);
    const stray = findStrayTokens(normalizedText);
    if (stray.length > 0) {
      console.warn(`[pipeline] ${stray.length} indicator token(s) may have been altered by translation in file "${originalName}"`);
    }
    AnalysisStore.update(analysisId, (a) => {
      const f = a.files.find((x) => x.id === fileId);
      if (f) f.normalizedTextExcerpt = normalizedText.slice(0, 600);
    });

    await wait(STAGE_DELAY_MS);
    setState(analysisId, fileId, "EXTRACTING");
    const rawEntities = extractEntities(normalizedText, { fileId, fileName: originalName });

    await wait(STAGE_DELAY_MS);
    const validEntities = rawEntities.filter((e) => e.value && e.value.trim().length > 0);
    setState(analysisId, fileId, "VALIDATING_CTI", { entities: validEntities });

    await wait(STAGE_DELAY_MS);
    const calibrated = applyConfidenceCalibration(validEntities);
    setState(analysisId, fileId, "CONFIDENCE_CALCULATED", { entities: calibrated });

    await wait(STAGE_DELAY_MS);
    const verified = verifyEntities(calibrated);
    setState(analysisId, fileId, "VERIFYING", { entities: verified });
  } catch (err) {
    fail(analysisId, fileId, (err as Error).message);
  }
}

async function runBatchStages(analysisId: string) {
  const analysis = AnalysisStore.get(analysisId);
  if (!analysis) return;

  const usable = analysis.files.filter((f) => f.state === "VERIFYING");
  if (usable.length === 0) {
    AnalysisStore.update(analysisId, (a) => { a.status = "failed"; });
    return;
  }

  AnalysisStore.update(analysisId, (a) => {
    a.status = "correlating";
    for (const f of a.files) if (f.state === "VERIFYING") f.state = "CORRELATING";
  });
  await wait(STAGE_DELAY_MS);

  const edges = correlate(usable);
  AnalysisStore.update(analysisId, (a) => { a.correlation = { edges, computedAt: new Date().toISOString() }; });

  await wait(STAGE_DELAY_MS);
  AnalysisStore.update(analysisId, (a) => {
    for (const f of a.files) if (f.state === "CORRELATING") f.state = "SEVERITY_ASSESSMENT";
  });
  const severity = assessSeverity(usable, edges, analysis.settings.severityThresholds);

  await wait(STAGE_DELAY_MS);
  AnalysisStore.update(analysisId, (a) => {
    a.severity = severity;
    a.status = "ready";
    for (const f of a.files) if (f.state === "SEVERITY_ASSESSMENT") f.state = "READY_FOR_EXPORT";
  });
}

export async function runAnalysisPipeline(
  analysis: Analysis,
  uploaded: { buffer: Buffer; mimetype: string; originalname: string; size: number }[]
) {
  for (const file of uploaded) {
    const fileId = uuid();
    const record: FileRecord = {
      id: fileId,
      analysisId: analysis.id,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      state: "UPLOADED",
      stageHistory: [{ state: "UPLOADED", at: new Date().toISOString() }],
      rejected: false,
      entities: [],
      errors: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    analysis.files.push(record);
  }
  AnalysisStore.create(analysis);

  const perFilePromises = analysis.files.map((record, idx) =>
    processOneFile(analysis.id, record.id, uploaded[idx].buffer, uploaded[idx].mimetype, uploaded[idx].originalname)
  );

  Promise.all(perFilePromises).then(() => runBatchStages(analysis.id));

  return analysis;
}
