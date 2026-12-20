/// <reference types="node" />
import { readFileSync } from "node:fs";
import { CONDITIONS } from "@/domain/condition";
import { render } from "@/utils/test-utils";
import { WeatherIcon } from "./weather-icon";

function renderIcon(...args: Parameters<typeof WeatherIcon>) {
  const { container } = render(<WeatherIcon {...args[0]} />);
  return container.querySelector("svg")!;
}

describe("WeatherIcon", () => {
  it.each(CONDITIONS)("renders a non-empty inline SVG for %s", (condition) => {
    const svg = renderIcon({ condition });
    expect(svg).toHaveAttribute("data-condition", condition);
    expect(svg).toHaveAttribute("viewBox", "0 0 64 64");
    expect(svg.childElementCount).toBeGreaterThan(0);
  });

  it("is decorative and not focusable", () => {
    const svg = renderIcon({ condition: "rain" });
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
  });

  it("merges className and passes SVG props", () => {
    const svg = renderIcon({ condition: "snow", className: "w-24", width: 96 });
    expect(svg).toHaveClass("weather-icon", "w-24");
    expect(svg).toHaveAttribute("width", "96");
  });

  it("draws a different icon for each condition", () => {
    const markup = CONDITIONS.map((condition) => renderIcon({ condition }).innerHTML);
    expect(new Set(markup).size).toBe(CONDITIONS.length);
  });

  it("exposes animatable parts", () => {
    expect(renderIcon({ condition: "clear" }).querySelector(".wi-sun-rays")).not.toBeNull();
    expect(renderIcon({ condition: "rain" }).querySelectorAll(".wi-drop")).toHaveLength(4);
    expect(renderIcon({ condition: "thunderstorm" }).querySelector(".wi-bolt")).not.toBeNull();
  });
});

// Vitest doesn't process CSS, so read the stylesheet directly.
const readCss = () => readFileSync(`${process.cwd()}/src/index.css`, "utf8");

describe("WeatherIcon motion", () => {
  it("keeps the lightning pulse under 3 flashes per second (WCAG 2.3.1)", () => {
    const css = readCss();
    const match = css.match(/\.wi-bolt\s*{\s*animation:\s*wi-pulse\s+([\d.]+)s/);
    expect(match).not.toBeNull();
    expect(Number(match![1])).toBeGreaterThanOrEqual(1);
  });

  it("only animates icons when the user has not asked for reduced motion", () => {
    const css = readCss();
    const noPref = css.indexOf("@media (prefers-reduced-motion: no-preference)");
    expect(noPref).toBeGreaterThan(-1);
    expect(css.indexOf(".weather-icon .wi-sun-rays")).toBeGreaterThan(noPref);
  });
});
