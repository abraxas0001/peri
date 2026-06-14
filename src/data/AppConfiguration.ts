import { isPlatform } from "@ionic/core";

function isPlatformAndroid() {
  return (
    isPlatform("android") &&
    isPlatform("mobile") &&
    !isPlatform("mobileweb") &&
    !isPlatform("pwa")
  );
}

const clerkPublishableKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY || "";

export const configuration = {
  app: {
    version: import.meta.env.VITE_APP_VERSION || "",
  },
  api: {
    // Base URL of the Peri backend. Empty in pure-local mode.
    baseUrl: import.meta.env.VITE_API_URL || "",
  },
  auth: {
    clerkPublishableKey,
  },
  features: {
    useCustomVersionUpdate:
      import.meta.env.VITE_FEATURE_USE_CUSTOM_VERSION_UPDATE === "true",
    demoMode: import.meta.env.VITE_FEATURE_DEMO_MODE === "true",
    betaLanguages: import.meta.env.VITE_FEATURE_BETA_LANGUAGES === "true",
    notifications:
      isPlatformAndroid() &&
      import.meta.env.VITE_FEATURE_NOTIFICATIONS === "true",
    // Account mode (Clerk auth + cloud sync + multi-profile) is enabled only
    // when a Clerk publishable key is provided. Otherwise the app runs in the
    // original offline, device-local mode.
    auth: clerkPublishableKey.length > 0,
  },
};
