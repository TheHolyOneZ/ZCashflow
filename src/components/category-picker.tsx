import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { Popover as P } from "radix-ui";
import { Check, ChevronDown, ChevronRight, Search } from "lucide-react";
import { CategoryIcon } from "@/components/category-icon";
import { Input } from "@/components/ui/field";
import type { Category } from "@/lib/api";
import { ancestorIds, pickerRows, type PickerRow } from "@/lib/category-picker";
import { cn } from "@/lib/cn";
import { displayName } from "@/lib/i18n";
import { isDesktop } from "@/lib/platform";

const SEARCH_FROM = 9;
const NONE = "__none__";

type Item = { key: string; row: PickerRow | null };

export function CategoryPicker({
  id,
  value,
  onChange,
  onPicked,
  categories,
  none,
  placeholder,
  "aria-label": ariaLabel,
}: {
  id?: string;
  value: string;
  onChange: (id: string) => void;
  onPicked?: () => void;
  categories: Category[];
  none?: string;
  placeholder: string;
  "aria-label"?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const picked = useRef(false);
  const current = categories.find((c) => c.id === value);
  const empty = !current && !(value === "" && none !== undefined);

  const pick = (next: string) => {
    picked.current = true;
    onChange(next);
    setOpen(false);
  };

  return (
    <P.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) setQuery("");
      }}
    >
      <P.Trigger
        id={id}
        aria-label={ariaLabel}
        className={cn(
          "group flex h-9 w-full min-w-0 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-left text-fg",
          "transition-[border-color,box-shadow] duration-150 hover:border-muted/40",
          "focus:outline-none focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:border-accent data-[state=open]:ring-2 data-[state=open]:ring-ring",
          "active:scale-100",
        )}
      >
        {!empty && <CategoryIcon category={current} className="size-6 shrink-0 rounded-md [&_svg]:size-3.5" />}
        <span className={cn("min-w-0 flex-1 truncate", empty && "text-muted/70")}>
          {current ? displayName(current) : empty ? placeholder : none}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted transition-transform duration-200 group-data-[state=open]:rotate-180" />
      </P.Trigger>
      <P.Portal>
        <P.Content
          align="start"
          sideOffset={6}
          collisionPadding={12}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            const box = e.currentTarget as HTMLElement;
            const target = (isDesktop && box.querySelector("input")) || box.querySelector<HTMLElement>("[role=tree]");
            target?.focus({ preventScroll: true });
          }}
          onEscapeKeyDown={(e) => {
            if (query) {
              e.preventDefault();
              setQuery("");
            }
          }}
          onCloseAutoFocus={(e) => {
            if (picked.current && onPicked) {
              e.preventDefault();
              onPicked();
            }
            picked.current = false;
          }}
          className={cn(
            "z-[300] flex max-h-[min(26rem,var(--radix-popover-content-available-height))] w-[max(var(--radix-popover-trigger-width),16rem)] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden",
            "rounded-xl border border-border bg-surface shadow-[0_12px_40px_-8px_rgb(0_0_0/0.25)]",
            "origin-[var(--radix-popover-content-transform-origin)] data-[state=open]:animate-[pop-in_140ms_var(--ease-out)]",
          )}
        >
          {open && <Panel value={value} categories={categories} none={none} query={query} onQuery={setQuery} onPick={pick} />}
        </P.Content>
      </P.Portal>
    </P.Root>
  );
}

