import { format, parseISO } from "date-fns";
import type { PhaseId } from "@peri/core";

export type EmailType =
  | "period_upcoming"
  | "period_started"
  | "ovulation_started"
  | "ovulation_ended"
  | "phase_started";

export interface EmailContext {
  profileName: string;
  nextPeriodStart?: string | null; // "yyyy-MM-dd"
  leadDays?: number;
  daysUntil?: number;
}

export interface EmailContent {
  subject: string;
  preheader: string;
  emoji: string;
  heading: string;
  accentColor: string;
  paragraphs: string[];
  bullets: string[];
  footerNote: string;
}

const ACCENT: Record<string, string> = {
  period: "#d4567a",
  ovulation: "#3c9b9e",
  follicular: "#5aa469",
  luteal: "#6654bf",
  generic: "#4c3b9d",
};

function prettyDate(iso?: string | null): string {
  if (!iso) return "";
  try {
    return format(parseISO(iso), "EEEE, d MMMM");
  } catch {
    return iso;
  }
}

// Friendly, "mannered but fun" copy per email type. Kept presentation-free
// (returns structured content); templates.ts turns it into HTML + plaintext.
export function buildEmailContent(
  type: EmailType,
  ctx: EmailContext,
): EmailContent {
  const name = ctx.profileName;

  switch (type) {
    case "period_upcoming":
      return {
        subject: `${name}'s period is on its way 🗓️`,
        preheader: `A gentle heads-up — about ${ctx.leadDays ?? 2} days to go.`,
        emoji: "🗓️",
        heading: "Your period is on its way",
        accentColor: ACCENT.period,
        paragraphs: [
          `Hi! Just a gentle heads-up for ${name}: the next period is expected in about ${ctx.leadDays ?? 2} day(s)${
            ctx.nextPeriodStart
              ? `, around ${prettyDate(ctx.nextPeriodStart)}`
              : ""
          }.`,
          "A little preparation now can make the next few days feel a lot smoother.",
        ],
        bullets: [
          "Tuck a few supplies into your bag",
          "Plan some lighter, restful days if you can",
          "Keep water and your favourite snacks close",
        ],
        footerNote: "We'll let you know the moment it begins.",
      };

    case "period_started":
      return {
        subject: `${name}'s period has begun 🌹`,
        preheader: "A new cycle starts today — be gentle with yourself.",
        emoji: "🌹",
        heading: "Your period has begun",
        accentColor: ACCENT.period,
        paragraphs: [
          `Today marks day one of a new cycle for ${name}. Hormone levels are low right now, so it's perfectly normal to feel a little slower.`,
          "This is your season to rest and restore — listen to what your body asks for.",
        ],
        bullets: [
          "Rest and warmth help with cramps",
          "Gentle movement like walking or stretching",
          "Iron-rich foods to top up your energy",
        ],
        footerNote: "Wishing you a comfortable few days. 💜",
      };

    case "ovulation_started":
      return {
        subject: `${name} is in the fertile window 🌸`,
        preheader: "Ovulation is here — energy and mood often peak now.",
        emoji: "🌸",
        heading: "You're in your fertile window",
        accentColor: ACCENT.ovulation,
        paragraphs: [
          `Ovulation has started for ${name}. This is typically the brightest stretch of the cycle — energy, confidence and libido often peak.`,
          "If pregnancy is a goal, these are the most fertile days. If it isn't, take extra care.",
        ],
        bullets: [
          "Great time for social plans and big tasks",
          "You may feel a mild twinge or warmth",
          "Chance of conception is at its highest",
        ],
        footerNote: "Make the most of this energetic, refreshed phase! 🌟",
      };

    case "ovulation_ended":
      return {
        subject: `Ovulation has wrapped up for ${name} 🍃`,
        preheader: ctx.nextPeriodStart
          ? `Next cycle expected around ${prettyDate(ctx.nextPeriodStart)}.`
          : "Heading into the luteal phase now.",
        emoji: "🍃",
        heading: "Ovulation has wrapped up",
        accentColor: ACCENT.luteal,
        paragraphs: [
          `The fertile window has closed for ${name}, and the luteal phase is beginning.`,
          ctx.nextPeriodStart
            ? `Looking ahead, the next cycle is expected to start around ${prettyDate(
                ctx.nextPeriodStart,
              )}.`
            : "The next period will follow at the end of this phase.",
        ],
        bullets: [
          "Energy gradually winds down — that's normal",
          "Mood can feel a little more tangled toward the end",
          "Steady routines and good sleep help a lot",
        ],
        footerNote: "We'll keep you posted as the next cycle approaches.",
      };

    case "phase_started":
      // Generic phase entry (follicular or luteal), distinguished by accent/copy
      // handled by the caller passing a tailored context if desired.
      return {
        subject: `A new phase has begun for ${name} ✨`,
        preheader: "Your cycle has moved into a new phase.",
        emoji: "✨",
        heading: "A new phase has begun",
        accentColor: ACCENT.generic,
        paragraphs: [
          `${name}'s cycle has moved into a new phase. Your body's rhythm is shifting — a good moment to check in with how you feel.`,
        ],
        bullets: [],
        footerNote: "Peri is keeping track so you don't have to.",
      };
  }
}

