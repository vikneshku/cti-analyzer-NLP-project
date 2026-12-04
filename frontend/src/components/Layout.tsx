import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { LayoutDashboard, UploadCloud, Activity, Share2, ShieldAlert, FileOutput, Settings as SettingsIcon, Radar, Sparkles } from "lucide-react";
import { useAnalysisContext } from "../context/AnalysisContext";
import StarfieldEarth from "../three/StarfieldEarth";
import Chatbot from "./Chatbot";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, needsAnalysis: false },
  { to: "/upload", label: "New Analysis", icon: UploadCloud, needsAnalysis: false },
  { to: "/processing", label: "Processing Monitor", icon: Activity, needsAnalysis: true },
  { to: "/correlation", label: "Correlation View", icon: Share2, needsAnalysis: true },
  { to: "/severity", label: "Severity & Explainability", icon: ShieldAlert, needsAnalysis: true },
  { to: "/export", label: "Export", icon: FileOutput, needsAnalysis: true },
  { to: "/settings", label: "Settings", icon: SettingsIcon, needsAnalysis: false },
];

export default function Layout() {
  const { currentAnalysisId } = useAnalysisContext();
  const navigate = useNavigate();

  return (
    <div className="relative min-h-screen">
      {/* Global animated background: Earth + stars (three.js) with nebula glow on the right,
          modelled on the reference image. Fixed behind every page. */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-space-950">
        <StarfieldEarth className="absolute inset-0 h-full w-full" />
        <div className="absolute -right-32 top-1/4 h-[40rem] w-[40rem] rounded-full bg-accent-violet/15 blur-[140px]" />
        <div className="absolute right-1/4 top-0 h-[26rem] w-[26rem] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute inset-0 bg-gradient-to-b from-space-950/40 via-transparent to-space-950/60" />
      </div>

      <div className="mx-auto flex min-h-screen max-w-[1600px]">
        <aside className="sticky top-0 hidden h-screen w-72 flex-shrink-0 flex-col border-r border-white/10 bg-space-900/60 px-4 py-6 backdrop-blur-xl lg:flex">
          <button onClick={() => navigate("/")} className="mb-8 flex items-center gap-3 rounded-xl px-2 py-1.5 text-left transition-transform hover:scale-[1.02]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-accent-violet shadow-glow">
              <Radar className="h-5 w-5 text-space-950" strokeWidth={2.5} />
            </div>
            <div>
              <p className="font-display text-base font-extrabold leading-tight text-white">CTI Analyzer</p>
              <p className="text-[11px] font-medium uppercase tracking-widest text-cyan-400/70">Threat Intelligence</p>
            </div>
          </button>

          <nav className="flex flex-1 flex-col gap-1">
            {NAV_ITEMS.map(({ to, label, icon: Icon, needsAnalysis }) => {
              const disabled = needsAnalysis && !currentAnalysisId;
              return (
                <NavLink
                  key={to}
                  to={disabled ? "#" : to}
                  onClick={(e) => disabled && e.preventDefault()}
                  className={({ isActive }) => `nav-link ${isActive && !disabled ? "nav-link-active" : ""} ${disabled ? "cursor-not-allowed opacity-35" : ""}`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                  {label}
                </NavLink>
              );
            })}
          </nav>

          <div className="glass-panel mt-4 flex items-center gap-3 p-3.5">
            <Sparkles className="h-4 w-4 flex-shrink-0 text-cyan-400" />
            <p className="text-xs leading-snug text-slate-400">
              <span className="text-slate-300">6 languages</span> · English, Hindi, Tamil, Telugu, Bengali, Kannada · up to <span className="text-slate-300">10 files</span> per batch.
            </p>
          </div>
        </aside>

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex items-center justify-between border-b border-white/10 bg-space-950/70 px-6 py-4 backdrop-blur-xl lg:px-10">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-accent-violet">
                <Radar className="h-4 w-4 text-space-950" />
              </div>
              <span className="font-display text-sm font-bold text-white">CTI Analyzer</span>
            </div>
            <div className="hidden text-sm text-slate-400 lg:block">
              {currentAnalysisId ? (
                <span>Active analysis <span className="font-mono text-cyan-300">#{currentAnalysisId.slice(0, 8)}</span></span>
              ) : (
                <span>No active analysis yet — start one from New Analysis.</span>
              )}
            </div>
            <motion.button whileTap={{ scale: 0.95 }} whileHover={{ scale: 1.03 }} onClick={() => navigate("/upload")} className="btn-primary">
              <UploadCloud className="h-4 w-4" />
              New Analysis
            </motion.button>
          </header>

          <main className="flex-1 px-6 py-8 lg:px-10">
            <Outlet />
          </main>
        </div>
      </div>

      <Chatbot />
    </div>
  );
}
