import { fileURLToPath, URL } from "node:url";
import legacy from "@vitejs/plugin-legacy";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  plugins: [react(), legacy(), VitePWA({ registerType: "autoUpdate" })],
  resolve: {
    alias: {
      // Resolve the shared engine to its TypeScript source so Vite transpiles it
      // as part of the app build (no separate build step needed for dev).
      "@peri/core": fileURLToPath(
        new URL("./packages/peri-core/src/index.ts", import.meta.url),
      ),
    },
  },
}));
