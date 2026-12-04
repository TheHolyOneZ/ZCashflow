import { useEffect, useSyncExternalStore } from "react";
import type { LucideIcon } from "lucide-react";

export type IconLibrary = Readonly<Record<string, LucideIcon>>;

export function iconKey(pascal: string): string {
  return pascal
    .replace(/([A-Z])([A-Z][a-z])/g, "$1-$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/([A-Za-z])(\d)/g, "$1-$2")
    .toLowerCase();
}

export function buildLibrary(all: Record<string, unknown>): IconLibrary {
  const out: Record<string, LucideIcon> = {};
  for (const [name, icon] of Object.entries(all)) {
    if (!/^[A-Z]/.test(name) || !icon) continue;
    const key = iconKey(name);
    if (!(key in out)) out[key] = icon as LucideIcon;
  }
  return out;
}

export function searchIcons(names: readonly string[], query: string): string[] {
  const words = query.toLowerCase().split(/[\s\-_]+/).filter(Boolean);
  if (!words.length) return [...names];
  const hits = names.filter((n) => words.every((w) => n.includes(w)));
  const starts = (n: string) => n.split("-").some((part) => part.startsWith(words[0]));
  return [...hits.filter(starts), ...hits.filter((n) => !starts(n))];
}

let library: IconLibrary | null = null;
let loading: Promise<IconLibrary> | null = null;
const listeners = new Set<() => void>();

export function loadIconLibrary(): Promise<IconLibrary> {
  loading ??= import("lucide-react/dist/esm/icons/index.mjs").then((m) => {
    library = buildLibrary(m as Record<string, unknown>);
    for (const l of listeners) l();
    return library;
  });
  return loading;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useIconLibrary(load: boolean): IconLibrary | null {
  const lib = useSyncExternalStore(subscribe, () => library);
  useEffect(() => {
    if (load && !library) loadIconLibrary().catch(() => {});
  }, [load]);
  return lib;
}
