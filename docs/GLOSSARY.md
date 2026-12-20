# Glossary

Main concepts used in the Weather App, grouped by theme. File paths are relative to the repo root. For the bigger picture see [PROJECT.md](PROJECT.md).

## Domain concepts

| Term | Meaning | Where |
|------|---------|-------|
| **Current weather** | The live conditions at a point, as opposed to a forecast. The only data the app shows. | `src/api/services/weather.service.tsx` |
| **Coordinates (`lat`, `lon`)** | Latitude and longitude of the user. Input to the weather API. | `App.tsx` (`Position`) |
| **Position** | App state holding the user's coordinates. Starts at `{ lat: 0, lon: 0 }` until geolocation answers. | `App.tsx` |
| **Condition / weather type** | The short label for the weather, taken from `weather[0].main` and lower-cased (e.g. `rain`, `clouds`). Called `type` in the code. | `weather.service.tsx`, `TIcon` |
| **Temperature** | Returned in Kelvin by OpenWeatherMap. Converted to °C (`K − 273.15`) and rounded. | `weather.service.tsx` |
| **Location** | City name plus ISO country code, shown as `City, CC`. | `App.tsx` (`Weather.name`, `Weather.country`) |
| **Weather icon** | Image for a condition, looked up by `type`. Currently hot-linked from iconfinder. | `src/enums/icons.enum.ts` |
| **Dynamic background** | Planned and documented feature: a background that matches the condition (gradient, rain, snow, lightning). **Not implemented.** | README (Weather Types) |

## External services and APIs

| Term | Meaning |
|------|---------|
| **OpenWeatherMap (OWM)** | Third-party weather provider. The app uses its free *Current weather* endpoint, `GET /weather?lat&lon&appid`. |
| **API key (`appid`)** | Credential for OWM, passed as `VITE_API_KEY`. Embedded in the client bundle, so it is not secret. |
| **Geolocation API** | Browser API (`navigator.geolocation.getCurrentPosition`) that returns the user's coordinates after they grant permission. |
| **Netlify** | Hosting and deploy platform for the live demo. |

## Application structure

| Term | Meaning | Where |
|------|---------|-------|
| **`App`** | The only screen. It owns the state (`position`, `weather`, `error`), triggers the fetch and renders the card. | `src/App.tsx` |
| **Weather service** | Function `getWeatherByCoords(lat, lon)`. It calls OWM and maps the response to `{ temp, type, name, country }`. | `src/api/services/weather.service.tsx` |
| **`envManager`** | Helper that exposes `VITE_*` environment variables as typed constants (`appName`, `appVersion`, `apiUrl`, `apikey`, `appUrl`). | `src/helpers/envManager.tsx` |
| **`TIcon`** | Union type of the supported conditions. Includes the misspelled `thunderstom`. | `src/types/icon.type.ts` |
| **`ICON_ENUM`** | `Record<TIcon, string>` mapping each condition to an icon URL. (A plain object, despite the name.) | `src/enums/icons.enum.ts` |
| **`cn()`** | Utility that merges Tailwind class names (`clsx` + `tailwind-merge`). | `src/lib/utils.ts` |
| **`@` alias** | Import alias for `src/`, set in `vite.config.ts` and `tsconfig.json`. | `vite.config.ts` |

## UI and styling

| Term | Meaning |
|------|---------|
| **shadcn/ui** | Approach where UI components are copied into the repo (`src/components/ui/`) and owned by the project, not installed as a library. Configured in `components.json`. |
| **Card / Button** | The two shadcn-style components in use. `Card` is the weather container, `Button` is "View your weather". |
| **`version` component** | UI element in `src/components/ui/` meant for showing the app version. It is not imported anywhere: `App.tsx` renders the version inline. |
| **Radix Slot** | Primitive behind `Button`'s `asChild` prop. |
| **CVA (class-variance-authority)** | Library that defines component style variants, used by `Button`. |
| **Tailwind CSS** | Utility-first CSS framework. Theme tokens are CSS variables in `src/index.css`. |
| **Design tokens / CSS variables** | `--background`, `--primary`, `--muted-foreground`, etc., with light and `.dark` sets. Dark mode is defined but has no toggle. |
| **Micro-interaction** | Small, purposeful animated feedback for one action (button press, focus, loading, data arriving). The catalog is in [ANIMATIONS.md](ANIMATIONS.md#7-micro-interaction-catalog). |
| **Animation ladder** | The rule for choosing an animation tool: CSS first, then SVG (animated with CSS), then native JS (Web Animations API), and an external library only when justified. See [ANIMATIONS.md](ANIMATIONS.md#2-tool-selection-ladder). |
| **Motion tokens** | Shared CSS variables for animation durations, easings and distances (`--motion-duration-*`, `--motion-ease-*`). |
| **Reduced motion** | The OS-level preference (`prefers-reduced-motion: reduce`) that every animation must respect, by stopping loops and replacing movement with fades. |
| **lucide-react** | Icon library (installed, not used by the weather card). |

## Build, PWA and configuration

| Term | Meaning |
|------|---------|
| **Vite** | Dev server and bundler. `npm start` serves on port 5173. `npm run build` outputs to `build/`. |
| **`VITE_*` variables** | Only env vars with this prefix are exposed to client code. Defined in `.env` and documented in `.env.example`. |
| **PWA** | Progressive Web App: installable, with a manifest and service worker. Provided by `vite-plugin-pwa`. |
| **Service worker (Workbox)** | Background script that caches the app shell. `registerType: "autoUpdate"` refreshes it when a new version ships. |
| **Web manifest** | `public/site.webmanifest`. Names the app and its icons for installation. |
| **Vendor chunk splitting** | `splitVendorChunkPlugin` separates dependencies from app code in the bundle. It is deprecated in Vite 6. |

## Quality and delivery

| Term | Meaning | Where |
|------|---------|-------|
| **Vitest** | Unit test runner (jsdom environment, globals on). `npm test`. | `src/App.test.tsx`, `src/test/setup.ts` |
| **Testing Library** | Renders components and queries them like a user would. Wrapped by `test-utils`. | `src/utils/test-utils.tsx` |
| **Playwright (E2E)** | Browser-level tests against the running app. `npm run e2e`. | `tests-e2e/`, `playwright.config.ts` |
| **ESLint** | Linting with `--max-warnings 0` (flat config). `npm run lint`. | `eslint.config.js` |
| **Type-check** | `tsc` without emit. Also the first step of `npm run build`. | `tsconfig.json` |
| **PR check (CI)** | GitHub Actions workflow on pull requests to `main`: install, test, build. | `.github/workflows/pull_request.yml` |
| **Dependabot** | Bot that opens dependency-update PRs (see the git history). | GitHub |

## Known issues in the vocabulary

- **`thunderstom`** is a typo for *thunderstorm*. It makes the thunderstorm icon fail to resolve.
- **`ICON_ENUM`** is not a TypeScript `enum`, it is a lookup object.
- **"Dynamic backgrounds"** and **"offline support"** appear in the README as features. They are goals, not current behavior (see [PROJECT.md](PROJECT.md#current-state-vs-stated-goals)).
