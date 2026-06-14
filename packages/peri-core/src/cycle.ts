import {
  addDays,
  differenceInDays,
  format,
  parseISO,
  startOfDay,
  startOfToday,
} from "date-fns";

import { Cycle } from "./types";
import { getPredictedCycleLength, getPredictedPeriodLength } from "./predictor";

// NOTE: These functions are a verbatim port of the original pure logic from
// `src/state/CalculationLogics.ts`. The only changes are:
//   1. `format(date, "yyyy-MM-dd")` now uses date-fns directly (locale-independent
//      for numeric formats, so output is identical to the app's locale wrapper).
//   2. Functions that depended on the machine's "today" now accept an optional
//      `today: Date` argument (default `startOfToday()`) so the backend can pass a
//      timezone-adjusted "today". Existing call sites that omit it are unchanged.

export function getLastStartDate(cycles: Cycle[]) {
  if (cycles.length === 0) {
    return "";
  }

  return cycles[0].startDate;
}

export function getLengthOfLastPeriod(cycles: Cycle[]) {
  if (cycles.length === 0) {
    return 0;
  }

  return cycles[0].periodLength;
}

export function getDayOfCycle(cycles: Cycle[], today: Date = startOfToday()) {
  if (cycles.length === 0) {
    return 0;
  }

  const start = startOfDay(new Date(cycles[0].startDate));

  return differenceInDays(today, start) + 1;
}

export function getAverageLengthOfCycle(
  cycles: Cycle[],
  maxDisplayedCycles: number,
) {
  const displayedCycles = cycles.slice(0, maxDisplayedCycles);
  const length = displayedCycles.length;

  if (length <= 1) {
    // NOTE: If there is only one cycle in history (the current one), then its length is at least 28 or more
    return length === 0 ? 0 : displayedCycles[0].cycleLength;
  }

  const sum = displayedCycles.reduce(
    (prev, current) => prev + current.cycleLength,
    0,
  );

  //NOTE: We subtract 1 because the length of the current cycle is 0 (i.e. cycles[0].cycleLength = 0) and we don't need to take it into account in the calculation.
  return Math.round(sum / (length - 1));
}

export function getAverageLengthOfPeriod(
  cycles: Cycle[],
  maxDisplayedCycles: number,
) {
  const displayedCycles = cycles.slice(0, maxDisplayedCycles);
  const length = displayedCycles.length;

  if (length <= 1) {
    return length === 0 ? 0 : displayedCycles[0].periodLength;
  }

  const sum = displayedCycles.reduce(
    (prev, current) => prev + current.periodLength,
    0,
  );

  return Math.round(sum / length);
}

// This function creates a new "cycles" array.
// The "periodDays" parameter is an array of marked dates in the calendar (i.e. all marked dates of the period)
export function getNewCyclesHistory(
  periodDays: string[],
  today: Date = startOfToday(),
) {
  if (periodDays.length === 0) {
    return [];
  }

  periodDays.sort((left, right) => {
    const leftDate = new Date(left);
    const rightDate = new Date(right);
    return leftDate.getTime() - rightDate.getTime();
  });

  let newCycles: Cycle[] = [
    {
      // If there is only one cycle in the array, length of this cycle will be 28 (default length)
      cycleLength: 28,
      periodLength: 1,
      startDate: periodDays[0],
    },
  ];

  // In this we form a new "cycles" array
  for (let i = 1; i < periodDays.length; i++) {
    const date = startOfDay(new Date(periodDays[i]));
    const prevDate = startOfDay(new Date(periodDays[i - 1]));
    const diffInDays = differenceInDays(date, prevDate);

    // If "diffInDays" is 1, it means that the dates are consecutive. (The "diffInDays" is always >=0 because the array is sorted and "prevDate" is always less than "date")
    // If "diffInDays" is 2, it means that there is one day between them.
    // Our algorithm only works if the dates of the month are consecutive. Therefore, we "fill" the day between them.
    if (diffInDays <= 2) {
      newCycles[0].periodLength += diffInDays;
    } else {
      newCycles[0].cycleLength = diffInDays + newCycles[0].periodLength - 1;
      newCycles.unshift({
        cycleLength: 0,
        periodLength: 1,
        startDate: periodDays[i],
      });
    }
  }

  // Additional verification. As a result, newCycles will contain only those cycles that have already started at the current time.
  newCycles = newCycles.filter((cycle) => {
    return startOfDay(new Date(cycle.startDate)) <= today;
  });

  return newCycles;
}

