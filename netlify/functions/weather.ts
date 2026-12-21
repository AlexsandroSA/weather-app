/// <reference types="node" />
/**
 * Same-origin proxy for OpenWeatherMap "current weather" (TECHNICAL_PLAN S1, D2).
 * The API key stays on the server (OPENWEATHER_API_KEY), so it is not in
 * the client bundle. Opt-in: the client uses it when VITE_API_URL is "/api".
 *
 * GET /api/weather?lat=<-90..90>&lon=<-180..180>
 * Netlify Functions v2: https://docs.netlify.com/functions/get-started/
 */

export const OWM_CURRENT_WEATHER_URL = "https://api.openweathermap.org/data/2.5/weather";
export const UPSTREAM_TIMEOUT_MS = 8_000;

function json(status: number, message: string): Response {
  return new Response(JSON.stringify({ cod: status, message }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function parseCoordinate(value: string | null, limit: number): number | undefined {
  if (value === null || value.trim() === "") return undefined;
  const n = Number(value);
  if (!Number.isFinite(n) || Math.abs(n) > limit) return undefined;
  return Math.round(n * 100) / 100;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method !== "GET") return json(405, "Method not allowed");

  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) return json(500, "Weather proxy is not configured");

  const params = new URL(request.url).searchParams;
  const lat = parseCoordinate(params.get("lat"), 90);
  const lon = parseCoordinate(params.get("lon"), 180);
  if (lat === undefined || lon === undefined) return json(400, "lat and lon must be valid coordinates");

  const upstream = new URL(OWM_CURRENT_WEATHER_URL);
  upstream.searchParams.set("lat", String(lat));
  upstream.searchParams.set("lon", String(lon));
  upstream.searchParams.set("units", "metric");
  upstream.searchParams.set("appid", key);

  let response: Response;
  try {
    response = await fetch(upstream, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
  } catch {
    return json(502, "Weather provider is unreachable");
  }

  // Pass the status through (401, 429, ... keep their meaning for the client).
  return new Response(await response.text(), {
    status: response.status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      // Same ~1 km cell within 5 minutes: serve from cache, save API quota.
      "cache-control": response.ok ? "public, max-age=300" : "no-store",
    },
  });
}

export const config = { path: "/api/weather" };
