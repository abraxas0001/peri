import { ReactNode, useContext, useEffect, useState } from "react";

import type { Cycle } from "../data/ICycle";
import { storage } from "../data/Storage";
import { getMaxStoredCountOfCycles } from "@peri/core";
import { CyclesContext, SettingsContext } from "./Context";
import { useNotificationsSync } from "./useNotificationsSync";

interface LocalCyclesProviderProps {
  children: ReactNode;
}

// Device-local cycle storage — the original offline behavior. Used when account
// mode (Clerk) is not configured.
export const LocalCyclesProvider = ({ children }: LocalCyclesProviderProps) => {
  const [cycles, setCycles] = useState<Cycle[]>([]);
  const { maxNumberOfDisplayedCycles } = useContext(SettingsContext);

  useNotificationsSync(cycles);

  useEffect(() => {
    storage.get
      .cycles()
      .then(setCycles)
      .catch((err) =>
        console.error(`Can't get cycles ${(err as Error).message}`),
      );
  }, []);

  const updateCycles = (newCycles: Cycle[]) => {
    const sliced = newCycles.slice(
      0,
      getMaxStoredCountOfCycles(maxNumberOfDisplayedCycles),
    );
    setCycles(sliced);
    storage.set.cycles(sliced).catch((err) => console.error(err));
  };

  return (
    <CyclesContext.Provider value={{ cycles, updateCycles }}>
      {children}
    </CyclesContext.Provider>
  );
};
