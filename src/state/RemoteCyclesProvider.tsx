import { ReactNode, useContext, useEffect, useState } from "react";
import { Preferences } from "@capacitor/preferences";

import type { Cycle } from "../data/ICycle";
import { getMaxStoredCountOfCycles } from "@peri/core";
import {
  ApiContext,
  CyclesContext,
  ProfileContext,
  SettingsContext,
} from "./Context";
import { useNotificationsSync } from "./useNotificationsSync";

interface RemoteCyclesProviderProps {
  children: ReactNode;
}

const cacheKey = (profileId: string) => `cycles:${profileId}`;

// Cycle data backed by the API, scoped to the active profile, with a
// write-through Preferences cache so the last-known data renders instantly and
// offline.
export const RemoteCyclesProvider = ({
  children,
}: RemoteCyclesProviderProps) => {
  const { api } = useContext(ApiContext);
  const { activeProfileId } = useContext(ProfileContext);
  const { maxNumberOfDisplayedCycles } = useContext(SettingsContext);
  const [cycles, setCycles] = useState<Cycle[]>([]);

  useNotificationsSync(cycles);

  useEffect(() => {
    if (!activeProfileId) {
      setCycles([]);
      return;
    }

    let cancelled = false;

    // 1) Render the cached copy immediately.
    Preferences.get({ key: cacheKey(activeProfileId) })
      .then(({ value }) => {
        if (!cancelled && value) {
          setCycles(JSON.parse(value) as Cycle[]);
        }
      })
      .catch(() => undefined);

    // 2) Then reconcile with the server.
    api
      .getCycles(activeProfileId)
      .then((fresh) => {
        if (cancelled) return;
        setCycles(fresh);
        Preferences.set({
          key: cacheKey(activeProfileId),
          value: JSON.stringify(fresh),
        }).catch(() => undefined);
      })
      .catch((err) => console.error("Failed to load cycles", err));

    return () => {
      cancelled = true;
    };
  }, [activeProfileId, api]);

  const updateCycles = (newCycles: Cycle[]) => {
    const sliced = newCycles.slice(
      0,
      getMaxStoredCountOfCycles(maxNumberOfDisplayedCycles),
    );
    setCycles(sliced); // optimistic

    if (!activeProfileId) return;

    Preferences.set({
      key: cacheKey(activeProfileId),
      value: JSON.stringify(sliced),
    }).catch(() => undefined);

    api
      .putCycles(activeProfileId, sliced)
      .catch((err) => console.error("Failed to save cycles", err));
  };

  return (
    <CyclesContext.Provider value={{ cycles, updateCycles }}>
      {children}
    </CyclesContext.Provider>
  );
};