function Panel({
  value,
  categories,
  none,
  query,
  onQuery,
  onPick,
}: {
  value: string;
  categories: Category[];
  none?: string;
  query: string;
  onQuery: (q: string) => void;
  onPick: (id: string) => void;
}) {
  const { t } = useTranslation();
  const base = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const searchable = categories.length >= SEARCH_FROM;
  const [expanded, setExpanded] = useState(() => new Set(ancestorIds(categories, value)));
  const inside = useMemo(() => new Set(ancestorIds(categories, value)), [categories, value]);
  const items = useMemo<Item[]>(() => {
    const rows = pickerRows(categories, { expanded, query, name: displayName }).map((row) => ({ key: row.key, row }));
    return none !== undefined && !query.trim() ? [{ key: NONE, row: null }, ...rows] : rows;
  }, [categories, expanded, query, none]);
  const chosen = (item: Item) => (item.row ? !item.row.group && item.row.category.id === value : value === "");
  const [activeKey, setActiveKey] = useState(() => (items.find(chosen) ?? items[0])?.key ?? "");
  const [showActive, setShowActive] = useState(isDesktop);
  const activeIndex = Math.max(0, items.findIndex((i) => i.key === activeKey));
  const rowId = (i: number) => `${base}-row-${i}`;

  const reveal = (index: number, center = false) => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`#${CSS.escape(rowId(index))}`);
    if (!list || !row) return;
    const top = row.offsetTop;
    const bottom = top + row.offsetHeight;
    if (center) list.scrollTop = top - (list.clientHeight - row.offsetHeight) / 2;
    else if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  };

  useEffect(() => reveal(activeIndex, true), []);

  const toggle = (id: string) =>
    setExpanded((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const activate = (item: Item | undefined) => {
    if (!item) return;
    setActiveKey(item.key);
    if (item.row?.group) toggle(item.row.category.id);
    else onPick(item.row ? item.row.category.id : "");
  };

  const move = (index: number) => {
    const next = Math.min(items.length - 1, Math.max(0, index));
    if (!items[next]) return;
    setActiveKey(items[next].key);
    reveal(next);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const item = items[activeIndex];
    const row = item?.row;
    const plain = !e.ctrlKey && !e.metaKey && !e.altKey;
    let handled = true;
    if (e.key === "ArrowDown") move(activeIndex + 1);
    else if (e.key === "ArrowUp") move(activeIndex - 1);
    else if (e.key === "PageDown") move(activeIndex + 8);
    else if (e.key === "PageUp") move(activeIndex - 8);
    else if (e.key === "Home" && !query) move(0);
    else if (e.key === "End" && !query) move(items.length - 1);
    else if (e.key === "Enter") activate(item);
    else if (e.key === "ArrowRight" && !query && row?.group) {
      if (row.open) move(activeIndex + 1);
      else toggle(row.category.id);
    } else if (e.key === "ArrowLeft" && !query && row) {
      if (row.group && row.open) toggle(row.category.id);
      else if (row.parentKey) {
        const parent = items.findIndex((i) => i.key === row.parentKey);
        if (parent >= 0) move(parent);
      } else handled = false;
    } else if (!searchable && plain && e.key.length === 1 && e.key !== " ") {
      const needle = e.key.toLocaleLowerCase();
      const label = (i: Item) => (i.row ? displayName(i.row.category) : (none ?? "")).toLocaleLowerCase();
      const order = [...items.slice(activeIndex + 1), ...items.slice(0, activeIndex + 1)];
      const hit = order.find((i) => label(i).startsWith(needle));
      if (hit) move(items.indexOf(hit));
    } else if (!searchable && e.key === " ") activate(item);
    else handled = false;
    if (handled) {
      e.preventDefault();
      e.stopPropagation();
      setShowActive(true);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col" onKeyDown={onKeyDown}>
      {searchable && (
        <div className="relative border-b border-border p-1.5">
          <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" />
          <Input
            role="combobox"
            aria-label={t("category.search")}
            aria-controls={`${base}-list`}
            aria-expanded
            aria-autocomplete="list"
            aria-activedescendant={items.length ? rowId(activeIndex) : undefined}
            placeholder={t("category.search")}
            value={query}
            onChange={(e) => {
              onQuery(e.target.value);
              setActiveKey("");
              if (listRef.current) listRef.current.scrollTop = 0;
            }}
            enterKeyHint="done"
            autoComplete="off"
            className="pl-8"
          />
        </div>
      )}
      <div
        ref={listRef}
        id={`${base}-list`}
        role="tree"
        tabIndex={-1}
        aria-label={t("tx.category")}
        aria-activedescendant={!searchable && items.length ? rowId(activeIndex) : undefined}
        className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain p-1 outline-none"
      >
        {items.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">{t("category.noMatch")}</p>}
        {items.map((item, i) => {
          const row = item.row;
          const selected = chosen(item);
          const holds = row?.group && !row.open && inside.has(row.category.id);
          return (
            <div
              key={item.key}
              id={rowId(i)}
              role="treeitem"
              aria-level={(row?.depth ?? 0) + 1}
              aria-selected={selected}
              aria-expanded={row?.group ? row.open : undefined}
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => activeKey !== item.key && setActiveKey(item.key)}
              onClick={() => activate(item)}
              className={cn(
                "flex cursor-default items-center gap-2.5 rounded-lg py-2 pr-2 text-[13px] select-none",
                showActive && i === activeIndex ? "bg-surface-2" : "hover:bg-surface-2/70",
                selected && "font-medium",
              )}
              style={{ paddingLeft: `${0.625 + (row?.depth ?? 0) * 1.125}rem` }}
            >
              <CategoryIcon category={row?.category} className="size-6 shrink-0 rounded-md [&_svg]:size-3.5" />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex min-w-0 items-baseline gap-1.5">
                  <span className="truncate">{row ? displayName(row.category) : none}</span>
                  {row?.self && <span className="shrink-0 text-[11px] font-normal text-muted">{t("category.noSub")}</span>}
                </span>
                {row?.path && <span className="truncate text-[11px] font-normal text-muted">{row.path}</span>}
              </span>
              {holds && <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-accent" />}
              {row?.group ? (
                <ChevronRight className={cn("size-4 shrink-0 text-muted transition-transform", row.open && "rotate-90")} />
              ) : (
                <Check className={cn("size-3.5 shrink-0 text-accent", !selected && "invisible")} strokeWidth={2.5} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
