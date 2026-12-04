import { describe, expect, it } from "vitest";
import { SWATCHES, SWATCH_GROUPS, inPalette, isLight } from "./palette";

const BEFORE = [
  "#0f766e", "#16a34a", "#65a30d", "#ca8a04", "#ea580c", "#dc2626",
  "#db2777", "#9333ea", "#7c3aed", "#4f46e5", "#2563eb", "#0891b2", "#64748b",
];

describe("palette", () => {
  it("has seven groups of five distinct colors", () => {
    expect(SWATCH_GROUPS).toHaveLength(7);
    for (const g of SWATCH_GROUPS) expect(g).toHaveLength(5);
    expect(new Set(SWATCHES).size).toBe(35);
  });

  it("keeps every color the old palette offered", () => {
    for (const c of BEFORE) expect(inPalette(c)).toBe(true);
    expect(inPalette("#2563EB")).toBe(true);
    expect(inPalette("#123456")).toBe(false);
    expect(inPalette(null)).toBe(false);
  });

  it("sorts each group from light to dark", () => {
    for (const g of SWATCH_GROUPS) expect(isLight(g[0])).toBe(true);
    for (const g of SWATCH_GROUPS) expect(isLight(g[4])).toBe(false);
    expect(isLight("not a color")).toBe(false);
  });
});
