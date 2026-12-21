import { act, renderHook, waitFor } from "@testing-library/react";
import { getWeatherByCoords, WeatherError, type Weather } from "@/api/services/weather.service";
import { loadLastWeather, saveLastWeather } from "@/helpers/weatherCache";
import { useWeather } from "./useWeather";

vi.mock("@/api/services/weather.service", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/api/services/weather.service")>()),
  getWeatherByCoords: vi.fn(),
}));

const getWeatherMock = vi.mocked(getWeatherByCoords);
const POSITION = { lat: 1, lon: 2 };
const WEATHER: Weather = { temp: 10, type: "rain", name: "Porto", country: "PT" };

const signalOfCall = (n: number) => getWeatherMock.mock.calls[n][2]?.signal as AbortSignal;

beforeEach(() => {
  localStorage.clear();
  getWeatherMock.mockReset();
});

describe("useWeather", () => {
  it("starts idle", () => {
    const { result } = renderHook(() => useWeather());
    expect(result.current.status).toBe("idle");
  });

  it("goes loading -> success", async () => {
    getWeatherMock.mockResolvedValue(WEATHER);
    const { result } = renderHook(() => useWeather());

    act(() => result.current.load(POSITION));
    expect(result.current.status).toBe("loading");

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(result.current).toMatchObject({ weather: WEATHER });
  });

  it("goes to error and keeps the previous weather", async () => {
    getWeatherMock.mockResolvedValueOnce(WEATHER);
    const { result } = renderHook(() => useWeather());
    act(() => result.current.load(POSITION));
    await waitFor(() => expect(result.current.status).toBe("success"));

    const error = new WeatherError("http", "HTTP 500", 500);
    getWeatherMock.mockRejectedValueOnce(error);
    act(() => result.current.load(POSITION));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(result.current).toMatchObject({ error, weather: WEATHER });
  });

  it("cancels the request in flight when loading again, and ignores its result", async () => {
    let resolveFirst!: (w: Weather) => void;
    getWeatherMock
      .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce({ ...WEATHER, temp: 20 });
    const { result } = renderHook(() => useWeather());

    act(() => result.current.load(POSITION));
    act(() => result.current.load(POSITION));
    expect(signalOfCall(0).aborted).toBe(true);
    expect(signalOfCall(1).aborted).toBe(false);

    await waitFor(() => expect(result.current).toMatchObject({ status: "success", weather: { temp: 20 } }));
    await act(async () => resolveFirst({ ...WEATHER, temp: 99 }));
    expect(result.current).toMatchObject({ weather: { temp: 20 } });
  });

  it("does not report an aborted request as an error", async () => {
    getWeatherMock.mockRejectedValue(new WeatherError("aborted", "cancelled"));
    const { result } = renderHook(() => useWeather());

    await act(async () => result.current.load(POSITION));

    expect(result.current.status).toBe("loading");
  });

  it("aborts the request on unmount", () => {
    getWeatherMock.mockReturnValue(new Promise(() => {}));
    const { result, unmount } = renderHook(() => useWeather());
    act(() => result.current.load(POSITION));

    unmount();

    expect(signalOfCall(0).aborted).toBe(true);
  });

  it("starts from the cached weather, if any", () => {
    saveLastWeather(WEATHER, Date.now() - 60_000);
    const { result } = renderHook(() => useWeather());
    expect(result.current).toMatchObject({ status: "idle", weather: WEATHER, updatedAt: expect.any(Number) });
  });

  it("caches a successful load with its time", async () => {
    getWeatherMock.mockResolvedValue(WEATHER);
    const { result } = renderHook(() => useWeather());

    act(() => result.current.load(POSITION));

    await waitFor(() => expect(result.current.status).toBe("success"));
    expect(loadLastWeather()).toEqual({ weather: WEATHER, savedAt: result.current.updatedAt });
  });

  it("does not cache a failed load", async () => {
    getWeatherMock.mockRejectedValue(new WeatherError("network", "down"));
    const { result } = renderHook(() => useWeather());

    act(() => result.current.load(POSITION));

    await waitFor(() => expect(result.current.status).toBe("error"));
    expect(loadLastWeather()).toBeUndefined();
  });
});
