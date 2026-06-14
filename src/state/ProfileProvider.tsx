import { ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { Preferences } from "@capacitor/preferences";

import type {
  CreateProfileInput,
  Profile,
  UpdateProfileInput,
} from "../data/IProfile";
import { ApiContext, ProfileContext } from "./Context";

const ACTIVE_PROFILE_KEY = "activeProfileId";

interface ProfileProviderProps {
  children: ReactNode;
}

function pickDefaultProfileId(
  profiles: Profile[],
  preferredId: string | null,
): string | null {
  if (preferredId && profiles.some((p) => p.id === preferredId)) {
    return preferredId;
  }
  return profiles.find((p) => p.isDefault)?.id ?? profiles[0]?.id ?? null;
}

// Loads the account's profiles from the API and tracks the active one. The
// remembered active profile is persisted so it survives reloads.
export const ProfileProvider = ({ children }: ProfileProviderProps) => {
  const { api } = useContext(ApiContext);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const me = await api.getMe();
      const stored = (await Preferences.get({ key: ACTIVE_PROFILE_KEY })).value;
      setProfiles(me.profiles);
      setActiveProfileId((current) =>
        pickDefaultProfileId(me.profiles, current ?? stored),
      );
    } catch (err) {
      console.error("Failed to load profiles", err);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const persistActive = (id: string | null) => {
    if (id) {
      Preferences.set({ key: ACTIVE_PROFILE_KEY, value: id }).catch((err) =>
        console.error(err),
      );
    }
  };

  const setActiveProfile = (id: string) => {
    setActiveProfileId(id);
    persistActive(id);
  };

  const addProfile = async (input: CreateProfileInput) => {
    try {
      const created = await api.createProfile(input);
      setProfiles((prev) => [...prev, created]);
      setActiveProfile(created.id);
      return created;
    } catch (err) {
      console.error("Failed to create profile", err);
      return null;
    }
  };

  const updateProfile = async (id: string, patch: UpdateProfileInput) => {
    try {
      const updated = await api.updateProfile(id, patch);
      setProfiles((prev) => prev.map((p) => (p.id === id ? updated : p)));
    } catch (err) {
      console.error("Failed to update profile", err);
    }
  };

  const deleteProfile = async (id: string) => {
    try {
      await api.deleteProfile(id);
      setProfiles((prev) => {
        const next = prev.filter((p) => p.id !== id);
        if (activeProfileId === id) {
          const fallback = pickDefaultProfileId(next, null);
          setActiveProfileId(fallback);
          persistActive(fallback);
        }
        return next;
      });
    } catch (err) {
      console.error("Failed to delete profile", err);
    }
  };

  const activeProfile = profiles.find((p) => p.id === activeProfileId) ?? null;

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        activeProfileId,
        activeProfile,
        loading,
        setActiveProfile,
        addProfile,
        updateProfile,
        deleteProfile,
        refresh,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
};
