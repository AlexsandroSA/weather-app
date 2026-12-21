import { WeatherError, type WeatherErrorKind } from "@/api/services/weather.service";
import { GEOLOCATION_MESSAGES, weatherErrorMessage } from "./messages";

describe("weatherErrorMessage", () => {
  it.each<[WeatherErrorKind, RegExp]>([
    ["misconfigured", /not available right now/i],
    ["unauthorized", /not available right now/i],
    ["network", /check your connection/i],
    ["timeout", /took too long/i],
    ["rate_limited", /wait a minute/i],
    ["http", /something went wrong/i],
    ["invalid_response", /something went wrong/i],
    ["aborted", /something went wrong/i],
  ])("maps %s to a friendly message", (kind, expected) => {
    expect(weatherErrorMessage(new WeatherError(kind, "technical detail"))).toMatch(expected);
  });

  it("never exposes the technical message", () => {
    expect(weatherErrorMessage(new WeatherError("http", "HTTP 503 from upstream"))).not.toMatch(/503/);
  });

  it("uses a generic message for unknown errors", () => {
    expect(weatherErrorMessage(new Error("boom"))).toMatch(/something went wrong/i);
    expect(weatherErrorMessage("boom")).toMatch(/something went wrong/i);
  });
});

describe("GEOLOCATION_MESSAGES", () => {
  it("has a message for every geolocation failure", () => {
    expect(Object.keys(GEOLOCATION_MESSAGES).sort()).toEqual(["denied", "timeout", "unavailable", "unsupported"]);
  });
});
