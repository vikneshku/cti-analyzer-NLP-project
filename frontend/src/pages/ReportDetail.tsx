import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ShieldCheck, ShieldQuestion, ShieldAlert, FileText, Fingerprint } from "lucide-react";
import { PageHeader, Badge, ProgressBar, EmptyState, Spinner } from "../components/UI";
import { getFiles } from "../api/client";
import { CtiEntity, FileRecord } from "../types";

const TYPE_LABELS: Record<string, string> = {
  ip: "IP Address", domain: "Domain", url: "URL", hash: "File Hash", cve: "CVE",
  filename: "File Name", malware: "Malware", threat_actor: "Threat Actor", attack_id: "MITRE ATT&CK ID",
};

function VerificationBadge({ v }: { v: CtiEntity["verification"] }) {
  if (v.status === "verified") return <Badge tone="success"><ShieldCheck className="h-3 w-3" /> Verified</Badge>;
  if (v.status === "conflicting") return <Badge tone="danger"><ShieldAlert className="h-3 w-3" /> Conflicting</Badge>;
  if (v.status === "unverified") return <Badge tone="warning"><ShieldQuestion className="h-3 w-3" /> Unverified</Badge>;
  return <Badge tone="neutral">Not checked</Badge>;
}

export default function ReportDetail() {
  const { analysisId, fileId } = useParams();
  const [file, setFile] = useState<FileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (!analysisId) return;
    getFiles(analysisId)
      .then((files) => setFile(files.find((f) => f.id === fileId) || null))
      .catch(() => setFile(null))
      .finally(() => setLoading(false));
  }, [analysisId, fileId]);

  if (loading) return <div className="flex items-center gap-2 py-16 text-slate-400"><Spinner /> Loading report…</div>;
  if (!file) return <EmptyState icon={FileText} title="Report not found" description="This file may belong to a deleted analysis or a previous server session." />;

  return (
    <div>
      <button onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <PageHeader kicker="Report Detail" title={file.originalName} description="Source metadata, extracted CTI, confidence, verification, and full provenance for this single file." />

      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <MetaCard label="Detected language" value={file.detectedLanguage || "—"} />
        <MetaCard label="Language confidence" value={file.languageConfidence ? `${(file.languageConfidence * 100).toFixed(0)}%` : "—"} />
        <MetaCard label="Indicators protected" value={String(file.protectedIndicatorCount ?? 0)} />
        <MetaCard label="Entities extracted" value={String(file.entities.length)} />
      </div>

      <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <TextPanel title="Original / Unstructured" text={file.rawTextExcerpt} icon={FileText} />
        <TextPanel title="Indicators Protected" text={file.protectedTextExcerpt} icon={Fingerprint} />
        <TextPanel title="Normalized (English internal representation)" text={file.normalizedTextExcerpt} icon={ShieldCheck} />
      </div>

      <div className="glass-panel overflow-hidden">
        <div className="border-b border-white/10 px-5 py-4">
          <h3 className="section-title">Extracted Structured CTI</h3>
          <p className="mt-1 text-sm text-slate-400">Provenance: entity type, normalized value, extraction method, confidence, and verification status.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-medium">Type</th>
                <th className="px-5 py-3 font-medium">Value</th>
                <th className="px-5 py-3 font-medium">Method</th>
                <th className="px-5 py-3 font-medium">Confidence</th>
                <th className="px-5 py-3 font-medium">Verification</th>
              </tr>
            </thead>
            <tbody>
              {file.entities.map((e, i) => (
                <motion.tr key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.02 }} className="border-b border-white/5 transition-colors hover:bg-white/[0.03]">
                  <td className="px-5 py-3"><Badge tone="info">{TYPE_LABELS[e.type] || e.type}</Badge></td>
                  <td className="break-all px-5 py-3 font-mono text-xs text-slate-200">{e.value}</td>
                  <td className="px-5 py-3 text-xs text-slate-400">{e.extractionMethod}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20"><ProgressBar value={e.confidence * 100} tone={e.confidence > 0.75 ? "emerald" : e.confidence > 0.5 ? "amber" : "rose"} /></div>
                      <span className="text-xs text-slate-400">{(e.confidence * 100).toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-5 py-3"><VerificationBadge v={e.verification} /></td>
                </motion.tr>
              ))}
              {file.entities.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-sm text-slate-500">No CTI entities were extracted from this file.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetaCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-panel p-4">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-display text-lg font-bold capitalize text-white">{value}</p>
    </div>
  );
}

function TextPanel({ title, text, icon: Icon }: { title: string; text?: string; icon: any }) {
  return (
    <div className="glass-panel p-4">
      <div className="mb-2 flex items-center gap-2 text-cyan-300">
        <Icon className="h-4 w-4" />
        <p className="text-xs font-semibold uppercase tracking-wide">{title}</p>
      </div>
      <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-400">{text || "—"}</p>
    </div>
  );
}
