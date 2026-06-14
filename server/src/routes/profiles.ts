import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { ensureUser, requireUserId } from "../auth.js";
import { prisma } from "../db.js";
import { getOwnedProfile, serializeProfile } from "../lib/profiles.js";

const createSchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().trim().max(32).optional(),
  timezone: z.string().trim().max(64).optional(),
});

const updateSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  color: z.string().trim().max(32).nullable().optional(),
  timezone: z.string().trim().max(64).optional(),
  maxDisplayedCycles: z.number().int().min(1).max(48).optional(),
  notifyPeriod: z.boolean().optional(),
  notifyOvulation: z.boolean().optional(),
  notifyPhaseChange: z.boolean().optional(),
});

export async function profileRoutes(app: FastifyInstance) {
  // POST /profiles — the "+ add profile" button.
  app.post("/profiles", async (request, reply) => {
    const userId = requireUserId(request, reply);
    if (!userId) return;
    await ensureUser(userId);

    const parsed = createSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: parsed.error.flatten() });
    }

    const profile = await prisma.profile.create({
      data: {
        userId,
        name: parsed.data.name,
        color: parsed.data.color,
        timezone: parsed.data.timezone ?? "UTC",
      },
    });

    return reply.code(201).send(serializeProfile(profile));
  });

  // GET /profiles/:id
  app.get<{ Params: { id: string } }>(
    "/profiles/:id",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const profile = await getOwnedProfile(userId, request.params.id);
      if (!profile) return reply.code(404).send({ error: "Not found" });

      return serializeProfile(profile);
    },
  );

  // PATCH /profiles/:id — rename, timezone, notification prefs, display count.
  app.patch<{ Params: { id: string } }>(
    "/profiles/:id",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const owned = await getOwnedProfile(userId, request.params.id);
      if (!owned) return reply.code(404).send({ error: "Not found" });

      const parsed = updateSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({ error: parsed.error.flatten() });
      }

      const profile = await prisma.profile.update({
        where: { id: owned.id },
        data: parsed.data,
      });

      return serializeProfile(profile);
    },
  );

  // DELETE /profiles/:id — cascade-deletes cycles + notification state.
  app.delete<{ Params: { id: string } }>(
    "/profiles/:id",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const owned = await getOwnedProfile(userId, request.params.id);
      if (!owned) return reply.code(404).send({ error: "Not found" });

      // Don't allow deleting the last remaining profile.
      const count = await prisma.profile.count({ where: { userId } });
      if (count <= 1) {
        return reply
          .code(400)
          .send({ error: "Cannot delete your only profile" });
      }

      await prisma.profile.delete({ where: { id: owned.id } });
      return reply.code(204).send();
    },
  );
}
