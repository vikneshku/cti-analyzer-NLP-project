import { Analysis } from "../types";

export const TYPE_COLORS: Record<string, string> = {
  ip: "#3ee6ff",
  domain: "#17d4f2",
  url: "#0ab8d6",
  hash: "#8b6bff",
  cve: "#ff5c7a",
  filename: "#94a3b8",
  malware: "#ff4fd8",
  threat_actor: "#ffb454",
  attack_id: "#3ee6a8",
};

export const FILE_COLOR = "#e2e8f0";

export interface GraphNode {
  id: string;
  kind: "file" | "entity";
  type: string; // entity type, or "file"
  label: string;
  fullValue: string;
  color: string;
  size: number;
  fileNames: string[]; // files this node appears in (entities) or [itself] (files)
  fileCount: number;
  language?: string;
  entityCount?: number;
}

export interface GraphLink {
  id: string;
  source: string;
  target: string;
}

export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  sharedCount: number; // entities appearing in 2+ files
  totalEntityCount: number;
}

function truncate(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
}

/**
 * Builds a bipartite graph: FILE nodes (hubs) connected to ENTITY nodes. By default only
 * entities shared by 2+ files are included, because those are the actual cross-report
 * relationships - an entity seen in just one file connects nothing and only clutters the view.
 */
export function buildGraph(analysis: Analysis | null, showAllEntities: boolean): GraphData {
  if (!analysis) return { nodes: [], links: [], sharedCount: 0, totalEntityCount: 0 };

  const entityMap = new Map<string, { type: string; value: string; fileIds: Set<string> }>();
  for (const f of analysis.files) {
    for (const e of f.entities) {
      const key = `${e.type}:${e.value}`;
      const rec = entityMap.get(key) || { type: e.type, value: e.value, fileIds: new Set<string>() };
      rec.fileIds.add(f.id);
      entityMap.set(key, rec);
    }
  }

  const fileById = new Map(analysis.files.map((f) => [f.id, f]));
  const nodes: GraphNode[] = [];
  const links: GraphLink[] = [];
  const usedFileIds = new Set<string>();
  let sharedCount = 0;

  for (const [key, rec] of entityMap) {
    const shared = rec.fileIds.size >= 2;
    if (shared) sharedCount += 1;
    if (!showAllEntities && !shared) continue;

    const fileNames = [...rec.fileIds].map((id) => fileById.get(id)?.originalName || id);
    nodes.push({
      id: `entity:${key}`,
      kind: "entity",
      type: rec.type,
      label: truncate(rec.value, 18),
      fullValue: rec.value,
      color: TYPE_COLORS[rec.type] || "#3ee6ff",
      size: 16 + Math.min(rec.fileIds.size, 6) * 4,
      fileNames,
      fileCount: rec.fileIds.size,
    });
    for (const fid of rec.fileIds) {
      usedFileIds.add(fid);
      links.push({ id: `link:${fid}:${key}`, source: `file:${fid}`, target: `entity:${key}` });
    }
  }

  for (const fid of usedFileIds) {
    const f = fileById.get(fid);
    if (!f) continue;
    nodes.push({
      id: `file:${fid}`,
      kind: "file",
      type: "file",
      label: truncate(f.originalName, 22),
      fullValue: f.originalName,
      color: FILE_COLOR,
      size: 34,
      fileNames: [f.originalName],
      fileCount: 1,
      language: f.detectedLanguage,
      entityCount: f.entities.length,
    });
  }

  return { nodes, links, sharedCount, totalEntityCount: entityMap.size };
}
