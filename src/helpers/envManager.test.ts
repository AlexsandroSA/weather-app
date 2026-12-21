// envManager reads import.meta.env once, at import time, so each test
// stubs the env first and then imports a fresh copy of the module.
async function loadEnvManager() {
  vi.resetModules();
  return import("./envManager");
}

describe("envManager", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("exposes the VITE_* variables", async () => {
    vi.stubEnv("VITE_VERSION", "1.2.3");
    vi.stubEnv("VITE_NAME", "My Weather");
    vi.stubEnv("VITE_APP_URL", "https://app.test");
    vi.stubEnv("VITE_API_URL", "https://api.test/data/2.5");
    vi.stubEnv("VITE_API_KEY", "secret-key");

    const env = await loadEnvManager();

    expect(env.appVersion).toBe("1.2.3");
    expect(env.appName).toBe("My Weather");
    expect(env.appUrl).toBe("https://app.test");
    expect(env.apiUrl).toBe("https://api.test/data/2.5");
    expect(env.apikey).toBe("secret-key");
  });

  it("falls back to defaults when variables are empty", async () => {
    vi.stubEnv("VITE_VERSION", "");
    vi.stubEnv("VITE_NAME", "");
    vi.stubEnv("VITE_APP_URL", "");
    vi.stubEnv("VITE_API_URL", "");
    vi.stubEnv("VITE_API_KEY", "");

    const env = await loadEnvManager();

    expect(env.appName).toBe("Weather App");
    expect(env.appVersion).toBe("");
    expect(env.appUrl).toBe("");
    expect(env.apiUrl).toBe("");
    expect(env.apikey).toBe("");
  });
});
