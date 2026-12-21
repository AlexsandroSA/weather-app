import type { CSSProperties } from "react";
import { CONDITIONS, type Condition } from "@/domain/condition";
import { usePageHidden } from "@/hooks/usePageHidden";

/*
 * Full-screen background that matches the weather (README "Weather Types").
 * CSS only: gradient layers crossfade on opacity; particles and lightning
 * animate transform/opacity. Styles live in src/index.css (.weather-bg*).
 * Decorative: hidden from assistive technology.
 */

const LAYERS = ["none", ...CONDITIONS] as const;

/** Particle counts stay small (docs/ANIMATIONS.md: about 40 DOM elements max). */
const PARTICLES: Partial<Record<Condition, { kind: "drop" | "flake"; count: number }>> = {
  drizzle: { kind: "drop", count: 18 },
  rain: { kind: "drop", count: 36 },
  thunderstorm: { kind: "drop", count: 36 },
  snow: { kind: "flake", count: 30 },
};

const MIST: ReadonlySet<Condition> = new Set(["clouds", "atmosphere"]);

/** Deterministic pseudo-random spread, so renders are stable and testable. */
function particleStyle(i: number, kind: "drop" | "flake"): CSSProperties {
  const duration = kind === "drop" ? 0.7 + ((i * 7) % 5) * 0.08 : 6 + ((i * 5) % 7) * 0.6;
  return {
    "--x": `${(i * 37) % 100}%`,
    "--duration": `${duration.toFixed(2)}s`,
    "--delay": `${(-((i * 0.37) % duration)).toFixed(2)}s`,
    "--drift": `${((i % 5) - 2) * 10}px`,
  } as CSSProperties;
}

export interface WeatherBackgroundProps {
  condition?: Condition;
  /** User preference: false shows only the gradient (no moving effects). */
  effects: boolean;
}

export function WeatherBackground({ condition, effects }: WeatherBackgroundProps) {
  const hidden = usePageHidden();
  const active = condition ?? "none";
  const particles = condition && effects ? PARTICLES[condition] : undefined;

  return (
    <div
      aria-hidden="true"
      className="weather-bg"
      data-condition={active}
      data-effects={effects ? "on" : "off"}
      data-paused={hidden ? "true" : "false"}
    >
      {LAYERS.map((layer) => (
        <div key={layer} className="weather-bg-layer" data-layer={layer} data-active={layer === active} />
      ))}

      {condition && effects && MIST.has(condition) && (
        <div className="weather-bg-mist">
          {[0, 1, 2].map((i) => (
            <span key={i} className="weather-bg-mist-blob" style={{ "--i": i } as CSSProperties} />
          ))}
        </div>
      )}

      {particles && (
        <div className="weather-bg-particles" data-kind={particles.kind}>
          {Array.from({ length: particles.count }, (_, i) => (
            <span key={i} className={`weather-bg-${particles.kind}`} style={particleStyle(i, particles.kind)} />
          ))}
        </div>
      )}

      {condition === "thunderstorm" && effects && <div className="weather-bg-lightning" />}
    </div>
  );
}
