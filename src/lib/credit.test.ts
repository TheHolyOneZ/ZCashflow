import { describe, expect, it } from "vitest";
import { creditState } from "./credit";

describe("creditState", () => {
  const limit = 5_000_000;

  it("follows the example from the issue", () => {
    expect(creditState(0, limit)).toEqual({ owedMinor: 0, availableMinor: 5_000_000, usedPercent: 0, overMinor: 0 });
    expect(creditState(-500_000, limit)).toEqual({ owedMinor: 500_000, availableMinor: 4_500_000, usedPercent: 10, overMinor: 0 });
    expect(creditState(-1_500_000, limit).availableMinor).toBe(3_500_000);
    expect(creditState(-1_000_000, limit)).toEqual({ owedMinor: 1_000_000, availableMinor: 4_000_000, usedPercent: 20, overMinor: 0 });
  });

  it("counts an overpaid card as extra room and owing nothing", () => {
    expect(creditState(20_000, limit)).toEqual({ owedMinor: 0, availableMinor: 5_020_000, usedPercent: 0, overMinor: 0 });
  });

  it("shows how far a card is over its limit", () => {
    expect(creditState(-5_300_000, limit)).toEqual({ owedMinor: 5_300_000, availableMinor: 0, usedPercent: 106, overMinor: 300_000 });
  });
});
