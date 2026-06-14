import i18n from "i18next";
import { getPhaseId, type PhaseId } from "@peri/core";

import type { Cycle } from "../data/ICycle";

export interface PhaseInfo {
  id: PhaseId;
  emoji: string;
  title: string;
  // Predicted mood/energy guidance for the phase ("refreshed", "tangled", ...).
  mood: string;
  energy: string;
  vibe: string;
  // CSS color-variable suffix base used for accenting cards (resolved with the
  // active theme by the consumer).
  accent: "period" | "follicular" | "ovulation" | "luteal" | "neutral";
}

// Predicted, phase-derived mood/energy guidance. This is the "feeling refreshed
// vs slightly tangled" layer the user asked for — computed from the cycle phase,
// no manual logging. Strings go through i18n (English keys render as-is).
export function getPhaseInfo(
  cycles: Cycle[],
  maxDisplayedCycles: number,
): PhaseInfo {
  const id = getPhaseId(cycles, maxDisplayedCycles);

  switch (id) {
    case "menstrual":
      return {
        id,
        emoji: "🌹",
        title: i18n.t("Menstrual phase"),
        mood: i18n.t("Reflective"),
        energy: i18n.t("Low energy"),
        vibe: i18n.t("Rest and restore — be gentle with yourself."),
        accent: "period",
      };
    case "follicular":
      return {
        id,
        emoji: "🌱",
        title: i18n.t("Follicular phase"),
        mood: i18n.t("Refreshed"),
        energy: i18n.t("Rising energy"),
        vibe: i18n.t(
          "Fresh energy and ideas are building — a great time to start things.",
        ),
        accent: "follicular",
      };
    case "ovulation":
      return {
        id,
        emoji: "🌸",
        title: i18n.t("Ovulation phase"),
        mood: i18n.t("Radiant"),
        energy: i18n.t("Peak energy"),
        vibe: i18n.t("You're likely feeling your best — make the most of it."),
        accent: "ovulation",
      };
    case "luteal":
      return {
        id,
        emoji: "🌙",
        title: i18n.t("Luteal phase"),
        mood: i18n.t("Slightly tangled"),
        energy: i18n.t("Winding down"),
        vibe: i18n.t("Slow down and lean into self-care."),
        accent: "luteal",
      };
    default:
      return {
        id: "none",
        emoji: "🌼",
        title: i18n.t("Welcome to Peri"),
        mood: i18n.t("---"),
        energy: i18n.t("---"),
        vibe: i18n.t("Mark your last period to see your phases and forecast."),
        accent: "neutral",
      };
  }
}
