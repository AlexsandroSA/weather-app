import { act, renderHook } from "@testing-library/react";
import { EFFECTS_STORAGE_KEY, useEffectsPreference } from "./useEffectsPreference";

afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

describe("useEffectsPreference", () => {
  it("defaults to on", () => {
    const { result } = renderHook(() => useEffectsPreference());
    expect(result.current[0]).toBe(true);
  });

  it("reads a stored 'off'", () => {
    localStorage.setItem(EFFECTS_STORAGE_KEY, "off");
    const { result } = renderHook(() => useEffectsPreference());
    expect(result.current[0]).toBe(false);
  });

  it("toggles and persists the choice", () => {
    const { result } = renderHook(() => useEffectsPreference());

    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
    expect(localStorage.getItem(EFFECTS_STORAGE_KEY)).toBe("off");

    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    expect(localStorage.getItem(EFFECTS_STORAGE_KEY)).toBe("on");
  });

  it("still works when storage is unavailable", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    const { result } = renderHook(() => useEffectsPreference());
    expect(result.current[0]).toBe(true);

    act(() => result.current[1]());
    expect(result.current[0]).toBe(false);
  });
});
