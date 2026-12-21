import App from "./App";
import { act, render, screen, userEvent } from "./utils/test-utils";
import { saveLastWeather } from "@/helpers/weatherCache";
import { getWeatherByCoords, WeatherError, type Weather } from "@/api/services/weather.service";
import { CONDITION_LABELS } from "@/domain/condition";
import { GEOLOCATION_MESSAGES } from "@/helpers/messages";

vi.mock("@/helpers/envManager", () => ({
  appName: "Weather App",
  appVersion: "1.0.0",
}));

vi.mock("@/api/services/weather.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/services/weather.service")>()),
  getWeatherByCoords: vi.fn(),
}));

const getWeatherMock = vi.mocked(getWeatherByCoords);

const LISBON = { latitude: 38.72, longitude: -9.14 };
const LISBON_WEATHER: Weather = { temp: 21, type: "clouds", name: "Lisbon", country: "PT" };

type Geo = Pick<Geolocation, "getCurrentPosition">;

function setGeolocation(geo: Geo | undefined) {
  Object.defineProperty(window.navigator, "geolocation", { value: geo, configurable: true });
}

/** Geolocation that answers immediately with the given coordinates. */
function grantPosition(coords = LISBON) {
  const getCurrentPosition = vi.fn((success: PositionCallback) =>
    success({ coords } as GeolocationPosition)
  );
  setGeolocation({ getCurrentPosition } as Geo);
  return getCurrentPosition;
}

/** Geolocation that fails with the given error code (1 denied, 2 unavailable, 3 timeout). */
function failPosition(code: 1 | 2 | 3) {
  const getCurrentPosition = vi.fn(
    (_success: PositionCallback, error?: PositionErrorCallback | null) =>
      error?.({ code, message: "failed" } as GeolocationPositionError)
  );
  setGeolocation({ getCurrentPosition } as Geo);
  return getCurrentPosition;
}

/** Geolocation that never answers. */
function pendingPosition() {
  setGeolocation({ getCurrentPosition: vi.fn() } as Geo);
}

