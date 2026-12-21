import { CONDITION_LABELS, CONDITIONS, FALLBACK_CONDITION, isCondition, toCondition } from "./condition";

describe("toCondition", () => {
  it.each([
    ["Clear", "clear"],
    ["Clouds", "clouds"],
    ["Drizzle", "drizzle"],
    ["Rain", "rain"],
    ["Snow", "snow"],
    ["Thunderstorm", "thunderstorm"],
  ])("maps OWM %s to %s", (owm, expected) => {
    expect(toCondition(owm)).toBe(expected);
  });

  it.each(["Mist", "Smoke", "Haze", "Dust", "Fog", "Sand", "Ash", "Squall", "Tornado"])(
    "maps the OWM atmosphere group (%s) to atmosphere",
    (owm) => {
      expect(toCondition(owm)).toBe("atmosphere");
    }
  );

  it("ignores case and surrounding spaces", () => {
    expect(toCondition("  RAIN ")).toBe("rain");
  });

  it("falls back for unknown groups", () => {
    expect(toCondition("Meteor shower")).toBe(FALLBACK_CONDITION);
    expect(toCondition("")).toBe(FALLBACK_CONDITION);
  });
});

describe("isCondition", () => {
  it("accepts every known condition", () => {
    for (const condition of CONDITIONS) expect(isCondition(condition)).toBe(true);
  });

  it("rejects anything else, including the old misspelling", () => {
    expect(isCondition("thunderstom")).toBe(false);
    expect(isCondition("Rain")).toBe(false);
  });
});

describe("CONDITION_LABELS", () => {
  it("has a non-empty label for every condition", () => {
    for (const condition of CONDITIONS) expect(CONDITION_LABELS[condition]).toMatch(/\S/);
  });
});
