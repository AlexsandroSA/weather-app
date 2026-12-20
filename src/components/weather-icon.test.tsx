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
