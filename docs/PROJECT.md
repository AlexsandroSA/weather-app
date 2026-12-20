# Weather App — Project Overview

## Idea & goal

A minimal, ad-free weather app: open it, press one button, and see the current temperature, city and a condition icon for **where you are right now**. No search, no forecasts, no accounts.

The repository also works as a small personal reference/template for a modern front-end stack: React 18 + TypeScript + Vite + Tailwind + shadcn/ui, installable as a PWA, with unit tests (Vitest), E2E tests (Playwright) and a CI check on pull requests. Deployed on Netlify.

## How it works

```
Browser Geolocation API ──► App.tsx (state: position, weather, error)
                                │  click "View your weather"
                                ▼
                  weather.service.tsx ──► OpenWeatherMap  GET /weather?lat&lon&appid
                                │
                                ▼
        { temp (°C), type, name, country } ──► Card UI + icon from ICON_ENUM
```

1. On mount, `App` reads `navigator.geolocation` and stores the coordinates. If geolocation is unavailable it shows an error message.
2. The user clicks **View your weather**. `getWeatherByCoords(lat, lon)` calls the OpenWeatherMap *Current weather* endpoint.
3. The response is reduced to four fields: temperature (Kelvin → °C, rounded), condition (`weather[0].main`, lower-cased), city name and country code.
4. The card shows the temperature, `City, CC` and an icon looked up in `ICON_ENUM` by condition.

## Tech stack

| Area | Choice |
|------|--------|
| UI | React 18, TypeScript 5.9 |
| Build/dev | Vite 6 (`splitVendorChunkPlugin`, output dir `build/`) |
| Styling | Tailwind 3, shadcn/ui-style components (`Card`, `Button`) on Radix Slot, CVA, `tailwind-merge`, `lucide-react`; light/dark CSS variables defined |
| PWA | `vite-plugin-pwa` (`autoUpdate`), manifest + icons in `public/` |
| Unit tests | Vitest + jsdom + Testing Library (`src/test/setup.ts`, `src/utils/test-utils.tsx`) |
| E2E | Playwright (`tests-e2e/`) |
| CI | GitHub Actions `pull_request.yml`: `npm ci`, `npm test`, `npm run build` on Node 20 |
| Hosting | Netlify |

## Project layout

```
src/
  App.tsx                      Single screen: geolocation, fetch trigger, rendering
  index.tsx                    React entry point
  api/services/weather.service.tsx   OpenWeatherMap call + response mapping
  helpers/envManager.tsx       Typed access to VITE_* env vars
  enums/icons.enum.ts          Condition → icon URL map
  types/icon.type.ts           TIcon union of supported conditions
  components/ui/               card, button, version (shadcn-style)
  lib/utils.ts                 `cn()` class merge helper
tests-e2e/home.spec.ts         Playwright: page title check
src/App.test.tsx               Vitest: renders the app title
public/                        PWA icons, manifest, screenshots, robots.txt
```

## Configuration

Environment variables (see `.env.example`):

| Variable | Purpose |
|----------|---------|
| `VITE_API_URL` | OpenWeatherMap base URL (`https://api.openweathermap.org/data/2.5`) |
| `VITE_API_KEY` | OpenWeatherMap API key (required) |
| `VITE_NAME` | App name shown in the card and `<title>` (default "Weather App") |
| `VITE_VERSION` | Shown in the card footer (set from `$npm_package_version`) |
| `VITE_APP_URL` | App URL (exported by `envManager`, not currently used) |

Common commands: `npm start`, `npm run build`, `npm test`, `npm run e2e`, `npm run lint`, `npm run type-check`. See the README for the full list.

## Current state vs. stated goals

The code is an early, working MVP. Several things the README describes are **not implemented yet**, and a few bugs exist. Treat this as the backlog.

### README claims that don't match the code

- **Dynamic weather backgrounds** (gradients, rain, snow, lightning): not implemented. The background is one static gray gradient in `src/index.css`.
- **Offline support**: the PWA plugin is configured, but only the app shell would be cached. Weather data needs the network, and nothing handles offline errors.
- **Node version**: README, CI and `.nvmrc` say 20, but `package.json` `engines` requires `>=23`. The README TypeScript badge says 5.2, but 5.9 is installed.

### Bugs and weak spots

1. **Thunderstorm icon never shows.** The key is misspelled `thunderstom` in `TIcon` and `ICON_ENUM`, while the API returns `Thunderstorm`. The lookup gives `undefined`, so a broken image.
2. **Unsupported conditions.** OpenWeatherMap also returns `Mist`, `Fog`, `Haze`, `Smoke`, `Dust`, `Tornado` and others. They have no icon entry, so the image breaks.
3. **Error handling is thin.**
   - `getWeatherByCoords` swallows errors with `console.log`, so it returns `undefined`. `handleClickLoadWeather` then reads `response.temp` and throws.
   - The `getCurrentPosition` error callback is missing, so a denied permission leaves the app on `{0, 0}` and requests weather for the Gulf of Guinea.
   - The `error` state is only set when geolocation is unsupported.
4. **Button is enabled before a position exists**, and there is no loading state.
5. **Icons are hot-linked** from `cdn2.iconfinder.com`. They break offline and depend on a third party. Bundle them in `public/` instead.
6. **API key is in the client bundle** (`VITE_API_KEY`). That is normal for a free key in a static app, but anyone can extract it. Restrict or rotate it, or add a small proxy (e.g. a Netlify function).
7. **Typing.** `response: any` in `App.tsx`, and an untyped service return.
8. **Test coverage is minimal.** There is one render test and one title E2E test. The service, the geolocation flow and the error paths are untested.
9. **Housekeeping.**
   - `styled-components` is an unused dev dependency.
   - `splitVendorChunkPlugin` is deprecated in Vite 6.
   - There are two PR templates (`.github/PULL_REQUEST_TEMPLATE/` and `.github/pull_request_template.md`).
   - The README clone URL is a placeholder.

### Suggested roadmap

1. Fix the `thunderstorm` typo and add a fallback icon for unknown conditions.
2. Handle geolocation and API errors, add a loading state, and disable the button until a position exists.
3. Type the service response and remove `any`.
4. Implement the dynamic backgrounds the README promises, or remove the claim.
5. Bundle icons locally for real offline use.
6. Align the Node version across `engines`, `.nvmrc`, CI and README.
7. Add unit tests for the service (mock `fetch`) and the App flow (mock `navigator.geolocation`).
8. Optional features: °C/°F toggle, city search, forecast, dark mode toggle (the CSS variables already exist).