// Sent once when a profile's tracking is first set up — confirms email delivery
// works and tells the owner what to expect.
export function buildWelcomeContent(ctx: EmailContext): EmailContent {
  const name = ctx.profileName;
  return {
    subject: `Peri is now tracking ${name}'s cycle 💜`,
    preheader: "You're all set — here's what we'll keep you posted about.",
    emoji: "💜",
    heading: "You're all set!",
    accentColor: ACCENT.generic,
    paragraphs: [
      `Tracking is live for ${name}. From now on Peri will watch the cycle and email you at the moments that matter.`,
      ctx.nextPeriodStart
        ? `Based on the dates you marked, the next period is expected around ${prettyDate(
            ctx.nextPeriodStart,
          )}.`
        : "Mark a few periods and predictions will get sharper with every cycle.",
    ],
    bullets: [
      "A heads-up a couple of days before each period",
      "The day a period starts",
      "When the fertile window opens and closes",
    ],
    footerNote: "You can switch any of these off in the app menu.",
  };
}

// Sent from the "Send me a test email" button so users can self-verify delivery.
export function buildTestEmailContent(): EmailContent {
  return {
    subject: "Your Peri emails are working 🎉",
    preheader: "This is a test — delivery is set up correctly.",
    emoji: "🎉",
    heading: "It works!",
    accentColor: ACCENT.generic,
    paragraphs: [
      "This is a test email from Peri. If you're reading it, notifications are reaching your inbox just fine.",
      "If you found this in Spam, mark it as “Not spam” so future cycle updates land in your inbox.",
    ],
    bullets: [],
    footerNote: "Nothing else to do — see you at your next cycle update.",
  };
}

// Tailored content for follicular / luteal phase-start emails.
export function buildPhaseStartContent(
  phaseId: PhaseId,
  ctx: EmailContext,
): EmailContent {
  const name = ctx.profileName;

  if (phaseId === "follicular") {
    return {
      subject: `${name} is entering the follicular phase 🌱`,
      preheader: "Estrogen is rising — energy and ideas build from here.",
      emoji: "🌱",
      heading: "Hello, follicular phase",
      accentColor: ACCENT.follicular,
      paragraphs: [
        `${name}'s period has passed and the follicular phase is here. Estrogen is climbing, so strength, focus and fresh ideas tend to build over the coming days.`,
        "A great window to start new things and tackle what needs momentum.",
      ],
      bullets: [
        "Energy and motivation on the rise",
        "Good time to plan and begin projects",
        "Endurance for workouts improves",
      ],
      footerNote: "Here's to a refreshed, productive stretch! 🌿",
    };
  }

  if (phaseId === "luteal") {
    return {
      subject: `${name} is entering the luteal phase 🌙`,
      preheader: "Time to wind down — small comforts go a long way now.",
      emoji: "🌙",
      heading: "Welcome to your luteal phase",
      accentColor: ACCENT.luteal,
      paragraphs: [
        `${name}'s cycle has moved into the luteal phase. Progesterone rises and then dips before the next period, so mood and energy can feel a little more tangled toward the end.`,
        "Be kind to yourself — this is a season for slowing down and self-care.",
      ],
      bullets: [
        "Prioritise rest and steady routines",
        "Watch for PMS: cravings, tenderness, low mood",
        "Magnesium-rich foods and gentle movement help",
      ],
      footerNote: "Take it easy — you've got this. 💜",
    };
  }

  return buildEmailContent("phase_started", ctx);
}
