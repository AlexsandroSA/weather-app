import App from "./App";
import { render, screen, userEvent } from "./utils/test-utils";
import { getWeatherByCoords } from "@/api/services/weather.service";
import { ICON_ENUM } from "@/enums/icons.enum";

vi.mock("@/helpers/envManager", () => ({
  appName: "Weather App",
  appVersion: "1.0.0",
}));

vi.mock("@/api/services/weather.service", () => ({
  getWeatherByCoords: vi.fn(),
}));

const getWeatherMock = vi.mocked(getWeatherByCoords);

const LISBON = { latitude: 38.72, longitude: -9.14 };

type Geo = Pick<Geolocation, "getCurrentPosition">;

function setGeolocation(geo: Geo | undefined) {
  Object.defineProperty(window.navigator, "geolocation", {
    value: geo,
    configurable: true,
  });
}

/** Geolocation that answers immediately with the given coordinates. */
function grantPosition(coords = LISBON) {
  const getCurrentPosition = vi.fn((success: PositionCallback) =>
    success({ coords } as GeolocationPosition)
  );
  setGeolocation({ getCurrentPosition } as Geo);
  return getCurrentPosition;
}

/** Geolocation that calls the error callback, if one is given. */
function denyPosition() {
  const getCurrentPosition = vi.fn(
    (_success: PositionCallback, error?: PositionErrorCallback | null) =>
      error?.({ code: 1, message: "User denied Geolocation" } as GeolocationPositionError)
  );
  setGeolocation({ getCurrentPosition } as Geo);
  return getCurrentPosition;
}

/** Geolocation that never answers. */
function pendingPosition() {
  setGeolocation({ getCurrentPosition: vi.fn() } as Geo);
}

const LISBON_WEATHER = {
  temp: 21,
  type: "clouds",
  name: "Lisbon",
  country: "PT",
} as const;

describe("App", () => {
  beforeEach(() => {
    getWeatherMock.mockReset();
  });

  afterEach(() => {
    setGeolocation(undefined);
  });

  describe("layout", () => {
    beforeEach(() => {
      grantPosition();
    });

    it("renders the app name as the title", () => {
      render(<App />);
      expect(screen.getByRole("heading", { name: "Weather App" })).toBeInTheDocument();
    });

    it("renders the version in the footer", () => {
      render(<App />);
      expect(screen.getByText("Version 1.0.0")).toBeInTheDocument();
    });

    it("shows the load button before any weather is loaded", () => {
      render(<App />);
      expect(screen.getByRole("button", { name: "View your weather" })).toBeInTheDocument();
      expect(getWeatherMock).not.toHaveBeenCalled();
    });
  });

  describe("geolocation", () => {
    it("requests the current position on mount", () => {
      const getCurrentPosition = grantPosition();
      render(<App />);
      expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    });

    it("shows an error when geolocation is not supported", () => {
      setGeolocation(undefined);
      render(<App />);
      expect(screen.getByText("Geolocation is not supported")).toBeInTheDocument();
    });
  });

  describe("loading the weather", () => {
    it("requests the weather for the user's position", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue(LISBON_WEATHER);
      render(<App />);

      await userEvent.click(screen.getByRole("button", { name: "View your weather" }));

      expect(getWeatherMock).toHaveBeenCalledWith(LISBON.latitude, LISBON.longitude);
    });

    it("shows temperature, location and icon, and hides the button", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue(LISBON_WEATHER);
      render(<App />);

      await userEvent.click(screen.getByRole("button", { name: "View your weather" }));

      expect(await screen.findByText("21°C")).toBeInTheDocument();
      expect(screen.getByText("Lisbon, PT")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: "clouds" })).toHaveAttribute("src", ICON_ENUM.clouds);
      expect(screen.queryByRole("button", { name: "View your weather" })).not.toBeInTheDocument();
    });

    it("shows negative temperatures", async () => {
      grantPosition();
      getWeatherMock.mockResolvedValue({ ...LISBON_WEATHER, temp: -4, type: "snow" });
      render(<App />);

      await userEvent.click(screen.getByRole("button", { name: "View your weather" }));

      expect(await screen.findByText("-4°C")).toBeInTheDocument();
      expect(screen.getByRole("img", { name: "snow" })).toHaveAttribute("src", ICON_ENUM.snow);
    });

    it.each(["thunderstorm", "atmosphere"] as const)("shows the %s icon", async (type) => {
      grantPosition();
      getWeatherMock.mockResolvedValue({ ...LISBON_WEATHER, type });
      render(<App />);

      await userEvent.click(screen.getByRole("button", { name: "View your weather" }));

      expect(await screen.findByRole("img", { name: type })).toHaveAttribute("src", ICON_ENUM[type]);
    });
  });

  describe("load errors (A3)", () => {
    it("shows the error instead of crashing when loading fails", async () => {
      grantPosition();
      getWeatherMock.mockRejectedValue(new Error("Network error while fetching the weather"));
      render(<App />);

      await userEvent.click(screen.getByRole("button", { name: "View your weather" }));

      expect(await screen.findByText("Network error while fetching the weather")).toBeInTheDocument();
    });
  });

  // Known bugs (docs/TECHNICAL_PLAN.md). These pass while the bug exists;
  // when Phase 1 fixes it they fail: then turn them into normal tests.
  describe("known bugs", () => {
    it.fails("A4: shows a message when location permission is denied", () => {
      denyPosition();
      render(<App />);
      expect(screen.getByText(/denied|permission/i)).toBeInTheDocument();
    });

    it.fails("A4/A6: disables the button until a position is known", () => {
      pendingPosition();
      render(<App />);
      expect(screen.getByRole("button", { name: "View your weather" })).toBeDisabled();
    });

    it.fails("A4: does not request weather for 0,0 before a position is known", async () => {
      pendingPosition();
      getWeatherMock.mockResolvedValue(LISBON_WEATHER);
      render(<App />);

      await userEvent.click(screen.getByRole("button", { name: "View your weather" }));

      expect(getWeatherMock).not.toHaveBeenCalledWith(0, 0);
    });
  });
});
