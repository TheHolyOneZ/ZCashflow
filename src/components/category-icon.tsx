import {
  ArrowLeftRight,
  Baby,
  Banknote,
  Bike,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Cat,
  CircleDashed,
  Coffee,
  Coins,
  Droplet,
  Dumbbell,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  House,
  Landmark,
  Laptop,
  Music,
  Palmtree,
  PiggyBank,
  Pill,
  Plane,
  Plug,
  Receipt,
  Repeat,
  Shield,
  Shirt,
  ShoppingBag,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Train,
  TrendingUp,
  Tv,
  Utensils,
  Wifi,
  Wrench,
  Zap,
  Ellipsis,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { Account, AccountKind, Category, TxKind } from "@/lib/api";
import { cn } from "@/lib/cn";
import { searchIcons, useIconLibrary } from "@/lib/icon-library";
import { Dialog } from "@/components/ui/dialog";
import { SearchInput } from "@/components/ui/inputs";

export const icons: Record<string, LucideIcon> = {
  "shopping-basket": ShoppingBasket,
  utensils: Utensils,
  coffee: Coffee,
  house: House,
  plug: Plug,
  zap: Zap,
  droplet: Droplet,
  wifi: Wifi,
  smartphone: Smartphone,
  bus: Bus,
  train: Train,
  car: Car,
  fuel: Fuel,
  bike: Bike,
  plane: Plane,
  repeat: Repeat,
  tv: Tv,
  music: Music,
  "shopping-bag": ShoppingBag,
  shirt: Shirt,
  laptop: Laptop,
  gift: Gift,
  "heart-pulse": HeartPulse,
  pill: Pill,
  dumbbell: Dumbbell,
  shield: Shield,
  "gamepad-2": Gamepad2,
  "book-open": BookOpen,
  "graduation-cap": GraduationCap,
  baby: Baby,
  cat: Cat,
  wrench: Wrench,
  receipt: Receipt,
  landmark: Landmark,
  "hand-coins": HandCoins,
  briefcase: Briefcase,
  coins: Coins,
  banknote: Banknote,
  "trending-up": TrendingUp,
  "piggy-bank": PiggyBank,
  palmtree: Palmtree,
  sparkles: Sparkles,
  "circle-dashed": CircleDashed,
};

export const KIND_ICON: Record<AccountKind, string> = {
  cash: "banknote",
  checking: "landmark",
  savings: "piggy-bank",
  credit: "receipt",
  other: "coins",
};

export function accountIcon(a: Pick<Account, "icon" | "kind">): string {
  return a.icon || KIND_ICON[a.kind];
}

export function useIcon(name: string | null | undefined): LucideIcon {
  const curated = name ? icons[name] : undefined;
  const lib = useIconLibrary(!!name && !curated);
  return curated ?? (name ? lib?.[name] : undefined) ?? CircleDashed;
}

export function NamedIcon({ name, className }: { name: string | null | undefined; className?: string }) {
  const Icon = useIcon(name);
  return <Icon className={className} />;
}

export function IconTile({
  icon,
  color,
  className,
  iconClassName = "size-4",
}: {
  icon: string | LucideIcon | null | undefined;
  color: string | null | undefined;
  className?: string;
  iconClassName?: string;
}) {
  const c = color ?? "var(--muted)";
  const named = useIcon(typeof icon === "string" ? icon : null);
  const Icon = typeof icon === "function" || (typeof icon === "object" && icon !== null) ? icon : named;
  return (
    <span
      aria-hidden
      className={cn("flex size-8 shrink-0 items-center justify-center rounded-[10px]", className)}
      style={{ backgroundColor: `color-mix(in srgb, ${c} 14%, transparent)`, color: c }}
    >
      <Icon className={iconClassName} />
    </span>
  );
}

export function CategoryIcon({
  category,
  kind,
  className,
  debt,
}: {
  category?: Category | null;
  kind?: TxKind;
  className?: string;
  debt?: boolean;
}) {
  if (kind === "transfer") return <IconTile icon={ArrowLeftRight} color="var(--transfer)" className={className} />;
  if (!category && debt) return <IconTile icon={HandCoins} color="var(--warn)" className={className} />;
  return <IconTile icon={category?.icon} color={category?.color} className={className} />;
}

export function IconPicker({
  value,
  color,
  onChange,
}: {
  value: string | null;
  color: string | null;
  onChange: (name: string) => void;
}) {
  const { t } = useTranslation();
  const [more, setMore] = useState(false);
  const names = value && !icons[value] ? [value, ...Object.keys(icons)] : Object.keys(icons);
  return (
    <>
      <div className="grid grid-cols-8 gap-1 sm:grid-cols-10" role="radiogroup">
        {names.map((name) => (
          <IconChoice key={name} name={name} active={value === name} color={color} onPick={onChange} />
        ))}
        <button
          type="button"
          aria-label={t("icons.more")}
          title={t("icons.more")}
          onClick={() => setMore(true)}
          className="flex aspect-square items-center justify-center rounded-lg border border-dashed border-border text-muted hover:bg-surface-2 hover:text-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <Ellipsis className="size-4" />
        </button>
      </div>
      <Dialog open={more} onOpenChange={setMore} title={t("icons.title")} description={t("icons.hint")}>
        {more && (
          <IconLibraryPicker
            value={value}
            color={color}
            onPick={(name) => {
              onChange(name);
              setMore(false);
            }}
          />
        )}
      </Dialog>
    </>
  );
}

function IconChoice({
  name,
  active,
  color,
  onPick,
  icon,
}: {
  name: string;
  active: boolean;
  color: string | null;
  onPick: (name: string) => void;
  icon?: LucideIcon;
}) {
  const named = useIcon(icon ? null : name);
  const Icon = icon ?? named;
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={name}
      title={name}
      onClick={() => onPick(name)}
      className={cn(
        "flex aspect-square items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        active && "text-white hover:text-white",
      )}
      style={active ? { backgroundColor: color ?? "var(--accent)" } : undefined}
    >
      <Icon className="size-4" />
    </button>
  );
}

