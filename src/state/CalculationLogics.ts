import i18n from "i18next";

import { Cycle } from "../data/ICycle";
import {
  getOvulationStatus as getOvulationStatusCore,
  getPregnancyChance as getPregnancyChanceCore,
  getDaysBeforePeriod as getDaysBeforePeriodCore,
  getPhaseId,
} from "@peri/core";

// Pure math/date functions live in @peri/core. They are re-exported here so the
// rest of the app keeps importing them from "../state/CalculationLogics"
// unchanged. The functions below add the i18n/presentation layer on top of the
// pure, presentation-free core functions of the same name.
export {
  getLastStartDate,
  getLengthOfLastPeriod,
  getDayOfCycle,
  getAverageLengthOfCycle,
  getAverageLengthOfPeriod,
  getNewCyclesHistory,
  getMaxStoredCountOfCycles,
  getPeriodDates,
  getPeriodDatesOfLastCycle,
  getActiveDates,
  getPeriodDatesWithNewElement,
  getForecastPeriodDates,
  isPeriodToday,
  getOvulationDates,
  getFutureOvulationDates,
  getPeriodShiftInDays,
  getPredictedCycleLength,
  getPredictedPeriodLength,
  getCycleVariability,
  getRegularityLabel,
} from "@peri/core";

// NOTE: Detailed description of ovulation calculation: https://github.com/IraSoro/peri/blob/master/info/CALCULATION.md#ovulation-day
export function getOvulationStatus(
  cycles: Cycle[],
  maxDisplayedCycles: number,
) {
  const status = getOvulationStatusCore(cycles, maxDisplayedCycles);

  switch (status.kind) {
    case "none":
      return "";
    case "finished":
      return i18n.t("finished");
    case "possible":
      return i18n.t("possible");
    case "today":
      return i18n.t("today");
    case "tomorrow":
      return i18n.t("tomorrow");
    case "in":
      return `${i18n.t("in")} ${status.days} ${i18n.t("Days", {
        postProcess: "interval",
        count: status.days,
      })}`;
  }
}

export function getPregnancyChance(
  cycles: Cycle[],
  maxDisplayedCycles: number,
) {
  const level = getPregnancyChanceCore(cycles, maxDisplayedCycles);

  if (level === "none") {
    return "";
  }
  return level === "high" ? i18n.t("High") : i18n.t("Low");
}

export function getDaysBeforePeriod(
  cycles: Cycle[],
  maxDisplayedCycles: number,
) {
  const info = getDaysBeforePeriodCore(cycles, maxDisplayedCycles);

  switch (info.kind) {
    case "none":
      return {
        title: i18n.t("Period in"),
        days: i18n.t("---"),
      };
    case "period-day":
      return {
        title: i18n.t("Period"),
        days: `${i18n.t("day", {
          count: info.day,
          ordinal: true,
        })}`,
      };
    case "possible-today":
      return {
        title: i18n.t("Period is"),
        days: i18n.t("possible today"),
      };
    case "in-days":
      return {
        title: i18n.t("Period in"),
        days: `${info.days} ${i18n.t("Days", {
          postProcess: "interval",
          count: info.days,
        })}`,
      };
    case "today":
      return {
        title: i18n.t("Period"),
        days: i18n.t("today"),
      };
    case "delay":
      return {
        title: i18n.t("Delay"),
        days: `${info.days} ${i18n.t("Days", {
          postProcess: "interval",
          count: info.days,
        })}`,
      };
  }
}

export function getPhase(cycles: Cycle[], maxDisplayedCycles: number) {
  const phases = {
    non: {
      title: "",
      description: "",
      symptoms: [""],
    },
    menstrual: {
      title: i18n.t("Menstrual phase"),
      description: i18n.t("This cycle is accompanied by low hormone levels."),
      symptoms: [
        i18n.t("lack of energy and strength"),
        i18n.t("pain"),
        i18n.t("weakness and irritability"),
        i18n.t("increased appetite"),
      ],
    },
    follicular: {
      title: i18n.t("Follicular phase"),
      description: i18n.t(
        "The level of estrogen in this phase rises and reaches a maximum level.",
      ),
      symptoms: [
        i18n.t("strength and vigor appear"),
        i18n.t("endurance increases"),
        i18n.t("new ideas and plans appear"),
        i18n.t("libido increases"),
      ],
    },
    ovulation: {
      title: i18n.t("Ovulation phase"),
      description: i18n.t(
        "Once estrogen levels peak, they trigger the release of two important ovulation hormones, follicle-stimulating hormone and luteinizing hormone.",
      ),
      symptoms: [
        i18n.t("increased sexual desire"),
        i18n.t("optimistic mood"),
        i18n.t("mild fever"),
        i18n.t("lower abdominal pain"),
        i18n.t("chest discomfort and bloating"),
        i18n.t("characteristic secretions"),
      ],
    },
    luteal: {
      title: i18n.t("Luteal phase"),
      description: i18n.t(
        "Levels of the hormones estrogen and progesterone first rise and then drop sharply just before a period. Progesterone reaches its peak in the luteal phase.",
      ),
      symptoms: [
        i18n.t("breast tenderness"),
        i18n.t("puffiness"),
        i18n.t("acne and skin rashes"),
        i18n.t("increased appetite"),
        i18n.t("diarrhea or constipation"),
        i18n.t("irritability and depressed mood"),
      ],
    },
  };

  switch (getPhaseId(cycles, maxDisplayedCycles)) {
    case "none":
      return phases.non;
    case "menstrual":
      return phases.menstrual;
    case "follicular":
      return phases.follicular;
    case "ovulation":
      return phases.ovulation;
    case "luteal":
      return phases.luteal;
  }
}
