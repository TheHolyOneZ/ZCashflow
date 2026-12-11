export const OPEN_TAP_GUARD_MS = 350;

export function isEarlyTap(openedAt: number, now: number, detail: number): boolean {
  return detail > 0 && openedAt > 0 && now - openedAt < OPEN_TAP_GUARD_MS;
}
