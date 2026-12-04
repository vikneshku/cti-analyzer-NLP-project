import { v4 as uuid } from "uuid";
import { CorrelationEdge, CtiEntity, FileRecord } from "../types";

// Correlation runs ONLY after every file has finished per-file extraction, and operates on
// structured CTI, not raw text. Exact-match correlation (same type+value appearing in 2+
// different files). PLUG-IN POINT: add a real embeddings pass for fuzzy/semantic correlation
// beyond exact-match.

const RELATION_BY_TYPE: Record<string, CorrelationEdge["relation"]> = {
  ip: "same_indicator",
  domain: "same_indicator",
  url: "same_indicator",
  hash: "same_indicator",
  filename: "same_indicator",
  cve: "same_cve",
  malware: "same_malware",
  threat_actor: "same_actor",
  attack_id: "same_attack_id",
};

export function correlate(files: FileRecord[]): CorrelationEdge[] {
  const edges: CorrelationEdge[] = [];
  const byValue = new Map<string, CtiEntity[]>();

  for (const file of files) {
    for (const entity of file.entities) {
      const key = `${entity.type}:${entity.value}`;
      const arr = byValue.get(key) || [];
      arr.push(entity);
      byValue.set(key, arr);
    }
  }

  for (const [key, group] of byValue) {
    if (group.length < 2) continue;
    const [type] = key.split(":");
    const relation = RELATION_BY_TYPE[type] ?? "same_indicator";
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        if (group[i].fileId === group[j].fileId) continue;
        edges.push({
          id: uuid(),
          sourceEntityId: group[i].id,
          targetEntityId: group[j].id,
          sourceFileId: group[i].fileId,
          targetFileId: group[j].fileId,
          relation,
          strength: Math.min(1, (group[i].confidence + group[j].confidence) / 2),
        });
      }
    }
  }

  return edges;
}
