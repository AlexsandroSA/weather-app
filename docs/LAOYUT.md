Here is a detailed layout specification for Weather App, designed around a single core promise: instant, distraction-free weather data with zero ads and sub-second perceived load time.

1. Visual Architecture & Design System
Theme: Minimalist, high-contrast UI that adapts subtly to current conditions (e.g., muted slate/deep charcoal for overcast/night, soft warm off-white or deep navy for clear skies) while maintaining WCAG AA contrast ratios.

Typography: A clean geometric sans-serif (e.g., Inter or system UI fonts to avoid font-loading lag) paired with tabular-nums / monospace figures for all temperatures, times, and metrics so numbers never shift horizontally as data updates.

Spacing & Grid: Single-column centered container (max-width: 680px on desktop) that fills 100% of the viewport width on mobile with 16px–24px horizontal padding. No sidebars, no navigation drawers, no banners.

2. Section-by-Section Layout
A. Top Utility Bar (height: 48px)
Left: Location indicator — a small pin icon next to the detected city/neighborhood name (e.g., Barueri, SP). Clicking it opens a lightweight inline search input to manually override the location.

Right: Two minimal icon buttons:

Unit Toggle: °C / °F pill switch (persisted in localStorage).

Refresh Icon: Subtle manual refresh trigger (spins while fetching) plus a tiny tooltip/label showing the last updated timestamp (e.g., Updated 1m ago).

B. Hero Section (Above the Fold)
Designed to answer "What is it like outside right now?" in under one second.

Primary Display: Oversized current temperature (e.g., 24°) at clamp(4.5rem, 12vw, 7rem) font size, bold weight.

Condition Row: Directly beside or below the temperature—a clean, monoline weather icon (SVG, inline) paired with a concise condition label (e.g., Partly Cloudy).

Sub-line Summary: One crisp sentence of high-value context: "Feels like 26° • High 28° / Low 18°".

Precipitation Callout (Conditional): Only renders if rain/snow is imminent within the next 2 hours—a subtle pill badge (e.g., "Light rain starting in ~25 min"). Hidden entirely when dry to keep the UI clean.

C. Key Metrics Strip (2×2 Grid on Mobile, 4-Column Row on Desktop)
Compact, flat cards with hairline borders (1px solid), no heavy drop shadows:

Humidity: Percentage + brief feel (e.g., 68%)

Wind: Speed + direction arrow icon (e.g., 14 km/h ↗)

UV Index: Numeric value + severity badge (e.g., 6 • High)

Rain Chance: Probability for the current hour (e.g., 20%)

D. Hourly Forecast Strip
Layout: Horizontally scrollable single row (overflow-x: auto, hidden scrollbar, snap points).

Item Anatomy: Each vertical slot (min-width: 56px) contains:

Time (Now, 13:00, 14:00...)

Tiny condition SVG icon

Temperature (24°)

Rain probability indicator (tiny blue drop + %, only shown if ≥ 20%)

Highlight: The Now slot is subtly highlighted with a pill background or thicker top border.

E. 7-Day Forecast List
Layout: Vertical stacked list separated by faint horizontal dividers (border-bottom).

Row Anatomy:

Day label (Today, Mon, Tue...) — fixed width left-aligned.

Condition icon + optional rain % (if ≥ 20%).

Low temperature (muted color).

Temperature Range Bar: A sleek horizontal pill bar showing the day's min–max range positioned relative to the entire week's lowest and highest temperatures (with a subtle gradient fill).

High temperature (primary color).

Optional Expansion: Tapping a row smoothly expands it inline to reveal sunrise/sunset times, wind peak, and a one-line daily summary.

F. Minimal Footer
Single muted line: Data attribution link (e.g., Data by Open-Meteo) and a subtle status indicator dot (green = live/fresh, gray = cached/offline).

3. Essential States (UX Flows)
First Load / Geolocation Prompt: Instant skeleton shimmer mirroring the exact dimensions of the Hero, Metrics, and Hourly strip so there is zero layout shift (CLS = 0). If geolocation hasn't been granted yet, show a clean centered card with a single button: "Use my location" and a secondary text link "Search manually".

Cached Instant View: On repeat visits, immediately render the last fetched data from localStorage with a subtle "Updating..." pulse in the top bar while fetching fresh coordinates and weather in the background.

Error / Denied Permission: Plain-language message explaining location access is blocked, with an autofocused city search input immediately available so the app remains usable without retrying permissions.

Offline State: Keeps the last known forecast visible and displays a thin, non-intrusive banner at the top: "Offline — showing weather from [timestamp]".

4. Performance & Responsive Considerations
Single Screen Efficiency: On a standard mobile viewport (e.g., 390×844), the user sees the Top Bar + Hero + Metrics Strip + Hourly Forecast completely above the fold without scrolling.

Desktop Scaling: Remains centered in a clean reading column with generous breathing room rather than stretching metrics awkwardly across ultrawide screens.

Zero Bloat: No carousels, no radar map embeds on initial load, no cookie banners, no pop-ups, and inline SVG icons to keep the total bundle size minimal.