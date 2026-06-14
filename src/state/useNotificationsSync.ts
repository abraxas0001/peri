import { useContext, useEffect } from "react";

import type { Cycle } from "../data/ICycle";
import { configuration } from "../data/AppConfiguration";
import { SettingsContext } from "./Context";
import {
  requestPermission,
  clearAllDeliveredNotifications,
  removePendingNotifications,
  createNotifications,
} from "../utils/notifications";

async function refresh(cycles: Cycle[], maxDisplayedCycles: number) {
  await clearAllDeliveredNotifications();
  await removePendingNotifications();
  await createNotifications(cycles, maxDisplayedCycles);
}

// Keeps on-device (Android) local notifications in sync with the current cycles.
// Ported verbatim from the original App effects. Email notifications (Stage 3)
// are independent and handled server-side.
export function useNotificationsSync(cycles: Cycle[]) {
  const { notificationEnabled, maxNumberOfDisplayedCycles } =
    useContext(SettingsContext);

  useEffect(() => {
    if (!configuration.features.notifications || !notificationEnabled) {
      return;
    }
    requestPermission().catch((err) => {
      console.error("Error request permission notifications", err);
    });
  }, [notificationEnabled]);

  useEffect(() => {
    if (
      !notificationEnabled ||
      cycles.length === 0 ||
      !configuration.features.notifications
    ) {
      return;
    }
    refresh(cycles, maxNumberOfDisplayedCycles).catch((err) => {
      console.error("Error update notifications", err);
    });
  }, [notificationEnabled, cycles, maxNumberOfDisplayedCycles]);
}
