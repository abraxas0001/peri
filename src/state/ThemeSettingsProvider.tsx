import { ReactNode, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { storage } from "../data/Storage";
import { removePendingNotifications } from "../utils/notifications";
import { ThemeContext, SettingsContext } from "./Context";

function applyThemeMeta(theme: string) {
  const metaStatusBarColorAndroid = document.querySelector(
    "meta[name=theme-color]",
  );
  if (metaStatusBarColorAndroid) {
    metaStatusBarColorAndroid.setAttribute(
      "content",
      theme === "basic" ? "#eae7ff" : "#1f1f1f",
    );
  }
  const metaStatusBarColorIOS = document.querySelector(
    "meta[name=apple-mobile-web-app-status-bar-style]",
  );
  if (metaStatusBarColorIOS) {
    metaStatusBarColorIOS.setAttribute(
      "content",
      theme === "basic" ? "default" : "black",
    );
  }
}

interface ThemeSettingsProviderProps {
  theme?: string;
  children: ReactNode;
}

// Device-local preferences (theme, language, notification toggle, displayed
// cycle count). Shared by both local and account modes. Cycle-dependent
// notification *scheduling* lives in the cycles providers.
export const ThemeSettingsProvider = ({
  theme: initialTheme,
  children,
}: ThemeSettingsProviderProps) => {
  const { i18n } = useTranslation();
  const [theme, setTheme] = useState(initialTheme ?? "basic");
  const [notificationEnabled, setNotificationEnabled] = useState(false);
  const [maxNumberOfDisplayedCycles, setMaxNumberOfDisplayedCycles] =
    useState(6);

  const changeLanguage = useCallback(
    (lng: string) => {
      i18n.changeLanguage(lng).catch((err) => console.error(err));
    },
    [i18n],
  );

  const updateTheme = useCallback((newTheme: string) => {
    if (newTheme === "light") {
      newTheme = "basic";
    }
    setTheme(newTheme);
    storage.set.theme(newTheme).catch((err) => console.error(err));
    applyThemeMeta(newTheme);
  }, []);

  const updateNotificationEnabled = useCallback(async (newStatus: boolean) => {
    try {
      setNotificationEnabled(newStatus);
      await storage.set.isNotificationEnabled(newStatus);
      // Scheduling happens in the cycles provider effect; here we only need to
      // clear pending notifications when turning the feature off.
      if (!newStatus) {
        await removePendingNotifications();
      }
    } catch (err) {
      console.error("Error updating notification status", err);
    }
  }, []);

  const updateMaxNumberOfDisplayedCycles = useCallback(
    async (newValue: number) => {
      try {
        setMaxNumberOfDisplayedCycles(newValue);
        await storage.set.maxNumberOfDisplayedCycles(newValue);
      } catch (err) {
        console.error(err);
      }
    },
    [],
  );

  // Initial load of device preferences.
  useEffect(() => {
    storage.get
      .language()
      .then((res) => changeLanguage(res))
      .catch((err) =>
        console.error(`Can't get language ${(err as Error).message}`),
      );

    storage.get
      .theme()
      .then(setTheme)
      .catch((err) => {
        console.error(`Can't get theme ${(err as Error).message}`);
        storage.set.theme(theme).catch((e) => console.error(e));
      });

    storage.get
      .isNotificationEnabled()
      .then(setNotificationEnabled)
      .catch((err) => {
        console.error(
          `Can't get notifications status ${(err as Error).message}`,
        );
        storage.set.isNotificationEnabled(false).catch((e) => console.error(e));
      });

    storage.get.lastNotificationId().catch((err) => {
      console.error(`Can't get lastNotificationId ${(err as Error).message}`);
      storage.set.lastNotificationId(0).catch((e) => console.error(e));
    });

    storage.get
      .maxNumberOfDisplayedCycles()
      .then(setMaxNumberOfDisplayedCycles)
      .catch((err) => {
        console.error(`Can't get maxDisplayedCycles ${(err as Error).message}`);
        storage.set
          .maxNumberOfDisplayedCycles(maxNumberOfDisplayedCycles)
          .catch((e) => console.error(e));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [changeLanguage]);

  return (
    <ThemeContext.Provider value={{ theme, updateTheme }}>
      <SettingsContext.Provider
        value={{
          notificationEnabled,
          updateNotificationEnabled: (newStatus) => {
            updateNotificationEnabled(newStatus).catch((err) =>
              console.error(err),
            );
          },
          maxNumberOfDisplayedCycles,
          updateMaxNumberOfDisplayedCycles: (newValue) => {
            updateMaxNumberOfDisplayedCycles(newValue).catch((err) =>
              console.error(err),
            );
          },
        }}
      >
        {children}
      </SettingsContext.Provider>
    </ThemeContext.Provider>
  );
};
