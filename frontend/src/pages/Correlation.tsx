import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import CytoscapeComponent from "react-cytoscapejs";
import { motion } from "framer-motion";
import { Share2, Box, Loader2, ArrowRight, Maximize2, RefreshCw, ZoomIn, ZoomOut, AlertTriangle, MousePointerClick } from "lucide-react";
import { PageHeader, EmptyState, Badge } from "../components/UI";
import { usePolledAnalysis } from "../hooks/usePolledAnalysis";
import { useAnalysisContext } from "../context/AnalysisContext";
import { buildGraph, GraphNode, TYPE_COLORS, FILE_COLOR } from "../lib/graphData";

const GRAPH_HEIGHT = 580;

const CY_STYLESHEET = [
  {
    selector: "node",
    style: {
      label: "data(label)",
      "background-color": "data(color)",
      width: "data(size)",
      height: "data(size)",
      color: "#cbd5e1",
      "font-size": 10,
      "text-valign": "bottom",
      "text-margin-y": 5,
      "text-wrap": "ellipsis",
      "text-max-width": 90,
      "border-width": 2,
      "border-color": "rgba(255,255,255,0.35)",
      "min-zoomed-font-size": 7,
      "transition-property": "opacity",
      "transition-duration": "0.15s",
    },
  },
  {
    selector: 'node[kind = "file"]',
    style: {
      shape: "round-rectangle",
      "font-size": 11,
      "font-weight": 600,
      color: "#ffffff",
      "text-max-width": 130,
      "border-color": "#3ee6ff",
      "border-width": 3,
    },
  },
  { selector: "edge", style: { width: 1.5, "line-color": "rgba(62,230,255,0.35)", "curve-style": "bezier", opacity: 0.9 } },
  { selector: "node:selected", style: { "border-color": "#ffffff", "border-width": 4 } },
  { selector: ".faded", style: { opacity: 0.1 } },
];

