import { describe, it, expect } from "vitest";
import { startOfDay, subDays } from "date-fns";

import { Cycle } from "./types";
import { getPhaseId, getOvulationStatus, getDaysBeforePeriod } from "./phase";
import { getDayOfCycle } from "./cycle";

const maxDisplayedCycles = 6;

// A fixed reference "today" so these tests never depend on the wall clock.
// This also exercises the timezone-injection capability the backend relies on.
const today = startOfDay(new Date(2024, 5, 15));

// Build 6 back-to-back 28-day cycles whose most-recent cycle started
// `startedDaysAgo` days before `today` (so the current day of cycle is
// startedDaysAgo + 1).
function buildCycles(startedDaysAgo: number): Cycle[] {
  const cycles: Cycle[] = [];
  let date = subDays(today, startedDaysAgo);
  for (let i = 0; i < 6; i++) {
    cycles.push({
      cycleLength: 28,
      periodLength: 6,
      startDate: date.toString(),
    });
    date = subDays(date, 28);
  }
  cycles[0].cycleLength = 0;
  return cycles;
}

describe("getDayOfCycle with injected today", () => {
  it("computes the day relative to the provided today, not the wall clock", () => {
    const cycles = buildCycles(2); // started today - 2
    expect(getDayOfCycle(cycles, today)).toEqual(3);
  });
});

describe("getPhaseId", () => {
  it("returns 'none' for an empty history", () => {
    expect(getPhaseId([], maxDisplayedCycles, today)).toEqual("none");
  });

  it("classifies the menstrual phase", () => {
    expect(getPhaseId(buildCycles(2), maxDisplayedCycles, today)).toEqual(
      "menstrual",
    );
  });

  it("classifies the follicular phase", () => {
    expect(getPhaseId(buildCycles(8), maxDisplayedCycles, today)).toEqual(
      "follicular",
    );
  });

  it("classifies the ovulation phase", () => {
    expect(getPhaseId(buildCycles(14), maxDisplayedCycles, today)).toEqual(
      "ovulation",
    );
  });

  it("classifies the luteal phase", () => {
    expect(getPhaseId(buildCycles(23), maxDisplayedCycles, today)).toEqual(
      "luteal",
    );
  });
});

describe("getOvulationStatus (structured)", () => {
  it("is presentation-free and reports days until ovulation", () => {
    // Day 5 of a 28-day cycle → ovulation day is 14 → 9 days out.
    expect(
      getOvulationStatus(buildCycles(4), maxDisplayedCycles, today),
    ).toEqual({ kind: "in", days: 9 });
  });

  it("reports 'today' on the ovulation day", () => {
    expect(
      getOvulationStatus(buildCycles(13), maxDisplayedCycles, today),
    ).toEqual({ kind: "today" });
  });

  it("reports 'finished' after the fertile window", () => {
    expect(
      getOvulationStatus(buildCycles(20), maxDisplayedCycles, today),
    ).toEqual({ kind: "finished" });
  });
});

describe("getDaysBeforePeriod (structured)", () => {
  it("reports the current period day while menstruating", () => {
    expect(
      getDaysBeforePeriod(buildCycles(2), maxDisplayedCycles, today),
    ).toEqual({ kind: "period-day", day: 3 });
  });

  it("reports days remaining mid-cycle", () => {
    // Cycle started 19 days ago (day 20 of a 28-day cycle) → 9 days before the
    // next period (start + 28 − today).
    expect(
      getDaysBeforePeriod(buildCycles(19), maxDisplayedCycles, today),
    ).toEqual({ kind: "in-days", days: 9 });
  });

  it("predicts the next period from a single freshly-marked cycle", () => {
    // Period marked yesterday; with the default 28-day cycle the next period is
    // ~27 days out — NOT a confusing "possible today".
    const cycles: Cycle[] = [
      {
        cycleLength: 28,
        periodLength: 1,
        startDate: subDays(today, 1).toString(),
      },
    ];
    expect(getDaysBeforePeriod(cycles, maxDisplayedCycles, today)).toEqual({
      kind: "in-days",
      days: 27,
    });
  });
});
