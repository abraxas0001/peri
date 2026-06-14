import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { requireUserId } from "../auth.js";
import { getOwnedProfile } from "../lib/profiles.js";
import { getCyclesForProfile, replaceCyclesForProfile } from "../lib/cycles.js";
import { notifyProfileNow } from "../scheduler/engine.js";

const cycleSchema = z.object({
  cycleLength: z.number().int().min(0).max(365),
  periodLength: z.number().int().min(0).max(60),
  startDate: z.string().min(1),
});

const putSchema = z.object({
  cycles: z.array(cycleSchema).max(200),
});

export async function cycleRoutes(app: FastifyInstance) {
  // GET /profiles/:id/cycles — most-recent-first Cycle[] (the order the UI expects).
  app.get<{ Params: { id: string } }>(
    "/profiles/:id/cycles",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const profile = await getOwnedProfile(userId, request.params.id);
      if (!profile) return reply.code(404).send({ error: "Not found" });

      const cycles = await getCyclesForProfile(profile.id);
      return { cycles };
    },
  );

  // PUT /profiles/:id/cycles — replace the whole history (mirrors updateCycles).
  app.put<{ Params: { id: string } }>(
    "/profiles/:id/cycles",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const profile = await getOwnedProfile(userId, request.params.id);
      if (!profile) return reply.code(404).send({ error: "Not found" });

      const parsed = putSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const cycles = await replaceCyclesForProfile(
        profile.id,
        parsed.data.cycles,
      );

      // Fire-and-forget: detect phase changes from this edit and email the
      // owner immediately (idempotent — no duplicates on repeated saves).
      notifyProfileNow(profile.id).catch((err) =>
        request.log.error(err, "instant notification failed"),
      );

      return { cycles };
    },
  );

  // POST /profiles/:id/import — seed a profile from an exported peri.json (or any
  // {cycles:[...]} payload). Used for the one-time local -> first-profile migration.
  app.post<{ Params: { id: string } }>(
    "/profiles/:id/import",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const profile = await getOwnedProfile(userId, request.params.id);
      if (!profile) return reply.code(404).send({ error: "Not found" });

      const parsed = putSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const cycles = await replaceCyclesForProfile(
        profile.id,
        parsed.data.cycles,
      );

      notifyProfileNow(profile.id).catch((err) =>
        request.log.error(err, "instant notification failed"),
      );

      return { cycles };
    },
  );
}
