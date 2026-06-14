// Seed script: creates a demo user with several profiles, each parked in a
// different cycle phase, so the email engine and UI can be exercised without
// real data. Run with: npm run seed  (inside server/)
import { format, startOfToday, subDays } from "date-fns";

import { prisma } from "../src/db.js";
import type { Cycle } from "@peri/core";

const DEMO_USER_ID = "user_demo_seed";
const DEMO_EMAIL = process.env.SEED_EMAIL ?? "demo@peri.local";

// Build 6 back-to-back 28-day cycles whose current cycle started
// `startedDaysAgo` days ago — i.e. day-of-cycle is startedDaysAgo + 1.
function buildCycles(startedDaysAgo: number): Cycle[] {
  const cycles: Cycle[] = [];
  let date = subDays(startOfToday(), startedDaysAgo);
  for (let i = 0; i < 6; i++) {
    cycles.push({
      cycleLength: 28,
      periodLength: 6,
      startDate: format(date, "yyyy-MM-dd"),
    });
    date = subDays(date, 28);
  }
  cycles[0].cycleLength = 0;
  return cycles;
}

// startedDaysAgo chosen to land each profile in a distinct phase.
const PROFILE_FIXTURES = [
  { name: "Me", phase: "menstrual", startedDaysAgo: 2 },
  { name: "Sister", phase: "follicular", startedDaysAgo: 8 },
  { name: "Partner", phase: "ovulation", startedDaysAgo: 13 },
  { name: "Friend", phase: "luteal", startedDaysAgo: 23 },
] as const;

async function main() {
  // Reset demo data.
  await prisma.user.deleteMany({ where: { id: DEMO_USER_ID } });

  const user = await prisma.user.create({
    data: { id: DEMO_USER_ID, email: DEMO_EMAIL, language: "en" },
  });

  for (const [index, fixture] of PROFILE_FIXTURES.entries()) {
    const cycles = buildCycles(fixture.startedDaysAgo);
    await prisma.profile.create({
      data: {
        userId: user.id,
        name: fixture.name,
        isDefault: index === 0,
        timezone: "Asia/Kolkata",
        cycles: {
          create: cycles.map((c, position) => ({
            cycleLength: c.cycleLength,
            periodLength: c.periodLength,
            startDate: c.startDate,
            position,
          })),
        },
      },
    });
  }

  console.log(
    `Seeded user ${DEMO_EMAIL} with ${PROFILE_FIXTURES.length} profiles.`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
