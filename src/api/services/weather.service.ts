import { apiUrl, apikey } from "@/helpers/envManager";
import { toCondition, type Condition } from "@/domain/condition";

export interface Weather {
  /** Temperature in °C, rounded. */
  temp: number;
  type: Condition;
  /** City name. */
  name: string;
  /** ISO 3166 country code. */
  country: string;
}

export type WeatherErrorKind =
  | "misconfigured"
  | "network"
  | "timeout"
  | "aborted"
  | "unauthorized"
  | "rate_limited"
  | "http"
  | "invalid_response";

export class WeatherError extends Error {
  readonly kind: WeatherErrorKind;
  readonly status?: number;

  constructor(kind: WeatherErrorKind, message: string, status?: number) {
    super(message);
    this.name = "WeatherError";
    this.kind = kind;
    this.status = status;
  }
}

export const REQUEST_TIMEOUT_MS = 10_000;

/** Rounds to 2 decimals (~1 km), so precise locations aren't sent to the API. */
export function roundCoordinate(value: number): number {
  return Math.round(value * 100) / 100;
}

interface OwmCurrentWeather {
  main: { temp: number };
  weather: Array<{ main: string }>;
  name: string;
  sys: { country: string };
}

function isOwmCurrentWeather(data: unknown): data is OwmCurrentWeather {
  const d = data as Partial<OwmCurrentWeather> | null;
  return (
    typeof d === "object" &&
    d !== null &&
    typeof d.main?.temp === "number" &&
    Array.isArray(d.weather) &&
    typeof d.weather[0]?.main === "string" &&
    typeof d.name === "string" &&
    typeof d.sys?.country === "string"
  );
}

/** Builds the request URL. A relative apiUrl (e.g. "/api" for a proxy) is resolved against the page. */
export function buildWeatherUrl(lat: number, lon: number): string {
  const base = apiUrl.replace(/\/+$/, "");
  const url = new URL(`${base}/weather`, window.location.origin);
  url.searchParams.set("lat", String(roundCoordinate(lat)));
  url.searchParams.set("lon", String(roundCoordinate(lon)));
  url.searchParams.set("units", "metric");
  if (apikey) url.searchParams.set("appid", apikey);
  return url.toString();
}

function errorForStatus(status: number): WeatherError {
  if (status === 401) return new WeatherError("unauthorized", "Invalid or missing API key", status);
  if (status === 429) return new WeatherError("rate_limited", "Too many requests", status);
  return new WeatherError("http", `Weather request failed with HTTP ${status}`, status);
}

/**
 * Fetches the current weather for a position.
 * Throws a WeatherError (never returns undefined) when anything goes wrong.
 */
export async function getWeatherByCoords(
  lat: number,
  lon: number,
  options: { signal?: AbortSignal } = {}
): Promise<Weather> {
  if (!apiUrl) {
    throw new WeatherError("misconfigured", "VITE_API_URL is not set");
  }
  // Calling OpenWeatherMap directly needs a key; a same-origin proxy ("/api") holds its own.
  if (/^https?:\/\//.test(apiUrl) && !apikey) {
    throw new WeatherError("misconfigured", "VITE_API_KEY is not set");
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);
  const onCallerAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onCallerAbort);

  try {
    let response: Response;
    try {
      response = await fetch(buildWeatherUrl(lat, lon), { signal: controller.signal });
    } catch {
      if (timedOut) throw new WeatherError("timeout", "Weather request timed out");
      if (options.signal?.aborted) throw new WeatherError("aborted", "Weather request was cancelled");
      throw new WeatherError("network", "Network error while fetching the weather");
    }

    if (!response.ok) throw errorForStatus(response.status);

    let data: unknown;
    try {
      data = await response.json();
    } catch {
      throw new WeatherError("invalid_response", "Weather response is not valid JSON");
    }

    if (!isOwmCurrentWeather(data)) {
      throw new WeatherError("invalid_response", "Weather response has an unexpected shape");
    }

    return {
      temp: Math.round(data.main.temp),
      type: toCondition(data.weather[0].main),
      name: data.name,
      country: data.sys.country,
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onCallerAbort);
  }
}
