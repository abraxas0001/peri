import React from "react";
import { createRoot } from "react-dom/client";
import { ClerkProvider } from "@clerk/clerk-react";

import App from "./App";
import SignInScreen from "./auth/SignInScreen";
import { AuthGate } from "./auth/AuthGate";
import { ApiProvider } from "./auth/ApiProvider";
import { ThemeSettingsProvider } from "./state/ThemeSettingsProvider";
import { LocalCyclesProvider } from "./state/LocalCyclesProvider";
import { ProfileProvider } from "./state/ProfileProvider";
import { RemoteCyclesProvider } from "./state/RemoteCyclesProvider";

import { configuration } from "./data/AppConfiguration";
import { init as initTranslation } from "./utils/translation";
import { init as initDateTimeLocale } from "./utils/datetime";
import { migrateToTheNewStorage, storage } from "./data/Storage";

function applyThemeMeta(theme: string | undefined) {
  if (!theme) return;
  const android = document.querySelector("meta[name=theme-color]");
  if (android) {
    android.setAttribute("content", theme === "basic" ? "#eae7ff" : "#1f1f1f");
  }
  const ios = document.querySelector(
    "meta[name=apple-mobile-web-app-status-bar-style]",
  );
  if (ios) {
    ios.setAttribute("content", theme === "basic" ? "default" : "black");
  }
}

// Local (offline) mode — the original device-local behavior.
function LocalApp({ theme }: { theme?: string }): JSX.Element {
  return (
    <ThemeSettingsProvider theme={theme}>
      <LocalCyclesProvider>
        <App />
      </LocalCyclesProvider>
    </ThemeSettingsProvider>
  );
}

// Account mode — Clerk auth + cloud sync + multi-profile.
function AccountApp({ theme }: { theme?: string }): JSX.Element {
  return (
    <ClerkProvider
      publishableKey={configuration.auth.clerkPublishableKey}
      afterSignOutUrl="/"
    >
      <AuthGate fallback={<SignInScreen />}>
        <ApiProvider>
          <ThemeSettingsProvider theme={theme}>
            <ProfileProvider>
              <RemoteCyclesProvider>
                <App />
              </RemoteCyclesProvider>
            </ProfileProvider>
          </ThemeSettingsProvider>
        </ApiProvider>
      </AuthGate>
    </ClerkProvider>
  );
}

async function init() {
  await migrateToTheNewStorage();

  await initTranslation();
  await initDateTimeLocale();

  const container = document.getElementById("root");
  if (!container) {
    throw new Error("Can't find element in the document with id `root`");
  }

  // NOTE: We get a theme here to get rid of the blink due to React's
  //       lifecycle when the application starts.
  let theme: string | undefined;
  try {
    theme = await storage.get.theme();
    applyThemeMeta(theme);
  } catch (err) {
    console.error(`Can't get theme ${(err as Error).message}`);
  }

  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      {configuration.features.auth ? (
        <AccountApp theme={theme} />
      ) : (
        <LocalApp theme={theme} />
      )}
    </React.StrictMode>,
  );
}

init().catch((err) => console.error(err));
