import { test, expect, type Page } from "@playwright/test";
import { E2E_API_URL } from "../playwright.config";

const LISBON = { latitude: 38.7169, longitude: -9.1394 };

function owmBody(main = "Clouds", temp = 21.3) {
  return {
    main: { temp },
    weather: [{ main }],
    name: "Lisbon",
    sys: { country: "PT" },
  };
}

/** Stubs the weather API; returns the URLs it was called with. */
async function stubWeatherApi(page: Page, reply: { status?: number; body?: unknown } = {}) {
  const calls: URL[] = [];
  await page.route(`${E2E_API_URL}/weather?*`, async (route) => {
    calls.push(new URL(route.request().url()));
    await route.fulfill({ status: reply.status ?? 200, json: reply.body ?? owmBody() });
  });
  return calls;
}

test.describe("with location access", () => {
  test.use({ geolocation: LISBON, permissions: ["geolocation"] });

  test("has the app title", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Weather App/);
    await expect(page.getByRole("heading", { name: "Weather App" })).toBeVisible();
  });

  test("shows the weather for the current location", async ({ page }) => {
    const calls = await stubWeatherApi(page);
    await page.goto("/");

    await page.getByRole("button", { name: "View your weather" }).click();

    await expect(page.getByText("21°C")).toBeVisible();
    await expect(page.getByText("Lisbon, PT")).toBeVisible();
    await expect(page.getByRole("img", { name: "clouds" })).toBeVisible();

    expect(calls).toHaveLength(1);
    expect(Object.fromEntries(calls[0].searchParams)).toEqual({
      lat: "38.72",
      lon: "-9.14",
      units: "metric",
      appid: "e2e-key",
    });
  });

  test("refreshes the weather", async ({ page }) => {
    const calls = await stubWeatherApi(page);
    await page.goto("/");
    await page.getByRole("button", { name: "View your weather" }).click();
    await expect(page.getByText("21°C")).toBeVisible();

    await page.unroute(`${E2E_API_URL}/weather?*`);
    await page.route(`${E2E_API_URL}/weather?*`, (route) =>
      route.fulfill({ json: owmBody("Thunderstorm", 18) })
    );
    await page.getByRole("button", { name: "Refresh" }).click();

    await expect(page.getByText("18°C")).toBeVisible();
    await expect(page.getByRole("img", { name: "thunderstorm" })).toBeVisible();
    expect(calls).toHaveLength(1);
  });

  test("shows a friendly error when the API fails", async ({ page }) => {
    await stubWeatherApi(page, { status: 500, body: { cod: 500, message: "boom" } });
    await page.goto("/");

    await page.getByRole("button", { name: "View your weather" }).click();

    await expect(page.getByRole("alert")).toContainText("Something went wrong");
    await expect(page.getByRole("button", { name: "View your weather" })).toBeEnabled();
  });
});

test.describe("without location access", () => {
  test("explains that location access was denied", async ({ page, context }) => {
    await context.clearPermissions();
    // Deny deterministically in every browser instead of relying on prompt behavior.
    await page.addInitScript(() => {
      navigator.geolocation.getCurrentPosition = (_success, error) =>
        error?.({ code: 1, message: "denied" } as GeolocationPositionError);
    });
    await page.goto("/");

    await expect(page.getByRole("alert")).toContainText("Location access was denied");
    await expect(page.getByRole("button")).toHaveCount(0);
  });
});
