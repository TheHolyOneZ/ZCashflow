import { describe, expect, it } from "vitest";
import { icons as lucide } from "lucide-react";
import { buildLibrary, iconKey, loadIconLibrary, searchIcons } from "./icon-library";
import { icons as curated } from "@/components/category-icon";

const CURATED: Record<string, string> = {
  ShoppingBasket: "shopping-basket",
  Gamepad2: "gamepad-2",
  HeartPulse: "heart-pulse",
  CircleDashed: "circle-dashed",
  GraduationCap: "graduation-cap",
};

describe("icon library", () => {
  it("names icons the way the curated set already stores them", () => {
    for (const [pascal, key] of Object.entries(CURATED)) expect(iconKey(pascal)).toBe(key);
    expect(iconKey("AArrowDown")).toBe("a-arrow-down");
    expect(iconKey("CreditCard")).toBe("credit-card");
  });

  it("has every lucide icon under a unique key", async () => {
    const lib = await loadIconLibrary();
    expect(Object.keys(lib).length).toBe(Object.keys(lucide).length);
    for (const key of Object.values(CURATED)) expect(lib[key]).toBeDefined();
    expect(lib["credit-card"].displayName).toBe(lucide.CreditCard.displayName);
    const all = new Set(Object.values(lib).map((i) => i.displayName));
    for (const icon of Object.values(curated)) expect(all.has(icon.displayName)).toBe(true);
  });

  it("skips entries that aren't icons", () => {
    expect(Object.keys(buildLibrary({ Car: lucide.Car, default: lucide.Bus, Empty: undefined }))).toEqual(["car"]);
  });

  it("finds icons by any part of the name, word starts first", () => {
    const names = ["wallet-cards", "credit-card", "square-scissors", "card-sim", "cardboard-box"];
    expect(searchIcons(names, "card")).toEqual(["wallet-cards", "credit-card", "card-sim", "cardboard-box"]);
    expect(searchIcons(names, "credit card")).toEqual(["credit-card"]);
    expect(searchIcons(names, "  ")).toEqual(names);
  });
});
