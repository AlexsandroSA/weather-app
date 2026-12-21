# Glossary

Main concepts used in the Weather App, grouped by theme. File paths are relative to the repo root. For the bigger picture see [PROJECT.md](PROJECT.md).

## Domain concepts

| Term | Meaning | Where |
|------|---------|-------|
| **Current weather** | The live conditions at a point, as opposed to a forecast. The only data the app shows. | `src/api/services/weather.service.ts` |
| **`Weather`** | What the app displays: `temp` (°C, rounded), `type` (a `Condition`), `name` (city), `country` (ISO code). | `weather.service.ts` |
| **Coordinates (`lat`, `lon`)** | The user's position. Rounded to 2 decimals (~1 km) before leaving the browser. | `useGeolocation`, `roundCoordinate()` |
| **`Condition`** | The app's weather categories: `clear`, `clouds`, `drizzle`, `rain`, `snow`, `thunderstorm`, `atmosphere`. Drives the icon, label and background. | `src/domain/condition.ts` |
| **`toCondition()`** | Maps OWM's `weather[0].main` to a `Condition`. The OWM atmosphere group (Mist, Fog, Haze, Smoke, Dust, Sand, Ash, Squall, Tornado) becomes `atmosphere`; unknown groups fall back to `clouds`. | `condition.ts` |
| **Condition label** | Human text for a condition ("Cloudy", "Fog or haze"), shown next to the icon. | `CONDITION_LABELS` |
| **Last update** | When the shown weather was fetched (`updatedAt`), displayed as "Updated HH:MM". | `useWeather`, `App.tsx` |

## External services and APIs

| Term | Meaning |
|------|---------|
| **OpenWeatherMap (OWM)** | Third-party weather provider. The app uses its *Current weather* endpoint, `GET /weather?lat&lon&units=metric&appid`. |
| **API key** | OWM credential. Either in the client (`VITE_API_KEY`, direct mode) or on the server (`OPENWEATHER_API_KEY`, proxy mode). |
| **Weather proxy** | Netlify Function at `/api/weather` that holds the key server-side, validates coordinates and caches responses for 5 minutes. Opt-in via `VITE_API_URL=/api`. |
| **Geolocation API** | Browser API (`navigator.geolocation.getCurrentPosition`) that returns the user's coordinates after they grant permission. |
| **Netlify** | Hosting: static site, `public/_headers`, and Functions. |

## Application structure

| Term | Meaning | Where |
|------|---------|-------|
| **`App`** | The only screen. Renders from the geolocation and weather states; holds no fetching logic. | `src/App.tsx` |
| **`getWeatherByCoords`** | Fetches and maps the current weather. Validates config and response, 10 s timeout, accepts an `AbortSignal`. Throws `WeatherError`, never returns `undefined`. | `weather.service.ts` |
| **`WeatherError`** | Typed failure with a `kind`: `misconfigured`, `network`, `timeout`, `aborted`, `unauthorized`, `rate_limited`, `http`, `invalid_response`. | `weather.service.ts` |
| **`useGeolocation`** | Hook: `unsupported \| locating \| ready \| error` (reason `denied`, `unavailable`, `timeout`), with `retry()`. | `src/hooks/` |
| **`useWeather`** | Hook: `idle \| loading \| success \| error`, `load(position)`. Cancels superseded requests, keeps the last weather, reads and writes the cache. | `src/hooks/` |
| **Weather cache** | The last successful `Weather` in `localStorage` (24 h, validated, no coordinates). Shown at startup and offline. | `src/helpers/weatherCache.ts` |
| **User-facing messages** | Friendly text per `WeatherError` kind and geolocation failure. Technical details go to the console. | `src/helpers/messages.ts` |
| **`envManager`** | Typed access to the `VITE_*` variables. | `src/helpers/envManager.tsx` |
| **`cn()`** | Merges Tailwind class names (`clsx` + `tailwind-merge`). | `src/lib/utils.ts` |
| **`@` alias** | Import alias for `src/`. | `vite.config.ts`, `tsconfig.json` |

## UI, styling and motion

| Term | Meaning |
|------|---------|
| **shadcn/ui** | Components copied into the repo (`src/components/ui/`) and owned by the project. `Button` (variants `default`, `ghost`; sizes `default`, `sm`) and `Card` (`CardTitle` takes an `as` heading level). |
| **`WeatherIcon`** | Inline SVG icon per condition. Decorative (`aria-hidden`); parts have `wi-*` classes animated by CSS. |
| **`WeatherBackground`** | Full-screen gradient per condition with CSS particles (rain, snow), mist and soft lightning. Crossfades between conditions. |
| **Reduce effects** | Footer toggle that turns the moving background off (WCAG 2.2.2), remembered in `localStorage`. |
| **Micro-interaction** | Small, purposeful animated feedback (button press, entrance, loading spinner, alert shake). Catalog in [ANIMATIONS.md](ANIMATIONS.md#7-micro-interaction-catalog). |
| **Animation ladder** | Choose CSS first, then SVG animated with CSS, then native JS, and a library only when justified. See [ANIMATIONS.md](ANIMATIONS.md#2-tool-selection-ladder). |
| **Motion tokens** | CSS variables for durations, easings and distances (`--motion-*`), exposed as Tailwind classes (`duration-motion-fast`, `ease-motion-standard`). |
| **Reduced motion** | The OS preference (`prefers-reduced-motion: reduce`): icon loops and the moving background stop; transitions become instant. |
| **Design tokens** | Theme colors as CSS variables (`--background`, `--primary`, …) with light and `.dark` sets. |

## Build, PWA and configuration

| Term | Meaning |
|------|---------|
| **Vite** | Dev server (`npm start`, port 5173) and bundler (`npm run build` → `build/`). |
| **`VITE_*` variables** | Only these env vars reach client code. Documented in `.env.example`. |
| **PWA** | Installable app: `public/site.webmanifest` plus a Workbox service worker that precaches the app shell (`autoUpdate`). |
| **Security headers** | `public/_headers`: nosniff, frame denial, referrer and permissions policies, cache rules, and a CSP in report-only mode. |

## Quality and delivery

| Term | Meaning | Where |
|------|---------|-------|
| **Trunk-based development** | `main` is the only long-lived branch; small, short-lived PRs. | `CONTRIBUTING.md` |
| **Guardrails** | Local git hooks (pre-commit: lint, types, tests; commit-msg: Conventional Commits; pre-push: check + build; no commits or pushes to `main`) and CI. | `.githooks/`, `.github/workflows/` |
| **`npm run check`** | Lint + type-check + unit tests in one command. | `package.json` |
| **Vitest** | Unit test runner (jsdom). `npm test`; `npm run test:coverage` enforces the coverage floor. | `vite.config.ts` |
| **Playwright (E2E)** | Browser tests against the dev server, with the API stubbed. `npm run e2e`. | `playwright.config.ts`, `tests-e2e/` |
| **Coverage floor** | Minimum coverage CI accepts: 90% lines, statements and functions, 85% branches. | `vite.config.ts` |
| **ESLint** | Flat config, `--max-warnings 0`. `npm run lint`. | `eslint.config.js` |
| **Dependabot** | Opens dependency-update PRs. | GitHub |
