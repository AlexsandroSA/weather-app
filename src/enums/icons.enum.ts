import type { Condition } from "@/domain/condition";

const ICON_BASE = "https://cdn2.iconfinder.com/data/icons/weather-color-2/500";

/** Icon URL per condition. Replaced by bundled SVGs in TECHNICAL_PLAN Phase 4. */
export const ICON_ENUM: Record<Condition, string> = {
  clear: `${ICON_BASE}/weather-01-256.png`,
  clouds: `${ICON_BASE}/weather-22-256.png`,
  drizzle: `${ICON_BASE}/weather-30-256.png`,
  rain: `${ICON_BASE}/weather-32-256.png`,
  snow: `${ICON_BASE}/weather-24-256.png`,
  thunderstorm: `${ICON_BASE}/weather-23-256.png`,
  // No dedicated fog icon in this set; reuses clouds until the local icons land.
  atmosphere: `${ICON_BASE}/weather-22-256.png`,
};
