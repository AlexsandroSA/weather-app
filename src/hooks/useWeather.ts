import { useCallback, useEffect, useRef, useState } from "react";
import { getWeatherByCoords, WeatherError, type Weather } from "@/api/services/weather.service";
import { loadLastWeather, saveLastWeather } from "@/helpers/weatherCache";
import type { Coordinates } from "./useGeolocation";

/** `weather` and `updatedAt` (epoch ms of the fetch) travel together. */
type Shown = { weather: Weather; updatedAt: number } | { weather?: undefined; updatedAt?: undefined };

export type WeatherState =
  | ({ status: "idle" } & Shown)
  | ({ status: "loading" } & Shown)
  | { status: "success"; weather: Weather; updatedAt: number }
  | ({ status: "error"; error: unknown } & Shown);

function shown(prev: WeatherState): Shown {
  return prev.weather ? { weather: prev.weather, updatedAt: prev.updatedAt } : {};
}

function initialState(): WeatherState {
  const cached = loadLastWeather();
  return cached ? { status: "idle", weather: cached.weather, updatedAt: cached.savedAt } : { status: "idle" };
}

/**
 * Loads the weather on demand. Starts with the last cached result (offline
 * fallback), a new load cancels the one in flight, and the request is
 * cancelled on unmount. The last weather stays visible while reloading or
 * after a failed reload.
 */
export function useWeather(): WeatherState & { load: (position: Coordinates) => void } {
  const [state, setState] = useState<WeatherState>(initialState);
  const controllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const load = useCallback((position: Coordinates) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;

    setState((prev) => ({ status: "loading", ...shown(prev) }));

    getWeatherByCoords(position.lat, position.lon, { signal: controller.signal }).then(
      (weather) => {
        if (controller.signal.aborted) return;
        const updatedAt = Date.now();
        saveLastWeather(weather, updatedAt);
        setState({ status: "success", weather, updatedAt });
      },
      (error: unknown) => {
        if (controller.signal.aborted || (error instanceof WeatherError && error.kind === "aborted")) return;
        setState((prev) => ({ status: "error", error, ...shown(prev) }));
      }
    );
  }, []);

  return { ...state, load };
}
