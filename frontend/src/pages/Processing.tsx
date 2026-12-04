import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ReactFlow, { Background, BackgroundVariant, Edge, Node } from "reactflow";
import "reactflow/dist/style.css";
import { motion } from "framer-motion";
import { CheckCircle2, XCircle, Loader2, ArrowRight, Globe } from "lucide-react";
import { PageHeader, Badge, ProgressBar, EmptyState } from "../components/UI";
import { usePolledAnalysis } from "../hooks/usePolledAnalysis";
import { useAnalysisContext } from "../context/AnalysisContext";
import { PROCESSING_STATE_ORDER, ProcessingState } from "../types";

const STAGE_LABELS: Record<ProcessingState, string> = {
  UPLOADED: "Uploaded",
  VALIDATING: "Validating",
  LANGUAGE_DETECTED: "Language detected",
  PROTECTED: "Indicators protected",
  NORMALIZING: "Normalizing / translating",
  EXTRACTING: "Extracting CTI",
  VALIDATING_CTI: "Validating CTI schema",
  CONFIDENCE_CALCULATED: "Confidence calculated",
  VERIFYING: "Verifying",
  CORRELATING: "Correlating",
  SEVERITY_ASSESSMENT: "Severity assessment",
  READY_FOR_EXPORT: "Ready for export",
  EXPORTED: "Exported",
  REJECTED: "Rejected",
  FAILED: "Failed",
};

const FLOW_STAGES: ProcessingState[] = [...PROCESSING_STATE_ORDER];

function buildFlow(activeCounts: Map<ProcessingState, number>, totalFiles: number): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = FLOW_STAGES.map((stage, i) => {
    const count = activeCounts.get(stage) || 0;
    const isActive = count > 0;
    return {
      id: stage,
      position: { x: (i % 4) * 260, y: Math.floor(i / 4) * 110 },
      data: { label: `${STAGE_LABELS[stage]}${isActive ? `  ·  ${count}/${totalFiles}` : ""}` },
      style: {
        background: isActive ? "rgba(62,230,255,0.12)" : "rgba(255,255,255,0.03)",
        border: `1px solid ${isActive ? "rgba(62,230,255,0.5)" : "rgba(255,255,255,0.1)"}`,
        borderRadius: 12,
        color: isActive ? "#e0fbff" : "#94a3b8",
        fontSize: 12,
        fontWeight: 600,
        padding: "10px 14px",
        width: 230,
      },
    };
  });

  const edges: Edge[] = FLOW_STAGES.slice(0, -1).map((stage, i) => ({
    id: `${stage}-${FLOW_STAGES[i + 1]}`,
    source: stage,
    target: FLOW_STAGES[i + 1],
    animated: (activeCounts.get(stage) || 0) > 0,
    style: { stroke: "rgba(62,230,255,0.35)" },
  }));

  return { nodes, edges };
}

export default function Processing() {
  const { currentAnalysisId } = useAnalysisContext();
  const params = useParams();
  const analysisId = params.analysisId || currentAnalysisId;
  const { analysis, loading } = usePolledAnalysis(analysisId ?? null);
  const navigate = useNavigate();

  const activeCounts = useMemo(() => {
    const map = new Map<ProcessingState, number>();
    if (!analysis) return map;
    for (const f of analysis.files) map.set(f.state, (map.get(f.state) || 0) + 1);
    return map;
  }, [analysis]);

  const { nodes, edges } = useMemo(() => buildFlow(activeCounts, analysis?.files.length || 0), [activeCounts, analysis]);
  const allDone = analysis?.files.every((f) => ["READY_FOR_EXPORT", "EXPORTED", "REJECTED", "FAILED"].includes(f.state));

  if (!analysisId) return <EmptyState icon={Loader2} title="No active analysis" description="Start a new analysis to see live processing here." />;

  return (
    <div>
      <PageHeader
        kicker="Step 2 of 3"
        title="Processing Monitor"
        description="Every file moves through the frozen pipeline independently — language detection, indicator protection, translation/normalization, extraction, confidence, and verification — before batch correlation begins."
        actions={
          allDone && analysis?.status !== "failed" && (
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => navigate("/correlation")} className="btn-primary">
              View Correlation <ArrowRight className="h-4 w-4" />
            </motion.button>
          )
        }
      />

      {loading && !analysis ? (
        <div className="glass-panel flex items-center justify-center gap-2 px-6 py-16 text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading analysis…
        </div>
      ) : !analysis ? (
        <EmptyState icon={XCircle} title="Analysis not found" description="It may have been deleted, or the server was restarted (data is held in memory). Start a new analysis from the dashboard." />
      ) : (
        <>
          <div className="glass-panel mb-6 h-[420px] p-2">
            <ReactFlow nodes={nodes} edges={edges} fitView proOptions={{ hideAttribution: true }} nodesDraggable={false} nodesConnectable={false} zoomOnScroll={false}>
              <Background variant={BackgroundVariant.Dots} gap={18} size={1} color="rgba(255,255,255,0.06)" />
            </ReactFlow>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {analysis.files.map((f, i) => {
              const stageIndex = PROCESSING_STATE_ORDER.indexOf(f.state);
              const isTerminalBad = f.state === "REJECTED" || f.state === "FAILED";
              const isTerminalGood = f.state === "READY_FOR_EXPORT" || f.state === "EXPORTED";
              const progress = isTerminalBad || f.state === "EXPORTED" ? 100 : Math.round(((stageIndex + 1) / PROCESSING_STATE_ORDER.length) * 100);

              return (
                <motion.div key={f.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="glass-panel p-5">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-white">{f.originalName}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        {f.detectedLanguage && (<span className="inline-flex items-center gap-1 capitalize"><Globe className="h-3 w-3" /> {f.detectedLanguage}</span>)}
                        {typeof f.protectedIndicatorCount === "number" && <span>· {f.protectedIndicatorCount} indicators protected</span>}
                      </div>
                    </div>
                    {isTerminalGood && <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-accent-emerald" />}
                    {isTerminalBad && <XCircle className="h-5 w-5 flex-shrink-0 text-accent-rose" />}
                    {!isTerminalGood && !isTerminalBad && <Loader2 className="h-5 w-5 flex-shrink-0 animate-spin text-cyan-400" />}
                  </div>

                  <ProgressBar value={progress} tone={isTerminalBad ? "rose" : isTerminalGood ? "emerald" : "cyan"} />

                  <div className="mt-3 flex items-center justify-between">
                    <Badge tone={isTerminalBad ? "danger" : isTerminalGood ? "success" : "info"}>{STAGE_LABELS[f.state]}</Badge>
                    {isTerminalGood && (
                      <button onClick={() => navigate(`/report/${analysis.id}/${f.id}`)} className="text-xs font-semibold text-cyan-400 hover:text-cyan-300">
                        View report →
                      </button>
                    )}
                  </div>

                  {f.rejectionReason && <p className="mt-2 text-xs text-accent-rose">{f.rejectionReason}</p>}
                  {f.errors.length > 0 && <p className="mt-2 text-xs text-accent-rose">{f.errors.join(" ")}</p>}
                </motion.div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
