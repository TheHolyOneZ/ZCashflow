import { describe, expect, it } from "vitest";
import { formatRate, parseRate, rateInput } from "./rate";

describe("parseRate", () => {
  it("reads percent with dot or comma", () => {
    expect(parseRate("12")).toBe(120_000);
    expect(parseRate("12,5")).toBe(125_000);
    expect(parseRate("3.125 %")).toBe(31_250);
    expect(parseRate("0,01")).toBe(100);
    expect(parseRate("0")).toBe(0);
  });

  it("rejects text, too many decimals and rates above 1000 %", () => {
    expect(parseRate("")).toBeNull();
    expect(parseRate("abc")).toBeNull();
    expect(parseRate("1.23456")).toBeNull();
    expect(parseRate("-2")).toBeNull();
    expect(parseRate("1001")).toBeNull();
  });
});

describe("rate display", () => {
  it("formats for the input and for reading", () => {
    expect(rateInput(125_000, "de")).toBe("12,5");
    expect(rateInput(31_250, "en")).toBe("3.125");
    expect(formatRate(125_000, "en")).toBe("12.5%");
    expect(formatRate(22_500, "de")).toBe("2,25\u00a0%");
  });
});
