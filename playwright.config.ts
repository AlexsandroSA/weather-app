import { defineConfig, devices } from "@playwright/test";

// Not Vite's default 5173: a dev server you already run there has the real
// API URL, and reusing it would bypass the stubbed API every test relies on.
const PORT = 5199;
const BASE_URL = `http://localhost:${PORT}`;

/**
 * E2E tests run against the Vite dev server, started automatically.
 * The weather API is a fake host that every test stubs with page.route,
 * so no real API key or network is needed.
 * See https://playwright.dev/docs/test-configuration.
 */
export const E2E_API_URL = "https://weather-api.e2e.test/data/2.5";

export default defineConfig({
  testDir: "./tests-e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "html",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    // Keep timing stable: no animations (see docs/ANIMATIONS.md, section 9).
    contextOptions: { reducedMotion: "reduce" },
    // The service worker would cache responses across tests.
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Locally, drive the installed Google Chrome: no browser download needed.
        // CI installs Playwright's own Chromium (see pull_request.yml).
        channel: process.env.CI ? undefined : "chrome",
      },
    },
    // Opt-in (E2E_ALL_BROWSERS=1, after `npx playwright install firefox webkit`).
    ...(process.env.E2E_ALL_BROWSERS
      ? [
          { name: "firefox", use: { ...devices["Desktop Firefox"] } },
          { name: "webkit", use: { ...devices["Desktop Safari"] } },
        ]
      : []),
  ],
  webServer: {
    command: `npm start -- --port ${PORT} --strictPort`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    // Vite keeps VITE_* variables that already exist in the environment over .env files.
    env: {
      VITE_NAME: "Weather App",
      VITE_VERSION: "e2e",
      VITE_API_URL: E2E_API_URL,
      VITE_API_KEY: "e2e-key",
    },
  },
});
