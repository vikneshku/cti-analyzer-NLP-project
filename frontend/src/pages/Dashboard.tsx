import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { FileStack, CheckCircle2, XCircle, ShieldCheck, Flame, ArrowUpRight, UploadCloud, Trash2, Calendar, Clock, Check, X } from "lucide-react";
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { StatCard, PageHeader, Badge, EmptyState } from "../components/UI";
import { deleteAnalysis, listAnalyses } from "../api/client";
import { Analysis } from "../types";
import { useAnalysisContext } from "../context/AnalysisContext";

const LANG_COLORS: Record<string, string> = {
  english: "#3ee6ff",
  hindi: "#ffb454",
  tamil: "#8b6bff",
  telugu: "#ff4fd8",
  bengali: "#3ee6a8",
  kannada: "#ff5c7a",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export default function Dashboard() {
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { currentAnalysisId, setCurrentAnalysisId } = useAnalysisContext();

  const refresh = useCallback(async () => {
    try {
      const list = await listAnalyses();
      setAnalyses(list);
      // If the remembered active analysis no longer exists (e.g. server restarted), clear it.
      if (currentAnalysisId && !list.some((a) => a.id === currentAnalysisId)) setCurrentAnalysisId(null);
    } catch {
      setAnalyses([]);
    } finally {
      setLoading(false);
    }
  }, [currentAnalysisId, setCurrentAnalysisId]);

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteAnalysis(id);
      if (currentAnalysisId === id) setCurrentAnalysisId(null);
      setAnalyses((prev) => prev.filter((a) => a.id !== id));
    } finally {
      setDeletingId(null);
      setConfirmingId(null);
    }
  };

  const stats = useMemo(() => {
    const allFiles = analyses.flatMap((a) => a.files);
    const successful = allFiles.filter((f) => ["READY_FOR_EXPORT", "EXPORTED"].includes(f.state)).length;
    const rejected = allFiles.filter((f) => f.state === "REJECTED" || f.state === "FAILED").length;
    const allEntities = allFiles.flatMap((f) => f.entities);
    const verified = allEntities.filter((e) => e.verification.status === "verified").length;
    const criticalBatches = analyses.filter((a) => a.severity?.level === "critical" || a.severity?.level === "high").length;

    const langCounts = new Map<string, number>();
    for (const f of allFiles) if (f.detectedLanguage) langCounts.set(f.detectedLanguage, (langCounts.get(f.detectedLanguage) || 0) + 1);
    const languageData = [...langCounts.entries()].map(([name, value]) => ({ name, value }));

    const entityCounts = new Map<string, number>();
    for (const e of allEntities) entityCounts.set(e.type, (entityCounts.get(e.type) || 0) + 1);
    const entityData = [...entityCounts.entries()].map(([name, value]) => ({ name, value }));

    return { totalFiles: allFiles.length, successful, rejected, verified, criticalBatches, languageData, entityData };
  }, [analyses]);

  return (
    <div>
      <div className="relative mb-10 overflow-hidden rounded-3xl border border-white/10 bg-space-950/30 backdrop-blur-[2px]">
        <div className="absolute inset-0 bg-gradient-to-r from-space-950/80 via-space-950/40 to-transparent" />
        <div className="relative flex min-h-[300px] flex-col justify-center gap-4 px-8 py-14 sm:px-12">
          <span className="kicker">Multilingual CTI Intelligence Platform</span>
          <h1 className="max-w-xl font-display text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
            Collect. Correlate. <span className="shimmer-text">Understand every threat.</span>
          </h1>
          <p className="max-w-lg text-sm text-slate-300 sm:text-base">
            Process up to ten reports in English, Hindi, Tamil, Telugu, Bengali, or Kannada independently, extract structured cyber threat
            intelligence, verify it, and surface evidence-backed severity — all before one consolidated export.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => navigate("/upload")} className="btn-primary">
              <UploadCloud className="h-4 w-4" /> Start New Analysis
            </motion.button>
            {analyses[0] && (
              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => {
                  setCurrentAnalysisId(analyses[0].id);
                  navigate("/processing");
                }}
                className="btn-secondary"
              >
                Resume Last Batch <ArrowUpRight className="h-4 w-4" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      <PageHeader kicker="Summary" title="Batch Intelligence Overview" description="Aggregated across every analysis processed in this session." />

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Total files processed" value={stats.totalFiles} icon={FileStack} tone="cyan" delay={0} />
        <StatCard label="Successfully extracted" value={stats.successful} icon={CheckCircle2} tone="emerald" delay={0.05} />
        <StatCard label="Rejected / failed" value={stats.rejected} icon={XCircle} tone="rose" delay={0.1} />
        <StatCard label="Verified entities" value={stats.verified} icon={ShieldCheck} tone="violet" delay={0.15} />
        <StatCard label="High / critical batches" value={stats.criticalBatches} icon={Flame} tone="amber" delay={0.2} />
      </div>

      {analyses.length === 0 && !loading ? (
        <EmptyState
          icon={FileStack}
          title="No analyses yet"
          description="Upload your first batch of reports to see live processing, extracted CTI, correlation, and severity here."
          action={
            <button onClick={() => navigate("/upload")} className="btn-primary mt-2">
              <UploadCloud className="h-4 w-4" /> New Analysis
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
          <div className="glass-panel col-span-1 p-6 lg:col-span-3">
            <h3 className="section-title mb-1">CTI Entity Counts</h3>
            <p className="mb-4 text-sm text-slate-400">Malware, threat actors, CVEs, ATT&CK IDs, and technical indicators across all batches.</p>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={stats.entityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
                <Bar dataKey="value" radius={[8, 8, 0, 0]} fill="#3ee6ff" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="glass-panel col-span-1 p-6 lg:col-span-2">
            <h3 className="section-title mb-1">Language Distribution</h3>
            <p className="mb-4 text-sm text-slate-400">Detected independently, per file.</p>
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={stats.languageData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {stats.languageData.map((entry) => (
                    <Cell key={entry.name} fill={LANG_COLORS[entry.name] || "#3ee6ff"} stroke="none" />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "#0b1226", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
            <div className="mt-2 flex flex-wrap gap-2">
              {stats.languageData.map((l) => (
                <Badge key={l.name} tone="neutral">
                  <span className="h-2 w-2 rounded-full" style={{ background: LANG_COLORS[l.name] }} />
                  {l.name} · {l.value}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {analyses.length > 0 && (
        <div className="mt-8">
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h3 className="section-title">Recent Analyses</h3>
              <p className="mt-1 text-sm text-slate-400">Every batch run in this session. Open one to resume it, or delete it individually.</p>
            </div>
            <Badge tone="info">{analyses.length} total</Badge>
          </div>
          <div className="glass-panel divide-y divide-white/5">
            <AnimatePresence initial={false}>
              {analyses.map((a) => {
                const confirming = confirmingId === a.id;
                const deleting = deletingId === a.id;
                return (
                  <motion.div
                    key={a.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex flex-col gap-3 px-5 py-4 transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between"
                  >
                    <button
                      onClick={() => {
                        setCurrentAnalysisId(a.id);
                        navigate("/processing");
                      }}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate font-medium text-white">{a.name}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1"><Calendar className="h-3 w-3" /> {formatDate(a.createdAt)}</span>
                        <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {formatTime(a.createdAt)}</span>
                        <span>{a.files.length} file(s)</span>
                        <span className="font-mono text-slate-600">#{a.id.slice(0, 8)}</span>
                      </div>
                    </button>

                    <div className="flex flex-shrink-0 items-center gap-2">
                      {a.severity && (
                        <Badge tone={a.severity.level === "critical" || a.severity.level === "high" ? "danger" : a.severity.level === "medium" ? "warning" : "success"}>
                          {a.severity.level}
                        </Badge>
                      )}
                      <Badge tone={a.status === "ready" || a.status === "exported" ? "success" : a.status === "failed" ? "danger" : "info"}>{a.status}</Badge>

                      {confirming ? (
                        <div className="flex items-center gap-1.5 rounded-xl border border-accent-rose/30 bg-accent-rose/10 px-2 py-1">
                          <span className="text-xs text-accent-rose">Delete?</span>
                          <button onClick={() => handleDelete(a.id)} disabled={deleting} className="rounded-md p-1 text-accent-rose transition-colors hover:bg-accent-rose/20" aria-label="Confirm delete">
                            <Check className="h-4 w-4" />
                          </button>
                          <button onClick={() => setConfirmingId(null)} className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10" aria-label="Cancel delete">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setConfirmingId(a.id)}
                          className="rounded-xl border border-white/10 p-2 text-slate-400 transition-all hover:border-accent-rose/40 hover:bg-accent-rose/10 hover:text-accent-rose"
                          aria-label={`Delete analysis ${a.name}`}
                          title="Delete this analysis"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
