import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ShieldAlert, Loader2, ArrowRight, FileSearch, Gauge, ShieldCheck, Share2, Flame } from "lucide-react";
import { PageHeader, Badge, EmptyState } from "../components/UI";
import { usePolledAnalysis } from "../hooks/usePolledAnalysis";
import { useAnalysisContext } from "../context/AnalysisContext";

const LEVEL_META: Record<string, { tone: "danger" | "warning" | "success" | "info"; color: string }> = {
  critical: { tone: "danger", color: "#ff5c7a" },
  high: { tone: "warning", color: "#ffb454" },
  medium: { tone: "warning", color: "#ffb454" },
  low: { tone: "success", color: "#3ee6a8" },
  informational: { tone: "info", color: "#3ee6ff" },
};

const STEP_ICON: Record<string, any> = { evidence: FileSearch, confidence: Gauge, verification: ShieldCheck, correlation: Share2, severity: Flame };

export default function Severity() {
  const { currentAnalysisId } = useAnalysisContext();
  const { analysis, loading } = usePolledAnalysis(currentAnalysisId);
  const navigate = useNavigate();

  if (!currentAnalysisId) return <EmptyState icon={ShieldAlert} title="No active analysis" description="Run an analysis to see its severity assessment here." />;
  if (loading && !analysis) {
    return <div className="flex items-center gap-2 py-16 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading severity assessment…</div>;
  }
  if (!analysis) return <EmptyState icon={ShieldAlert} title="Analysis not found" description="It may have been deleted, or the server was restarted. Start a new analysis." />;
  if (!analysis.severity) return <EmptyState icon={Loader2} title="Severity not yet assessed" description="Severity is computed after correlation completes for every file in the batch." />;

  const { severity } = analysis;
  const meta = LEVEL_META[severity.level] || LEVEL_META.informational;
  const circumference = 2 * Math.PI * 70;
  const offset = circumference - (severity.score / 100) * circumference;

  return (
    <div>
      <PageHeader
        kicker="Explainability"
        title="Severity Assessment"
        description="Assessed after correlation, using project-defined thresholds. Every score carries its own evidence chain — never a bare number."
        actions={
          <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => navigate("/export")} className="btn-primary">
            Proceed to Export <ArrowRight className="h-4 w-4" />
          </motion.button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-panel flex flex-col items-center justify-center p-8 lg:col-span-1">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 176 176">
              <circle cx="88" cy="88" r="70" stroke="rgba(255,255,255,0.08)" strokeWidth="12" fill="none" />
              <motion.circle cx="88" cy="88" r="70" stroke={meta.color} strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={circumference} initial={{ strokeDashoffset: circumference }} animate={{ strokeDashoffset: offset }} transition={{ duration: 1, ease: "easeOut" }} />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className="font-display text-4xl font-extrabold text-white">{severity.score}</span>
              <span className="text-xs text-slate-500">/ 100</span>
            </div>
          </div>
          <Badge tone={meta.tone}>{severity.level.toUpperCase()}</Badge>
        </div>

        <div className="glass-panel p-6 lg:col-span-2">
          <h3 className="section-title mb-1">Rationale</h3>
          <p className="mb-4 text-sm text-slate-400">The plain-English reasons behind the score, so you can sanity-check it instead of trusting a bare number.</p>
          <ul className="space-y-3">
            {severity.rationale.map((r, i) => (
              <motion.li key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }} className="flex items-start gap-3 text-sm text-slate-300">
                <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-cyan-400" />
                {r}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>

      <div className="glass-panel mt-6 p-6">
        <h3 className="section-title mb-6">Evidence Chain</h3>
        <div className="relative flex flex-col gap-6 sm:flex-row sm:gap-4">
          {severity.evidenceChain.map((step, i) => {
            const Icon = STEP_ICON[step.step] || FileSearch;
            return (
              <motion.div key={step.step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="relative flex-1 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                {i < severity.evidenceChain.length - 1 && <ArrowRight className="absolute -right-3 top-1/2 hidden h-4 w-4 -translate-y-1/2 text-slate-600 sm:block" />}
                <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><Icon className="h-4 w-4" /></div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-cyan-400/80">{step.step}</p>
                <p className="text-xs leading-relaxed text-slate-400">{step.summary}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
