import { CtiEntity } from "../types";

// Confidence describes extraction-method self-certainty; calibration is meant to correct that
// raw number against real measured correctness. HONESTY NOTE (unchanged from the original
// build): this applies a deterministic per-method curve as a stand-in for a real fitted
// calibration model - it has not been validated against labeled evaluation data, so treat the
// word "calibrated" here as "adjusted by a fixed formula", not "statistically proven".

const CALIBRATION_CURVE: Record<CtiEntity["extractionMethod"], (raw: number) => number> = {
  "regex+validation": (raw) => Math.min(0.99, raw * 1.02),
  "nlp+ner": (raw) => Math.max(0.05, raw * 0.92),
  "controlled-llm": (raw) => Math.max(0.05, raw * 0.88),
  "rules+context": (raw) => Math.max(0.05, raw * 0.9),
};

export function applyConfidenceCalibration(entities: CtiEntity[]): CtiEntity[] {
  return entities.map((e) => {
    const curve = CALIBRATION_CURVE[e.extractionMethod];
    const calibrated = curve ? curve(e.confidence) : e.confidence;
    return { ...e, confidence: Number(calibrated.toFixed(3)), calibrated: true };
  });
}
