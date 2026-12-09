import { describe, expect, it } from "vitest";
import type { Category } from "./api";
import { ancestorIds, pickerRows } from "./category-picker";

const cat = (id: string, parentId: string | null = null, name = id): Category => ({
  id,
  parentId,
  name,
  systemKey: null,
  kind: "expense",
  icon: null,
  color: null,
});

const categories = [
  cat("office", null, "Office Works"),
  cat("snacks", "office", "Snacks/tea"),
  cat("repair", "office", "Watch repair"),
  cat("fees", null, "Fees"),
  cat("transport", null, "All transport"),
  cat("bike", "transport", "Bike repairs"),
  cat("petrol", "bike", "Bike petrol"),
];
const name = (c: Category) => c.name;
const keys = (rows: ReturnType<typeof pickerRows>) => rows.map((r) => r.key);

describe("pickerRows", () => {
  it("shows main categories with subcategories as closed groups", () => {
    const rows = pickerRows(categories, { expanded: new Set(), name });
    expect(keys(rows)).toEqual(["group:office", "fees", "group:transport"]);
    expect(rows[0]).toMatchObject({ group: true, open: false, depth: 0 });
    expect(rows[1]).toMatchObject({ group: false, self: false, depth: 0 });
  });

  it("opens a group with the main category itself first, then its subcategories", () => {
    const rows = pickerRows(categories, { expanded: new Set(["office"]), name });
    expect(keys(rows)).toEqual(["group:office", "office", "snacks", "repair", "fees", "group:transport"]);
    expect(rows[1]).toMatchObject({ self: true, depth: 1, parentKey: "group:office" });
    expect(rows[2]).toMatchObject({ self: false, depth: 1, parentKey: "group:office" });
  });

  it("handles deeper levels the same way", () => {
    const rows = pickerRows(categories, { expanded: new Set(["transport", "bike"]), name });
    expect(keys(rows).slice(2)).toEqual(["group:transport", "transport", "group:bike", "bike", "petrol"]);
    expect(rows.find((r) => r.key === "petrol")).toMatchObject({ depth: 2, parentKey: "group:bike" });
  });

  it("keeps an open inner group hidden while its parent is closed", () => {
    const rows = pickerRows(categories, { expanded: new Set(["bike"]), name });
    expect(keys(rows)).toEqual(["group:office", "fees", "group:transport"]);
  });

  it("lists every match flat with its path while searching", () => {
    const rows = pickerRows(categories, { expanded: new Set(), query: "  REPAIR ", name });
    expect(keys(rows)).toEqual(["repair", "bike"]);
    expect(rows[0]).toMatchObject({ group: false, depth: 0, path: "Office Works" });
    expect(rows[1].path).toBe("All transport");
    expect(pickerRows(categories, { expanded: new Set(), query: "office", name })[0]).toMatchObject({ key: "office", path: undefined });
    expect(pickerRows(categories, { expanded: new Set(), query: "nothing", name })).toEqual([]);
  });

  it("treats a subcategory whose parent is filtered out as a main category", () => {
    const rows = pickerRows([cat("snacks", "office", "Snacks/tea"), cat("fees")], { expanded: new Set(), name });
    expect(keys(rows)).toEqual(["snacks", "fees"]);
  });

  it("still lists categories caught in a parent loop", () => {
    const rows = pickerRows([cat("a", "b"), cat("b", "a"), cat("c")], { expanded: new Set(), name });
    expect(keys(rows).sort()).toEqual(["a", "b", "c"]);
  });
});

describe("ancestorIds", () => {
  it("returns the parents from the nearest up", () => {
    expect(ancestorIds(categories, "petrol")).toEqual(["bike", "transport"]);
    expect(ancestorIds(categories, "fees")).toEqual([]);
    expect(ancestorIds(categories, "")).toEqual([]);
    expect(ancestorIds([cat("a", "b"), cat("b", "a")], "a")).toEqual(["b", "a"]);
  });
});
