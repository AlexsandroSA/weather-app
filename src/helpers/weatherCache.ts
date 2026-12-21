import { isCondition } from "@/domain/condition";
import type { Weather } from "@/api/services/weather.service";

/**
 * Last successful weather, kept in localStorage so the app has something to
 * show offline. Only what is displayed is stored (no coordinates).
 */
export const WEATHER_CACHE_KEY = "weather-app:last-weather";
export const WEATHER_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export interface CachedWeather {
  weather: Weather;
  /** Epoch ms when the weather was fetched. */
  savedAt: number;
}

function isWeather(value: unknown): value is Weather {
  const w = value as Partial<Weather> | null;
  return (
    typeof w === "object" &&
    w !== null &&
    typeof w.temp === "number" &&
    typeof w.type === "string" &&
    isCondition(w.type) &&
    typeof w.name === "string" &&
    typeof w.country === "string"
  );
}

export function saveLastWeather(weather: Weather, savedAt = Date.now()): void {
  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify({ weather, savedAt }));
  } catch {
    // storage full or unavailable: offline fallback just won't be there
  }
}

/** Returns the cached weather if present, valid and younger than the max age. */
export function loadLastWeather(now = Date.now()): CachedWeather | undefined {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<CachedWeather>;
    if (!isWeather(parsed.weather) || typeof parsed.savedAt !== "number") return undefined;
    if (now - parsed.savedAt > WEATHER_CACHE_MAX_AGE_MS || parsed.savedAt > now) return undefined;
    return { weather: parsed.weather, savedAt: parsed.savedAt };
  } catch {
    return undefined;
  }
}
