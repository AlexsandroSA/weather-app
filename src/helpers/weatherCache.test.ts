import type { Weather } from "@/api/services/weather.service";
import {
  loadLastWeather,
  saveLastWeather,
  WEATHER_CACHE_KEY,
  WEATHER_CACHE_MAX_AGE_MS,
} from "./weatherCache";

const WEATHER: Weather = { temp: 18, type: "rain", name: "Porto", country: "PT" };
const NOW = 1_766_000_000_000;

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("weatherCache", () => {
  it("round-trips the last weather with its timestamp", () => {
    saveLastWeather(WEATHER, NOW - 1000);
    expect(loadLastWeather(NOW)).toEqual({ weather: WEATHER, savedAt: NOW - 1000 });
  });

  it("stores only what is displayed, never coordinates", () => {
    saveLastWeather(WEATHER, NOW);
    const raw = localStorage.getItem(WEATHER_CACHE_KEY)!;
    expect(Object.keys(JSON.parse(raw).weather).sort()).toEqual(["country", "name", "temp", "type"]);
    expect(raw).not.toMatch(/lat|lon/);
  });

  it("returns nothing when empty", () => {
    expect(loadLastWeather(NOW)).toBeUndefined();
  });

  it("expires after the max age", () => {
    saveLastWeather(WEATHER, NOW - WEATHER_CACHE_MAX_AGE_MS - 1);
    expect(loadLastWeather(NOW)).toBeUndefined();
  });

  it("ignores timestamps from the future", () => {
    saveLastWeather(WEATHER, NOW + 60_000);
    expect(loadLastWeather(NOW)).toBeUndefined();
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["unknown condition", JSON.stringify({ weather: { ...WEATHER, type: "thunderstom" }, savedAt: NOW })],
    ["missing temp", JSON.stringify({ weather: { ...WEATHER, temp: undefined }, savedAt: NOW })],
    ["missing savedAt", JSON.stringify({ weather: WEATHER })],
  ])("ignores corrupted data (%s)", (_label, raw) => {
    localStorage.setItem(WEATHER_CACHE_KEY, raw);
    expect(loadLastWeather(NOW)).toBeUndefined();
  });

  it("never throws when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    expect(() => saveLastWeather(WEATHER, NOW)).not.toThrow();
    expect(loadLastWeather(NOW)).toBeUndefined();
  });
});
