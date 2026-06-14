import { prisma } from "../db.js";

// Fetch a profile only if it belongs to the given user. Returns null otherwise,
// which routes translate into a 404 (avoids leaking existence of others' data).
export async function getOwnedProfile(userId: string, profileId: string) {
  const profile = await prisma.profile.findFirst({
    where: { id: profileId, userId },
  });
  return profile;
}

// Public shape of a profile returned to the client.
export function serializeProfile(profile: {
  id: string;
  name: string;
  color: string | null;
  timezone: string;
  maxDisplayedCycles: number;
  notifyPeriod: boolean;
  notifyOvulation: boolean;
  notifyPhaseChange: boolean;
  isDefault: boolean;
}) {
  return {
    id: profile.id,
    name: profile.name,
    color: profile.color,
    timezone: profile.timezone,
    maxDisplayedCycles: profile.maxDisplayedCycles,
    notifyPeriod: profile.notifyPeriod,
    notifyOvulation: profile.notifyOvulation,
    notifyPhaseChange: profile.notifyPhaseChange,
    isDefault: profile.isDefault,
  };
}