export default function Correlation() {
  const { currentAnalysisId } = useAnalysisContext();
  const { analysis, loading } = usePolledAnalysis(currentAnalysisId);
  const navigate = useNavigate();

  const [view, setView] = useState<"2d" | "3d">("2d");
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<GraphNode | null>(null);

  const graph = useMemo(() => buildGraph(analysis, showAll), [analysis, showAll]);
  const nodeById = useMemo(() => new Map(graph.nodes.map((n) => [n.id, n])), [graph]);
  // Event handlers are wired once onto the Cytoscape instance, so they read the latest node
  // lookup through a ref instead of capturing a stale copy in a closure.
  const nodeByIdRef = useRef(nodeById);
  nodeByIdRef.current = nodeById;

  // ---------- 2D (Cytoscape) ----------
  const cyRef = useRef<any>(null);
  const cyElements = useMemo(
    () => [
      ...graph.nodes.map((n) => ({ data: { id: n.id, label: n.label, color: n.color, size: n.size, kind: n.kind } })),
      ...graph.links.map((l) => ({ data: { id: l.id, source: l.source, target: l.target } })),
    ],
    [graph]
  );

  const runLayout = useCallback(() => {
    const cy = cyRef.current;
    if (!cy || cy.destroyed?.()) return;
    cy.resize(); // container size must be re-measured before layout, or nodes collapse into a grid
    cy.layout({
      name: "cose",
      animate: false,
      fit: true,
      padding: 50,
      randomize: true,
      nodeRepulsion: () => 16000,
      idealEdgeLength: () => 120,
      edgeElasticity: () => 100,
      nodeOverlap: 40,
      gravity: 0.3,
      numIter: 1500,
      componentSpacing: 100,
    } as any).run();
  }, []);

  const handleCy = useCallback(
    (cy: any) => {
      if (cyRef.current === cy) return;
      cyRef.current = cy;
      cy.on("tap", "node", (evt: any) => {
        const n = nodeByIdRef.current.get(evt.target.id());
        if (n) setSelected(n);
      });
      cy.on("tap", (evt: any) => {
        if (evt.target === cy) {
          setSelected(null);
          cy.elements().removeClass("faded");
        }
      });
      cy.on("mouseover", "node", (evt: any) => {
        const hood = evt.target.closedNeighborhood();
        cy.elements().addClass("faded");
        hood.removeClass("faded");
      });
      cy.on("mouseout", "node", () => cy.elements().removeClass("faded"));
    },
    []
  );

  useEffect(() => {
    if (view !== "2d") return;
    // Wait one tick so the container has its final measured size before laying out.
    const t = window.setTimeout(runLayout, 80);
    return () => window.clearTimeout(t);
  }, [cyElements, view, runLayout]);

  // ---------- 3D (3d-force-graph) ----------
  const mount3dRef = useRef<HTMLDivElement>(null);
  const [error3d, setError3d] = useState<string | null>(null);
  const [loading3d, setLoading3d] = useState(false);
  const [retry3d, setRetry3d] = useState(0);

  useEffect(() => {
    if (view !== "3d" || graph.nodes.length === 0) return;
    const el = mount3dRef.current;
    if (!el) return;

    let disposed = false;
    let instance: any = null;
    let observer: ResizeObserver | null = null;
    setError3d(null);
    setLoading3d(true);

    (async () => {
      try {
        const mod: any = await import("3d-force-graph");
        const ForceGraph3D = mod.default?.default ?? mod.default ?? mod;
        if (disposed) return;

        const rect = el.getBoundingClientRect();
        const w = Math.max(rect.width, 300);
        const h = Math.max(rect.height, 300);

        instance = ForceGraph3D()(el)
          .width(w)
          .height(h)
          .backgroundColor("#050912")
          .graphData({
            nodes: graph.nodes.map((n) => ({ id: n.id, name: `${n.type}: ${n.fullValue}`, color: n.color, val: n.kind === "file" ? 14 : 3 + n.fileCount * 2, kind: n.kind })),
            links: graph.links.map((l) => ({ source: l.source, target: l.target })),
          })
          .nodeColor((n: any) => n.color)
          .nodeVal((n: any) => n.val)
          .nodeLabel((n: any) => n.name)
          .nodeOpacity(0.95)
          .linkColor(() => "rgba(62,230,255,0.45)")
          .linkWidth(1.2)
          .onNodeClick((n: any) => {
            const found = nodeByIdRef.current.get(n.id);
            if (found) setSelected(found);
          })
          .cooldownTicks(140);

        if (typeof ResizeObserver !== "undefined") {
          observer = new ResizeObserver(() => {
            if (!instance || disposed) return;
            const r = el.getBoundingClientRect();
            instance.width(Math.max(r.width, 300)).height(Math.max(r.height, 300));
          });
          observer.observe(el);
        }
        if (!disposed) setLoading3d(false);
      } catch (err: any) {
        console.error("[Correlation] 3D view failed to initialize:", err);
        if (!disposed) {
          setError3d(err?.message || String(err));
          setLoading3d(false);
        }
      }
    })();

    return () => {
      disposed = true;
      observer?.disconnect();
      try {
        instance?.pauseAnimation?.();
        instance?._destructor?.();
      } catch {
        /* ignore cleanup errors */
      }
      el.innerHTML = "";
    };
  }, [view, graph, retry3d]);

  const zoomBy = (factor: number) => {
    const cy = cyRef.current;
    if (!cy) return;
    cy.zoom({ level: cy.zoom() * factor, renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 } });
  };
  const fit = () => cyRef.current?.fit(undefined, 50);

  if (!currentAnalysisId) return <EmptyState icon={Share2} title="No active analysis" description="Run an analysis first to see cross-report correlation here." />;
  if (loading && !analysis) {
    return (
      <div className="flex items-center gap-2 py-16 text-slate-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading correlation…
      </div>
    );
  }
  if (!analysis) return <EmptyState icon={Share2} title="Analysis not found" description="It may have been deleted, or the server was restarted. Start a new analysis." />;

  return (
    <div>
      <PageHeader
        kicker="Correlation"
        title="Cross-Report Relationships"
        description="Each file is a hub; each connected dot is an indicator, malware, actor, CVE, or technique that appears in more than one report. Hover a node to highlight its links, click it for details."
        actions={
          <>
            <button onClick={() => setView("2d")} className={`btn-secondary !px-3 !py-2 ${view === "2d" ? "!border-cyan-400/50 !bg-white/10" : ""}`}>
              <Share2 className="h-4 w-4" /> 2D
            </button>
            <button onClick={() => setView("3d")} className={`btn-secondary !px-3 !py-2 ${view === "3d" ? "!border-cyan-400/50 !bg-white/10" : ""}`}>
              <Box className="h-4 w-4" /> 3D
            </button>
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }} onClick={() => navigate("/severity")} className="btn-primary">
              View Severity <ArrowRight className="h-4 w-4" />
            </motion.button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Badge tone="info">{graph.sharedCount} shared across 2+ files</Badge>
        <Badge tone="neutral">{graph.totalEntityCount} unique entities total</Badge>
        <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-sm text-slate-300">
          <input type="checkbox" checked={showAll} onChange={(e) => { setShowAll(e.target.checked); setSelected(null); }} className="h-4 w-4 accent-cyan-400" />
          Also show entities found in only one file
        </label>
      </div>

      {graph.nodes.length === 0 ? (
        <EmptyState
          icon={Share2}
          title="No shared indicators found"
          description={analysis.status === "processing" || analysis.status === "correlating" ? "Correlation runs once every file finishes extraction and verification." : "None of the uploaded files share an indicator, malware, actor, CVE, or technique. Tick “Also show entities found in only one file” to see everything extracted."}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
          <div className="glass-panel relative overflow-hidden p-1 lg:col-span-3" style={{ height: GRAPH_HEIGHT + 8 }}>
            {view === "2d" ? (
              <>
                <CytoscapeComponent
                  elements={cyElements}
                  stylesheet={CY_STYLESHEET as any}
                  style={{ width: "100%", height: GRAPH_HEIGHT }}
                  cy={handleCy}
                  minZoom={0.15}
                  maxZoom={3.5}
                  wheelSensitivity={0.25}
                />
                <div className="absolute right-3 top-3 flex flex-col gap-1.5">
                  <ToolButton label="Zoom in" onClick={() => zoomBy(1.25)}><ZoomIn className="h-4 w-4" /></ToolButton>
                  <ToolButton label="Zoom out" onClick={() => zoomBy(0.8)}><ZoomOut className="h-4 w-4" /></ToolButton>
                  <ToolButton label="Fit to screen" onClick={fit}><Maximize2 className="h-4 w-4" /></ToolButton>
                  <ToolButton label="Re-arrange layout" onClick={runLayout}><RefreshCw className="h-4 w-4" /></ToolButton>
                </div>
              </>
            ) : (
              <>
                <div ref={mount3dRef} style={{ width: "100%", height: GRAPH_HEIGHT }} />
                {loading3d && (
                  <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading 3D view…
                  </div>
                )}
                {error3d && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
                    <AlertTriangle className="h-8 w-8 text-accent-amber" />
                    <p className="text-sm font-semibold text-white">The 3D view couldn't start in this browser.</p>
                    <p className="max-w-md break-words text-xs text-slate-400">{error3d}</p>
                    <p className="max-w-md text-xs text-slate-500">This usually means WebGL / hardware acceleration is disabled. Enable hardware acceleration in your browser settings, or use the 2D view.</p>
                    <div className="flex gap-2">
                      <button onClick={() => setRetry3d((n) => n + 1)} className="btn-secondary !py-2">Try again</button>
                      <button onClick={() => setView("2d")} className="btn-primary !py-2">Use 2D view</button>
                    </div>
                  </div>
                )}
                <div className="pointer-events-none absolute bottom-3 left-3 text-[11px] text-slate-500">Drag to rotate · scroll to zoom · right-drag to pan</div>
              </>
            )}
          </div>

          <div className="glass-panel flex flex-col gap-4 p-4 lg:col-span-1" style={{ minHeight: 200 }}>
            <div>
              <p className="kicker mb-2">Selected</p>
              {selected ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 flex-shrink-0 rounded-full" style={{ background: selected.color }} />
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">{selected.kind === "file" ? "report file" : selected.type.replace("_", " ")}</span>
                  </div>
                  <p className="break-all font-mono text-xs text-white">{selected.fullValue}</p>
                  {selected.kind === "entity" ? (
                    <>
                      <p className="text-xs text-slate-400">Found in {selected.fileCount} file{selected.fileCount === 1 ? "" : "s"}:</p>
                      <ul className="space-y-1">
                        {selected.fileNames.map((n) => (
                          <li key={n} className="truncate rounded-md bg-white/5 px-2 py-1 text-xs text-slate-300">{n}</li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="text-xs text-slate-400">
                      {selected.language ? <span className="capitalize">{selected.language}</span> : "—"} · {selected.entityCount ?? 0} entities extracted
                    </p>
                  )}
                </div>
              ) : (
                <p className="flex items-start gap-2 text-xs text-slate-500">
                  <MousePointerClick className="mt-0.5 h-3.5 w-3.5 flex-shrink-0" /> Click any node to see its full value and which reports it appears in.
                </p>
              )}
            </div>

            <div className="border-t border-white/10 pt-3">
              <p className="kicker mb-2">Legend</p>
              <div className="flex flex-wrap gap-1.5">
                <Badge tone="neutral"><span className="h-2 w-2 rounded-sm" style={{ background: FILE_COLOR }} /> report file</Badge>
                {Object.entries(TYPE_COLORS).map(([type, color]) => (
                  <Badge key={type} tone="neutral"><span className="h-2 w-2 rounded-full" style={{ background: color }} />{type.replace("_", " ")}</Badge>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolButton({ children, label, onClick }: { children: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-space-900/80 text-slate-200 backdrop-blur transition-all hover:border-cyan-400/50 hover:bg-white/10"
    >
      {children}
    </button>
  );
}