export function getMaxStoredCountOfCycles(maxDisplayedCycles: number) {
  // NOTE: maxDisplayedCycles is the number of cycles we display in details. We store a maximum of maxDisplayedCycles + 2 cycles (for case the last cycle is accidentally deleted)
  return maxDisplayedCycles + 2;
}

// The function returns an array of generated dates
export function getPeriodDates(cycles: Cycle[], maxDisplayedCycles: number) {
  const periodDays: string[] = [];
  const maxOfCycles = getMaxStoredCountOfCycles(maxDisplayedCycles);

  cycles.slice(0, maxOfCycles).forEach((cycle) => {
    const startOfCycle = startOfDay(new Date(cycle.startDate));

    const days = Array.from({ length: cycle.periodLength }, (_, i) =>
      format(addDays(startOfCycle, i), "yyyy-MM-dd"),
    );

    periodDays.push(...days);
  });

  return periodDays;
}

export function getPeriodDatesOfLastCycle(cycles: Cycle[]) {
  if (cycles.length === 0) {
    return [];
  }

  const lastCycle = cycles[0];
  const startOfCycle = startOfDay(new Date(lastCycle.startDate));

  return Array.from({ length: lastCycle.periodLength }, (_, i) =>
    format(addDays(startOfCycle, i), "yyyy-MM-dd"),
  );
}

// Checking if a date can be edited in calendar editing mode
export function getActiveDates(
  date: Date,
  cycles: Cycle[],
  today: Date = startOfToday(),
) {
  const maybeActiveDate = startOfDay(date);

  if (cycles.length === 0) {
    return maybeActiveDate <= today;
  }

  const endPeriod = addDays(
    startOfDay(new Date(cycles[0].startDate)),
    cycles[0].periodLength - 1,
  );

  return maybeActiveDate <= endPeriod || maybeActiveDate <= today;
}

// The function returns the dates of all previous cycles, and adds the dates for the current cycle, starting from today and for several days after
export function getPeriodDatesWithNewElement(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
) {
  const nowDate = today;
  // Forming an array of dates based on cycles
  // getPeriodDates(cycles) returns an array of strings with dates in ISO format
  // Using map , these strings are converted to Date objects, and then back to strings, but in the format returned by Date.prototype.toString()
  const periodDates = getPeriodDates(cycles, maxDisplayedCycles).map(
    (isoDateString) => parseISO(isoDateString).toString(),
  );
  // Gets the average length of the period based on the given cycles
  // If the average length is not defined, it defaults to 5 days (for the case when the array is empty)
  const lengthOfPeriod =
    getPredictedPeriodLength(cycles, maxDisplayedCycles) || 5;

  // Checking for completion of current period
  if (cycles.length > 0) {
    // It calculates the end date of the last period (period of current cycle)
    const endOfCurrentCycle = addDays(
      startOfDay(new Date(cycles[0].startDate)),
      cycles[0].periodLength,
    );
    // If the period has not yet completed, the function returns an empty array, since there is no need to add new dates
    if (endOfCurrentCycle >= nowDate) {
      return [];
    }
  }

  // Create additional dates that start from today and continue for several days (it's a new cycle, a new future element of the array)
  const additionalDays = Array.from({ length: lengthOfPeriod }, (_, i) =>
    addDays(nowDate, i).toString(),
  );

  return periodDates.concat(additionalDays);
}

export function getForecastPeriodDates(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
) {
  if (cycles.length === 0) {
    return [];
  }

  const lengthOfCycle = getPredictedCycleLength(cycles, maxDisplayedCycles);
  const lengthOfPeriod = getPredictedPeriodLength(cycles, maxDisplayedCycles);
  const dayOfCycle = getDayOfCycle(cycles, today);
  const nowDate = today;
  const forecastDates: string[] = [];

  // We determine the start date of the next nearest cycle
  let nextCycleStart =
    dayOfCycle <= lengthOfCycle
      ? // This is for the case when the current calculation cycle has not yet ended
        addDays(startOfDay(new Date(cycles[0].startDate)), lengthOfCycle)
      : // This is for the case if there is a delay today. Then the beginning of the next cycle will be from today
        nowDate;

  // Function to add dates to a "forecastDates" array
  const addForecastDates = (startDate: Date) => {
    forecastDates.push(
      ...Array.from({ length: lengthOfPeriod }, (_, i) =>
        format(addDays(startDate, i), "yyyy-MM-dd"),
      ),
    );
  };

  addForecastDates(nextCycleStart);

  // If there is only one cycle in the array we will not make a prediction more than one cycle. Because we don't know the exact length of the cycle
  if (cycles.length === 1) {
    return forecastDates;
  }

  // Add dates for the next 6 cycles
  // NOTE: 6 - the number of cycles hat we count for the forecast
  Array.from({ length: 6 }).forEach(() => {
    nextCycleStart = addDays(nextCycleStart, lengthOfCycle);
    addForecastDates(nextCycleStart);
  });

  return forecastDates;
}

