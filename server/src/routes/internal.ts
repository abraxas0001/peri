import type { FastifyInstance } from "fastify";

import { env } from "../env.js";
import { runScheduler } from "../scheduler/engine.js";

// POST /internal/run-scheduler — triggered by Railway Cron (hourly). Protected by
// a shared secret rather than Clerk auth, since it's a machine-to-machine call.
export async function internalRoutes(app: FastifyInstance) {
  app.post("/internal/run-scheduler", async (request, reply) => {
    if (!env.SCHEDULER_SECRET) {
      return reply.code(501).send({ error: "Scheduler secret not configured" });
    }

    const provided =
      (request.headers["x-scheduler-secret"] as string | undefined) ?? "";
    if (provided !== env.SCHEDULER_SECRET) {
      return reply.code(401).send({ error: "Unauthorized" });
    }

    const result = await runScheduler();
    return result;
  });
}
