import { describe, it, expect } from "vitest";

import { Cycle } from "./types";
import {
  getPredictedCycleLength,
  getPredictedPeriodLength,
  getCycleVariability,
  getRegularityLabel,
} from "./predictor";

const maxDisplayedCycles = 6;

function cyclesOf(lengths: number[], periodLength = 5): Cycle[] {
  // Most-recent-first; the current cycle has length 0 by convention.
  return [
    { cycleLength: 0, periodLength, startDate: "2024-06-01" },
    ...lengths.map((len, i) => ({
      cycleLength: len,
      periodLength,
      startDate: `2024-0${Math.max(1, 5 - i)}-01`,
    })),
  ];
}

describe("getPredictedCycleLength", () => {
  it("matches the plain average for perfectly regular users", () => {
    expect(
      getPredictedCycleLength(cyclesOf([28, 28, 28, 28]), maxDisplayedCycles),
    ).toEqual(28);
  });

  it("rejects an outlier cycle (e.g. a missed month of logging)", () => {
    // 56 is a skipped month; a plain average would be badly skewed.
    expect(
      getPredictedCycleLength(cyclesOf([28, 29, 56, 27]), maxDisplayedCycles),
    ).toEqual(28);
  });

  it("weights recent cycles more when her rhythm shifts", () => {
    // Cycle drifted from 27 to 31 — prediction leans toward the recent values.
    const predicted = getPredictedCycleLength(
      cyclesOf([31, 31, 27, 27]),
      maxDisplayedCycles,
    );
    expect(predicted).toBeGreaterThanOrEqual(29);
    expect(predicted).toBeLessThanOrEqual(31);
  });

  it("mirrors average edge cases for empty and single histories", () => {
    expect(getPredictedCycleLength([], maxDisplayedCycles)).toEqual(0);
    expect(
      getPredictedCycleLength(
        [{ cycleLength: 28, periodLength: 5, startDate: "2024-06-01" }],
        maxDisplayedCycles,
      ),
    ).toEqual(28);
  });
});

describe("getPredictedPeriodLength", () => {
  it("predicts from history including the current period", () => {
    expect(
      getPredictedPeriodLength(cyclesOf([28, 28, 28], 6), maxDisplayedCycles),
    ).toEqual(6);
  });
});

describe("variability and regularity", () => {
  it("returns null variability without enough history", () => {
    expect(getCycleVariability([], maxDisplayedCycles)).toBeNull();
    expect(getRegularityLabel([], maxDisplayedCycles)).toEqual("unknown");
  });

  it("classifies a steady cycle as regular", () => {
    expect(
      getRegularityLabel(cyclesOf([28, 28, 29, 28]), maxDisplayedCycles),
    ).toEqual("regular");
  });

  it("classifies a swinging cycle as irregular", () => {
    expect(
      getRegularityLabel(cyclesOf([24, 36, 25, 38]), maxDisplayedCycles),
    ).toEqual("irregular");
  });
});