const PAGE = 160;

function IconLibraryPicker({ value, color, onPick }: { value: string | null; color: string | null; onPick: (name: string) => void }) {
  const { t } = useTranslation();
  const lib = useIconLibrary(true);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const end = useRef<HTMLDivElement>(null);
  const names = useMemo(() => {
    if (!lib) return [];
    const taken = new Set(Object.values(icons));
    const rest = Object.keys(lib).filter((n) => !taken.has(lib[n]));
    return [...Object.keys(icons), ...rest];
  }, [lib]);
  const hits = useMemo(() => searchIcons(names, query), [names, query]);
  useEffect(() => setShown(PAGE), [query]);
  useEffect(() => {
    const el = end.current;
    if (!el || shown >= hits.length) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setShown((n) => n + PAGE), { rootMargin: "240px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, hits.length]);

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <SearchInput value={query} onChange={setQuery} placeholder={t("icons.search")} aria-label={t("icons.search")} />
      {!lib ? (
        <p className="py-10 text-center text-[13px] text-muted">{t("common.loading")}</p>
      ) : hits.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted">{t("icons.none")}</p>
      ) : (
        <div className="-mx-1 max-h-[50dvh] overflow-y-auto px-1 sm:max-h-[22rem]">
          <div className="grid grid-cols-7 gap-1 sm:grid-cols-9" role="radiogroup" aria-label={t("icons.title")}>
            {hits.slice(0, shown).map((name) => (
              <IconChoice key={name} name={name} icon={icons[name] ?? lib[name]} active={value === name} color={color} onPick={onPick} />
            ))}
          </div>
          <div ref={end} className="h-px" />
        </div>
      )}
      <p className="text-[11.5px] text-muted">{t("icons.count", { count: hits.length })}</p>
    </div>
  );
}
