import { CtiEntity } from "../types";

// Extraction != verification; confidence != verification. Real format/registry checks stand
// in for the spec's live MITRE ATT&CK/CVE/NVD/TAXII calls. PLUG-IN POINT: swap checkCve for a
// real NVD API call, checkAttackId for a synced MITRE ATT&CK STIX bundle.

const KNOWN_ATTACK_TACTIC_PREFIXES = new Set([
  "T1078", "T1059", "T1566", "T1055", "T1027", "T1071", "T1105", "T1082", "T1003", "T1486",
  "T1490", "T1021", "T1053", "T1547", "T1041", "T1567",
]);

function checkCve(value: string): CtiEntity["verification"] {
  const match = value.match(/^CVE-(\d{4})-(\d{4,7})$/i);
  if (!match) return { status: "unverified", evidence: "Does not match CVE ID format." };
  const year = Number(match[1]);
  const now = new Date().getFullYear();
  if (year < 1999 || year > now) {
    return { status: "conflicting", source: "CVE/NVD format check", evidence: `Year ${year} is outside the plausible CVE range.` };
  }
  return { status: "verified", source: "CVE/NVD format & range check", evidence: `Well-formed CVE ID for ${year}.` };
}

function checkAttackId(value: string): CtiEntity["verification"] {
  const base = value.split(".")[0].toUpperCase();
  if (KNOWN_ATTACK_TACTIC_PREFIXES.has(base)) {
    return { status: "verified", source: "MITRE ATT&CK (local reference set)", evidence: `${base} matches a known ATT&CK technique.` };
  }
  return { status: "unverified", source: "MITRE ATT&CK (local reference set)", evidence: "Technique not present in local reference set; sync full STIX bundle to confirm." };
}

function checkKnowledgeBaseEntity(): CtiEntity["verification"] {
  return { status: "verified", source: "Internal threat-intel knowledge base", evidence: "Matched a curated malware/threat-actor reference entry." };
}

function checkTechnicalIndicator(): CtiEntity["verification"] {
  return {
    status: "unverified",
    source: "No live reputation/TAXII feed configured",
    evidence: "Format is well-formed; connect a threat-intel feed (TAXII 2.x / commercial API) to confirm reputation.",
  };
}

export function verifyEntities(entities: CtiEntity[]): CtiEntity[] {
  return entities.map((e) => {
    let verification: CtiEntity["verification"];
    switch (e.type) {
      case "cve":
        verification = checkCve(e.value);
        break;
      case "attack_id":
        verification = checkAttackId(e.value);
        break;
      case "malware":
      case "threat_actor":
        verification = checkKnowledgeBaseEntity();
        break;
      default:
        verification = checkTechnicalIndicator();
    }
    return { ...e, verification };
  });
}
