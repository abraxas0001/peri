import { addDays, differenceInDays, startOfDay, startOfToday } from "date-fns";

import {
  Cycle,
  DaysBeforePeriod,
  OvulationStatus,
  PhaseId,
  PregnancyChance,
} from "./types";
import { getDayOfCycle, getLengthOfLastPeriod } from "./cycle";
import { getPredictedCycleLength } from "./predictor";

// Length of the luteal phase in days (fixed value used across the codebase).
const LUTEAL_PHASE_LENGTH = 14;
// Margin of error (in days) applied to the estimated ovulation day.
const OVULATION_ERROR = 2;

// Presentation-free ovulation status. The original `getOvulationStatus` in the
// app returned localized strings; this returns a discriminated union that the
// UI/email layer maps to text. Logic is identical to the original.
export function getOvulationStatus(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
): OvulationStatus {
  if (cycles.length === 0) {
    return { kind: "none" };
  }

  const cycleLength = getPredictedCycleLength(cycles, maxDisplayedCycles);
  const dayOfCycle = getDayOfCycle(cycles, today);

  const ovulationDay = cycleLength - LUTEAL_PHASE_LENGTH;
  const diffDay = ovulationDay - dayOfCycle;

  if (diffDay < -OVULATION_ERROR) {
    return { kind: "finished" };
  }

  switch (diffDay) {
    case -2:
    case -1:
      return { kind: "possible" };
    case 0:
      return { kind: "today" };
    case 1:
      return { kind: "tomorrow" };
    default:
      return { kind: "in", days: diffDay };
  }
}

// Presentation-free pregnancy chance. High near ovulation, otherwise low.
export function getPregnancyChance(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
): PregnancyChance {
  if (cycles.length === 0) {
    return "none";
  }

  const status = getOvulationStatus(cycles, maxDisplayedCycles, today);
  if (
    status.kind === "tomorrow" ||
    status.kind === "today" ||
    status.kind === "possible"
  ) {
    return "high";
  }

  return "low";
}

// Presentation-free "days before period" status. Mirrors the original branching.
export function getDaysBeforePeriod(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
): DaysBeforePeriod {
  if (cycles.length === 0) {
    return { kind: "none" };
  }

  const periodLength = cycles[0].periodLength;
  const dayOfCycle = getDayOfCycle(cycles, today);

  // The cycle starts with period, so e.g. dayOfCycle 3 with periodLength 6 means "period, 3rd day".
  if (dayOfCycle <= periodLength) {
    return { kind: "period-day", day: dayOfCycle };
  }

  // With a single known cycle we don't know its true length, so we assume the
  // default (28) to give a useful "Period in N days" countdown — but if that
  // estimate is already due/overdue we say "possible today" rather than a
  // confident "Delay" (we genuinely can't be sure yet).
  if (cycles.length === 1 && cycles[0].cycleLength >= 28) {
    const dateOfFinish = addDays(
      startOfDay(new Date(cycles[0].startDate)),
      cycles[0].cycleLength,
    );
    const dayBefore = differenceInDays(dateOfFinish, today);
    if (dayBefore > 0) {
      return { kind: "in-days", days: dayBefore };
    }
    return { kind: "possible-today" };
  }

  const startDate = cycles[0].startDate;
  const cycleLength = getPredictedCycleLength(cycles, maxDisplayedCycles);

  const dateOfFinish = addDays(startOfDay(new Date(startDate)), cycleLength);
  const dayBefore = differenceInDays(dateOfFinish, today);

  if (dayBefore > 0) {
    return { kind: "in-days", days: dayBefore };
  }

  if (dayBefore === 0) {
    return { kind: "today" };
  }

  return { kind: "delay", days: Math.abs(dayBefore) };
}

// Pure cycle-phase classification. The app maps this enum to localized
// title/description/symptoms; the backend maps it to email copy. Logic matches
// the original `getPhase`.
export function getPhaseId(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
): PhaseId {
  if (cycles.length === 0) {
    return "none";
  }

  const lengthOfCycle = getPredictedCycleLength(cycles, maxDisplayedCycles);
  const lengthOfPeriod = getLengthOfLastPeriod(cycles);
  const currentDay = getDayOfCycle(cycles, today);

  if (currentDay <= lengthOfPeriod) {
    return "menstrual";
  }

  const ovulationDay = lengthOfCycle - LUTEAL_PHASE_LENGTH;

  if (currentDay <= ovulationDay - OVULATION_ERROR) {
    return "follicular";
  }
  if (currentDay <= ovulationDay + OVULATION_ERROR) {
    return "ovulation";
  }
  return "luteal";
}
