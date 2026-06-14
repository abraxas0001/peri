import type { FastifyReply, FastifyRequest } from "fastify";
import { getAuth, clerkClient } from "@clerk/fastify";

import { prisma } from "./db.js";

// Returns the authenticated Clerk userId, or replies 401 and returns null.
export function requireUserId(
  request: FastifyRequest,
  reply: FastifyReply,
): string | null {
  const { userId } = getAuth(request);
  if (!userId) {
    reply.code(401).send({ error: "Unauthorized" });
    return null;
  }
  return userId;
}

// Extract the primary (or first) email from a Clerk user record.
function primaryEmail(user: {
  primaryEmailAddressId: string | null;
  emailAddresses: { id: string; emailAddress: string }[];
}): string | null {
  const primary = user.emailAddresses.find(
    (e) => e.id === user.primaryEmailAddressId,
  );
  return primary?.emailAddress ?? user.emailAddresses[0]?.emailAddress ?? null;
}

// Lazily provision the User row in our database on first authenticated request.
// This removes the hard dependency on the Clerk webhook for sign-up; the webhook
// (Stage 1, optional) still handles deletions and keeps email in sync.
// Also guarantees every user has at least one (default) profile.
export async function ensureUser(userId: string) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    include: { profiles: true },
  });

  if (existing) {
    return existing;
  }

  // New user: fetch their email/language from Clerk and create the row plus a
  // default profile so the single-profile flow works immediately.
  const clerkUser = await clerkClient.users.getUser(userId);
  const email = primaryEmail(clerkUser) ?? `${userId}@no-email.local`;

  return prisma.user.create({
    data: {
      id: userId,
      email,
      profiles: {
        create: {
          name: clerkUser.firstName ?? "Me",
          isDefault: true,
        },
      },
    },
    include: { profiles: true },
  });
}
