import { Analysis } from "./types";

// In-memory store, standing in for a real database (e.g. PostgreSQL/JSONB). Every service
// function takes/returns plain Analysis/FileRecord objects, so swapping this module for a
// real DB-backed repository later does not require touching pipeline logic.

const analyses = new Map<string, Analysis>();

export const AnalysisStore = {
  create(analysis: Analysis) {
    analyses.set(analysis.id, analysis);
    return analysis;
  },
  get(id: string): Analysis | undefined {
    return analyses.get(id);
  },
  list(): Analysis[] {
    return [...analyses.values()].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  },
  update(id: string, mutator: (a: Analysis) => void) {
    const a = analyses.get(id);
    if (!a) return undefined;
    mutator(a);
    a.updatedAt = new Date().toISOString();
    return a;
  },
  delete(id: string): boolean {
    return analyses.delete(id);
  },
};
