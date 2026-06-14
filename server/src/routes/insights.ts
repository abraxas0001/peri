import type { FastifyInstance } from "fastify";

import { requireUserId } from "../auth.js";
import { getOwnedProfile } from "../lib/profiles.js";
import { getCyclesForProfile } from "../lib/cycles.js";
import { computeInsights } from "../lib/insights.js";

export async function insightRoutes(app: FastifyInstance) {
  // GET /profiles/:id/insights — server-computed phase/ovulation/forecast facts,
  // in the profile's timezone. The dashboard and the emails share this output.
  app.get<{ Params: { id: string } }>(
    "/profiles/:id/insights",
    async (request, reply) => {
      const userId = requireUserId(request, reply);
      if (!userId) return;

      const profile = await getOwnedProfile(userId, request.params.id);
      if (!profile) return reply.code(404).send({ error: "Not found" });

      const cycles = await getCyclesForProfile(profile.id);
      const insights = computeInsights(
        cycles,
        profile.maxDisplayedCycles,
        profile.timezone,
      );

      return insights;
    },
  );
}
