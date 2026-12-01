import { describe, expect, it } from "vitest";
import { moveId, sameOrder, shiftId } from "./reorder";

const ids = ["cash", "card", "savings", "invest"];

describe("moveId", () => {
  it("places an item before or after the target", () => {
    expect(moveId(ids, "invest", "cash", "before")).toEqual(["invest", "cash", "card", "savings"]);
    expect(moveId(ids, "cash", "savings", "after")).toEqual(["card", "savings", "cash", "invest"]);
    expect(moveId(ids, "card", "invest", "after")).toEqual(["cash", "savings", "invest", "card"]);
  });

  it("leaves the order alone for itself or unknown ids", () => {
    expect(moveId(ids, "card", "card", "after")).toBe(ids);
    expect(moveId(ids, "gone", "cash", "before")).toBe(ids);
    expect(moveId(ids, "cash", "gone", "before")).toBe(ids);
  });
});

describe("shiftId", () => {
  it("moves one step up or down and stops at the ends", () => {
    expect(shiftId(ids, "savings", -1)).toEqual(["cash", "savings", "card", "invest"]);
    expect(shiftId(ids, "savings", 1)).toEqual(["cash", "card", "invest", "savings"]);
    expect(shiftId(ids, "cash", -1)).toBeNull();
    expect(shiftId(ids, "invest", 1)).toBeNull();
  });
});

describe("sameOrder", () => {
  it("compares element by element", () => {
    expect(sameOrder(ids, [...ids])).toBe(true);
    expect(sameOrder(ids, moveId(ids, "cash", "card", "after"))).toBe(false);
  });
});
