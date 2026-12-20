// `it` is imported explicitly: the global one is typed by @types/jest,
// which has no `it.fails` (TECHNICAL_PLAN Q4).
import { it } from "vitest";
import { ICON_ENUM } from "./icons.enum";

describe("ICON_ENUM", () => {
  it.each(["clear", "clouds", "drizzle", "rain", "snow"] as const)(
    "has an https icon URL for %s",
    (condition) => {
      expect(ICON_ENUM[condition]).toMatch(/^https:\/\/.+\.png$/);
    }
  );

  it("uses a distinct icon for every condition", () => {
    const urls = Object.values(ICON_ENUM);
    expect(new Set(urls).size).toBe(urls.length);
  });

  // Known bugs (docs/TECHNICAL_PLAN.md). These pass while the bug exists;
  // when Phase 1 fixes it they fail: then turn them into normal tests.
  it.fails("known bug A1: has an icon for 'thunderstorm' (key is misspelled 'thunderstom')", () => {
    expect(ICON_ENUM).toHaveProperty("thunderstorm");
  });

  it.fails("known bug A2: has an icon for atmosphere conditions such as 'mist'", () => {
    expect(ICON_ENUM).toHaveProperty("mist");
  });
});
