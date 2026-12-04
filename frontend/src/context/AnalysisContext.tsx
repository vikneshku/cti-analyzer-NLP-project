import { createContext, useContext, useState, ReactNode } from "react";

interface AnalysisContextValue {
  currentAnalysisId: string | null;
  setCurrentAnalysisId: (id: string | null) => void;
}

const AnalysisContext = createContext<AnalysisContextValue | undefined>(undefined);
const STORAGE_KEY = "cti-analyzer:currentAnalysisId";

export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [currentAnalysisId, setCurrentAnalysisIdState] = useState<string | null>(() =>
    typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null
  );

  const setCurrentAnalysisId = (id: string | null) => {
    setCurrentAnalysisIdState(id);
    if (id) window.localStorage.setItem(STORAGE_KEY, id);
    else window.localStorage.removeItem(STORAGE_KEY);
  };

  return <AnalysisContext.Provider value={{ currentAnalysisId, setCurrentAnalysisId }}>{children}</AnalysisContext.Provider>;
}

export function useAnalysisContext() {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error("useAnalysisContext must be used within AnalysisProvider");
  return ctx;
}
