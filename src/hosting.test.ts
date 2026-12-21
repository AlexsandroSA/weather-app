/// <reference types="node" />
import { readFileSync } from "node:fs";

const read = (path: string) => readFileSync(`${process.cwd()}/${path}`, "utf8");

/** Header value for the catch-all "/*" block of public/_headers. */
function catchAllHeader(name: string): string | undefined {
  const block = read("public/_headers").split(/\n(?=\/)/).find((b) => b.startsWith("/*"));
  const line = block?.split("\n").find((l) => l.trim().startsWith(`${name}:`));
  return line?.split(":").slice(1).join(":").trim();
}

describe("hosting config", () => {
  describe("security headers (public/_headers)", () => {
    it.each(["X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy"])(
      "sets %s",
      (name) => {
        expect(catchAllHeader(name)).toBeTruthy();
      }
    );

    it("keeps geolocation allowed for the app itself", () => {
      expect(catchAllHeader("Permissions-Policy")).toMatch(/geolocation=\(self\)/);
    });

    it("has a CSP that allows the weather API and blocks the risky sources", () => {
      const csp = catchAllHeader("Content-Security-Policy-Report-Only") ?? catchAllHeader("Content-Security-Policy");
      expect(csp).toBeDefined();
      expect(csp).toMatch(/connect-src 'self' https:\/\/api\.openweathermap\.org/);
      expect(csp).toMatch(/script-src 'self'(;|$)/);
      expect(csp).toMatch(/object-src 'none'/);
      expect(csp).toMatch(/frame-ancestors 'none'/);
      expect(csp).not.toMatch(/unsafe-eval/);
    });
  });

  describe("PWA manifest", () => {
    it("index.html links exactly one manifest", () => {
      expect(read("index.html").match(/rel="manifest"/g)).toHaveLength(1);
    });

    it("site.webmanifest only points at URLs the app serves", () => {
      const manifest = JSON.parse(read("public/site.webmanifest"));
      const urls = [manifest.start_url, ...manifest.shortcuts.map((s: { url: string }) => s.url)];
      for (const url of urls) expect(new URL(url, "https://app.test").pathname).toBe("/");
    });
  });
});
