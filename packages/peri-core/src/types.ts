// The core domain type. One entry per menstrual cycle, stored most-recent-first.
// The current (in-progress) cycle is always at index 0 and has `cycleLength === 0`
// because its true length is not yet known.
export interface Cycle {
  cycleLength: number;
  periodLength: number;
  startDate: string;
}

// Cycle phases, as a pure enum with no presentation strings attached.
// The web app maps these to translated titles/descriptions/symptoms;
// the backend maps them to email copy.
export type PhaseId =
  | "none"
  | "menstrual"
  | "follicular"
  | "ovulation"
  | "luteal";

// Structured ovulation status (presentation-free). The UI/email layer turns
// this into localized text.
export type OvulationStatus =
  | { kind: "none" }
  | { kind: "finished" }
  | { kind: "possible" }
  | { kind: "today" }
  | { kind: "tomorrow" }
  | { kind: "in"; days: number };

// Likelihood of conception, derived from proximity to ovulation.
export type PregnancyChance = "none" | "high" | "low";

// Structured "days before period" status (presentation-free).
export type DaysBeforePeriod =
  | { kind: "none" }
  | { kind: "period-day"; day: number } // currently menstruating, on day N
  | { kind: "possible-today" } // single known cycle, period may start today
  | { kind: "in-days"; days: number } // period expected in N days
  | { kind: "today" } // period expected today
  | { kind: "delay"; days: number }; // period overdue by N days
