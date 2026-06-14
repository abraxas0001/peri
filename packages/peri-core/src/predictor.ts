import { Cycle } from "./types";

// Adaptive, per-user cycle prediction.
//
// Instead of a plain average, predictions use a robust estimator that
// personalises to each user as she logs more history:
//   1. Outlier rejection — a cycle that's wildly different from her median
//      (e.g. a missed month of logging, illness) is excluded via a
//      median-absolute-deviation filter, so one bad data point doesn't skew
//      every future forecast.
//   2. Recency weighting — newer cycles count more than old ones, so if her
//      rhythm shifts (stress, age, lifestyle), predictions follow her.
// For perfectly regular users this returns exactly the plain average, so
// behaviour only diverges where it should.

const RECENCY_DECAY = 0.8; // weight of cycle i (most-recent-first) = 0.8^i
const MIN_OUTLIER_TOLERANCE = 4; // days; floor so uniform histories keep near-values

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

// Drop values far from the median (beyond max(3*MAD, MIN_OUTLIER_TOLERANCE)).
function rejectOutliers(values: number[]): number[] {
  if (values.length < 3) return values;
  const med = median(values);
  const mad = median(values.map((v) => Math.abs(v - med)));
  const tolerance = Math.max(3 * mad, MIN_OUTLIER_TOLERANCE);
  const kept = values.filter((v) => Math.abs(v - med) <= tolerance);
  return kept.length > 0 ? kept : values;
}

// Recency-weighted mean; `values` must be most-recent-first.
function weightedMean(values: number[]): number {
  let sum = 0;
  let weightSum = 0;
  values.forEach((v, i) => {
    const w = Math.pow(RECENCY_DECAY, i);
    sum += v * w;
    weightSum += w;
  });
  return sum / weightSum;
}

function robustEstimate(valuesMostRecentFirst: number[]): number {
  const kept = new Set(rejectOutliers(valuesMostRecentFirst));
  const ordered = valuesMostRecentFirst.filter((v) => kept.has(v));
  return Math.round(
    weightedMean(ordered.length ? ordered : valuesMostRecentFirst),
  );
}

// Predicted length of the user's next cycle. Edge cases mirror
// getAverageLengthOfCycle so it's a drop-in replacement for prediction paths.
export function getPredictedCycleLength(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): number {
  const displayed = cycles.slice(0, maxDisplayedCycles);

  if (displayed.length <= 1) {
    return displayed.length === 0 ? 0 : displayed[0].cycleLength;
  }

  // Completed cycles only — the current cycle has cycleLength 0.
  const lengths = displayed.map((c) => c.cycleLength).filter((len) => len > 0);

  if (lengths.length === 0) return 0;
  return robustEstimate(lengths);
}

// Predicted length of the user's next period.
export function getPredictedPeriodLength(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): number {
  const displayed = cycles.slice(0, maxDisplayedCycles);

  if (displayed.length <= 1) {
    return displayed.length === 0 ? 0 : displayed[0].periodLength;
  }

  const lengths = displayed.map((c) => c.periodLength).filter((len) => len > 0);

  if (lengths.length === 0) return 0;
  return robustEstimate(lengths);
}

// How much her completed cycle lengths vary (sample standard deviation, in
// days), after outlier rejection. null when there isn't enough history.
export function getCycleVariability(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): number | null {
  const lengths = rejectOutliers(
    cycles
      .slice(0, maxDisplayedCycles)
      .map((c) => c.cycleLength)
      .filter((len) => len > 0),
  );

  if (lengths.length < 2) return null;

  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance =
    lengths.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) /
    (lengths.length - 1);
  return Math.sqrt(variance);
}

export type RegularityLabel =
  | "regular"
  | "somewhat-variable"
  | "irregular"
  | "unknown";

// Human-meaningful classification of how predictable her cycle is.
export function getRegularityLabel(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): RegularityLabel {
  const variability = getCycleVariability(cycles, maxDisplayedCycles);
  if (variability === null) return "unknown";
  if (variability <= 2) return "regular";
  if (variability <= 4.5) return "somewhat-variable";
  return "irregular";
}
