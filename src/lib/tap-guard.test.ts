import { describe, expect, it } from "vitest";
import { isEarlyTap, OPEN_TAP_GUARD_MS } from "./tap-guard";

describe("isEarlyTap", () => {
  it("ignores a second touch right after the sheet opened", () => {
    expect(isEarlyTap(1000, 1080, 1)).toBe(true);
    expect(isEarlyTap(1000, 1000 + OPEN_TAP_GUARD_MS - 1, 1)).toBe(true);
  });

  it("lets later taps through", () => {
    expect(isEarlyTap(1000, 1000 + OPEN_TAP_GUARD_MS, 1)).toBe(false);
    expect(isEarlyTap(1000, 2500, 2)).toBe(false);
  });

  it("never blocks keyboard or scripted clicks", () => {
    expect(isEarlyTap(1000, 1010, 0)).toBe(false);
  });

  it("does nothing before the dialog was ever opened", () => {
    expect(isEarlyTap(0, 50, 1)).toBe(false);
  });
});
