import { describe, expect, it } from "vitest";
import type { RecurringRule } from "@/lib/api";
import { bookedOnDefault, isOnce, openPlans } from "./rule-input";

const rule = (id: string, patch: Partial<RecurringRule>): RecurringRule =>
  ({ id, title: id, startOn: "2026-12-10", maxCount: 1, postedCount: 0, skippedCount: 0, ...patch }) as RecurringRule;

describe("one-time plans", () => {
  it("lists only plans that are still open, soonest first", () => {
    const rules = [
      rule("later", { startOn: "2026-12-20" }),
      rule("monthly", { maxCount: null }),
      rule("booked", { postedCount: 1 }),
      rule("skipped", { skippedCount: 1 }),
      rule("sooner", { startOn: "2026-12-05" }),
      rule("twice", { maxCount: 2 }),
    ];
    expect(openPlans(rules).map((r) => r.id)).toEqual(["sooner", "later"]);
    expect(isOnce(rules[0])).toBe(true);
    expect(isOnce(rules[1])).toBe(false);
  });

  it("books early plans today and late ones on their planned day", () => {
    expect(bookedOnDefault("2026-12-20", "2026-12-04")).toBe("2026-12-04");
    expect(bookedOnDefault("2026-11-30", "2026-12-04")).toBe("2026-11-30");
  });
});
