import { CONDITIONS } from "@/domain/condition";
import { ICON_ENUM } from "./icons.enum";

describe("ICON_ENUM", () => {
  it.each(CONDITIONS)("has an https icon URL for %s", (condition) => {
    expect(ICON_ENUM[condition]).toMatch(/^https:\/\/.+\.png$/);
  });

  it("has exactly one entry per condition", () => {
    expect(Object.keys(ICON_ENUM).sort()).toEqual([...CONDITIONS].sort());
  });

  it("uses a distinct icon for every condition except atmosphere", () => {
    const urls = CONDITIONS.filter((c) => c !== "atmosphere").map((c) => ICON_ENUM[c]);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
