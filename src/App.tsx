import { useEffect } from "react";
import { appName, appVersion } from "@/helpers/envManager";
import { GEOLOCATION_MESSAGES, weatherErrorMessage } from "@/helpers/messages";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useWeather } from "@/hooks/useWeather";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { WeatherIcon } from "@/components/weather-icon";
import { CONDITION_LABELS } from "@/domain/condition";

const App = () => {
  const geo = useGeolocation();
  const weather = useWeather();

  const position = geo.status === "ready" ? geo.position : undefined;
  const isLoading = weather.status === "loading";
  const current = "weather" in weather ? weather.weather : undefined;

  useEffect(() => {
    if (weather.status === "error") console.error(weather.error);
  }, [weather]);

  return (
    <div>
      <Card className="w-80">
        <CardHeader>
          <CardTitle>{appName}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div aria-live="polite" className="space-y-4">
            {current && (
              <div className="flex flex-row justify-between items-center" aria-busy={isLoading}>
                <div>
                  <p className="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">
                    {current.temp}°C
                  </p>
                  <p className="weather-location">
                    {current.name}, {current.country}
                  </p>
                  <p className="text-sm text-muted-foreground">{CONDITION_LABELS[current.type]}</p>
                </div>
                <WeatherIcon condition={current.type} className="w-24 h-24" />
              </div>
            )}

            {geo.status === "locating" && (
              <p className="text-sm text-muted-foreground">Finding your location…</p>
            )}

            {(geo.status === "unsupported" || geo.status === "error") && (
              <p role="alert" className="text-sm text-destructive">
                {GEOLOCATION_MESSAGES[geo.status === "error" ? geo.reason : "unsupported"]}
              </p>
            )}

            {weather.status === "error" && (
              <p role="alert" className="text-sm text-destructive">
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
              {isLoading ? "Loading…" : current ? "Refresh" : "View your weather"}
            </Button>
          )}
        </CardContent>

        <CardFooter>
          <p className="text-sm text-muted-foreground">Version {appVersion}</p>
        </CardFooter>
      </Card>
    </div>
  );
};

export default App;
