import type { ReactElement } from "react";
import { Archive, ArrowDown, ArrowUp, GripVertical, Pencil, Trash2, Plus, Scale } from "lucide-react";
import { BalanceDialog } from "./BalanceDialog";
import { Deposits } from "./Deposits";
import { RowMenu, type MenuEntry } from "@/components/ui/context-menu";
import { useCallback, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { Card, PageHeader } from "@/components/ui/misc";
import {
  Badge,
  ColorSwatches,
  ConfirmDeleteButton,
  FormFooter,
  Money,
  MoneyInput,
  SwitchRow,
  parseSignedMoney,
} from "@/components/ui/extra";
import { IconPicker, IconTile, KIND_ICON, accountIcon } from "@/components/category-icon";
import { StatTile } from "@/components/stat-tile";
import { api, planning, type Account, type AccountKind } from "@/lib/api";
import { activeLocale, displayName } from "@/lib/i18n";
import { currencyItems } from "@/lib/currencies";
import { formatMoney, minorToInput, parseMoney } from "@/lib/money";
import { formatDay } from "@/lib/dates";
import { cn } from "@/lib/cn";
import { formatRate } from "@/lib/rate";
import { creditState } from "@/lib/credit";
import { moveId, sameOrder, shiftId, type DropSide } from "@/lib/reorder";
import { useAccounts, useAppInfo, useAppMutation, useDeposits } from "@/lib/queries";

interface DragState {
  id: string;
  x: number;
  y: number;
  over: string | null;
  side: DropSide;
}

function useAccountDrag(accounts: Account[], onDrop: (a: Account, target: string, side: DropSide) => void) {
  const [drag, setDrag] = useState<DragState | null>(null);
  const cleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => cleanup.current?.(), []);

  const start = useCallback(
    (e: ReactPointerEvent, a: Account) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      const origin = { x: e.clientX, y: e.clientY };
      const scroller = (e.currentTarget as HTMLElement).closest("main");
      let active = false;
      let target: string | null = null;
      let side: DropSide = "before";
      const move = (ev: PointerEvent) => {
        if (!active && Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) < 5) return;
        active = true;
        const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-account-drop]");
        const raw = el?.dataset.accountDrop ?? null;
        const other = raw ? accounts.find((x) => x.id === raw) : undefined;
        target = other && other.id !== a.id && other.archived === a.archived ? other.id : null;
        if (el && target) {
          const r = el.getBoundingClientRect();
          side = ev.clientY - r.top < r.height / 2 ? "before" : "after";
        }
        setDrag({ id: a.id, x: ev.clientX, y: ev.clientY, over: target, side });
        if (scroller) {
          const r = scroller.getBoundingClientRect();
          if (ev.clientY < r.top + 56) scroller.scrollBy(0, -14);
          else if (ev.clientY > r.bottom - 56) scroller.scrollBy(0, 14);
        }
      };
      const stop = (drop: boolean) => {
        cleanup.current?.();
        setDrag(null);
        if (drop && active && target) onDrop(a, target, side);
      };
      const up = () => stop(true);
      const cancel = () => stop(false);
      const key = (ev: KeyboardEvent) => ev.key === "Escape" && cancel();
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", cancel);
      window.addEventListener("keydown", key);
      cleanup.current = () => {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", cancel);
        window.removeEventListener("keydown", key);
        cleanup.current = null;
      };
    },
    [accounts, onDrop],
  );
  return { drag, start };
}

