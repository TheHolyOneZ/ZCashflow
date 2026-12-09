import { describe, expect, it } from "vitest";
import { orderedRange, rangeDays, shiftRange, wholeMonths } from "./period";

describe("orderedRange", () => {
  it("swaps a range that runs backwards", () => {
    expect(orderedRange("2026-12-09", "2026-11-20")).toEqual({ from: "2026-11-20", to: "2026-12-09" });
    expect(orderedRange("2026-11-20", "2026-12-09")).toEqual({ from: "2026-11-20", to: "2026-12-09" });
  });
});

describe("wholeMonths", () => {
  it("counts full calendar months and nothing else", () => {
    expect(wholeMonths({ from: "2026-12-01", to: "2026-12-31" })).toBe(1);
    expect(wholeMonths({ from: "2026-10-01", to: "2026-12-31" })).toBe(3);
    expect(wholeMonths({ from: "2026-01-01", to: "2026-12-31" })).toBe(12);
    expect(wholeMonths({ from: "2026-02-01", to: "2026-02-28" })).toBe(1);
    expect(wholeMonths({ from: "2026-12-01", to: "2026-12-30" })).toBe(0);
    expect(wholeMonths({ from: "2026-12-02", to: "2026-12-31" })).toBe(0);
    expect(wholeMonths({ from: "2026-12-31", to: "2026-12-01" })).toBe(0);
  });
});

describe("rangeDays", () => {
  it("counts both ends", () => {
    expect(rangeDays({ from: "2026-12-09", to: "2026-12-09" })).toBe(1);
    expect(rangeDays({ from: "2026-12-01", to: "2026-12-15" })).toBe(15);
    expect(rangeDays({ from: "2026-03-28", to: "2026-04-03" })).toBe(7);
  });
});

describe("shiftRange", () => {
  it("moves a range of days by its own length", () => {
    expect(shiftRange({ from: "2026-12-01", to: "2026-12-15" }, -1)).toEqual({ from: "2026-11-16", to: "2026-11-30" });
    expect(shiftRange({ from: "2026-12-01", to: "2026-12-15" }, 1)).toEqual({ from: "2026-12-16", to: "2026-12-30" });
    expect(shiftRange({ from: "2026-12-09", to: "2026-12-09" }, -1)).toEqual({ from: "2026-12-08", to: "2026-12-08" });
  });

  it("keeps whole months whole, also across short months", () => {
    expect(shiftRange({ from: "2026-12-01", to: "2026-12-31" }, -1)).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(shiftRange({ from: "2027-01-01", to: "2027-01-31" }, 1)).toEqual({ from: "2027-02-01", to: "2027-02-28" });
    expect(shiftRange({ from: "2026-10-01", to: "2026-12-31" }, -1)).toEqual({ from: "2026-07-01", to: "2026-09-30" });
    expect(shiftRange({ from: "2026-01-01", to: "2026-12-31" }, 1)).toEqual({ from: "2027-01-01", to: "2027-12-31" });
  });

  it("puts a backwards range in order first", () => {
    expect(shiftRange({ from: "2026-12-15", to: "2026-12-01" }, 1)).toEqual({ from: "2026-12-16", to: "2026-12-30" });
  });
});
