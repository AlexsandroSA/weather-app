import { act } from "react";
import { CONDITIONS } from "@/domain/condition";
import { render } from "@/utils/test-utils";
import { WeatherBackground } from "./weather-background";

function renderBackground(props: Parameters<typeof WeatherBackground>[0]) {
  const { container, rerender } = render(<WeatherBackground {...props} />);
  const root = () => container.querySelector<HTMLElement>(".weather-bg")!;
  return { root, rerender: (p: typeof props) => rerender(<WeatherBackground {...p} />) };
}

function setDocumentHidden(hidden: boolean) {
  Object.defineProperty(document, "hidden", { value: hidden, configurable: true });
  act(() => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
}

afterEach(() => {
  Object.defineProperty(document, "hidden", { value: false, configurable: true });
});

describe("WeatherBackground", () => {
  it("is decorative", () => {
    expect(renderBackground({ effects: true }).root()).toHaveAttribute("aria-hidden", "true");
  });

  it("shows the neutral layer before any weather is loaded", () => {
    const { root } = renderBackground({ effects: true });
    expect(root()).toHaveAttribute("data-condition", "none");
    expect(root().querySelector('[data-active="true"]')).toHaveAttribute("data-layer", "none");
  });

  it.each(CONDITIONS)("activates exactly one layer for %s", (condition) => {
    const { root } = renderBackground({ condition, effects: true });
    const active = root().querySelectorAll('[data-active="true"]');
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveAttribute("data-layer", condition);
  });

  it("keeps all layers mounted so the change is a crossfade", () => {
    const { root, rerender } = renderBackground({ condition: "clear", effects: true });
    const layers = root().querySelectorAll(".weather-bg-layer").length;
    rerender({ condition: "rain", effects: true });
    expect(root().querySelectorAll(".weather-bg-layer")).toHaveLength(layers);
    expect(root().querySelector('[data-active="true"]')).toHaveAttribute("data-layer", "rain");
  });

  it.each([
    ["drizzle", ".weather-bg-drop", 18],
    ["rain", ".weather-bg-drop", 36],
    ["snow", ".weather-bg-flake", 30],
  ] as const)("renders %s particles, capped for performance", (condition, selector, count) => {
    const { root } = renderBackground({ condition, effects: true });
    expect(root().querySelectorAll(selector)).toHaveLength(count);
    expect(count).toBeLessThanOrEqual(40);
  });

  it("adds lightning only for thunderstorms", () => {
    expect(renderBackground({ condition: "thunderstorm", effects: true }).root().querySelector(".weather-bg-lightning")).not.toBeNull();
    expect(renderBackground({ condition: "rain", effects: true }).root().querySelector(".weather-bg-lightning")).toBeNull();
  });

  it.each(["clouds", "atmosphere"] as const)("adds drifting mist for %s", (condition) => {
    expect(renderBackground({ condition, effects: true }).root().querySelectorAll(".weather-bg-mist-blob")).toHaveLength(3);
  });

  it("renders no moving effects when effects are off, only the gradient", () => {
    const { root } = renderBackground({ condition: "thunderstorm", effects: false });
    expect(root()).toHaveAttribute("data-effects", "off");
    expect(root().querySelector(".weather-bg-particles, .weather-bg-lightning, .weather-bg-mist")).toBeNull();
    expect(root().querySelector('[data-active="true"]')).toHaveAttribute("data-layer", "thunderstorm");
  });

  it("pauses while the tab is hidden", () => {
    const { root } = renderBackground({ condition: "rain", effects: true });
    expect(root()).toHaveAttribute("data-paused", "false");

    setDocumentHidden(true);
    expect(root()).toHaveAttribute("data-paused", "true");

    setDocumentHidden(false);
    expect(root()).toHaveAttribute("data-paused", "false");
  });
});
