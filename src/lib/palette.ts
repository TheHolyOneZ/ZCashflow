export const SWATCH_GROUPS: readonly (readonly string[])[] = [
  ["#e2e8f0", "#94a3b8", "#64748b", "#475569", "#334155"],
  ["#fca5a5", "#f87171", "#db2777", "#dc2626", "#b91c1c"],
  ["#fdba74", "#fb923c", "#f97316", "#ea580c", "#c2410c"],
  ["#fde047", "#facc15", "#eab308", "#ca8a04", "#a16207"],
  ["#86efac", "#4ade80", "#65a30d", "#16a34a", "#0f766e"],
  ["#93c5fd", "#60a5fa", "#0891b2", "#2563eb", "#1d4ed8"],
  ["#d8b4fe", "#c084fc", "#9333ea", "#7c3aed", "#4f46e5"],
];

export const SWATCHES: readonly string[] = SWATCH_GROUPS.flat();

export function inPalette(color: string | null | undefined): boolean {
  return !!color && SWATCHES.includes(color.toLowerCase());
}

export function isLight(color: string): boolean {
  const m = /^#?([0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return false;
  const n = Number.parseInt(m[1], 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return l > 0.4;
}
