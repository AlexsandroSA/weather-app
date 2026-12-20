# Weather App

[![Netlify Status](https://api.netlify.com/api/v1/badges/e620c35f-9261-44f4-ad69-f685de443b93/deploy-status)](https://app.netlify.com/sites/hopeful-morse-972f17/deploys)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node Version](https://img.shields.io/badge/node-%3E%3D24-brightgreen)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-blue)](https://www.typescriptlang.org/)

A fast, simple and intuitive weather app with a clean interface — no clutter, no ads.

![Weather App Preview](/cover.png)

**[View Live Demo →](https://hopeful-morse-972f17.netlify.app/)**

## ✨ Features

- 🌍 **Geolocation-based** — Detects your location, with clear messages if access is denied
- 🎨 **Dynamic backgrounds** — Animated, CSS-only effects that match the weather, with a "Reduce effects" switch
- 📱 **PWA support** — Install on any device; offline it shows your last update
- ♿ **Accessible** — Live status announcements, AA contrast, respects reduced motion
- ⚡ **Lightning fast** — Built with Vite, ~57 kB of JS gzipped, no third-party requests besides the weather API
- 🧪 **Fully tested** — Unit tests with Vitest (coverage floor), E2E with Playwright

## 🚀 Getting Started

### Prerequisites

- Node.js 24 or higher (see `.nvmrc`)
- npm or yarn
- [OpenWeatherMap API key](https://openweathermap.org/appid) (free)

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/AlexsandroSA/weather-app.git
   cd weather-app
   ```

2. **Set up environment variables**

   ```bash
   cp .env.example .env
   ```

   Then edit `.env` and add your OpenWeatherMap API key:

   ```env
   VITE_API_URL=https://api.openweathermap.org/data/2.5
   VITE_API_KEY=your_api_key_here
   ```

3. **Install dependencies**

   ```bash
   npm install
   ```

4. **Start the development server**

   ```bash
   npm start
   ```

   Open [http://localhost:5173](http://localhost:5173) in your browser.

## 📜 Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start development server |
| `npm run build` | Build for production |
| `npm run preview` | Preview production build |
| `npm test` | Run unit tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:ui` | Run tests with Vitest UI |
| `npm run test:coverage` | Run unit tests with the coverage floor (as CI does) |
| `npm run check` | Lint + type-check + unit tests (runs on every commit) |
| `npm run e2e` | Run E2E tests (first time: `npx playwright install chromium`) |
| `npm run e2e:ui` | Run E2E tests with UI |
| `npm run lint` | Run ESLint |
| `npm run type-check` | Run TypeScript type checking |

## 🌤️ Weather Types

The app supports dynamic backgrounds for these weather conditions:

| Type | Description |
|------|-------------|
| ☀️ Clear | Warm sunset gradient |
| ☁️ Clouds | Silver-gray atmosphere |
| 🌧️ Drizzle | Soft blue tones |
| 🌧️ Rain | Deep blue with rain animation |
| ❄️ Snow | Light blue with snowfall effect |
| ⛈️ Thunderstorm | Dark purple with rain and soft lightning |
| 🌫️ Fog, mist, haze… | Misty gray with drifting mist |

With "Reduce effects" on, or when your system asks for reduced motion, only the gradient is shown.

## ☁️ Deploying (Netlify)

The site deploys as static files from `build/`, with security headers from `public/_headers`.

- **Direct mode (default):** set `VITE_API_URL` and `VITE_API_KEY`. The key is visible in the bundle, so restrict it in your OpenWeatherMap account.
- **Proxy mode (recommended):** set `VITE_API_URL=/api`, leave `VITE_API_KEY` empty, and set `OPENWEATHER_API_KEY` for the function in `netlify/functions/weather.ts`. The key never reaches the browser.
- The Content-Security-Policy ships in **report-only** mode. Check the browser console on a deploy preview, then rename the header to `Content-Security-Policy` to enforce it.

## 📚 Documentation

- [docs/PROJECT.md](docs/PROJECT.md) — idea and goal, architecture, configuration and current state
- [docs/GLOSSARY.md](docs/GLOSSARY.md) — main concepts and terms mapped to the code
- [docs/TECHNICAL_PLAN.md](docs/TECHNICAL_PLAN.md) — technical analysis, phased plan and its status
- [docs/ANIMATIONS.md](docs/ANIMATIONS.md) — animation and micro-interaction guidelines (CSS first, then SVG, native JS, libraries)
- [CONTRIBUTING.md](CONTRIBUTING.md) — trunk-based workflow, small PRs and guardrails

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

Made with ❤️ by [Alexsandro Silva Alves](https://github.com/alexsandrosa)
