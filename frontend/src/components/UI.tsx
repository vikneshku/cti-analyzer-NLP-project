import { ReactNode } from "react";
import { motion } from "framer-motion";
import { LucideIcon } from "lucide-react";

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "info" | "violet" }) {
  const tones: Record<string, string> = {
    neutral: "border-white/15 bg-white/5 text-slate-300",
    success: "border-accent-emerald/30 bg-accent-emerald/10 text-accent-emerald",
    warning: "border-accent-amber/30 bg-accent-amber/10 text-accent-amber",
    danger: "border-accent-rose/30 bg-accent-rose/10 text-accent-rose",
    info: "border-cyan-400/30 bg-cyan-400/10 text-cyan-300",
    violet: "border-accent-violet/30 bg-accent-violet/10 text-accent-violet",
  };
  return <span className={`badge ${tones[tone]}`}>{children}</span>;
}

export function StatCard({
  label, value, icon: Icon, tone = "cyan", suffix, delay = 0,
}: { label: string; value: string | number; icon: LucideIcon; tone?: "cyan" | "violet" | "amber" | "emerald" | "rose"; suffix?: string; delay?: number }) {
  const toneMap: Record<string, string> = {
    cyan: "from-cyan-400/20 to-cyan-400/0 text-cyan-300 border-cyan-400/20",
    violet: "from-accent-violet/20 to-accent-violet/0 text-accent-violet border-accent-violet/20",
    amber: "from-accent-amber/20 to-accent-amber/0 text-accent-amber border-accent-amber/20",
    emerald: "from-accent-emerald/20 to-accent-emerald/0 text-accent-emerald border-accent-emerald/20",
    rose: "from-accent-rose/20 to-accent-rose/0 text-accent-rose border-accent-rose/20",
  };
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay }} whileHover={{ y: -4 }} className="glass-panel glass-panel-hover p-5">
      <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-br ${toneMap[tone]}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-4 flex items-baseline gap-1.5">
        <span className="stat-value">{value}</span>
        {suffix && <span className="text-sm font-medium text-slate-500">{suffix}</span>}
      </div>
      <p className="mt-1 text-sm text-slate-400">{label}</p>
    </motion.div>
  );
}

export function PageHeader({ kicker, title, description, actions }: { kicker: string; title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-8 flex animate-fade-up flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="kicker">{kicker}</p>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-sm text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex flex-shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="glass-panel flex flex-col items-center justify-center gap-3 px-8 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-cyan-300">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="font-display text-lg font-bold text-white">{title}</h3>
      <p className="max-w-sm text-sm text-slate-400">{description}</p>
      {action}
    </div>
  );
}

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <span className={`inline-block ${className} animate-spin rounded-full border-2 border-white/20 border-t-cyan-400`} />;
}

export function ProgressBar({ value, tone = "cyan" }: { value: number; tone?: "cyan" | "violet" | "amber" | "rose" | "emerald" }) {
  const toneMap: Record<string, string> = {
    cyan: "from-cyan-400 to-cyan-500",
    violet: "from-accent-violet to-cyan-400",
    amber: "from-accent-amber to-accent-rose",
    rose: "from-accent-rose to-accent-amber",
    emerald: "from-accent-emerald to-cyan-400",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
      <motion.div
        className={`h-full rounded-full bg-gradient-to-r ${toneMap[tone]}`}
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />
    </div>
  );
}
