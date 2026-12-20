import { useCallback, useEffect, useRef, useState } from "react";
import { getWeatherByCoords, WeatherError, type Weather } from "@/api/services/weather.service";
import type { Coordinates } from "./useGeolocation";

export type WeatherState =
  | { status: "idle" }
  | { status: "loading"; weather?: Weather }
  | { status: "success"; weather: Weather }
  | { status: "error"; error: unknown; weather?: Weather };

/**
 * Loads the weather on demand. A new load cancels the one in flight, and
 * the request is cancelled on unmount. The last weather is kept while
 * reloading or after a failed reload.
 */
export function useWeather(): WeatherState & { load: (position: Coordinates) => void } {
  const [state, setState] = useState<WeatherState>({ status: "idle" });
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const load = useCallback((position: Coordinates) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState((prev) => ({ status: "loading", weather: "weather" in prev ? prev.weather : undefined }));

    getWeatherByCoords(position.lat, position.lon, { signal: controller.signal }).then(
      (weather) => {
        if (!controller.signal.aborted) setState({ status: "success", weather });
      },
      (error: unknown) => {
        if (controller.signal.aborted || (error instanceof WeatherError && error.kind === "aborted")) return;
        setState((prev) => ({ status: "error", error, weather: "weather" in prev ? prev.weather : undefined }));
      }
    );
  }, []);

  return { ...state, load };
}
