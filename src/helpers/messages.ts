import { WeatherError } from "@/api/services/weather.service";
import type { GeolocationErrorReason } from "@/hooks/useGeolocation";

export const GEOLOCATION_MESSAGES: Record<GeolocationErrorReason | "unsupported", string> = {
  unsupported: "Geolocation is not supported by your browser.",
  denied: "Location access was denied. Allow it in your browser settings to see your weather.",
  unavailable: "Your location is unavailable right now.",
  timeout: "Finding your location took too long.",
};

const GENERIC_WEATHER_ERROR = "Something went wrong loading the weather. Please try again.";

/** User-facing text for a weather load failure. Technical details stay in the console. */
export function weatherErrorMessage(error: unknown): string {
  if (!(error instanceof WeatherError)) return GENERIC_WEATHER_ERROR;
  switch (error.kind) {
    case "misconfigured":
    case "unauthorized":
      return "The weather service is not available right now. Please try again later.";
    case "network":
      return "Can't reach the weather service. Check your connection and try again.";
    case "timeout":
      return "The weather service took too long to answer. Please try again.";
    case "rate_limited":
      return "Too many requests right now. Please wait a minute and try again.";
    default:
      return GENERIC_WEATHER_ERROR;
  }
}
