/// <reference types="vitest" />
/// <reference types="vite/client" />
import path from "path";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // Use the hand-written public/site.webmanifest (linked in index.html)
      // instead of a generated second manifest.
      manifest: false,   
      devOptions: {
        enabled: false,
        navigateFallback: 'index.html',
        suppressWarnings: true,
        type: 'module',
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: "build",
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    exclude: ["node_modules", "tests-e2e"],
    coverage: {
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/test/**",
        "src/utils/test-utils.tsx",
        "src/index.tsx",
        "src/**/*.d.ts",
      ],
      // Floor enforced in CI (`npm run test:coverage`). Raise it, never lower it.
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 85 },
    },
  },
});
