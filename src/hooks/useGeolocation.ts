import { useCallback, useEffect, useState } from "react";

export interface Coordinates {
  lat: number;
  lon: number;
}

export type GeolocationErrorReason = "denied" | "unavailable" | "timeout";

export type GeolocationState =
  | { status: "unsupported" }
  | { status: "locating" }
  | { status: "ready"; position: Coordinates }
  | { status: "error"; reason: GeolocationErrorReason };

export const GEOLOCATION_OPTIONS: PositionOptions = {
  timeout: 10_000,
  maximumAge: 5 * 60_000,
};

function reasonFor(error: GeolocationPositionError): GeolocationErrorReason {
  // Codes per the Geolocation API: 1 PERMISSION_DENIED, 2 POSITION_UNAVAILABLE, 3 TIMEOUT.
  if (error.code === 1) return "denied";
  if (error.code === 3) return "timeout";
  return "unavailable";
}

function isSupported(): boolean {
  return typeof navigator !== "undefined" && Boolean(navigator.geolocation);
}

/** Asks for the user's position once on mount; `retry` asks again. */
export function useGeolocation(): GeolocationState & { retry: () => void } {
  const [state, setState] = useState<GeolocationState>(() =>
    isSupported() ? { status: "locating" } : { status: "unsupported" }
  );
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!isSupported()) return;
    let active = true;

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (active) setState({ status: "ready", position: { lat: coords.latitude, lon: coords.longitude } });
      },
      (error) => {
        if (active) setState({ status: "error", reason: reasonFor(error) });
      },
      GEOLOCATION_OPTIONS
    );

    return () => {
      active = false;
    };
  }, [attempt]);

  const retry = useCallback(() => {
    if (!isSupported()) return;
    setState({ status: "locating" });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}
