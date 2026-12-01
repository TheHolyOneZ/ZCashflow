export const MAX_RATE_PPM = 10_000_000;

export function parseRate(input: string): number | null {
  const s = input.trim().replace(/\s|%/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,4})?$/.test(s)) return null;
  const [int, frac = ""] = s.split(".");
  const ppm = Number(int) * 10_000 + Number(frac.padEnd(4, "0"));
  return Number.isSafeInteger(ppm) && ppm <= MAX_RATE_PPM ? ppm : null;
}

export function rateInput(ppm: number, locale: string): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 4, useGrouping: false }).format(ppm / 10_000);
}

export function formatRate(ppm: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 4 }).format(ppm / 1_000_000);
}
