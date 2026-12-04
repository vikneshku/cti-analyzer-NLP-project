import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { UploadCloud, File as FileIcon, X, AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { PageHeader, Badge } from "../components/UI";
import { createAnalysis } from "../api/client";
import { useAnalysisContext } from "../context/AnalysisContext";

const MAX_FILES = 10;
const ACCEPTED_EXT = [".txt", ".pdf", ".docx", ".csv", ".log"];

export default function Upload() {
  const [files, setFiles] = useState<File[]>([]);
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { setCurrentAnalysisId } = useAnalysisContext();

  const onDrop = useCallback((accepted: File[]) => {
    setError(null);
    setFiles((prev) => {
      const merged = [...prev, ...accepted];
      if (merged.length > MAX_FILES) {
        setError(`Hard maximum is ${MAX_FILES} files per analysis. Extra files were not added.`);
        return merged.slice(0, MAX_FILES);
      }
      return merged;
    });
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    maxFiles: MAX_FILES,
    accept: {
      "text/plain": [".txt", ".log"],
      "text/csv": [".csv"],
      "application/pdf": [".pdf"],
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"],
    },
  });

  const removeFile = (idx: number) => setFiles((prev) => prev.filter((_, i) => i !== idx));

  const handleSubmit = async () => {
    if (files.length === 0) {
      setError("Add at least one file to analyze.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const analysis = await createAnalysis(files, name || undefined);
      setCurrentAnalysisId(analysis.id);
      navigate("/processing");
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to start analysis. Is the backend running?");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        kicker="Step 1 of 3"
        title="New Analysis"
        description="Upload 1–10 reports in English, Hindi, Tamil, Telugu, Bengali, or Kannada. Each file is validated, language-detected, and processed completely independently."
      />

      <div
        {...getRootProps()}
        className={`glass-panel relative flex cursor-pointer flex-col items-center justify-center gap-4 border-2 border-dashed px-8 py-16 text-center transition-all duration-300 ${
          isDragActive ? "border-cyan-400/60 bg-cyan-400/5 shadow-glow" : "border-white/15 hover:border-cyan-400/30"
        }`}
      >
        <input {...getInputProps()} />
        <motion.div animate={{ y: isDragActive ? -6 : 0, scale: isDragActive ? 1.08 : 1 }} className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400/20 to-accent-violet/20 text-cyan-300">
          <UploadCloud className="h-8 w-8" />
        </motion.div>
        <div>
          <p className="font-display text-lg font-bold text-white">{isDragActive ? "Drop to add files" : "Drag & drop reports here"}</p>
          <p className="mt-1 text-sm text-slate-400">or click to browse · {ACCEPTED_EXT.join("  ")} · up to {MAX_FILES} files</p>
        </div>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mt-4 flex items-center gap-2 rounded-xl border border-accent-rose/30 bg-accent-rose/10 px-4 py-3 text-sm text-accent-rose">
            <AlertTriangle className="h-4 w-4 flex-shrink-0" />
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {files.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <p className="text-sm font-medium text-slate-300">{files.length} / {MAX_FILES} files selected</p>
            <Badge tone={files.length === MAX_FILES ? "warning" : "info"}>{files.length === MAX_FILES ? "At hard limit" : "Within limit"}</Badge>
          </div>
          <div className="space-y-2">
            <AnimatePresence>
              {files.map((f, idx) => (
                <motion.div key={`${f.name}-${idx}`} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }} className="glass-panel flex items-center justify-between px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <FileIcon className="h-4 w-4 flex-shrink-0 text-cyan-400" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{f.name}</p>
                      <p className="text-xs text-slate-500">{(f.size / 1024).toFixed(1)} KB</p>
                    </div>
                  </div>
                  <button onClick={() => removeFile(idx)} className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-white/10 hover:text-white">
                    <X className="h-4 w-4" />
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div className="mt-6">
        <label className="mb-1.5 block text-sm font-medium text-slate-300">Batch name (optional)</label>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. APT41 campaign — Q3 reports" className="input-field" />
      </div>

      <div className="mt-8 flex items-center justify-end gap-3">
        <motion.button whileHover={{ scale: submitting ? 1 : 1.03 }} whileTap={{ scale: submitting ? 1 : 0.96 }} disabled={submitting || files.length === 0} onClick={handleSubmit} className="btn-primary min-w-[180px]">
          {submitting ? (<><Loader2 className="h-4 w-4 animate-spin" /> Starting pipeline…</>) : (<><Sparkles className="h-4 w-4" /> Run Analysis</>)}
        </motion.button>
      </div>
    </div>
  );
}
