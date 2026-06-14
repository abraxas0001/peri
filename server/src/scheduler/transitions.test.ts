import { describe, it, expect } from "vitest";
import type { DaysBeforePeriod, PhaseId } from "@peri/core";

import { decideEmails, type EmailPlan } from "./transitions.js";

const noDays: DaysBeforePeriod = { kind: "none" };

function types(plans: EmailPlan[]): string[] {
  return plans.map((p) => p.type).sort();
}

describe("decideEmails", () => {
  it("emits nothing on the very first observation (prev = null)", () => {
    expect(
      decideEmails({
        prevPhaseId: null,
        currentPhaseId: "ovulation",
        daysBeforePeriod: noDays,
        leadDays: 2,
      }),
    ).toEqual([]);
  });

  it("emits nothing when the phase is unchanged", () => {
    expect(
      decideEmails({
        prevPhaseId: "luteal",
        currentPhaseId: "luteal",
        daysBeforePeriod: { kind: "in-days", days: 9 },
        leadDays: 2,
      }),
    ).toEqual([]);
  });

  it("period_started on luteal -> menstrual", () => {
    const plans = decideEmails({
      prevPhaseId: "luteal",
      currentPhaseId: "menstrual",
      daysBeforePeriod: { kind: "period-day", day: 1 },
      leadDays: 2,
    });
    expect(types(plans)).toEqual(["period_started"]);
    expect(plans[0].toggle).toEqual("notifyPeriod");
  });

  it("ovulation_started on follicular -> ovulation", () => {
    const plans = decideEmails({
      prevPhaseId: "follicular",
      currentPhaseId: "ovulation",
      daysBeforePeriod: noDays,
      leadDays: 2,
    });
    expect(types(plans)).toEqual(["ovulation_started"]);
    expect(plans[0].toggle).toEqual("notifyOvulation");
  });

  it("ovulation_ended on ovulation -> luteal", () => {
    const plans = decideEmails({
      prevPhaseId: "ovulation",
      currentPhaseId: "luteal",
      daysBeforePeriod: { kind: "in-days", days: 12 },
      leadDays: 2,
    });
    expect(types(plans)).toEqual(["ovulation_ended"]);
    expect(plans[0].toggle).toEqual("notifyOvulation");
  });

  it("phase_started (follicular) on menstrual -> follicular", () => {
    const plans = decideEmails({
      prevPhaseId: "menstrual",
      currentPhaseId: "follicular",
      daysBeforePeriod: noDays,
      leadDays: 2,
    });
    expect(types(plans)).toEqual(["phase_started"]);
    expect(plans[0].toggle).toEqual("notifyPhaseChange");
  });

  it("period_upcoming fires in luteal at exactly leadDays out", () => {
    const plans = decideEmails({
      prevPhaseId: "luteal",
      currentPhaseId: "luteal",
      daysBeforePeriod: { kind: "in-days", days: 2 },
      leadDays: 2,
    });
    expect(types(plans)).toEqual(["period_upcoming"]);
  });

  it("does not fire period_upcoming when days != leadDays", () => {
    const plans = decideEmails({
      prevPhaseId: "luteal",
      currentPhaseId: "luteal",
      daysBeforePeriod: { kind: "in-days", days: 3 },
      leadDays: 2,
    });
    expect(plans).toEqual([]);
  });

  it("can emit both a transition and an upcoming reminder on the same day", () => {
    // Entered luteal today AND it's exactly leadDays before the period.
    const plans = decideEmails({
      prevPhaseId: "ovulation",
      currentPhaseId: "luteal",
      daysBeforePeriod: { kind: "in-days", days: 2 },
      leadDays: 2,
    });
    expect(types(plans)).toEqual(["ovulation_ended", "period_upcoming"]);
  });

  it("ignores 'none' phase", () => {
    const plans = decideEmails({
      prevPhaseId: "luteal",
      currentPhaseId: "none" as PhaseId,
      daysBeforePeriod: noDays,
      leadDays: 2,
    });
    expect(plans).toEqual([]);
  });
});
