// `it` is imported explicitly: the global one is typed by @types/jest,
// which has no `it.fails` (TECHNICAL_PLAN Q4).
import { it } from "vitest";
import { getWeatherByCoords } from "./weather.service";

vi.mock("../../helpers/envManager", () => ({
  apiUrl: "https://api.test/data/2.5",
  apikey: "test-key",
}));

// Minimal OpenWeatherMap "current weather" payload.
function owmPayload(overrides: { temp?: number; main?: string } = {}) {
  return {
    main: { temp: overrides.temp ?? 294.15 },
    weather: [{ main: overrides.main ?? "Clouds" }],
    name: "Lisbon",
    sys: { country: "PT" },
  };
}

function mockFetchJson(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("getWeatherByCoords", () => {
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    logSpy.mockRestore();
  });

  it("calls the current-weather endpoint with coordinates and API key", async () => {
    const fetchMock = mockFetchJson(owmPayload());

    await getWeatherByCoords(38.72, -9.14);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.test/data/2.5/weather?lat=38.72&lon=-9.14&appid=test-key"
    );
  });

  it("maps the response to temp, type, name and country", async () => {
    mockFetchJson(owmPayload());

    await expect(getWeatherByCoords(38.72, -9.14)).resolves.toEqual({
      temp: 21,
      type: "clouds",
      name: "Lisbon",
      country: "PT",
    });
  });

  it.each([
    { kelvin: 273.15, celsius: 0 },
    { kelvin: 294.8, celsius: 22 },
    { kelvin: 294.4, celsius: 21 },
    { kelvin: 263.15, celsius: -10 },
  ])("converts $kelvin K to $celsius °C, rounded", async ({ kelvin, celsius }) => {
    mockFetchJson(owmPayload({ temp: kelvin }));

    const result = await getWeatherByCoords(0, 0);

    expect(result?.temp).toBe(celsius);
  });

  it("lower-cases the condition", async () => {
    mockFetchJson(owmPayload({ main: "Thunderstorm" }));

    const result = await getWeatherByCoords(0, 0);

    expect(result?.type).toBe("thunderstorm");
  });

  // Current behavior: every failure is swallowed, logged and returns undefined.
  // TECHNICAL_PLAN Phase 1 changes this to throw typed errors.
  it("resolves undefined and logs when the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(getWeatherByCoords(0, 0)).resolves.toBeUndefined();
    expect(logSpy).toHaveBeenCalled();
  });

  it("resolves undefined when the API answers with an error body", async () => {
    mockFetchJson({ cod: 401, message: "Invalid API key" }, { ok: false, status: 401 });

    await expect(getWeatherByCoords(0, 0)).resolves.toBeUndefined();
  });

  it("resolves undefined when the body is not valid JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.reject(new SyntaxError("Unexpected token")),
      })
    );

    await expect(getWeatherByCoords(0, 0)).resolves.toBeUndefined();
  });

  // Known bugs (docs/TECHNICAL_PLAN.md). These pass while the bug exists;
  // when Phase 1 fixes it they fail: then turn them into normal tests.
  it.fails("known bug A3/A5: rejects when the API returns an HTTP error", async () => {
    mockFetchJson({ cod: 401, message: "Invalid API key" }, { ok: false, status: 401 });

    await expect(getWeatherByCoords(0, 0)).rejects.toThrow();
  });

  it.fails("known bug A3: rejects when the network fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

    await expect(getWeatherByCoords(0, 0)).rejects.toThrow();
  });
});
