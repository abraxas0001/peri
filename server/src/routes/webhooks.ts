import type { FastifyInstance } from "fastify";
import { Webhook } from "svix";

import { env } from "../env.js";
import { prisma } from "../db.js";

// Minimal shape of the Clerk webhook events we handle.
interface ClerkEvent {
  type: string;
  data: {
    id: string;
    email_addresses?: { id: string; email_address: string }[];
    primary_email_address_id?: string | null;
  };
}

function primaryEmail(data: ClerkEvent["data"]): string | null {
  const list = data.email_addresses ?? [];
  const primary = list.find((e) => e.id === data.primary_email_address_id);
  return primary?.email_address ?? list[0]?.email_address ?? null;
}

// POST /webhooks/clerk — Svix-verified. Keeps our User table in sync with Clerk
// (email updates) and cascade-deletes on account deletion. User creation is
// handled lazily on first request (see auth.ts), so this is optional.
export async function webhookRoutes(app: FastifyInstance) {
  app.post(
    "/webhooks/clerk",
    { config: { rawBody: true } },
    async (request, reply) => {
      if (!env.CLERK_WEBHOOK_SECRET) {
        return reply.code(501).send({ error: "Webhook secret not configured" });
      }

      const payload = request.rawBody;
      const headers = request.headers;

      if (typeof payload !== "string") {
        return reply.code(400).send({ error: "Missing raw body" });
      }

      let event: ClerkEvent;
      try {
        const wh = new Webhook(env.CLERK_WEBHOOK_SECRET);
        event = wh.verify(payload, {
          "svix-id": headers["svix-id"] as string,
          "svix-timestamp": headers["svix-timestamp"] as string,
          "svix-signature": headers["svix-signature"] as string,
        }) as ClerkEvent;
      } catch (err) {
        request.log.warn({ err }, "Clerk webhook verification failed");
        return reply.code(400).send({ error: "Invalid signature" });
      }

      switch (event.type) {
        case "user.deleted":
          await prisma.user
            .delete({ where: { id: event.data.id } })
            .catch(() => undefined); // already gone is fine
          break;
        case "user.updated":
        case "user.created": {
          const email = primaryEmail(event.data);
          if (email) {
            await prisma.user
              .update({
                where: { id: event.data.id },
                data: { email },
              })
              .catch(() => undefined); // user not provisioned yet → ignore
          }
          break;
        }
        default:
          break;
      }

      return { received: true };
    },
  );
}
