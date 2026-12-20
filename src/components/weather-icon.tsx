import type { ReactNode, SVGProps } from "react";
import type { Condition } from "@/domain/condition";
import { cn } from "@/lib/utils";

/*
 * Bundled weather icons (inline SVG, no network request).
 * Parts carry `wi-*` class names so CSS can animate them later
 * (docs/ANIMATIONS.md, level 2: SVG animated with CSS).
 */

const CLOUD_PATH =
  "M18 46h28a10 10 0 0 0 1.2-19.93A14 14 0 0 0 20.4 22.6 12 12 0 0 0 18 46Z";

function Cloud({ className, fill = "#CBD5E1" }: { className?: string; fill?: string }) {
  return <path className={cn("wi-cloud", className)} d={CLOUD_PATH} fill={fill} />;
}

function Sun({ cx = 32, cy = 32, r = 11 }: { cx?: number; cy?: number; r?: number }) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4;
    const inner = r + 4;
    const outer = r + 9;
    return (
      <line
        key={i}
        x1={cx + inner * Math.cos(angle)}
        y1={cy + inner * Math.sin(angle)}
        x2={cx + outer * Math.cos(angle)}
        y2={cy + outer * Math.sin(angle)}
      />
    );
  });
  return (
    <g className="wi-sun">
      <g className="wi-sun-rays" stroke="#F59E0B" strokeWidth={3} strokeLinecap="round">
        {rays}
      </g>
      <circle cx={cx} cy={cy} r={r} fill="#FBBF24" />
    </g>
  );
}

function Drops({ count, length, color }: { count: number; length: number; color: string }) {
  const start = 32 - ((count - 1) * 8) / 2;
  return (
    <g className="wi-drops" stroke={color} strokeWidth={3} strokeLinecap="round">
      {Array.from({ length: count }, (_, i) => (
        <line key={i} className="wi-drop" x1={start + i * 8} y1={50} x2={start + i * 8 - 2} y2={50 + length} />
      ))}
    </g>
  );
}

const ICONS: Record<Condition, ReactNode> = {
  clear: <Sun />,
  clouds: (
    <>
      <Cloud className="wi-cloud-back" fill="#94A3B8" />
      <g transform="translate(-6 6)">
        <Cloud />
      </g>
    </>
  ),
  drizzle: (
    <>
      <Cloud />
      <Drops count={3} length={4} color="#60A5FA" />
    </>
  ),
  rain: (
    <>
      <Cloud fill="#94A3B8" />
      <Drops count={4} length={8} color="#3B82F6" />
    </>
  ),
  snow: (
    <>
      <Cloud />
      <g className="wi-flakes" fill="#93C5FD">
        {[24, 32, 40].map((x, i) => (
          <circle key={x} className="wi-flake" cx={x} cy={i % 2 ? 56 : 52} r={2.5} />
        ))}
      </g>
    </>
  ),
  thunderstorm: (
    <>
      <Cloud fill="#64748B" />
      <path className="wi-bolt" d="M33 44 25 56h7l-3 8 10-13h-7l3-7Z" fill="#FACC15" />
    </>
  ),
  atmosphere: (
    <g className="wi-fog" stroke="#94A3B8" strokeWidth={3} strokeLinecap="round" fill="none">
      {[22, 30, 38, 46].map((y, i) => (
        <path
          key={y}
          className="wi-fog-line"
          d={`M${i % 2 ? 14 : 10} ${y}c6-3 10 3 16 0s10-3 16 0 10 3 12 0`}
        />
      ))}
    </g>
  ),
};

export interface WeatherIconProps extends Omit<SVGProps<SVGSVGElement>, "children"> {
  condition: Condition;
}

/** Decorative icon: the condition is always given in text next to it. */
export function WeatherIcon({ condition, className, ...props }: WeatherIconProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
      data-condition={condition}
      className={cn("weather-icon", className)}
      {...props}
    >
      {ICONS[condition]}
    </svg>
  );
}
