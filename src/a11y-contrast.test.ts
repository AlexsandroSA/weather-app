/// <reference types="node" />
import { readFileSync } from "node:fs";

// WCAG 2.x relative luminance and contrast ratio.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const WHITE = "#ffffff";
// Text colors used on the white card (Tailwind palette / theme tokens).
const TEXT_ON_CARD = {
  "foreground (hsl 222.2 84% 4.9%)": "#020817",
  "muted-foreground (hsl 215.4 16.3% 46.9%)": "#64748b",
  "red-700 (error messages)": "#b91c1c",
};

describe("color contrast on the card (WCAG AA, 4.5:1 for small text)", () => {
  it.each(Object.entries(TEXT_ON_CARD))("%s passes", (_name, color) => {
    expect(contrast(color, WHITE)).toBeGreaterThanOrEqual(4.5);
  });

  it("the old destructive red would fail, which is why errors use red-700", () => {
    expect(contrast("#ef4444", WHITE)).toBeLessThan(4.5);
  });

  it("App does not use text-destructive for text", () => {
    const app = readFileSync(`${process.cwd()}/src/App.tsx`, "utf8");
    expect(app).not.toMatch(/text-destructive\b/);
  });
});
