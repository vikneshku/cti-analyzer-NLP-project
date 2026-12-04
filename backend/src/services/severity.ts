import { AnalysisSettings, CorrelationEdge, FileRecord, SeverityAssessment } from "../types";

// Severity is assessed AFTER correlation, using project-defined rules (never a universal
// hardcoded threshold). Every score carries its full evidence chain: Evidence + Confidence +
// Verification + Correlation -> Severity.

export function assessSeverity(
  files: FileRecord[],
  edges: CorrelationEdge[],
  thresholds: AnalysisSettings["severityThresholds"]
): SeverityAssessment {
  const allEntities = files.flatMap((f) => f.entities);
  const rationale: string[] = [];
  let score = 0;

  const highRiskTypes = ["malware", "threat_actor", "attack_id", "cve"];
  const highRiskCount = allEntities.filter((e) => highRiskTypes.includes(e.type)).length;
  score += Math.min(40, highRiskCount * 6);
  if (highRiskCount > 0) rationale.push(`${highRiskCount} high-risk entities found (malware, threat actor, CVE, or ATT&CK technique).`);

  const verifiedCount = allEntities.filter((e) => e.verification.status === "verified").length;
  score += Math.min(25, verifiedCount * 4);
  if (verifiedCount > 0) rationale.push(`${verifiedCount} entities independently verified against reference sources.`);

  score += Math.min(25, edges.length * 3);
  if (edges.length > 0) rationale.push(`${edges.length} cross-report correlations found - recurring indicators strengthen the case for an active, coordinated campaign.`);

  const avgConfidence = allEntities.length > 0 ? allEntities.reduce((acc, e) => acc + e.confidence, 0) / allEntities.length : 0;
  score += Math.round(avgConfidence * 10);
  rationale.push(`Average calibrated extraction confidence across the batch: ${(avgConfidence * 100).toFixed(1)}%.`);

  score = Math.min(100, Math.round(score));

  let level: SeverityAssessment["level"] = "informational";
  if (score >= thresholds.critical) level = "critical";
  else if (score >= thresholds.high) level = "high";
  else if (score >= thresholds.medium) level = "medium";
  else if (score >= thresholds.low) level = "low";

  return {
    level,
    score,
    rationale,
    evidenceChain: [
      { step: "evidence", summary: `${allEntities.length} CTI entities extracted across ${files.length} independently processed file(s).` },
      { step: "confidence", summary: `Calibrated confidence applied per extraction method; average ${(avgConfidence * 100).toFixed(1)}%.` },
      { step: "verification", summary: `${verifiedCount} of ${allEntities.length} entities verified against reference/trusted sources.` },
      { step: "correlation", summary: `${edges.length} cross-report relationships identified after per-file extraction completed.` },
      { step: "severity", summary: `Project-defined thresholds (critical >= ${thresholds.critical}, high >= ${thresholds.high}, medium >= ${thresholds.medium}, low >= ${thresholds.low}) place this batch at "${level.toUpperCase()}" (score ${score}/100).` },
    ],
  };
}

export const DEFAULT_SEVERITY_THRESHOLDS: AnalysisSettings["severityThresholds"] = {
  critical: 75,
  high: 55,
  medium: 35,
  low: 15,
};
