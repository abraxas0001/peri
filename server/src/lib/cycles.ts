import type { Cycle } from "@peri/core";

import { prisma } from "../db.js";

// DB cycle rows carry a `position` (0 = most recent). The app's domain model is
// a plain most-recent-first Cycle[]. These helpers convert between the two.

type CycleRow = {
  cycleLength: number;
  periodLength: number;
  startDate: string;
  position: number;
};

export function rowsToCycles(rows: CycleRow[]): Cycle[] {
  return [...rows]
    .sort((a, b) => a.position - b.position)
    .map(({ cycleLength, periodLength, startDate }) => ({
      cycleLength,
      periodLength,
      startDate,
    }));
}

export async function getCyclesForProfile(profileId: string): Promise<Cycle[]> {
  const rows = await prisma.cycle.findMany({
    where: { profileId },
    orderBy: { position: "asc" },
  });
  return rowsToCycles(rows);
}

// Replace the entire cycle history for a profile (mirrors the app's
// `updateCycles`, which always rewrites the whole array). Done in a transaction.
export async function replaceCyclesForProfile(
  profileId: string,
  cycles: Cycle[],
): Promise<Cycle[]> {
  await prisma.$transaction([
    prisma.cycle.deleteMany({ where: { profileId } }),
    prisma.cycle.createMany({
      data: cycles.map((cycle, index) => ({
        profileId,
        cycleLength: cycle.cycleLength,
        periodLength: cycle.periodLength,
        startDate: cycle.startDate,
        position: index,
      })),
    }),
  ]);

  return cycles;
}
