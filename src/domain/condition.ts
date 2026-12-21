/**
 * Weather conditions the app can show. Each one has an icon (and, later,
 * a background). Mapped from OpenWeatherMap's `weather[0].main` group.
 * See https://openweathermap.org/weather-conditions
 */
export const CONDITIONS = [
  "clear",
  "clouds",
  "drizzle",
  "rain",
  "snow",
  "thunderstorm",
  "atmosphere",
] as const;

export type Condition = (typeof CONDITIONS)[number];

/** OWM "Atmosphere" group (codes 7xx): visibility-related conditions. */
const ATMOSPHERE_GROUP = new Set([
  "mist",
  "smoke",
  "haze",
  "dust",
  "fog",
  "sand",
  "ash",
  "squall",
  "tornado",
]);

/** Shown when OWM sends a group this app doesn't know yet. */
export const FALLBACK_CONDITION: Condition = "clouds";

export function isCondition(value: string): value is Condition {
  return (CONDITIONS as readonly string[]).includes(value);
}

/** Maps OWM's `weather[0].main` (e.g. "Thunderstorm", "Mist") to a Condition. */
export function toCondition(owmMain: string): Condition {
  const key = owmMain.trim().toLowerCase();
  if (isCondition(key)) return key;
  if (ATMOSPHERE_GROUP.has(key)) return "atmosphere";
  return FALLBACK_CONDITION;
}

/** Human-readable label shown next to the icon. */
export const CONDITION_LABELS: Record<Condition, string> = {
  clear: "Clear sky",
  clouds: "Cloudy",
  drizzle: "Drizzle",
  rain: "Rain",
  snow: "Snow",
  thunderstorm: "Thunderstorm",
  atmosphere: "Fog or haze",
};
