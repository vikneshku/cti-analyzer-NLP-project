import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Settings as SettingsIcon, Save, CheckCircle2, Cpu } from "lucide-react";
import { PageHeader, EmptyState } from "../components/UI";
import { usePolledAnalysis } from "../hooks/usePolledAnalysis";
import { useAnalysisContext } from "../context/AnalysisContext";
import { updateSettings } from "../api/client";
import { AnalysisSettings } from "../types";

export default function SettingsPage() {
  const { currentAnalysisId } = useAnalysisContext();
  const { analysis } = usePolledAnalysis(currentAnalysisId);
  const [thresholds, setThresholds] = useState<AnalysisSettings["severityThresholds"] | null>(null);
  const [provider, setProvider] = useState<AnalysisSettings["modelProvider"]>("simulated-local");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (analysis) {
      setThresholds(analysis.settings.severityThresholds);
      setProvider(analysis.settings.modelProvider);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis?.id]);

  if (!currentAnalysisId || !thresholds) {
    return (
      <EmptyState
        icon={SettingsIcon}
        title="No active analysis selected"
        description="Project-defined severity thresholds and model provider are configured per analysis. Start or select an analysis first."
      />
    );
  }

  const handleSave = async () => {
    if (!currentAnalysisId || !thresholds) return;
    setSaving(true);
    setSaved(false);
    try {
      await updateSettings(currentAnalysisId, { severityThresholds: thresholds, modelProvider: provider });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const thresholdField = (key: keyof AnalysisSettings["severityThresholds"], label: string, color: string) => (
    <div className="mb-5">
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-sm font-medium capitalize text-slate-300">{label}</label>
        <span className="font-mono text-sm text-slate-400">{thresholds[key]}</span>
      </div>
      <input type="range" min={0} max={100} value={thresholds[key]} onChange={(e) => setThresholds({ ...thresholds, [key]: Number(e.target.value) })} className="w-full" style={{ accentColor: color }} />
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader kicker="Configuration" title="Settings" description="Severity thresholds are project-defined for this analysis — never a universal hardcoded value." />

      <div className="glass-panel mb-6 p-6">
        <h3 className="section-title mb-4 flex items-center gap-2"><Cpu className="h-5 w-5 text-cyan-400" /> Model Provider</h3>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(["simulated-local", "external-llm-api"] as const).map((p) => (
            <button key={p} onClick={() => setProvider(p)} className={`rounded-xl border px-4 py-3 text-left text-sm transition-all ${provider === p ? "border-cyan-400/50 bg-cyan-400/10" : "border-white/10 bg-white/5 hover:border-white/20"}`}>
              <p className="font-semibold text-white">{p === "simulated-local" ? "Local rules (active)" : "External LLM API"}</p>
              <p className="mt-1 text-xs text-slate-400">
                {p === "simulated-local" ? "Regex + dictionary + rule-based pipeline. No API key required." : "Not connected in this build — a plug-in point in backend/src/services/extraction.ts for a future real NER/LLM call."}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div className="glass-panel p-6">
        <h3 className="section-title mb-1">Severity Thresholds</h3>
        <p className="mb-5 text-sm text-slate-400">Minimum composite score (0–100) required to reach each level. Saving re-scores this analysis immediately — check the Severity page afterward.</p>
        {thresholdField("critical", "Critical", "#ff5c7a")}
        {thresholdField("high", "High", "#ffb454")}
        {thresholdField("medium", "Medium", "#ffb454")}
        {thresholdField("low", "Low", "#3ee6a8")}
      </div>

      <div className="mt-6 flex items-center justify-end gap-3">
        {saved && (<motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="inline-flex items-center gap-1.5 text-sm text-accent-emerald"><CheckCircle2 className="h-4 w-4" /> Saved</motion.span>)}
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={handleSave} disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save Settings"}
        </motion.button>
      </div>
    </div>
  );
}