/** A promise you resolve later, to observe loading states. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const viewButton = () => screen.getByRole("button", { name: "View your weather" });

describe("App", () => {
  beforeEach(() => {
    localStorage.clear();
    getWeatherMock.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    setGeolocation(undefined);
    vi.restoreAllMocks();
  });

  describe("layout", () => {
    beforeEach(() => {
      grantPosition();
    });

    it("renders the app name as the page's h1, inside the main landmark", () => {
      render(<App />);
      const heading = screen.getByRole("heading", { level: 1, name: "Weather App" });
      expect(screen.getByRole("main")).toContainElement(heading);
    });

    it("renders the version in the footer", () => {
      render(<App />);
      expect(screen.getByText("Version 1.0.0")).toBeInTheDocument();
    });

    it("shows an enabled load button once the position is known", () => {
      render(<App />);
      expect(viewButton()).toBeEnabled();
      expect(getWeatherMock).not.toHaveBeenCalled();
    });
  });

  describe("geolocation (A4, A6)", () => {
    it("requests the current position on mount, with a timeout", () => {
      const getCurrentPosition = grantPosition();
      render(<App />);
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
      expect(getCurrentPosition).toHaveBeenCalledWith(expect.any(Function), expect.any(Function), expect.objectContaining({ timeout: expect.any(Number) }));
    });

    it("shows a message and no button when geolocation is not supported", () => {
      setGeolocation(undefined);
      render(<App />);
      expect(screen.getByRole("alert")).toHaveTextContent(GEOLOCATION_MESSAGES.unsupported);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("disables the button while locating", () => {
      pendingPosition();
      render(<App />);
      expect(screen.getByText("Finding your location…")).toBeInTheDocument();
      expect(viewButton()).toBeDisabled();
    });

    it("never requests weather for 0,0 before a position is known", async () => {
      pendingPosition();
      render(<App />);
      await userEvent.click(viewButton());
      expect(getWeatherMock).not.toHaveBeenCalled();
    });

    it("explains how to fix a denied permission, without a retry button", () => {
      failPosition(1);
      render(<App />);
      expect(screen.getByRole("alert")).toHaveTextContent(GEOLOCATION_MESSAGES.denied);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it.each([
      [2, "unavailable"],
      [3, "timeout"],
    ] as const)("shows a retryable message for error code %i (%s)", async (code, reason) => {
      const getCurrentPosition = failPosition(code);
      render(<App />);
      expect(screen.getByRole("alert")).toHaveTextContent(GEOLOCATION_MESSAGES[reason]);

      grantPosition();
      await userEvent.click(screen.getByRole("button", { name: "Try again" }));

      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
      expect(viewButton()).toBeEnabled();
    });
  });

  describe("loading the weather", () => {
    it("requests the weather for the user's position", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue(LISBON_WEATHER);
      render(<App />);

      await userEvent.click(viewButton());

      expect(getWeatherMock).toHaveBeenCalledWith(LISBON.latitude, LISBON.longitude, {
        signal: expect.any(AbortSignal),
      });
    });

    it("shows a disabled loading button while the request is pending", async () => {
      grantPosition();
      const request = deferred<Weather>();
      getWeatherMock.mockReturnValue(request.promise);
      render(<App />);

      await userEvent.click(viewButton());

      expect(screen.getByRole("button", { name: "Loading…" })).toBeDisabled();
      request.resolve(LISBON_WEATHER);
      expect(await screen.findByText("21°C")).toBeInTheDocument();
    });

    it("shows temperature, location and icon, then offers a refresh", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue(LISBON_WEATHER);
      render(<App />);

      await userEvent.click(viewButton());

      expect(await screen.findByText("21°C")).toBeInTheDocument();
      expect(screen.getByText("Lisbon, PT")).toBeInTheDocument();
      expect(screen.getByText("Cloudy")).toBeInTheDocument();
      expect(document.querySelector('svg[data-condition="clouds"]')).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
    });

    it("refreshes, keeping the current weather visible while loading", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValueOnce(LISBON_WEATHER);
      render(<App />);
      await userEvent.click(viewButton());
      await screen.findByText("21°C");

      const request = deferred<Weather>();
      getWeatherMock.mockReturnValueOnce(request.promise);
      await userEvent.click(screen.getByRole("button", { name: "Refresh" }));

      expect(screen.getByText("21°C")).toBeInTheDocument();
      request.resolve({ ...LISBON_WEATHER, temp: 23 });
      expect(await screen.findByText("23°C")).toBeInTheDocument();
      expect(getWeatherMock).toHaveBeenCalledTimes(2);
    });

    it.each(["snow", "thunderstorm", "atmosphere"] as const)("shows the %s icon and label", async (type) => {
      grantPosition();
      getWeatherMock.mockResolvedValue({ ...LISBON_WEATHER, temp: -4, type });
      render(<App />);

      await userEvent.click(viewButton());

      expect(await screen.findByText("-4°C")).toBeInTheDocument();
      expect(screen.getByText(CONDITION_LABELS[type])).toBeInTheDocument();
      expect(document.querySelector(`svg[data-condition="${type}"]`)).toBeInTheDocument();
    });
  });

  describe("background and effects", () => {
    const background = () => document.querySelector(".weather-bg")!;

    afterEach(() => localStorage.clear());

    it("matches the background to the loaded condition", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue({ ...LISBON_WEATHER, type: "rain" });
      render(<App />);
      expect(background()).toHaveAttribute("data-condition", "none");

      await userEvent.click(viewButton());

      await screen.findByText("21°C");
      expect(background()).toHaveAttribute("data-condition", "rain");
    });

    it("lets the user turn moving effects off, and remembers it", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue({ ...LISBON_WEATHER, type: "rain" });
      render(<App />);
      expect(screen.queryByRole("button", { name: "Reduce effects" })).not.toBeInTheDocument();
      await userEvent.click(viewButton());

      const toggle = await screen.findByRole("button", { name: "Reduce effects" });
      expect(toggle).toHaveAttribute("aria-pressed", "false");
      expect(background()).toHaveAttribute("data-effects", "on");

      await userEvent.click(toggle);

      expect(toggle).toHaveAttribute("aria-pressed", "true");
      expect(background()).toHaveAttribute("data-effects", "off");
      expect(localStorage.getItem("weather-app:effects")).toBe("off");
    });
  });

  describe("offline (U2)", () => {
    afterEach(() => vi.restoreAllMocks());

    it("shows the last cached weather on start, with its update time", () => {
      grantPosition();
      saveLastWeather(LISBON_WEATHER, Date.now() - 5 * 60_000);
      render(<App />);

      expect(screen.getByText("21°C")).toBeInTheDocument();
      expect(screen.getByText(/^Updated/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
    });

    it("tells the user they are offline and what they are looking at", () => {
      grantPosition();
      saveLastWeather(LISBON_WEATHER, Date.now() - 5 * 60_000);
      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      render(<App />);

      expect(screen.getByText(/You're offline\. Showing the last update from/)).toBeInTheDocument();
    });

    it("updates the offline notice when the connection changes", () => {
      grantPosition();
      render(<App />);
      expect(screen.queryByText(/You're offline/)).not.toBeInTheDocument();

      vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
      act(() => {
        window.dispatchEvent(new Event("offline"));
      });

      expect(screen.getByText("You're offline.")).toBeInTheDocument();
    });
  });

  describe("load errors (A3)", () => {
    it("shows a friendly message for a WeatherError and lets the user retry", async () => {
      grantPosition();
      getWeatherMock.mockRejectedValueOnce(new WeatherError("network", "fetch failed"));
      render(<App />);

      await userEvent.click(viewButton());

      expect(await screen.findByRole("alert")).toHaveTextContent(/can't reach the weather service/i);
      expect(console.error).toHaveBeenCalled();

      getWeatherMock.mockResolvedValueOnce(LISBON_WEATHER);
      await userEvent.click(viewButton());
      expect(await screen.findByText("21°C")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("keeps the last weather when a refresh fails", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValueOnce(LISBON_WEATHER);
      render(<App />);
      await userEvent.click(viewButton());
      await screen.findByText("21°C");

      getWeatherMock.mockRejectedValueOnce(new WeatherError("timeout", "timed out"));
      await userEvent.click(screen.getByRole("button", { name: "Refresh" }));

      expect(await screen.findByRole("alert")).toHaveTextContent(/took too long/i);
      expect(screen.getByText("21°C")).toBeInTheDocument();
    });
  });
});
