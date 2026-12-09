import type { Category } from "@/lib/api";

export interface PickerRow {
  key: string;
  category: Category;
  depth: number;
  group: boolean;
  open: boolean;
  self: boolean;
  parentKey: string | null;
  path?: string;
}

function childMap(categories: Category[]) {
  const ids = new Set(categories.map((c) => c.id));
  const children = new Map<string | null, Category[]>();
  for (const c of categories) {
    const parent = c.parentId && ids.has(c.parentId) && c.parentId !== c.id ? c.parentId : null;
    children.set(parent, [...(children.get(parent) ?? []), c]);
  }
  return children;
}

export function ancestorIds(categories: Category[], id: string | null | undefined): string[] {
  const byId = new Map(categories.map((c) => [c.id, c]));
  const out: string[] = [];
  let current = id ? byId.get(id) : undefined;
  while (current?.parentId && byId.has(current.parentId) && !out.includes(current.parentId) && out.length < 32) {
    out.push(current.parentId);
    current = byId.get(current.parentId);
  }
  return out;
}

export function pickerRows(
  categories: Category[],
  { expanded, query = "", name }: { expanded: Set<string>; query?: string; name: (c: Category) => string },
): PickerRow[] {
  const children = childMap(categories);
  const out: PickerRow[] = [];
  const seen = new Set<string>();
  const needle = query.trim().toLocaleLowerCase();

  if (needle) {
    const walk = (parent: string | null, trail: string[]) => {
      for (const c of children.get(parent) ?? []) {
        if (seen.has(c.id)) continue;
        seen.add(c.id);
        const label = name(c);
        if (label.toLocaleLowerCase().includes(needle)) {
          out.push({ key: c.id, category: c, depth: 0, group: false, open: false, self: false, parentKey: null, path: trail.length ? trail.join(" › ") : undefined });
        }
        walk(c.id, [...trail, label]);
      }
    };
    walk(null, []);
    for (const c of categories) {
      if (!seen.has(c.id) && name(c).toLocaleLowerCase().includes(needle)) {
        out.push({ key: c.id, category: c, depth: 0, group: false, open: false, self: false, parentKey: null });
      }
    }
    return out;
  }

  const walk = (parent: string | null, depth: number, parentKey: string | null) => {
    for (const c of children.get(parent) ?? []) {
      if (seen.has(c.id)) continue;
      seen.add(c.id);
      const kids = (children.get(c.id) ?? []).filter((k) => !seen.has(k.id));
      if (!kids.length) {
        out.push({ key: c.id, category: c, depth, group: false, open: false, self: false, parentKey });
        continue;
      }
      const open = expanded.has(c.id);
      const key = `group:${c.id}`;
      out.push({ key, category: c, depth, group: true, open, self: false, parentKey });
      if (open) {
        out.push({ key: c.id, category: c, depth: depth + 1, group: false, open: false, self: true, parentKey: key });
        walk(c.id, depth + 1, key);
      } else {
        const hide = (id: string) => {
          for (const k of children.get(id) ?? []) {
            if (seen.has(k.id)) continue;
            seen.add(k.id);
            hide(k.id);
          }
        };
        hide(c.id);
      }
    }
  };
  walk(null, 0, null);
  for (const c of categories) {
    if (!seen.has(c.id)) out.push({ key: c.id, category: c, depth: 0, group: false, open: false, self: false, parentKey: null });
  }
  return out;
}
