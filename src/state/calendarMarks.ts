import {
  addDays,
  differenceInDays,
  format as formatDate,
  startOfDay,
  startOfToday,
} from "date-fns";

import type { Cycle } from "../data/ICycle";
import {
  getPeriodDates,
  getPredictedCycleLength,
  getPredictedPeriodLength,
} from "./CalculationLogics";

// "yyyy-MM-dd" keys (locale-independent).
const key = (d: Date) => formatDate(d, "yyyy-MM-dd");

// How many future cycles to project on the calendar (~ this many months).
const FUTURE_CYCLES = 12;
// Fertile window: the days leading up to and just after ovulation. Sperm can
// survive ~5 days, so the most fertile days are BEFORE ovulation day. We mark a
// 6-day window ending one day after ovulation (≈ ovulation-4 .. ovulation+1).
const OVULATION_WINDOW = 6;
const OVULATION_OFFSET = 18; // window starts (cycleLength - 18) days into the cycle
// Forecast periods shorter than this are treated as under-marked (e.g. the user
// only tapped the first day), so future periods are projected at a realistic
// typical length instead of a 1-day sliver.
const MIN_FORECAST_PERIOD = 4;
const DEFAULT_PERIOD = 5;

function forecastPeriodLength(cycles: Cycle[], max: number): number {
  const raw = getPredictedPeriodLength(cycles, max) || DEFAULT_PERIOD;
  return raw < 3 ? DEFAULT_PERIOD : Math.max(raw, MIN_FORECAST_PERIOD);
}

export interface CalendarMarks {
  period: Set<string>; // actual recorded period days (history + current)
  forecast: Set<string>; // predicted future period days
  ovulation: Set<string>; // fertile/ovulation windows (past, current, future)
}

// Builds a rich set of calendar marks. Unlike the count-limited core forecast
// functions, this projects period + ovulation forward for several months from
// even a single recorded cycle (using her personalised prediction, or sensible
// defaults), so the calendar always shows what's coming once a period is marked.
export function getCalendarMarks(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): CalendarMarks {
  const period = new Set(getPeriodDates(cycles, maxDisplayedCycles));
  const forecast = new Set<string>();
  const ovulation = new Set<string>();

  if (cycles.length === 0) {
    return { period, forecast, ovulation };
  }

  const cycleLen = getPredictedCycleLength(cycles, maxDisplayedCycles) || 28;
  const periodLen = forecastPeriodLength(cycles, maxDisplayedCycles);

  const addOvulation = (cycleStart: Date, len: number) => {
    const ovStart = addDays(cycleStart, len - OVULATION_OFFSET);
    for (let i = 0; i < OVULATION_WINDOW; i++) {
      ovulation.add(key(addDays(ovStart, i)));
    }
  };

  // Ovulation for every already-recorded cycle (history + current).
  for (const cycle of cycles) {
    addOvulation(
      startOfDay(new Date(cycle.startDate)),
      cycle.cycleLength || cycleLen,
    );
  }

  // Project the next several cycles: predicted period + ovulation.
  const latestStart = startOfDay(new Date(cycles[0].startDate));
  for (let k = 1; k <= FUTURE_CYCLES; k++) {
    const cycleStart = addDays(latestStart, cycleLen * k);
    for (let i = 0; i < periodLen; i++) {
      forecast.add(key(addDays(cycleStart, i)));
    }
    addOvulation(cycleStart, cycleLen);
  }

  return { period, forecast, ovulation };
}

// First predicted period day on or after today (the "next period" date).
export function getNextPeriodDate(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): string | null {
  const todayKey = key(startOfToday());
  const { forecast } = getCalendarMarks(cycles, maxDisplayedCycles);
  return [...forecast].sort().find((d) => d >= todayKey) ?? null;
}

// First fertile/ovulation day on or after today.
export function getNextFertileDate(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): string | null {
  const todayKey = key(startOfToday());
  const { ovulation } = getCalendarMarks(cycles, maxDisplayedCycles);
  return [...ovulation].sort().find((d) => d >= todayKey) ?? null;
}

export type DayPhase =
  | "menstrual"
  | "follicular"
  | "ovulation"
  | "luteal"
  | "none";

// Which phase a given calendar date falls in, so tapping ANY day can explain it
// (not only marked period/ovulation days). Uses recorded cycle windows where
// they exist and the personalised prediction beyond them.
export function getDayPhase(
  dateKey: string,
  cycles: Cycle[],
  maxDisplayedCycles: number,
): DayPhase {
  if (cycles.length === 0) return "none";

  const date = startOfDay(new Date(dateKey));
  const cycleLen = getPredictedCycleLength(cycles, maxDisplayedCycles) || 28;
  const periodLen = forecastPeriodLength(cycles, maxDisplayedCycles);

  const classify = (dayIdx: number, len: number, pLen: number): DayPhase => {
    const ovStart = Math.max(len - OVULATION_OFFSET, pLen);
    if (dayIdx < pLen) return "menstrual";
    if (dayIdx >= ovStart && dayIdx < ovStart + OVULATION_WINDOW) {
      return "ovulation";
    }
    return dayIdx < ovStart ? "follicular" : "luteal";
  };

  // Recorded cycles first (their actual lengths).
  for (const cycle of cycles) {
    const start = startOfDay(new Date(cycle.startDate));
    const len = cycle.cycleLength || cycleLen;
    const diff = differenceInDays(date, start);
    if (diff >= 0 && diff < len) {
      return classify(diff, len, cycle.periodLength || periodLen);
    }
  }

  // Beyond the latest cycle: project forward with the predicted rhythm.
  const latestStart = startOfDay(new Date(cycles[0].startDate));
  const diff = differenceInDays(date, latestStart);
  if (diff < 0) return "none"; // before recorded history

  const dayIdx = ((diff % cycleLen) + cycleLen) % cycleLen;
  return classify(dayIdx, cycleLen, periodLen);
}
