# Animation & Micro-interaction Guidelines

Status: **guideline only, not implemented yet.** It applies to all animation work, starting with TECHNICAL_PLAN Phase 4 (dynamic backgrounds and local icons). Related: [TECHNICAL_PLAN.md](TECHNICAL_PLAN.md), [GLOSSARY.md](GLOSSARY.md).

## 1. Principles

1. **Purpose first.** Every animation must do one of these: give feedback, show a change of state, guide attention, or express the weather, which is the product's identity. Animation for decoration alone is not enough.
2. **Native before code, code before libraries.** Use the simplest tool that does the job (see Section 2).
3. **Fast and smooth.** Animations must not block interaction, must not cause layout shifts, and must hold 60 fps on a mid-range phone.
4. **Accessible by default.** Every animation respects `prefers-reduced-motion`. Nothing flashes more than 3 times per second.
5. **Consistent.** Use only the shared duration and easing tokens (Section 4), never one-off values.

## 2. Tool selection ladder

Pick the **first** level that can do the job. Moving down a level needs a written reason in the PR.

| Level | Tool | Use it for | Examples in this app |
|-------|------|-----------|----------------------|
| **1. CSS (default)** | `transition`, `@keyframes`, Tailwind utilities, `tailwindcss-animate` (already installed) | State changes, entrances and exits, hover, press, focus, loaders, looping ambient effects | Button press, card entrance, spinner, background gradient crossfade, rain and snow particles |
| **2. SVG** | Inline SVG animated **with CSS** (transform and opacity on groups, `stroke-dashoffset` for line drawing) | Shapes and illustrations that CSS on HTML elements can't draw well | Animated weather icons: rotating sun rays, falling drops, drifting clouds, lightning bolt |
| **3. Native JS** | Web Animations API (`element.animate()`), `requestAnimationFrame` | Values that need runtime data or sequencing that CSS can't express | Temperature count-up, staggered sequences that depend on data |
| **4. External library** | Only after levels 1–3 are ruled out (see Section 6) | Complex orchestration, physics or gestures, or designer-made animation files | Shared-layout transitions, Lottie illustrations from a designer |

Avoid these:
- **SMIL** (`<animate>` inside SVG). It is harder to control and test, and it ignores reduced-motion media queries unless you handle that manually. Animate SVG with CSS instead.
- **Animated GIF or video** for UI elements.
- JS-driven animation of anything CSS can do.

## 3. Performance rules

- **Animate only `transform` and `opacity`** (plus `filter` sparingly). Never animate `width`, `height`, `top`, `left`, `margin` or `box-shadow` directly. To animate a shadow, fade the opacity of a pseudo-element that carries it.
- Use `will-change` only on elements that are about to animate, and remove it afterwards. Never apply it globally.
- **Particle effects** (rain, snow): cap at about 40 DOM elements and reuse them with `animation-iteration-count: infinite` and randomized `animation-delay` / `--x` custom properties. If an effect needs hundreds of particles, that is a valid reason to go to level 3 (`<canvas>` + `requestAnimationFrame`).
- **Pause what isn't visible.** Stop ambient loops when the tab is hidden (`visibilitychange`) or the element is off-screen.
- Inline animated SVGs must stay small (under about 5 kB each). Optimize them with SVGO, and keep `viewBox`, removing fixed `width`/`height`.
- Check with DevTools Performance and Rendering ("Paint flashing", "Frame rendering stats"). No long tasks and no layout thrashing during animations.

## 4. Motion tokens

Define these once, as CSS custom properties in `src/index.css` and as Tailwind theme entries, and use them everywhere.

| Token | Value | Use |
|-------|-------|-----|
| `--motion-duration-instant` | `100ms` | Press and toggle feedback |
| `--motion-duration-fast` | `150ms` | Hover, focus, small state changes |
| `--motion-duration-base` | `250ms` | Entrances, content swaps |
| `--motion-duration-slow` | `400ms` | Background crossfade, larger transitions |
| `--motion-duration-ambient` | `2s`–`20s` | Looping weather effects (per effect) |
| `--motion-ease-standard` | `cubic-bezier(0.2, 0, 0, 1)` | Most transitions |
| `--motion-ease-enter` | `cubic-bezier(0, 0, 0, 1)` (ease-out) | Elements appearing |
| `--motion-ease-exit` | `cubic-bezier(0.3, 0, 1, 1)` (ease-in) | Elements leaving |
| `--motion-distance-sm` | `8px` | Entrance offsets (fade + slide) |

Rules:
- Exits are faster than entrances (about 70% of the duration).
- UI feedback stays at or under 250 ms. Only ambient effects loop.
- Use `linear` easing only for continuous loops (spinners, rotation, falling particles).

## 5. Accessibility (mandatory)

- **Reduced motion.** Under `prefers-reduced-motion: reduce`:
  - Ambient and looping effects stop, showing a static frame.
  - Movement-based transitions become plain opacity fades or are removed.
  - The count-up shows the final value immediately.

  Use Tailwind's `motion-safe:` and `motion-reduce:` variants, or a global fallback:

  ```css
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
  ```

