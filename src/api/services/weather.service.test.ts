import {
  buildWeatherUrl,
  getWeatherByCoords,
  REQUEST_TIMEOUT_MS,
  roundCoordinate,
  WeatherError,
  type WeatherErrorKind,
} from "./weather.service";

const env = vi.hoisted(() => ({
  apiUrl: "https://api.test/data/2.5",
  apikey: "test-key",
}));

vi.mock("@/helpers/envManager", () => ({
  get apiUrl() {
    return env.apiUrl;
  },
  get apikey() {
    return env.apikey;
  },
}));

// Minimal OpenWeatherMap "current weather" payload (units=metric).
function owmPayload(overrides: { temp?: number; main?: string } = {}) {
  return {
    main: { temp: overrides.temp ?? 21.3 },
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

async function expectWeatherError(promise: Promise<unknown>, kind: WeatherErrorKind) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e
  );
  expect(error).toBeInstanceOf(WeatherError);
  expect((error as WeatherError).kind).toBe(kind);
  return error as WeatherError;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  env.apiUrl = "https://api.test/data/2.5";
  env.apikey = "test-key";
});

describe("roundCoordinate", () => {
  it.each([
    [38.716_9, 38.72],
    [-9.139_4, -9.14],
    [0, 0],
  ])("rounds %s to %s", (input, expected) => {
    expect(roundCoordinate(input)).toBe(expected);
  });
});

describe("buildWeatherUrl", () => {
  it("builds the current-weather URL with rounded coordinates, metric units and key", () => {
    const url = new URL(buildWeatherUrl(38.716_9, -9.139_4));
    expect(url.origin + url.pathname).toBe("https://api.test/data/2.5/weather");
    expect(Object.fromEntries(url.searchParams)).toEqual({
      lat: "38.72",
      lon: "-9.14",
      units: "metric",
      appid: "test-key",
    });
  });

  it("tolerates a trailing slash in the base URL", () => {
    env.apiUrl = "https://api.test/data/2.5/";
    expect(buildWeatherUrl(1, 2)).toMatch(/^https:\/\/api\.test\/data\/2\.5\/weather\?/);
  });

  it("resolves a relative base URL (proxy) against the page and omits an empty key", () => {
    env.apiUrl = "/api";
    env.apikey = "";
    const url = new URL(buildWeatherUrl(1, 2));
    expect(url.origin).toBe(window.location.origin);
    expect(url.pathname).toBe("/api/weather");
    expect(url.searchParams.has("appid")).toBe(false);
  });
});

describe("getWeatherByCoords", () => {
  it("requests the built URL with an abort signal", async () => {
    const fetchMock = mockFetchJson(owmPayload());

    await getWeatherByCoords(38.72, -9.14);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(buildWeatherUrl(38.72, -9.14));
    expect(init.signal).toBeInstanceOf(AbortSignal);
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
    { metric: 21.5, expected: 22 },
    { metric: 21.4, expected: 21 },
    { metric: -3.6, expected: -4 },
    { metric: 0, expected: 0 },
  ])("rounds $metric °C to $expected", async ({ metric, expected }) => {
    mockFetchJson(owmPayload({ temp: metric }));
    const result = await getWeatherByCoords(0, 0);
    expect(result.temp).toBe(expected);
  });

  it.each([
    ["Thunderstorm", "thunderstorm"],
    ["Mist", "atmosphere"],
    ["Unknown", "clouds"],
  ])("maps the OWM condition %s to %s", async (main, expected) => {
    mockFetchJson(owmPayload({ main }));
    const result = await getWeatherByCoords(0, 0);
    expect(result.type).toBe(expected);
  });

  describe("errors (A3, A5, A8)", () => {
    it("rejects as misconfigured when the API URL is missing, without fetching", async () => {
      env.apiUrl = "";
      const fetchMock = mockFetchJson(owmPayload());
      await expectWeatherError(getWeatherByCoords(0, 0), "misconfigured");
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("rejects as misconfigured when calling OWM directly without a key", async () => {
      env.apikey = "";
      await expectWeatherError(getWeatherByCoords(0, 0), "misconfigured");
    });

    it("rejects with a network error when fetch fails", async () => {
      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
      await expectWeatherError(getWeatherByCoords(0, 0), "network");
    });

    it.each([
      [401, "unauthorized"],
      [429, "rate_limited"],
      [500, "http"],
      [404, "http"],
    ] as const)("rejects HTTP %i as %s", async (status, kind) => {
      mockFetchJson({ cod: status, message: "error" }, { ok: false, status });
      const error = await expectWeatherError(getWeatherByCoords(0, 0), kind);
      expect(error.status).toBe(status);
    });

    it("rejects when the body is not valid JSON", async () => {
      vi.stubGlobal(
        "fetch",
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: () => Promise.reject(new SyntaxError("Unexpected token")),
        })
      );
      await expectWeatherError(getWeatherByCoords(0, 0), "invalid_response");
    });

    it.each([
      ["null", null],
      ["missing main", { ...owmPayload(), main: undefined }],
      ["empty weather list", { ...owmPayload(), weather: [] }],
      ["non-numeric temp", { ...owmPayload(), main: { temp: "21" } }],
      ["missing country", { ...owmPayload(), sys: {} }],
    ])("rejects an unexpected shape (%s)", async (_label, body) => {
      mockFetchJson(body);
      await expectWeatherError(getWeatherByCoords(0, 0), "invalid_response");
    });
  });

  describe("cancellation (A9)", () => {
    // A fetch that only settles when its signal aborts.
    function stubHangingFetch() {
      vi.stubGlobal(
        "fetch",
        vi.fn(
          (_url: string, init: RequestInit) =>
            new Promise((_resolve, reject) => {
              init.signal?.addEventListener("abort", () =>
                reject(new DOMException("Aborted", "AbortError"))
              );
            })
        )
      );
    }

    it("rejects as aborted when the caller aborts", async () => {
      stubHangingFetch();
      const controller = new AbortController();
      const promise = getWeatherByCoords(0, 0, { signal: controller.signal });
      controller.abort();
      await expectWeatherError(promise, "aborted");
    });

    it("rejects as timeout after REQUEST_TIMEOUT_MS", async () => {
      vi.useFakeTimers();
      stubHangingFetch();
      const promise = getWeatherByCoords(0, 0);
      const settled = expectWeatherError(promise, "timeout");
      await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
      await settled;
    });
  });
});
