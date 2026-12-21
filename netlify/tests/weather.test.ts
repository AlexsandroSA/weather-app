// @vitest-environment node
import handler, { config, OWM_CURRENT_WEATHER_URL } from "../functions/weather";

const request = (query: string, method = "GET") =>
  new Request(`https://app.test/api/weather${query}`, { method });

function stubUpstream(status = 200, body: unknown = { main: { temp: 21 } }) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.stubEnv("OPENWEATHER_API_KEY", "server-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("weather proxy function", () => {
  it("is served at /api/weather", () => {
    expect(config.path).toBe("/api/weather");
  });

  it("calls OWM with rounded coordinates, metric units and the server key", async () => {
    const fetchMock = stubUpstream();

    const response = await handler(request("?lat=38.7169&lon=-9.1394&appid=client-key"));

    expect(response.status).toBe(200);
    const upstream = fetchMock.mock.calls[0][0] as URL;
    expect(upstream.origin + upstream.pathname).toBe(OWM_CURRENT_WEATHER_URL);
    expect(Object.fromEntries(upstream.searchParams)).toEqual({
      lat: "38.72",
      lon: "-9.14",
      units: "metric",
      appid: "server-key",
    });
  });

  it("returns the upstream body as JSON, cacheable for 5 minutes", async () => {
    stubUpstream(200, { name: "Lisbon" });

    const response = await handler(request("?lat=1&lon=2"));

    expect(await response.json()).toEqual({ name: "Lisbon" });
    expect(response.headers.get("content-type")).toMatch(/application\/json/);
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
  });

  it.each([401, 429, 500])("passes upstream status %i through, uncached", async (status) => {
    stubUpstream(status, { cod: status, message: "error" });

    const response = await handler(request("?lat=1&lon=2"));

    expect(response.status).toBe(status);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("answers 502 when the provider is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const response = await handler(request("?lat=1&lon=2"));
    expect(response.status).toBe(502);
  });

  it.each([
    ["missing lat", "?lon=2"],
    ["missing lon", "?lat=1"],
    ["empty lat", "?lat=&lon=2"],
    ["not a number", "?lat=abc&lon=2"],
    ["lat out of range", "?lat=91&lon=2"],
    ["lon out of range", "?lat=1&lon=-181"],
    ["infinite", "?lat=Infinity&lon=2"],
  ])("rejects bad coordinates (%s) with 400, without calling OWM", async (_label, query) => {
    const fetchMock = stubUpstream();
    const response = await handler(request(query));
    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects methods other than GET", async () => {
    const response = await handler(request("?lat=1&lon=2", "POST"));
    expect(response.status).toBe(405);
  });

  it("answers 500 without calling OWM when the key is not configured", async () => {
    vi.stubEnv("OPENWEATHER_API_KEY", "");
    const fetchMock = stubUpstream();

    const response = await handler(request("?lat=1&lon=2"));

    expect(response.status).toBe(500);
    expect(await response.json()).toMatchObject({ message: "Weather proxy is not configured" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("never leaks the key in its own error responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const response = await handler(request("?lat=1&lon=2"));
    expect(await response.text()).not.toContain("server-key");
  });
});
