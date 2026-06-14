import { startOfDay } from "date-fns";
import { utcToZonedTime } from "date-fns-tz";
import {
  type Cycle,
  type PhaseId,
  getPhaseId,
  getOvulationStatus,
  getPregnancyChance,
  getDaysBeforePeriod,
  getDayOfCycle,
  getAverageLengthOfCycle,
  getAverageLengthOfPeriod,
  getPeriodDates,
  getForecastPeriodDates,
  getOvulationDates,
} from "@peri/core";

// Compute the calendar "today" for a given IANA timezone. Passing this into the
// pure @peri/core functions makes server-side phase math match what the user
// sees in the app in their own timezone (and keeps emails accurate).
export function todayInTimezone(
  timezone: string,
  now: Date = new Date(),
): Date {
  try {
    return startOfDay(utcToZonedTime(now, timezone));
  } catch {
    // Unknown timezone → fall back to the server's local day.
    return startOfDay(now);
  }
}

export interface Insights {
  phaseId: PhaseId;
  dayOfCycle: number;
  averageCycleLength: number;
  averagePeriodLength: number;
  ovulationStatus: ReturnType<typeof getOvulationStatus>;
  pregnancyChance: ReturnType<typeof getPregnancyChance>;
  daysBeforePeriod: ReturnType<typeof getDaysBeforePeriod>;
  nextPeriodStart: string | null;
  periodDates: string[];
  forecastPeriodDates: string[];
  ovulationDates: string[];
}

// All cycle-derived facts a profile needs, computed once and shared by the API
// response, the dashboard, and the email engine.
export function computeInsights(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  timezone: string,
  now: Date = new Date(),
): Insights {
  const today = todayInTimezone(timezone, now);
  const forecastPeriodDates = getForecastPeriodDates(
    cycles,
    maxDisplayedCycles,
    today,
  );

  return {
    phaseId: getPhaseId(cycles, maxDisplayedCycles, today),
    dayOfCycle: getDayOfCycle(cycles, today),
    averageCycleLength: getAverageLengthOfCycle(cycles, maxDisplayedCycles),
    averagePeriodLength: getAverageLengthOfPeriod(cycles, maxDisplayedCycles),
    ovulationStatus: getOvulationStatus(cycles, maxDisplayedCycles, today),
    pregnancyChance: getPregnancyChance(cycles, maxDisplayedCycles, today),
    daysBeforePeriod: getDaysBeforePeriod(cycles, maxDisplayedCycles, today),
    nextPeriodStart: forecastPeriodDates[0] ?? null,
    periodDates: getPeriodDates(cycles, maxDisplayedCycles),
    forecastPeriodDates,
    ovulationDates: getOvulationDates(cycles, maxDisplayedCycles, today),
  };
}
