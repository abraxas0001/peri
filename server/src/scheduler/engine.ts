import { format } from "date-fns";
import { utcToZonedTime } from "date-fns-tz";
import type { PhaseId } from "@peri/core";

import { env } from "../env.js";
import { prisma } from "../db.js";
import { rowsToCycles } from "../lib/cycles.js";
import { computeInsights, todayInTimezone } from "../lib/insights.js";
import { decideEmails } from "./transitions.js";
import {
  buildEmailContent,
  buildPhaseStartContent,
  buildWelcomeContent,
  type EmailContext,
} from "../email/phaseCopy.js";
import { renderEmailHtml, renderEmailText } from "../email/templates.js";
import { getLogoAttachment } from "../email/logo.js";
import { sendEmail } from "../email/transport.js";

export interface SchedulerResult {
  processed: number;
  sent: number;
  skipped: number;
}

export interface SchedulerOptions {
  // Bypass the local-morning-hour gate (used by the CLI and instant triggers).
  force?: boolean;
}

type ProfileWithData = {
  id: string;
  name: string;
  timezone: string;
  maxDisplayedCycles: number;
  notifyPeriod: boolean;
  notifyOvulation: boolean;
  notifyPhaseChange: boolean;
  cycles: {
    cycleLength: number;
    periodLength: number;
    startDate: string;
    position: number;
  }[];
  notificationState: {
    lastPhaseId: string | null;
    lastPhaseStartDate: string | null;
    lastNotifiedOn: string | null;
  } | null;
};

function localHour(now: Date, timezone: string): number {
  try {
    return utcToZonedTime(now, timezone).getHours();
  } catch {
    return now.getHours();
  }
}

// Process one profile: detect transitions since the last observation and send
// the corresponding emails exactly once. Returns how many emails were sent.
async function processProfile(
  profile: ProfileWithData,
  ownerEmail: string,
  now: Date,
): Promise<number> {
  let sent = 0;

  const cycles = rowsToCycles(profile.cycles);
  if (cycles.length === 0) return 0;

  const insights = computeInsights(
    cycles,
    profile.maxDisplayedCycles,
    profile.timezone,
    now,
  );
  const today = format(todayInTimezone(profile.timezone, now), "yyyy-MM-dd");
  const currentCycleStart = cycles[0]?.startDate ?? null;

  const ctx: EmailContext = {
    profileName: profile.name,
    nextPeriodStart: insights.nextPeriodStart,
    leadDays: env.PERIOD_REMINDER_LEAD_DAYS,
  };

  // First observation for this profile → record state and send a one-time
  // welcome email (confirms delivery works and sets expectations).
  if (!profile.notificationState) {
    await prisma.notificationState.create({
      data: {
        profileId: profile.id,
        lastPhaseId: insights.phaseId,
        lastPhaseStartDate: currentCycleStart,
        lastNotifiedOn: today,
      },
    });

    const alreadyWelcomed = await prisma.notificationLog.findFirst({
      where: { profileId: profile.id, type: "welcome" },
    });
    if (!alreadyWelcomed) {
      const content = buildWelcomeContent(ctx);
      let ok = false;
      try {
        ok = await sendEmail({
          to: ownerEmail,
          subject: content.subject,
          html: renderEmailHtml(content),
          text: renderEmailText(content),
          attachments: [getLogoAttachment()],
        });
      } catch (err) {
        console.error(`[email] welcome send failed for ${ownerEmail}:`, err);
      }
      await prisma.notificationLog.create({
        data: {
          profileId: profile.id,
          type: "welcome",
          phaseId: insights.phaseId,
          meta: { to: ownerEmail, sent: ok },
        },
      });
      if (ok) sent += 1;
    }
    return sent;
  }

  const plans = decideEmails({
    prevPhaseId: profile.notificationState.lastPhaseId as PhaseId | null,
    currentPhaseId: insights.phaseId,
    daysBeforePeriod: insights.daysBeforePeriod,
    leadDays: env.PERIOD_REMINDER_LEAD_DAYS,
  });

  for (const plan of plans) {
    // Respect this profile's per-type email preference.
    if (!profile[plan.toggle]) continue;

    // Idempotency: never send the same (type, phase, cycle) twice.
    const already = await prisma.notificationLog.findFirst({
      where: {
        profileId: profile.id,
        type: plan.type,
        phaseId: plan.phaseId,
        meta: { path: ["cycleStart"], equals: currentCycleStart },
      },
    });
    if (already) continue;

    const content =
      plan.type === "phase_started"
        ? buildPhaseStartContent(plan.phaseId, ctx)
        : buildEmailContent(plan.type, ctx);

    let ok = false;
    try {
      ok = await sendEmail({
        to: ownerEmail,
        subject: content.subject,
        html: renderEmailHtml(content),
        text: renderEmailText(content),
        attachments: [getLogoAttachment()],
      });
    } catch (err) {
      console.error(`[email] send failed for ${ownerEmail}:`, err);
    }

    await prisma.notificationLog.create({
      data: {
        profileId: profile.id,
        type: plan.type,
        phaseId: plan.phaseId,
        meta: { cycleStart: currentCycleStart, to: ownerEmail, sent: ok },
      },
    });

    if (ok) sent += 1;
  }

  // Advance the observed phase for the next run.
  await prisma.notificationState.update({
    where: { profileId: profile.id },
    data: {
      lastPhaseId: insights.phaseId,
      lastPhaseStartDate: currentCycleStart,
      lastNotifiedOn: today,
    },
  });

  return sent;
}

// The full email engine: per-profile, timezone-aware phase-transition detection
// reusing @peri/core, with idempotent sends. Safe to run repeatedly.
export async function runScheduler(
  now: Date = new Date(),
  options: SchedulerOptions = {},
): Promise<SchedulerResult> {
  const result: SchedulerResult = { processed: 0, sent: 0, skipped: 0 };

  const users = await prisma.user.findMany({
    include: {
      profiles: {
        include: {
          cycles: { orderBy: { position: "asc" } },
          notificationState: true,
        },
      },
    },
  });

  for (const user of users) {
    if (!user.emailOptIn) {
      result.skipped += user.profiles.length;
      continue;
    }

    for (const profile of user.profiles) {
      // Only deliver during the recipient's local morning (unless forced).
      if (
        !options.force &&
        localHour(now, profile.timezone) !== env.NOTIFY_SEND_HOUR
      ) {
        result.skipped += 1;
        continue;
      }

      result.sent += await processProfile(profile, user.email, now);
      result.processed += 1;
    }
  }

  return result;
}

// Instant, event-driven processing for a single profile — called right after the
// user saves cycle changes, so "I marked my period" produces an email within
// seconds instead of waiting for the next morning's scheduler run. All
// idempotency guards still apply.
export async function notifyProfileNow(profileId: string): Promise<number> {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    include: {
      cycles: { orderBy: { position: "asc" } },
      notificationState: true,
      user: true,
    },
  });

  if (!profile || !profile.user.emailOptIn) return 0;

  return processProfile(profile, profile.user.email, new Date());
}
