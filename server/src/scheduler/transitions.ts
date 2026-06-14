import type { DaysBeforePeriod, PhaseId } from "@peri/core";
import type { EmailType } from "../email/phaseCopy.js";

export type NotifyToggle =
  | "notifyPeriod"
  | "notifyOvulation"
  | "notifyPhaseChange";

export interface EmailPlan {
  type: EmailType;
  phaseId: PhaseId;
  // Which per-profile preference gates this email.
  toggle: NotifyToggle;
}

export interface DecideArgs {
  // The phase we last emailed/recorded for this profile. null on first run.
  prevPhaseId: PhaseId | null;
  currentPhaseId: PhaseId;
  daysBeforePeriod: DaysBeforePeriod;
  leadDays: number;
}

// Pure decision: given the previously-recorded phase and today's facts, which
// emails (if any) should be queued? Idempotency and per-profile preference
// filtering are handled by the engine; this function only encodes *what* events
// today represents. Returns [] when nothing notable happened.
export function decideEmails(args: DecideArgs): EmailPlan[] {
  const { prevPhaseId, currentPhaseId, daysBeforePeriod, leadDays } = args;
  const plans: EmailPlan[] = [];

  // 1) Phase transition. Only when we have a known previous phase (so we never
  //    blast an email on the very first observation) and the phase actually
  //    changed to a real phase.
  if (
    prevPhaseId !== null &&
    currentPhaseId !== prevPhaseId &&
    currentPhaseId !== "none"
  ) {
    switch (currentPhaseId) {
      case "menstrual":
        plans.push({
          type: "period_started",
          phaseId: currentPhaseId,
          toggle: "notifyPeriod",
        });
        break;
      case "ovulation":
        plans.push({
          type: "ovulation_started",
          phaseId: currentPhaseId,
          toggle: "notifyOvulation",
        });
        break;
      case "luteal":
        if (prevPhaseId === "ovulation") {
          plans.push({
            type: "ovulation_ended",
            phaseId: currentPhaseId,
            toggle: "notifyOvulation",
          });
        } else {
          plans.push({
            type: "phase_started",
            phaseId: currentPhaseId,
            toggle: "notifyPhaseChange",
          });
        }
        break;
      case "follicular":
        plans.push({
          type: "phase_started",
          phaseId: currentPhaseId,
          toggle: "notifyPhaseChange",
        });
        break;
    }
  }

  // 2) Upcoming-period reminder a few days out (luteal phase only).
  if (
    currentPhaseId === "luteal" &&
    daysBeforePeriod.kind === "in-days" &&
    daysBeforePeriod.days === leadDays
  ) {
    plans.push({
      type: "period_upcoming",
      phaseId: currentPhaseId,
      toggle: "notifyPeriod",
    });
  }

  return plans;
}
