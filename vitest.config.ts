/// <reference types="vitest" />
import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vitest/config";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  resolve: {
    alias: {
      "@peri/core": fileURLToPath(
        new URL("./packages/peri-core/src/index.ts", import.meta.url),
      ),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    // Restore original implementations between tests. Vitest 4 no longer
    // isolates spies on module exports the way v2 did, so the AppVersion tests'
    // sequential `mockReturnValueOnce` setups must start clean each test.
    restoreMocks: true,
  },
}));
