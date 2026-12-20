# Technical Analysis & Plan

Date: 2026-12-20 · Scope: whole repository at `main` (commit `74a2085`) · Related: [PROJECT.md](PROJECT.md), [GLOSSARY.md](GLOSSARY.md)

## 1. Summary

The app is a ~150-line single-screen React MVP with a solid toolchain around it. The foundations are fine: it builds in 1.5 s, the bundle is small, and it is strict-mode TypeScript with a CI check. The **application logic is the weak part**: error handling, a typo that breaks one condition, and no real test coverage. The README also promises features that don't exist.

Recommended order: **fix correctness → make it robust and tested → fix the tooling and CI → build the promised features**.

## Status (updated 2026-12-20)

The analysis below is kept as the baseline it was written against. Execution, one PR per context:

| Phase | Item | Status | Branch |
|-------|------|--------|--------|
| 0 | Lint green, CI checks, git hooks (Q3, T2, T5) | ✅ Done | `chore/guardrails` (#65) |
| 0 | Node 24 LTS (D1, T1); non-major security bumps (S2) | ✅ Done | `chore/security-deps` |
| 0 / 3 | `tailwindcss-animate` to devDeps (S5); remove dead code and deps (T3, T4); drop `@types/jest` (Q4) | ✅ Done | `chore/cleanup-deps` |
| 1 | Condition domain model (A1, A2) | ✅ Done | `fix/weather-conditions` |
| 1 | Service: typed errors, validation, config guard, timeout, rounded coordinates (A3, A5, A7–A10, S4) | ✅ Done | `fix/weather-service` |
| 1 | App state machine, hooks, geolocation errors, refresh (A4, A6, A11, U4) | ✅ Done | `fix/app-states` |
| 2 | Unit tests for every component, helper and util | ✅ Done | `test/ui-components-and-utils`, `test/helpers-and-service`, `test/app-flow` |
| 2 | E2E in CI, coverage floor (Q1, Q2) | ✅ Done | `test/e2e` |
| 3 | Vitest 5, ESLint 10, `vite-plugin-pwa` 2; `npm audit` 0 (S2) | ✅ Done | `chore/security-deps` |
| 3 | API key proxy (S1, D2) | ✅ Done, **opt-in**: set the Netlify variables to switch | `feat/api-proxy` |
| 3 | Security headers, CSP (report-only), single manifest (T8) | ✅ Done; **enforce CSP** after a deploy preview | `chore/security-headers` |
| 3b | Vite 8, TypeScript 7, Tailwind 4, React 19 | ⏸ Not started (optional) | n/a |
| 4 | Local SVG icons (S3, U2 icons) | ✅ Done | `feat/local-icons` |
| 4 | Motion tokens, micro-interactions (ANIMATIONS.md) | ✅ Done | `feat/motion-and-micro-interactions` |
| 4 | Dynamic backgrounds, "Reduce effects" (U1, D4) | ✅ Done | `feat/dynamic-backgrounds` |
| 4 | Offline: last result with update time (U2) | ✅ Done | `feat/offline-last-result` |
| 4 | Accessibility pass (U5) | ✅ Done | `fix/a11y-structure` |
| 4 | °C/°F, dark mode toggle, city search (U3, U6) | ⏸ Optional, not started | n/a |
| 5 | Docs and README in sync (T7) | ✅ Done | `docs/update-after-plan` |

Decisions taken: D1 Node 24 LTS · D2 Netlify Function proxy (opt-in) · D3 hand-written type guards · D4 backgrounds implemented · D5 Vitest 5 for security, other majors deferred to 3b.

## 2. Baseline (measured on 2026-12-20, Node 26.6)

| Check | Result |
|-------|--------|
| `tsc --noEmit` | ✅ no errors |
| `npm test` | ✅ 1 test, 1 file passing |
| `vite build` | ✅ 1.5 s. JS 4.6 kB app + 167 kB vendor (54 kB gzip), CSS 9 kB. SW precaches 6 files, 178 kB |
| `npm run lint` | ❌ fails: 1 warning, with `--max-warnings 0`. `react-refresh/only-export-components` in `src/components/ui/button.tsx:45` (exports `buttonVariants` next to the component) |
| `npm audit` | ⚠️ 38 findings: 4 critical, 9 high, 23 moderate, 2 low. All in dev and build tooling, none in the shipped bundle. Criticals: `vite` (dev-server `launch-editor`, **patch fix in 6.4.6**), `cross-spawn` (patch fix), `vitest` and `tinypool` (**fix needs Vitest 5**, a major). High: `postcss` (**patch fix in 8.5.35**) and others |
| `npm outdated` | ⚠️ Many majors behind. Tooling: vite 6→8, vitest 3→5, typescript 5.9→7, eslint 8→10, `@vitejs/plugin-react` 4→6, `vite-plugin-pwa` 1→2, jsdom 23→31, Playwright 1.57→1.66. UI: tailwindcss 3→4 (with `tailwind-merge` 2→3), react 18→19, `lucide-react` 0.x→1.x |
| Coverage | One render test. Service, geolocation flow, error paths and E2E behavior are untested |
| E2E | The only test checks the page title. `webServer` is commented out in `playwright.config.ts`. `baseURL` comes from `VITE_APP_URL`, so it needs a manually started server |
| CI | Runs `npm test` and `build` on Node 20. It does **not** run `lint`, `type-check` or E2E, and doesn't match `engines` (`>=23`) |

## 3. Findings

Severity: **P0** wrong behavior for users · **P1** reliability and quality · **P2** tooling and housekeeping · **P3** features.

### Application correctness

| ID | Sev | Finding | Evidence | Impact |
|----|-----|---------|----------|--------|
| A1 | P0 | Thunderstorm icon never resolves | `thunderstom` in `icon.type.ts` and `icons.enum.ts`. OWM returns `Thunderstorm` | Broken image during storms |
| A2 | P0 | Unsupported conditions break the icon | OWM `Mist`, `Fog`, `Haze`, `Smoke`, `Dust`, `Sand`, `Ash`, `Squall`, `Tornado` have no entry | Broken image. `type` is cast, not validated |
| A3 | P0 | Failed fetch crashes the click handler | `weather.service.tsx` ends in `.catch(console.log)` and returns `undefined`. `App.tsx` then reads `response.temp` | Uncaught TypeError, no UI feedback |
| A4 | P0 | Denied or failed geolocation is silent | `getCurrentPosition` has no error callback. Position stays `{0,0}` | The button can request weather for 0°N 0°E |
| A5 | P0 | HTTP errors are not checked | `response.json()` runs without checking `response.ok`. A 401 (bad key) or 429 throws on `data.main.temp` | Same crash as A3, with a confusing cause |
| A6 | P1 | No loading or disabled state | Button is clickable before a position exists and during the request | Double requests, no feedback |
| A7 | P1 | Weak typing | `response: any` with an eslint-disable in `App.tsx`. Service return is inferred, and `data` is untyped JSON | Bugs like A1/A2 pass the compiler |
| A8 | P1 | Stringly-typed config | `envManager` falls back to `""`. A missing `VITE_API_KEY` gives a 401 at runtime instead of a clear startup error | Hard to diagnose |
| A9 | P1 | Fetch URL built by string concatenation, no `AbortController` or timeout | `weather.service.tsx` | Hung requests and no cancel on unmount |
| A10 | P2 | `try`-less `async` flow mixed with `.then` chains | `weather.service.tsx` | Inconsistent style, harder to test |
| A11 | P2 | State design | `position` defaults to `{0,0}` and `lat`/`lon` are derived with a redundant ternary. `savePosition` and `geo` memoization add ceremony. `error` is `{status, message}` but `status` is always `""` | Noise. Replace with a `status` state machine |

### Security and privacy

| ID | Sev | Finding | Notes |
|----|-----|---------|-------|
| S1 | P1 | API key is shipped in the client bundle (`VITE_API_KEY`) and sent as a query param | Acceptable for a free key, but extractable. Mitigate with a Netlify Function proxy, or at least rotate and set usage limits |
| S2 | P1 | `npm audit` reports 4 critical and 9 high | All in dev and build tooling, not in what ships to users. The real exposure is a developer machine running `npm start` or tests. Most are fixed by **non-major** bumps (`vite` 6.4.6, `postcss` 8.5.35, `cross-spawn`), so they belong in Phase 0. Only the Vitest and Tinypool criticals need a major upgrade (Vitest 5) |
| S5 | P2 | Runtime/dev dependency split is wrong | `tailwindcss-animate` is in `dependencies`, which drags `tailwindcss`, `postcss` and `sucrase` into the "production" tree, so `npm audit --omit=dev` is noisy. It is build-time only and should be a devDependency |
| S3 | P2 | Icons loaded from `cdn2.iconfinder.com` | Third-party request on every load, which discloses the user's IP and breaks offline. Also no CSP |
| S4 | P2 | Precise coordinates are sent to a third party | Inherent to the design. Round to 2 decimals (~1 km) before sending, and document it |

### Quality and tests

| ID | Sev | Finding |
|----|-----|---------|
| Q1 | P1 | No tests for the service, the geolocation flow, or any failure path. Nothing guards A1–A5 |
| Q2 | P1 | E2E asserts only the title and needs a manually started server (`webServer` commented out) |
| Q3 | P2 | Lint fails on `button.tsx` (rule from the shadcn pattern). Move `buttonVariants` to its own file, or scope-disable the rule |
| Q4 | P2 | `@types/jest` is installed next to Vitest globals. This can cause type conflicts |

### Build, CI and tooling

| ID | Sev | Finding |
|----|-----|---------|
| T1 | P1 | Node version mismatch: `engines >=23`, `.nvmrc` and CI at 20, README says 20. Pick one LTS (see D1) and apply it everywhere |
| T2 | P1 | CI skips lint, type-check and E2E, and it fails to catch the current lint failure |
| T3 | P2 | `splitVendorChunkPlugin` is deprecated, and it must go before any Vite major upgrade. Drop it (there is one vendor chunk anyway), or use `build.rollupOptions.output.manualChunks` |
| T4 | P2 | Dead code and dependencies. `styled-components` is unused. `lucide-react` is not imported anywhere. `src/components/ui/version.tsx` is never imported (`App.tsx` renders the version inline). `dotenv` is used only by Playwright |
| T5 | P2 | Duplicate PR templates (`.github/pull_request_template.md` and `.github/PULL_REQUEST_TEMPLATE/…`) |
| T6 | P2 | Dependencies pinned exactly, with many majors behind (see Section 2). Dependabot is working, so schedule the major upgrades deliberately |
| T7 | P2 | README badges and clone URL are stale (TS 5.2, Node ≥20, placeholder `your-username`) |
| T8 | P2 | PWA: `registerType: autoUpdate` with no runtime caching for the API or icons, so "works offline" is only true for the shell. `theme-color` is static white |

### Product and UX gaps (README vs reality)

IDs use `U` so they don't collide with the P0–P3 severity labels.

| ID | Finding |
|----|---------|
| U1 | **Dynamic backgrounds** are documented but not implemented |
| U2 | **Offline** is claimed. The shell loads, but weather requires the network and the icons are remote |
| U3 | Temperature is °C only. There is no unit setting |
| U4 | No refresh. After the first load the button disappears and the only way to update is a page reload |
| U5 | No accessibility pass: empty `<figcaption>`, no `aria-live` for results or errors, and no focus management |
| U6 | Dark mode tokens exist but are unused |

## 4. Plan

Each phase ends in a releasable state and ships as **one PR per numbered item, or per phase for small phases**, so each change has a green CI run and is easy to revert. Sizes are rough (S ≤ ½ day, M ≈ 1 day, L ≈ 2–3 days).

**Before Phase 1, decide D1 (Node) and D2 (API key proxy).** D2 changes the service URL, the config guard, the E2E stubs and the offline cache. Deciding it late means rewriting Phase 1 work.

### Phase 0: Safety net and quick security wins (S)
Do this first so later changes are verified.
1. Fix lint (Q3) so `npm run lint` is green.
2. Decide the Node baseline (T1, D1). Update `engines`, `.nvmrc`, CI matrix and README together.
3. Extend CI (T2): add `lint` and `type-check`. Keep `test` and `build`.
4. **Non-major security bumps (S2):** `vite` → 6.4.6+, `postcss` → 8.5.35+, and `npm audit fix` without `--force`. This clears most critical and high findings with no API changes.
5. Move `tailwindcss-animate` to devDependencies (S5).

*Done when:* CI is green on a PR and runs lint, types, tests and build. `npm audit` has only the Vitest-major items left at critical.

*Status (2026-12-20):* items 1 and 3 are done in the guardrails PR, which also adds the local git hooks, the PR template and `CONTRIBUTING.md` (closes Q3, T2, T5). CI reads Node from `.nvmrc`, so D1 is a one-file change. Items 2, 4 and 5 are open.

### Phase 1: Correctness (M)
Fixes A1–A11, in this order:
1. **Domain model.** Define `type Condition = 'clear' | 'clouds' | 'drizzle' | 'rain' | 'snow' | 'thunderstorm' | 'atmosphere'`. Add `toCondition(owmMain: string): Condition`, which maps `Mist/Fog/Haze/Smoke/Dust/Sand/Ash/Squall/Tornado` to `atmosphere` and falls back for unknown values. This fixes A1 and A2 and removes the `thunderstom` typo.
2. **Service rewrite.** `getWeatherByCoords` should:
   - build the URL with `URL`/`URLSearchParams`, add `units=metric` (drop the manual Kelvin math), and use an `AbortSignal`;
   - check `response.ok`;
   - validate the response shape (a small type guard, or `zod` if a dependency is acceptable);
   - **throw** a typed `WeatherError` (`network | unauthorized | rate_limited | invalid_response`) instead of swallowing errors.
   Keep the base URL injectable, so switching to the proxy (D2) is a config change and not a rewrite.
3. **Config guard.** Validate the required `VITE_*` variables once at startup (A8) and show a clear "misconfigured" state. With the proxy, the client needs only the API base path. The key check moves to the function.
4. **App state machine.** Replace `position`/`weather`/`error` with a `status` of `idle | locating | ready | loading | success | error` (A4, A6, A11). Add the geolocation error callback and handle `PERMISSION_DENIED`, `POSITION_UNAVAILABLE` and `TIMEOUT` with distinct messages. Disable the button until a position exists. Remove `any` (A7).
5. Move the logic into hooks (`useGeolocation`, `useWeather`) so `App.tsx` is only rendering.
6. Add a **Refresh** action after success (U4).

*Done when:* all P0 and P1 application findings are closed, and each has a test from Phase 2.

### Phase 2: Tests (M). Run alongside Phase 1
1. **Unit, service:** mock `fetch` for success, 401, 429, malformed JSON, network failure and abort. Test `toCondition` for all OWM values, including each atmosphere type.
2. **Component:** mock `navigator.geolocation` for granted, denied, unsupported and timeout. Assert loading, success, error and retry UI.
3. **E2E:** enable `webServer` in `playwright.config.ts` (`npm start`) so `npm run e2e` is self-contained. Stub the OWM route with `page.route` and grant or deny geolocation through the Playwright context. Cover the happy path and the denied path. Run it in CI.
4. Set a coverage floor on `src/` (for example 80% lines) after the tests land.

*Done when:* A1–A5 each have a test that fails before the fix and passes after it, and CI runs unit and E2E.

### Phase 3: Security and dependencies (M)
1. **Vitest 5** (with `@vitest/ui`, `@vitest/coverage-v8`, a recent jsdom), to clear the remaining critical findings (S2). Drop `@types/jest` in the same PR (Q4).
2. Remove dead code and unused dependencies (T4) and the deprecated plugin (T3). Remove the duplicate PR template (T5).
3. Key handling (S1). Choose one:
   - **Light:** keep the client key, restrict it and rotate it.
   - **Recommended:** add a Netlify Function `/api/weather?lat&lon` that holds the key server-side. The app calls only same-origin. This also removes the key from the bundle and gives one place for caching and rate limiting.
4. Round coordinates to 2 decimals before the call (S4). Add a security header and CSP config (`netlify.toml` or `_headers`) once the icons are local.

*Done when:* `npm audit` reports no critical or high findings, and no secret is in the bundle (if the proxy is chosen).

### Phase 3b: Toolchain modernization (L). Optional, after Phase 2
Upgrade majors one per PR, with the test suite as the guard. Not needed for correctness or security. The order goes from least to most disruptive:
1. Playwright 1.66, `vite-plugin-pwa` 2, `@vitejs/plugin-react` 6.
2. **Vite 8.** Needs T3 done first. Check Node and plugin compatibility.
3. **ESLint 9/10 with flat config.** Replaces `.eslintrc.json`. Upgrade `react-hooks` and `react-refresh` plugins together.
4. **TypeScript 7.** Test separately, since the compiler changed substantially.
5. **Tailwind 4 with `tailwind-merge` 3.** This is a CSS-first config migration and touches the shadcn components and `index.css` tokens. Best done just before Phase 4's background work, not after it.
6. **React 19.** Defer until a feature needs it.

### Phase 4: Make the README true (L)
Do these after the app is stable. Each item is independent.
1. **Local icons (S):** bundle SVGs in `src/assets` or `public/`. Replace `ICON_ENUM` with an import map. This closes S3 and the icon half of offline (U2).
2. **Dynamic backgrounds (M):** a `data-condition` attribute on the root plus per-condition CSS gradients. Add rain, snow and lightning with CSS animation only, and respect `prefers-reduced-motion`. Follow [ANIMATIONS.md](ANIMATIONS.md) (tool ladder, motion tokens, micro-interaction catalog, and the WCAG no-flash rule for lightning).
3. **Offline (M):** keep the last successful result (in `localStorage`, or Workbox runtime caching of the same-origin proxy route) and show a visible "offline, showing last update at HH:MM" state. Don't cache third-party URLs that contain the API key.
4. **Accessibility (S):** `aria-live="polite"` on the result and error region, meaningful `alt` and caption text, visible focus, contrast check on each background.
5. Optional: °C/°F toggle, dark mode toggle (tokens exist), city search.

*Done when:* every feature listed in the README works, or its claim is removed.

### Phase 5: Documentation and housekeeping (S)
Update the README badges and clone URL (T7), keep `docs/` in sync, and add a short `CONTRIBUTING` note with the Node version and the commands to run before a PR.

## 5. Risks and decisions needed

| # | Decision | Recommendation |
|---|----------|----------------|
| D1 | Node baseline (**decide before Phase 0**) | Node 24 LTS (supported to April 2028). Node 23 is end-of-life, and Node 22 leaves support in April 2027, which is too soon to adopt now |
| D2 | Keep the client-side API key or add a proxy? (**decide before Phase 1**) | Proxy through a Netlify Function, since the app is already on Netlify |
| D3 | Validation library (`zod`) or hand-written type guards? | Hand-written guard. The response shape is tiny, so avoid a dependency |
| D4 | Implement dynamic backgrounds or drop the claim? | Implement them, since they are the product's identity. It is cheap with CSS only |
| D5 | Major upgrades | Vitest 5 is required for security (Phase 3). The rest are optional (Phase 3b) and come after Phase 2. Without tests, upgrades are blind |

Main risks:
- Upgrading tooling before tests exist (hence Phase 2 before Phase 3).
- OWM free-tier limits if a proxy cache is not added.
- Rework if D2 is decided after Phase 1.
- The Tailwind 4 migration colliding with the background work, if they run in parallel.

## 6. Suggested order and effort

| Phase | Effort | Depends on |
|-------|--------|-----------|
| 0 Safety net and quick security wins | S | D1 |
| 1 Correctness | M | 0, D2 |
| 2 Tests | M | in parallel with 1 |
| 3 Security and dependencies | M | 2 |
| 3b Toolchain modernization (optional) | L | 2, 3 |
| 4 Promised features | L | 1, 2 (and 3b.5 if Tailwind 4 is planned) |
| 5 Docs | S | all |

Total: roughly 6–8 working days for one developer, plus 2–3 days if Phase 3b is done. After Phases 0–2 (about 3 days) the app is correct and covered, which is the point where it's safe to share.
