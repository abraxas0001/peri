// IMPORTANT: load environment variables before importing @clerk/fastify, which
// instantiates its clerkClient singleton from process.env at import time.
import "dotenv/config";
import { pathToFileURL } from "node:url";
import Fastify from "fastify";
import cors from "@fastify/cors";
import rawBody from "fastify-raw-body";
import { clerkPlugin } from "@clerk/fastify";
import cron from "node-cron";

import { env, corsOrigins, isEmailConfigured } from "./env.js";
import { prisma } from "./db.js";
import { meRoutes } from "./routes/me.js";
import { profileRoutes } from "./routes/profiles.js";
import { cycleRoutes } from "./routes/cycles.js";
import { insightRoutes } from "./routes/insights.js";
import { webhookRoutes } from "./routes/webhooks.js";
import { internalRoutes } from "./routes/internal.js";
import { runScheduler } from "./scheduler/engine.js";

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "production" ? "info" : "debug",
    },
  });

  // Raw body (needed for Svix webhook signature verification). Opt-in per route
  // via `config: { rawBody: true }`.
  await app.register(rawBody, {
    field: "rawBody",
    global: false,
    encoding: "utf8",
    runFirst: true,
  });

  await app.register(cors, {
    origin: corsOrigins,
    credentials: true,
  });

  // Clerk auth: makes getAuth(request) available in handlers.
  await app.register(clerkPlugin, {
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
  });

  // Health check (no auth).
  app.get("/health", async () => ({
    ok: true,
    emailConfigured: isEmailConfigured,
    env: env.NODE_ENV,
  }));

  await app.register(meRoutes);
  await app.register(profileRoutes);
  await app.register(cycleRoutes);
  await app.register(insightRoutes);
  await app.register(webhookRoutes);
  await app.register(internalRoutes);

  return app;
}

async function start() {
  const app = await buildApp();

  // Optional in-process hourly scheduler (for single-instance hosts without a
  // platform cron). Production typically calls /internal/run-scheduler instead.
  if (env.SCHEDULER_IN_PROCESS) {
    cron.schedule("0 * * * *", () => {
      runScheduler()
        .then((r) => app.log.info({ scheduler: r }, "scheduler run complete"))
        .catch((err) => app.log.error(err, "scheduler run failed"));
    });
    app.log.info("In-process hourly scheduler enabled");
  }

  try {
    await app.listen({ port: env.PORT, host: env.HOST });
  } catch (err) {
    app.log.error(err);
    await prisma.$disconnect();
    process.exit(1);
  }
}

// Only auto-start when run directly (not when imported by tests).
const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMain) {
  void start();
}
