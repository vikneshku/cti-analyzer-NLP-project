import { Router } from "express";
import { v4 as uuid } from "uuid";
import { upload } from "../middleware/upload";
import { AnalysisStore } from "../store";
import { runAnalysisPipeline } from "../services/pipeline";
import { buildExport } from "../services/exportService";
import { DEFAULT_SEVERITY_THRESHOLDS, assessSeverity } from "../services/severity";
import { Analysis, SupportedLanguage } from "../types";

export const router = Router();

router.post("/analyses", upload.array("files", 10), async (req, res) => {
  const files = (req.files as Express.Multer.File[]) || [];
  if (files.length === 0) return res.status(400).json({ error: "At least one file is required." });
  if (files.length > 10) return res.status(400).json({ error: "A maximum of 10 files is allowed per analysis." });

  const analysis: Analysis = {
    id: uuid(),
    name: (req.body?.name as string) || `Batch analysis - ${new Date().toLocaleString()}`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: "processing",
    files: [],
    correlation: { edges: [] },
    settings: {
      outputLanguage: "english",
      exportFormat: "json",
      severityThresholds: { ...DEFAULT_SEVERITY_THRESHOLDS },
      modelProvider: "simulated-local",
    },
    exports: [],
  };

  await runAnalysisPipeline(analysis, files.map((f) => ({ buffer: f.buffer, mimetype: f.mimetype, originalname: f.originalname, size: f.size })));

  res.status(201).json(analysis);
});

router.get("/analyses", (_req, res) => {
  res.json(AnalysisStore.list());
});

router.get("/analyses/:id", (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  res.json(a);
});

router.delete("/analyses/:id", (req, res) => {
  const existed = AnalysisStore.get(req.params.id);
  if (!existed) return res.status(404).json({ error: "Analysis not found." });
  AnalysisStore.delete(req.params.id);
  res.status(200).json({ deleted: true, id: req.params.id });
});

router.get("/analyses/:id/files", (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  res.json(a.files);
});

router.get("/analyses/:id/files/:fileId/cti", (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  const f = a.files.find((x) => x.id === req.params.fileId);
  if (!f) return res.status(404).json({ error: "File not found." });
  res.json(f);
});

router.get("/analyses/:id/correlation", (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  res.json(a.correlation);
});

router.get("/analyses/:id/severity", (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  if (!a.severity) return res.status(202).json({ status: a.status, message: "Severity not yet assessed." });
  res.json(a.severity);
});

router.patch("/analyses/:id/settings", (req, res) => {
  const a = AnalysisStore.update(req.params.id, (analysis) => {
    Object.assign(analysis.settings, req.body || {});
    // If severity was already assessed, re-score immediately with the new project-defined
    // thresholds so saving Settings has a visible, real effect on this analysis.
    if (analysis.severity) {
      const usable = analysis.files.filter((f) => f.state === "READY_FOR_EXPORT" || f.state === "EXPORTED");
      analysis.severity = assessSeverity(usable, analysis.correlation.edges, analysis.settings.severityThresholds);
    }
  });
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  res.json(a.settings);
});

router.post("/analyses/:id/export", async (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  if (a.status !== "ready" && a.status !== "exported") {
    return res.status(409).json({ error: "Analysis is not ready for export yet." });
  }
  const outputLanguage = (req.body?.outputLanguage as SupportedLanguage) || a.settings.outputLanguage;
  const format = (req.body?.format as "json" | "csv") || a.settings.exportFormat;

  try {
    const record = await buildExport(a, outputLanguage, format);
    AnalysisStore.update(a.id, (analysis) => {
      analysis.exports.push(record);
      analysis.status = "exported";
    });
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: `Export failed: ${(err as Error).message}` });
  }
});

router.get("/analyses/:id/export/:exportId", (req, res) => {
  const a = AnalysisStore.get(req.params.id);
  if (!a) return res.status(404).json({ error: "Analysis not found." });
  const record = a.exports.find((e) => e.id === req.params.exportId);
  if (!record) return res.status(404).json({ error: "Export not found." });
  res.json(record);
});