export function AccountsPage() {
  const { t } = useTranslation();
  const loc = activeLocale();
  const accounts = useAccounts().data ?? [];
  const deposits = useDeposits().data ?? [];
  const currency = useAppInfo().data?.mainCurrency ?? "EUR";
  const [edit, setEdit] = useState<{ account?: Account } | null>(null);
  const [correct, setCorrect] = useState<{ only?: string } | null>(null);
  const reorder = useAppMutation(api.reorderAccounts, { success: t("accounts.moved") });

  const group = useCallback((archived: boolean) => accounts.filter((a) => a.archived === archived).map((a) => a.id), [accounts]);
  const apply = useCallback(
    (a: Account, next: string[] | null) => {
      if (!next || sameOrder(next, group(a.archived))) return;
      reorder.mutate(a.archived ? [...group(false), ...next] : [...next, ...group(true)]);
    },
    [group, reorder],
  );
  const onDrop = useCallback(
    (a: Account, target: string, side: DropSide) => apply(a, moveId(group(a.archived), a.id, target, side)),
    [apply, group],
  );
  const { drag, start } = useAccountDrag(accounts, onDrop);
  const dragged = drag ? accounts.find((a) => a.id === drag.id) : undefined;
  const rateOf = new Map(
    deposits.filter((d) => d.status === "active").map((d) => [d.accountId, d.ratePpm] as const),
  );

  const active = accounts.filter((a) => !a.archived);
  const total = active.filter((a) => a.currency === currency).reduce((s, a) => s + a.balanceMinor, 0);
  const liquid = active
    .filter((a) => a.currency === currency && (a.kind === "cash" || a.kind === "checking" || a.kind === "credit"))
    .reduce((s, a) => s + a.balanceMinor, 0);

  return (
    <div className={cn("flex flex-col gap-3", drag && "cursor-grabbing select-none")}>
      <PageHeader
        title={t("nav.accounts")}
        subtitle={t("accounts.subtitle")}
        actions={
          <>
            <Button onClick={() => setCorrect({})}>
              <Scale className="size-4" />
              <span className="hidden sm:inline">{t("balance.title")}</span>
            </Button>
            <Button variant="primary" onClick={() => setEdit({})}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">{t("accounts.new")}</span>
            </Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <StatTile label={t("accounts.netWorth")}>
          <Money minor={total} currency={currency} tone="auto" />
        </StatTile>
        <StatTile label={t("accounts.liquid")} hint={t("accounts.liquidHint")}>
          <Money minor={liquid} currency={currency} tone="auto" />
        </StatTile>
      </div>
      <Distribution accounts={active.filter((a) => a.currency === currency)} currency={currency} />
      <Card className="overflow-hidden">
        <ul className="divide-y divide-border">
          {accounts.map((a) => {
            const ids = group(a.archived);
            const shift = (by: -1 | 1) => {
              const next = shiftId(ids, a.id, by);
              return next ? () => apply(a, next) : undefined;
            };
            const dropSide = drag?.over === a.id ? drag.side : null;
            const rate = rateOf.get(a.id);
            return (
              <AccountMenu
                key={a.id}
                account={a}
                onEdit={() => setEdit({ account: a })}
                onCorrect={() => setCorrect({ only: a.id })}
                onMoveUp={shift(-1)}
                onMoveDown={shift(1)}
              >
                <li data-account-drop={a.id} className={cn("relative flex items-center pl-1 hover:bg-surface-2", drag?.id === a.id && "opacity-40")}>
                  {dropSide && (
                    <span
                      className={cn(
                        "pointer-events-none absolute right-3 left-3 h-0.5 rounded-full bg-accent",
                        dropSide === "before" ? "-top-px" : "-bottom-px",
                      )}
                    />
                  )}
                  {ids.length > 1 && (
                    <span
                      role="button"
                      tabIndex={-1}
                      aria-label={t("categories.dragHandle")}
                      onPointerDown={(e) => start(e, a)}
                      className="flex size-7 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted/50 hover:bg-surface hover:text-fg active:cursor-grabbing"
                    >
                      <GripVertical className="size-4" />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setEdit({ account: a })}
                    className={cn(
                      "flex min-w-0 flex-1 items-center gap-3 py-3 pr-4 text-left active:scale-100",
                      ids.length > 1 ? "pl-1" : "pl-3",
                      a.archived && "opacity-55",
                    )}
                  >
                    <IconTile icon={accountIcon(a)} color={a.color ?? "var(--accent)"} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium">{displayName(a)}</span>
                        {a.archived && <Badge>{t("common.archived")}</Badge>}
                        {rate !== undefined && (
                          <Badge tone="income" className="hidden sm:inline-flex">
                            {t("deposits.perYear", { rate: formatRate(rate, loc) })}
                          </Badge>
                        )}
                      </div>
                      <div className="text-[12px] text-muted">
                        {t(`account.kinds.${a.kind}`)} · {a.currency}
                      </div>
                      {a.kind === "credit" && a.creditLimitMinor !== null && <CreditLine account={a} limit={a.creditLimitMinor} />}
                    </div>
                    <Money minor={a.balanceMinor} currency={a.currency} tone="auto" className="font-semibold" />
                  </button>
                </li>
              </AccountMenu>
            );
          })}
        </ul>
      </Card>
      {accounts.length > 1 && (
        <p className="-mt-1 flex items-center gap-1.5 text-[12px] text-muted">
          <GripVertical className="size-3.5 shrink-0" />
          {t("accounts.dragHint")}
        </p>
      )}
      <Deposits />
      {drag && dragged && (
        <div
          className="pointer-events-none fixed z-[90] flex items-center gap-2 rounded-xl border border-accent/50 bg-surface px-3 py-2 text-[13px] font-medium shadow-2xl"
          style={{ left: drag.x + 14, top: drag.y + 10 }}
        >
          <IconTile icon={accountIcon(dragged)} color={dragged.color ?? "var(--accent)"} className="size-6 rounded-md" iconClassName="size-3.5" />
          {displayName(dragged)}
        </div>
      )}
      <BalanceDialog open={!!correct} onOpenChange={(o) => !o && setCorrect(null)} only={correct?.only} />
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.account ? t("accounts.edit") : t("accounts.new")}>
        {edit && <AccountForm key={edit.account?.id ?? "new"} account={edit.account} onDone={() => setEdit(null)} />}
      </Dialog>
    </div>
  );
}

function AccountForm({ account, onDone }: { account?: Account; onDone: () => void }) {
  const { t } = useTranslation();
  const defaultCurrency = useAppInfo().data?.defaultCurrency ?? "EUR";
  const [name, setName] = useState(account ? displayName(account) : "");
  const [kind, setKind] = useState<AccountKind>(account?.kind ?? "checking");
  const [currency, setCurrency] = useState(account?.currency ?? defaultCurrency);
  const [opening, setOpening] = useState(
    account ? minorToInput(account.openingMinor, account.currency, activeLocale()) : "",
  );
  const [color, setColor] = useState<string | null>(account?.color ?? "#2563eb");
  const [icon, setIcon] = useState<string | null>(account?.icon ?? null);
  const [limit, setLimit] = useState(
    account?.creditLimitMinor ? minorToInput(account.creditLimitMinor, account.currency, activeLocale()) : "",
  );
  const [limitError, setLimitError] = useState(false);
  const [archived, setArchived] = useState(account?.archived ?? false);
  const save = useAppMutation(api.upsertAccount, { success: t("common.saved") });
  const del = useAppMutation(planning.deleteAccount, { success: t("common.deleted") });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const limitMinor = kind === "credit" && limit.trim() ? parseMoney(limit, currency) : null;
    if (kind === "credit" && limit.trim() && !limitMinor) {
      setLimitError(true);
      document.getElementById("acc-limit")?.focus();
      return;
    }
    try {
      await save.mutateAsync({
        id: account?.id,
        name,
        kind,
        currency,
        openingMinor: opening.trim() ? (parseSignedMoney(opening, currency) ?? 0) : 0,
        color,
        archived,
        icon,
        creditLimitMinor: limitMinor,
      });
      onDone();
    } catch {
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label={t("accounts.name")} htmlFor="acc-name">
        <Input id="acc-name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t("accounts.namePlaceholder")} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("accounts.kind")} htmlFor="acc-kind">
          <Select id="acc-kind" value={kind} onChange={(e) => setKind(e.target.value as AccountKind)}>
            {(["cash", "checking", "savings", "credit", "other"] as const).map((k) => (
              <option key={k} value={k}>
                {t(`account.kinds.${k}`)}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("settings.currency")} htmlFor="acc-currency">
          <Select
            id="acc-currency"
            value={currency}
            onValueChange={setCurrency}
            disabled={!!account}
            items={currencyItems(activeLocale(), currency)}
          />
        </Field>
      </div>
      {kind === "credit" && (
        <Field label={t("accounts.creditLimit")} htmlFor="acc-limit" hint={t("common.optional")}>
          <MoneyInput
            id="acc-limit"
            value={limit}
            currency={currency}
            invalid={limitError}
            onChange={(v) => {
              setLimit(v);
              setLimitError(false);
            }}
          />
          <span className="text-[12px] text-muted">{t("accounts.creditLimitHint")}</span>
        </Field>
      )}
      {account?.anchorOn ? (
        <p className="rounded-xl bg-surface-2/60 px-3.5 py-2.5 text-[12.5px] text-muted">
          {t("balance.anchored", { date: formatDay(account.anchorOn) })}
        </p>
      ) : (
        <Field label={t("accounts.opening")} htmlFor="acc-opening" hint={t("accounts.openingHint")}>
          <MoneyInput id="acc-opening" value={opening} onChange={setOpening} currency={currency} allowNegative />
          {kind === "credit" && <span className="text-[12px] text-muted">{t("accounts.creditOpeningHint")}</span>}
        </Field>
      )}
      <Field label={t("common.color")}>
        <ColorSwatches value={color} onChange={setColor} />
      </Field>
      <Field label={t("common.icon")}>
        <IconPicker value={icon ?? KIND_ICON[kind]} color={color} onChange={setIcon} />
      </Field>
      {account && <SwitchRow label={t("common.archive")} hint={t("accounts.archiveHint")} checked={archived} onCheckedChange={setArchived} />}
      <FormFooter
        onCancel={onDone}
        saving={save.isPending}
        left={
          account && (
            <ConfirmDeleteButton
              onConfirm={async () => {
                try {
                  await del.mutateAsync(account.id);
                  onDone();
                } catch {
                }
              }}
            />
          )
        }
      />
    </form>
  );
}

function CreditLine({ account: a, limit }: { account: Account; limit: number }) {
  const { t } = useTranslation();
  const c = creditState(a.balanceMinor, limit);
  const loc = activeLocale();
  const money = (minor: number) => formatMoney(minor, a.currency, loc);
  return (
    <div className="mt-1.5 flex flex-col gap-1">
      <div className="h-1.5 w-full max-w-64 overflow-hidden rounded-full bg-surface-2">
        <div
          className={cn("h-full rounded-full", c.overMinor > 0 ? "bg-expense" : c.usedPercent >= 80 ? "bg-warn" : "bg-accent")}
          style={{ width: `${Math.min(100, c.usedPercent)}%` }}
        />
      </div>
      <div className={cn("text-[11.5px]", c.overMinor > 0 ? "text-expense" : "text-muted")}>
        {c.overMinor > 0
          ? t("accounts.creditOver", { amount: money(c.overMinor), limit: money(limit) })
          : t("accounts.creditLine", { percent: c.usedPercent, available: money(c.availableMinor), limit: money(limit) })}
      </div>
    </div>
  );
}

function Distribution({ accounts, currency }: { accounts: Account[]; currency: string }) {
  const { t } = useTranslation();
  const positive = accounts.filter((a) => a.balanceMinor > 0).sort((a, b) => b.balanceMinor - a.balanceMinor);
  const sum = positive.reduce((s, a) => s + a.balanceMinor, 0);
  if (positive.length < 2 || sum <= 0) return null;
  return (
    <Card className="px-4 py-4">
      <div className="mb-3 text-[12px] font-medium text-muted">{t("accounts.distribution")}</div>
      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">
        {positive.map((a) => (
          <div
            key={a.id}
            title={displayName(a)}
            className="h-full first:rounded-l-full last:rounded-r-full"
            style={{ width: `${(a.balanceMinor / sum) * 100}%`, background: a.color ?? "var(--accent)" }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5">
        {positive.map((a) => (
          <li key={a.id} className="flex items-center gap-1.5 text-[12px]">
            <span className="size-2 rounded-full" style={{ background: a.color ?? "var(--accent)" }} />
            <span className="text-muted">{displayName(a)}</span>
            <span className="font-medium tabular-nums">{Math.round((a.balanceMinor / sum) * 100)} %</span>
            <Money minor={a.balanceMinor} currency={currency} className="hidden text-muted sm:inline" fractionClassName="hidden" />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function AccountMenu({
  account: a,
  onEdit,
  onCorrect,
  onMoveUp,
  onMoveDown,
  children,
}: {
  account: Account;
  onEdit: () => void;
  onCorrect: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  children: ReactElement;
}) {
  const { t } = useTranslation();
  const archive = useAppMutation(
    () =>
      api.upsertAccount({
        id: a.id,
        name: a.name,
        kind: a.kind,
        currency: a.currency,
        openingMinor: a.openingMinor,
        color: a.color,
        archived: !a.archived,
      }),
    { success: t("common.saved") },
  );
  const del = useAppMutation(planning.deleteAccount, { success: t("common.deleted") });
  const items: MenuEntry[] = [
    { label: t("common.edit"), icon: Pencil, onSelect: onEdit },
    { label: t("balance.title"), icon: Scale, onSelect: onCorrect },
    ...(onMoveUp ? [{ label: t("categories.moveUp"), icon: ArrowUp, onSelect: onMoveUp }] : []),
    ...(onMoveDown ? [{ label: t("categories.moveDown"), icon: ArrowDown, onSelect: onMoveDown }] : []),
    { label: a.archived ? t("menu.unarchive") : t("common.archive"), icon: Archive, onSelect: () => archive.mutate(undefined) },
    "separator",
    { label: t("common.delete"), icon: Trash2, danger: true, confirm: true, onSelect: () => del.mutate(a.id) },
  ];
  return <RowMenu items={items}>{children}</RowMenu>;
}
