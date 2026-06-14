import type { FastifyInstance } from "fastify";

import { ensureUser, requireUserId } from "../auth.js";
import { prisma } from "../db.js";
import { serializeProfile } from "../lib/profiles.js";
import { buildTestEmailContent } from "../email/phaseCopy.js";
import { renderEmailHtml, renderEmailText } from "../email/templates.js";
import { getLogoAttachment } from "../email/logo.js";
import { sendEmail } from "../email/transport.js";

// GET /me — the authenticated user plus all their profiles. Lazily provisions
// the user (and a default profile) on first call.
export async function meRoutes(app: FastifyInstance) {
  app.get("/me", async (request, reply) => {
    const userId = requireUserId(request, reply);
    if (!userId) return;

    const user = await ensureUser(userId);

    return {
      id: user.id,
      email: user.email,
      emailOptIn: user.emailOptIn,
      language: user.language,
      profiles: user.profiles
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
        .map(serializeProfile),
    };
  });

  // PATCH /me — update account-level settings (email opt-in, language).
  app.patch("/me", async (request, reply) => {
    const userId = requireUserId(request, reply);
    if (!userId) return;

    await ensureUser(userId);

    const body = (request.body ?? {}) as {
      emailOptIn?: boolean;
      language?: string;
    };

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        emailOptIn: body.emailOptIn,
        language: body.language,
      },
    });

    return {
      id: user.id,
      emailOptIn: user.emailOptIn,
      language: user.language,
    };
  });

  // POST /me/test-email — sends a test email to the account owner so they can
  // self-verify delivery (and rescue it from Spam if needed).
  app.post("/me/test-email", async (request, reply) => {
    const userId = requireUserId(request, reply);
    if (!userId) return;

    const user = await ensureUser(userId);
    const content = buildTestEmailContent();

    try {
      const sent = await sendEmail({
        to: user.email,
        subject: content.subject,
        html: renderEmailHtml(content),
        text: renderEmailText(content),
        attachments: [getLogoAttachment()],
      });
      return { sent, to: user.email };
    } catch (err) {
      request.log.error(err, "test email failed");
      return reply.code(502).send({ sent: false, to: user.email });
    }
  });
}
