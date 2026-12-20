import { act, renderHook } from "@testing-library/react";
import { GEOLOCATION_OPTIONS, useGeolocation } from "./useGeolocation";

type Geo = Pick<Geolocation, "getCurrentPosition">;

function setGeolocation(geo: Geo | undefined) {
  Object.defineProperty(window.navigator, "geolocation", { value: geo, configurable: true });
}

/** Captures the callbacks so tests decide when and how geolocation answers. */
function controllableGeolocation() {
  const calls: Array<{ success: PositionCallback; error: PositionErrorCallback }> = [];
  const getCurrentPosition = vi.fn((success: PositionCallback, error?: PositionErrorCallback | null) => {
    calls.push({ success, error: error! });
  });
  setGeolocation({ getCurrentPosition } as Geo);
  return {
    getCurrentPosition,
    succeed: (latitude: number, longitude: number) =>
      act(() => calls[calls.length - 1].success({ coords: { latitude, longitude } } as GeolocationPosition)),
    fail: (code: number) =>
      act(() => calls[calls.length - 1].error({ code, message: "x" } as GeolocationPositionError)),
  };
}

afterEach(() => {
  setGeolocation(undefined);
});

describe("useGeolocation", () => {
  it("is unsupported without navigator.geolocation", () => {
    setGeolocation(undefined);
    const { result } = renderHook(() => useGeolocation());
    expect(result.current.status).toBe("unsupported");
  });

  it("is locating, then ready with the coordinates", () => {
    const geo = controllableGeolocation();
    const { result } = renderHook(() => useGeolocation());

    expect(result.current.status).toBe("locating");
    expect(geo.getCurrentPosition).toHaveBeenCalledWith(
      expect.any(Function),
      expect.any(Function),
      GEOLOCATION_OPTIONS
    );

    geo.succeed(38.7, -9.1);
    expect(result.current).toMatchObject({ status: "ready", position: { lat: 38.7, lon: -9.1 } });
  });

  it.each([
    [1, "denied"],
    [2, "unavailable"],
    [3, "timeout"],
  ])("maps error code %i to %s", (code, reason) => {
    const geo = controllableGeolocation();
    const { result } = renderHook(() => useGeolocation());

    geo.fail(code);

    expect(result.current).toMatchObject({ status: "error", reason });
  });

  it("asks again on retry", () => {
    const geo = controllableGeolocation();
    const { result } = renderHook(() => useGeolocation());
    geo.fail(3);

    act(() => result.current.retry());
    expect(result.current.status).toBe("locating");
    expect(geo.getCurrentPosition).toHaveBeenCalledTimes(2);

    geo.succeed(1, 2);
    expect(result.current.status).toBe("ready");
  });

  it("ignores an answer that arrives after unmount", () => {
    const geo = controllableGeolocation();
    const { result, unmount } = renderHook(() => useGeolocation());
    unmount();

    geo.succeed(1, 2);

    expect(result.current.status).toBe("locating");
  });
});
