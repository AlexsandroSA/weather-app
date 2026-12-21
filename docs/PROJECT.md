# Weather App — Project Overview

## Idea & goal

A minimal, ad-free weather app: open it, and see the current temperature, city, condition and a matching animated background for **where you are right now**. No search, no forecasts, no accounts.

The repository also works as a small reference for a modern front-end stack: React 18, TypeScript, Vite, Tailwind with shadcn/ui, installable PWA, Vitest, Playwright, and trunk-based delivery with guardrails. Deployed on Netlify.

## How it works

```
navigator.geolocation ──► useGeolocation ──► position (rounded to ~1 km)
                                                  │ "View your weather" / "Refresh"
                                                  ▼
useWeather ──► getWeatherByCoords ──► OpenWeatherMap /weather (direct)
     │                                  or /api/weather (Netlify Function proxy)
     │         ◄── Weather { temp °C, type: Condition, name, country }
     │             or a typed WeatherError
     ├──► weatherCache (localStorage, 24 h) ──► shown at startup and offline
     ▼
App: card (temp, city, label, WeatherIcon) + WeatherBackground + status/alerts
```

1. On mount, `useGeolocation` asks for the position (10 s timeout). States: `unsupported | locating | ready | error (denied, unavailable, timeout)`.
2. The button is enabled once a position exists. `useWeather` calls the service; a new load cancels the one in flight.
3. The service validates the config, builds the URL (`units=metric`, rounded coordinates), checks the HTTP status, validates the response shape and maps `weather[0].main` to a `Condition`. Failures throw a `WeatherError` with a `kind`.
4. The app shows the weather with its update time, friendly messages for every failure, and a background that matches the condition. The last result is cached, so the installed app has something to show offline.

## Tech stack

| Area | Choice |
|------|--------|
| UI | React 18, TypeScript 5.9 |
| Build/dev | Vite 6, output dir `build/` |
| Styling | Tailwind 3, shadcn/ui-style `Card` and `Button`, CSS motion tokens |
| Animation | CSS only (transitions, keyframes, inline SVG animated with CSS); see [ANIMATIONS.md](ANIMATIONS.md) |
| PWA | `vite-plugin-pwa` (`autoUpdate`, Workbox precache), `public/site.webmanifest` |
| Unit tests | Vitest 5 + jsdom + Testing Library, coverage floor in CI |
| E2E | Playwright (dev server started automatically, API stubbed) |
| Lint | ESLint 10 flat config, zero warnings |
| CI | GitHub Actions: lint, type-check, unit tests with coverage, build, E2E (Chromium), PR-size warning |
| Hosting | Netlify (static site, `_headers`, optional Function proxy) |

## Project layout

```
src/
  App.tsx                         Screen: renders from geolocation and weather state
  api/services/weather.service.ts getWeatherByCoords, WeatherError, URL building
  domain/condition.ts             Condition type, OWM mapping, labels
  hooks/                          useGeolocation, useWeather, useOnlineStatus,
                                  useEffectsPreference, usePageHidden
  helpers/                        envManager (VITE_* vars), messages (user-facing
                                  text), weatherCache (localStorage)
  components/weather-icon.tsx     Inline SVG icons per condition
  components/weather-background.tsx  Gradient + particles per condition
  components/ui/                  Button, buttonVariants, Card
  lib/utils.ts                    cn() class merge helper
  index.css                       Theme tokens, motion tokens, animations
netlify/functions/weather.ts      Optional same-origin API proxy
tests-e2e/                        Playwright specs
public/                           PWA icons, manifest, _headers
.githooks/                        pre-commit, commit-msg, pre-push guardrails
```

## Configuration

Environment variables (see `.env.example`):

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | OpenWeatherMap base URL (`https://api.openweathermap.org/data/2.5`), or `/api` to use the proxy |
| `VITE_API_KEY` | OpenWeatherMap key for direct mode. Leave empty with the proxy |
| `OPENWEATHER_API_KEY` | Server-side key for the Netlify Function (proxy mode only) |
| `VITE_NAME` | App name in the card and `<title>` (default "Weather App") |
| `VITE_VERSION` | Shown in the card footer (set from `$npm_package_version`) |
| `VITE_APP_URL` | App URL (exported by `envManager`, not used at runtime) |

A missing or inconsistent config shows "The weather service is not available right now" instead of failing silently.

## Current state

The plan in [TECHNICAL_PLAN.md](TECHNICAL_PLAN.md) has been executed through Phase 5 (see its status section). Every README feature is implemented. Open items:

- **Turn on the proxy** in production (set `VITE_API_URL=/api`, empty `VITE_API_KEY`, and `OPENWEATHER_API_KEY` in Netlify).
- **Enforce the CSP**: it ships in report-only mode; check the console on a deploy preview, then rename the header.
- **Optional modernization** (plan Phase 3b): Vite 8, TypeScript 7, Tailwind 4, React 19.
- **Optional features**: °C/°F toggle, dark mode toggle (tokens exist), city search, forecast.
