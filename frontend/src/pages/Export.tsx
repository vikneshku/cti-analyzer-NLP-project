import { useState } from "react";
import { motion } from "framer-motion";
import { FileOutput, Download, Loader2, CheckCircle2, Languages } from "lucide-react";
import { PageHeader, EmptyState, Badge } from "../components/UI";
import { usePolledAnalysis } from "../hooks/usePolledAnalysis";
import { useAnalysisContext } from "../context/AnalysisContext";
import { createExport } from "../api/client";
import { SUPPORTED_LANGUAGES, SupportedLanguage, ExportRecord } from "../types";

const LANGUAGE_LABELS: Record<SupportedLanguage, string> = {
  english: "English",
  hindi: "हिन्दी (Hindi)",
  tamil: "தமிழ் (Tamil)",
  telugu: "తెలుగు (Telugu)",
  bengali: "বাংলা (Bengali)",
  kannada: "ಕನ್ನಡ (Kannada)",
};

export default function ExportPage() {
  const { currentAnalysisId } = useAnalysisContext();
  const { analysis, loading } = usePolledAnalysis(currentAnalysisId);
  const [outputLanguage, setOutputLanguage] = useState<SupportedLanguage>("english");
  const [format, setFormat] = useState<"json" | "csv">("json");
  const [generating, setGenerating] = useState(false);
  const [record, setRecord] = useState<ExportRecord | null>(null);
  const [recordFormat, setRecordFormat] = useState<"json" | "csv">("json");
  const [error, setError] = useState<string | null>(null);

  if (!currentAnalysisId) return <EmptyState icon={FileOutput} title="No active analysis" description="Run an analysis through to completion before exporting." />;
  if (loading && !analysis) return <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading analysis…</div>;
  if (!analysis) return <EmptyState icon={FileOutput} title="Analysis not found" description="It may have been deleted, or the server was restarted. Start a new analysis." />;

  const notReady = !["ready", "exported"].includes(analysis.status);

  const handleGenerate = async () => {
    if (!currentAnalysisId) return;
    setGenerating(true);
    setError(null);
    try {
      const result = await createExport(currentAnalysisId, outputLanguage, format);
      setRecord(result);
      setRecordFormat(format);
    } catch (e: any) {
      setError(e?.response?.data?.error || "Export failed.");
    } finally {
      setGenerating(false);
    }
  };

  const downloadRecord = (rec: ExportRecord) => {
    const blob = new Blob([rec.content], { type: rec.format === "json" ? "application/json" : "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = rec.fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Step 3 of 3"
        title="Consolidated Export"
        description="One export file, generated after combined analysis. The narrative/rationale text is translated into your chosen output language; technical indicators are preserved exactly, never translated."
      />

      {notReady && (
        <div className="mb-6 rounded-xl border border-accent-amber/30 bg-accent-amber/10 px-4 py-3 text-sm text-accent-amber">
          This analysis is still {analysis.status}. Export becomes available once severity assessment is complete.
        </div>
      )}

      <div className="glass-panel p-6">
        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-slate-300">Output language</label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang}
                onClick={() => setOutputLanguage(lang)}
                className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition-all ${outputLanguage === lang ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-200" : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20"}`}
              >
                {LANGUAGE_LABELS[lang]}
              </button>
            ))}
          </div>
          {outputLanguage !== "english" && (
            <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
              <Languages className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" />
              Translation uses a free online service and can take a few seconds. If the service is busy or rate-limited, untranslated text is kept rather than failing the export.
            </p>
          )}
        </div>

        <div className="mb-6">
          <label className="mb-2 block text-sm font-medium text-slate-300">Format</label>
          <div className="flex gap-2">
            {(["json", "csv"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFormat(f)}
                className={`rounded-xl border px-4 py-2.5 text-sm font-semibold uppercase tracking-wide transition-all ${format === f ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-200" : "border-white/10 bg-white/5 text-slate-400 hover:border-white/20"}`}
              >
                {f}
              </button>
            ))}
          </div>
          {format === "csv" && <p className="mt-2 text-xs text-slate-500">CSV contains only the entity table (indicator values are never translated), so it looks identical in every output language. Use JSON to get the translated severity rationale.</p>}
        </div>

        {error && <p className="mb-4 text-sm text-accent-rose">{error}</p>}

        <motion.button whileHover={{ scale: notReady ? 1 : 1.02 }} whileTap={{ scale: notReady ? 1 : 0.97 }} disabled={notReady || generating} onClick={handleGenerate} className="btn-primary w-full">
          {generating ? (<><Loader2 className="h-4 w-4 animate-spin" /> {outputLanguage === "english" ? "Generating export…" : "Translating & generating export…"}</>) : (<><FileOutput className="h-4 w-4" /> Generate Export</>)}
        </motion.button>

        {record && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-accent-emerald/30 bg-accent-emerald/10 px-4 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-accent-emerald" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-white">{record.fileName}</p>
                <p className="text-xs text-slate-400">
                  {LANGUAGE_LABELS[record.outputLanguage]} · {recordFormat.toUpperCase()} · {new Date(record.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
            <button onClick={() => downloadRecord(record)} className="btn-secondary !px-3 !py-2 flex-shrink-0">
              <Download className="h-4 w-4" /> Download
            </button>
          </motion.div>
        )}
      </div>

      {analysis.exports.length > 0 && (
        <div className="mt-6">
          <h3 className="section-title mb-3">Previous exports</h3>
          <div className="glass-panel divide-y divide-white/5">
            {analysis.exports.map((e) => (
              <div key={e.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <span className="min-w-0 truncate text-sm text-slate-300">{e.fileName}</span>
                <div className="flex flex-shrink-0 items-center gap-2">
                  <Badge tone="neutral">{LANGUAGE_LABELS[e.outputLanguage]}</Badge>
                  <Badge tone="neutral">{e.format.toUpperCase()}</Badge>
                  <button onClick={() => downloadRecord(e)} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-cyan-300" aria-label="Download this export" title="Download this export">
                    <Download className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
