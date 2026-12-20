import { useEffect, type CSSProperties } from "react";
import { appName, appVersion } from "@/helpers/envManager";
import { GEOLOCATION_MESSAGES, weatherErrorMessage } from "@/helpers/messages";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useWeather } from "@/hooks/useWeather";
import { useEffectsPreference } from "@/hooks/useEffectsPreference";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { WeatherBackground } from "@/components/weather-background";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WeatherIcon } from "@/components/weather-icon";
import { CONDITION_LABELS } from "@/domain/condition";

const formatTime = (epochMs: number) =>
  new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(epochMs);

const App = () => {
  const geo = useGeolocation();
  const weather = useWeather();
  const [effects, toggleEffects] = useEffectsPreference();
  const online = useOnlineStatus();

  const position = geo.status === "ready" ? geo.position : undefined;
  const isLoading = weather.status === "loading";
  const current = weather.weather;
  const updatedAt = weather.updatedAt;

  useEffect(() => {
    if (weather.status === "error") console.error(weather.error);
  }, [weather]);

  return (
    <main>
      <WeatherBackground condition={current?.type} effects={effects} />

      <Card className="w-80">
        <CardHeader>
          <CardTitle as="h1">{appName}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div aria-live="polite" className="space-y-4">
            {!online && (
              <p className="motion-enter rounded-md bg-muted px-3 py-2 text-sm">
                You're offline.{updatedAt ? ` Showing the last update from ${formatTime(updatedAt)}.` : ""}
              </p>
            )}

            {current && (
              <div
                key={`${current.name}-${current.temp}-${current.type}`}
                className="flex flex-row justify-between items-center transition-opacity duration-motion-base aria-busy:opacity-60"
                aria-busy={isLoading}
              >
                <div>
                  <p className="motion-enter scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">
                    {current.temp}°C
                  </p>
                  <p className="motion-enter weather-location" style={{ "--stagger": 1 } as CSSProperties}>
                    {current.name}, {current.country}
                  </p>
                  <p className="motion-enter text-sm text-muted-foreground" style={{ "--stagger": 2 } as CSSProperties}>
                    {CONDITION_LABELS[current.type]}
                  </p>
                  {updatedAt && (
                    <p className="text-xs text-muted-foreground">
                      Updated <time dateTime={new Date(updatedAt).toISOString()}>{formatTime(updatedAt)}</time>
                    </p>
                  )}
                </div>
                <WeatherIcon
                  condition={current.type}
                  className="motion-enter w-24 h-24"
                  style={{ "--stagger": 3 } as CSSProperties}
                />
              </div>
            )}

            {geo.status === "locating" && (
              <p className="motion-enter text-sm text-muted-foreground">Finding your location…</p>
            )}

            {(geo.status === "unsupported" || geo.status === "error") && (
              <p role="alert" className="motion-alert text-sm text-red-700">
                {GEOLOCATION_MESSAGES[geo.status === "error" ? geo.reason : "unsupported"]}
              </p>
            )}

            {weather.status === "error" && (
              <p role="alert" className="motion-alert text-sm text-red-700">
                {weatherErrorMessage(weather.error)}
              </p>
            )}
          </div>

          {geo.status === "error" && geo.reason !== "denied" && (
            <Button className="w-full" onClick={geo.retry}>
              Try again
            </Button>
          )}

          {geo.status !== "unsupported" && geo.status !== "error" && (
            <Button
              className="w-full"
              disabled={!position || isLoading}
              onClick={() => position && weather.load(position)}
            >
              {isLoading && (
                <span
                  aria-hidden="true"
                  className="mr-2 h-4 w-4 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin"
                />
              )}
              {isLoading ? "Loading…" : current ? "Refresh" : "View your weather"}
            </Button>
          )}
        </CardContent>

        <CardFooter className="justify-between">
          <p className="text-sm text-muted-foreground">Version {appVersion}</p>
          {current && (
            <Button variant="ghost" size="sm" aria-pressed={!effects} onClick={toggleEffects}>
              Reduce effects
            </Button>
          )}
        </CardFooter>
      </Card>
    </main>
  );
};

export default App;