- **No flashing.** The **lightning** effect must never flash more than 3 times in any 1-second period (WCAG 2.3.1), and it should avoid full-screen high-contrast flashes. Prefer a soft brightness pulse.
- **Pause control.** Moving background content that starts automatically and runs longer than 5 seconds needs a way to pause or turn it off (WCAG 2.2.2). Plan a "reduce effects" toggle, persisted in `localStorage`, next to the reduced-motion support.
- **Never rely on animation alone.** Loading, success and error states also have text, and are announced through `aria-live`.
- Animated SVG icons are decorative (`aria-hidden="true"`). The condition is given in text.
- Animations never move focus or delay input. Interactive elements stay clickable while animating.

## 6. When an external library is allowed

A library is allowed only when **all** of these are true, and the PR records the decision in the table below:

1. Levels 1–3 cannot reasonably do it, or would need far more code to maintain.
2. Its gzipped size cost is stated in the PR, and it is lazy-loaded if it isn't needed on first paint.
3. It supports reduced motion, and is tree-shakeable or importable per feature.
4. It is actively maintained.

Candidates, if a need appears:

| Need | Preferred option | Notes |
|------|------------------|-------|
| Orchestrated enter and exit, layout transitions, gestures | **Motion** (`motion`, formerly Framer Motion) | Use its smaller entry points where possible. Has a `useReducedMotion` hook |
| Designer-made illustrations (After Effects) | **Lottie** (`lottie-web` light build, or dotLottie) | Lazy-load it. Static fallback for reduced motion |
| Complex timelines | **GSAP** | Only if Motion doesn't fit. Check the license terms |

Decision log:

| Date | Library | Why levels 1–3 weren't enough | Size (gzip) | PR |
|------|---------|-------------------------------|-------------|----|
| n/a | none yet | n/a | n/a | n/a |

## 7. Micro-interaction catalog

The planned micro-interactions for this app. All are CSS (level 1) unless marked otherwise.

| Element | Trigger | Animation | Duration / easing | Reduced motion |
|---------|---------|-----------|-------------------|----------------|
| Button | hover | background color shift | fast / standard | same (color only) |
| Button | press | `scale(0.97)` | instant / standard | none |
| Button, interactive elements | keyboard focus | focus ring fades in | fast / standard | instant ring |
| "View your weather" button | locating or loading | label swaps to a spinner, button disabled | spinner: linear loop | static "Loading…" text |
| Weather card content | data arrives | fade + `translateY(var(--motion-distance-sm))` → 0, staggered (temperature, location, icon) by about 50 ms | base / enter | fade only |
| Temperature | data arrives | count-up from 0 to the value (**level 3**, `requestAnimationFrame`) | about 600 ms / enter | final value immediately |
| Weather icon | idle | subtle loop per condition, inline SVG (**level 2**): sun rays rotate, drops fall, clouds drift | ambient / linear | static icon |
| Background | condition changes | gradient crossfade (two layers, opacity) | slow / standard | instant swap |
| Background | idle | weather effect: rain or snow particles, cloud drift, lightning pulse | ambient / linear | none (gradient only) |
| Refresh button | click | icon rotates 360° once | base / standard | none |
| Error message | error appears | fade in + a small horizontal shake (2 cycles, 4 px) | base / standard | fade only |
| Offline banner | goes offline or online | slide down and up from the top | base / enter and exit | fade only |

## 8. Implementation conventions

- **Where code lives:**
  - shared tokens and global keyframes go in `src/index.css`, under `@layer base`;
  - Tailwind `keyframes` and `animation` entries go in `tailwind.config.js` (next to the existing `accordion-*` ones);
  - component-specific CSS stays next to the component;
  - animated SVG icons go in `src/assets/icons/` (with the local icons from Phase 4).
- **Naming:** keyframes are named `<effect>-<variant>`, for example `fade-in-up`, `rain-fall`, `sun-rotate`.
- **Tailwind 4:** TECHNICAL_PLAN 3b.5 moves the config to CSS `@theme`. Keeping keyframes and tokens as plain CSS custom properties makes that migration a copy, not a rewrite.
- **Triggering:** prefer toggling a state attribute (`data-state="loading"`, `data-condition="rain"`) and letting CSS react, instead of toggling inline styles from JS.
- **Cleanup:** JS-driven animations (levels 3–4) must cancel on unmount (`animation.cancel()`, `cancelAnimationFrame`).

## 9. Testing

- **Unit (Vitest/jsdom):** jsdom doesn't run animations. Assert on state (`data-state`, classes, text), never wait for `animationend`.
- **E2E (Playwright):**
  - run the main specs with `page.emulateMedia({ reducedMotion: 'reduce' })` for stable timing;
  - add one spec that checks the reduced-motion behavior (no running animations: `document.getAnimations().length === 0` after load);
  - disable animations in screenshot comparisons (`animations: 'disabled'`).
- **Manual:** check each new animation at 4× CPU slowdown in DevTools, and with the OS reduced-motion setting on.

## 10. PR checklist for animation changes

- [ ] Lowest possible level of the ladder (CSS → SVG → native JS → library). If not level 1, the reason is in the PR
- [ ] Animates only `transform` and `opacity` (or explains why not)
- [ ] Uses the motion tokens. No hard-coded durations or easings
- [ ] Reduced-motion behavior implemented and checked
- [ ] No flashing more than 3 per second. Looping effects are pausable
- [ ] Ambient loops pause when hidden
- [ ] Library added? Decision log updated, size stated, lazy-loaded if possible
