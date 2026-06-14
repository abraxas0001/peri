/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_VERSION: string;
  readonly VITE_FEATURE_USE_CUSTOM_VERSION_UPDATE: string;
  readonly VITE_FEATURE_DEMO_MODE: string;
  readonly VITE_FEATURE_BETA_LANGUAGES: string;
  readonly VITE_FEATURE_NOTIFICATIONS: string;
  readonly VITE_CLERK_PUBLISHABLE_KEY: string;
  readonly VITE_API_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