// NOTE: This Function is needed to block the Mark button if today is period
export function isPeriodToday(cycles: Cycle[], today: Date = startOfToday()) {
  if (cycles.length === 0) {
    return false;
  }

  const dayOfCycle = getDayOfCycle(cycles, today);

  return dayOfCycle <= cycles[0].periodLength;
}

export function getOvulationDates(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
) {
  if (cycles.length < 2) {
    return [];
  }

  const averageCycle = getPredictedCycleLength(cycles, maxDisplayedCycles);
  const dayOfCycle = getDayOfCycle(cycles, today);
  const ovulationDates = [];

  for (const cycle of cycles) {
    const startOfCycle = startOfDay(new Date(cycle.startDate));

    // We determine the date of the beginning of ovulation
    // NOTE: Ovulation is calculated as follows: if the cycle length is 32 days, then ovulation will be on day 32-14 = 18. But we add the probability of error, so instead of 14 we subtract 16.
    // NOTE: Then the date of the beginning of ovulation will be: the date of the start of the cycle + (the length of the cycle - 16)
    const ovulationStartDate = addDays(
      startOfCycle,
      cycle.cycleLength
        ? // This case is for cycles that have already passed.
          cycle.cycleLength - 16
        : // This case is for the current cycle
          dayOfCycle > averageCycle
          ? // This is the case if there is a delay now
            // NOTE: About 17: since today is a delay, we mean that menstruation can start today, so it is marked in the calendar. Therefore, if menstruation can start today, then today will be the beginning of a new cycle.
            // Then the length of the cycle, which we calculate, will be: "dayOfCycle - 17".
            // Then the beginning of ovulation will be "dayOfCycle - 1 - 16 = dayOfCycle - 17"
            dayOfCycle - 17
          : averageCycle - 16,
    );

    // Add another 4 days of ovulation
    ovulationDates.push(
      ...Array.from({ length: 4 }, (_, i) =>
        format(addDays(ovulationStartDate, i), "yyyy-MM-dd"),
      ),
    );
  }

  return ovulationDates.concat(
    getFutureOvulationDates(cycles, maxDisplayedCycles, today),
  );
}

export function getFutureOvulationDates(
  cycles: Cycle[],
  maxDisplayedCycles: number,
  today: Date = startOfToday(),
) {
  if (cycles.length < 2) return [];

  const lengthOfCycle = getPredictedCycleLength(cycles, maxDisplayedCycles);
  const dayOfCycle = getDayOfCycle(cycles, today);
  const nowDate = today;
  const ovulationDates: string[] = [];

  const addOvulationDates = (startDate: Date) => {
    ovulationDates.push(
      ...Array.from({ length: 4 }, (_, i) =>
        format(addDays(startDate, lengthOfCycle - 16 + i), "yyyy-MM-dd"),
      ),
    );
  };

  let ovulationStartDate =
    dayOfCycle <= lengthOfCycle
      ? addDays(startOfDay(new Date(cycles[0].startDate)), lengthOfCycle)
      : nowDate;

  addOvulationDates(ovulationStartDate);

  // 5 - the number of cycles for which we will calculate ovulation
  Array.from({ length: 5 }).forEach(() => {
    ovulationStartDate = addDays(ovulationStartDate, lengthOfCycle);
    addOvulationDates(ovulationStartDate);
  });

  return ovulationDates;
}

// NOTE: This function calculates the date for notification
export function getPeriodShiftInDays(
  cycles: Cycle[],
  periodShiftInDays: number,
  maxDisplayedCycles: number,
) {
  const cycleLength = getPredictedCycleLength(cycles, maxDisplayedCycles);
  return addDays(
    startOfDay(new Date(cycles[0].startDate)),
    cycleLength + periodShiftInDays,
  );
}
