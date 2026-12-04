import { useEffect, useRef, useState } from "react";
import { getAnalysis } from "../api/client";
import { Analysis } from "../types";

export function usePolledAnalysis(analysisId: string | null, intervalMs = 1200) {
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!analysisId) {
      setAnalysis(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const fetchOnce = async () => {
      try {
        const data = await getAnalysis(analysisId);
        if (cancelled) return;
        setAnalysis(data);
        setError(null);
        const stillRunning = data.files.some((f) => !["READY_FOR_EXPORT", "EXPORTED", "REJECTED", "FAILED"].includes(f.state));
        if (!stillRunning && timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
      } catch (e) {
        if (!cancelled) {
          setError((e as Error).message);
          setAnalysis(null);
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchOnce();
    timerRef.current = setInterval(fetchOnce, intervalMs);

    return () => {
      cancelled = true;
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [analysisId, intervalMs]);

  return { analysis, loading, error };
}
