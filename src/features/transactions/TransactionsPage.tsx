import { cn } from "@/lib/cn";
import { DateInput } from "@/components/ui/date-input";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { CalendarRange, ChevronLeft, ChevronRight, Download, Plus, Receipt, Search, SlidersHorizontal, Upload, X } from "lucide-react";
import { addMonths, endOfMonth, parseISO, startOfMonth } from "date-fns";
import { ImportDialog } from "@/features/data/ImportDialog";
import { useExportFile } from "@/features/data/export";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { SearchInput, Tip } from "@/components/ui/inputs";
import { Card, EmptyState, Kbd, PageHeader } from "@/components/ui/misc";
import { Segmented } from "@/components/ui/segmented";
import type { TransactionFilter, TransactionTotals, TxKind } from "@/lib/api";
import { displayName } from "@/lib/i18n";
import { useAccounts, useRecentTitles, useTransactionTotals, useTransactions } from "@/lib/queries";
import { Money } from "@/components/ui/extra";
import { useUi } from "@/stores/ui";
import { TransactionList } from "./TransactionList";
import { CategoryFilter } from "./CategoryFilter";
import { BulkBar } from "./BulkActions";
import { useSwipe } from "@/lib/swipe";
import { modKey } from "@/lib/platform";
import { formatDay, isoDate, monthLabel, monthRange } from "@/lib/dates";
import { usePrefs, type SearchScope } from "@/stores/prefs";

type KindFilter = TxKind | "all";

export function TransactionsPage() {
  const { t } = useTranslation();
  const search = useSearch({ strict: false }) as { q?: string; category?: string; from?: string; to?: string };
  const navigate = useNavigate();
  const openNew = useUi((s) => s.openNewTx);
  const accounts = useAccounts().data ?? [];

  const [query, setQuery] = useState(search.q ?? "");
  const [picked, setPicked] = useState("");
  const searchSuggestions = usePrefs((s) => s.searchSuggestions);
  const titles = useRecentTitles(undefined, searchSuggestions).data;
  const [kind, setKind] = useState<KindFilter>("all");
  const [accountId, setAccountId] = useState("");
  const [categoryIds, setCategoryIds] = useState<string[]>(search.category !== undefined ? [search.category] : []);
  const [initial] = useState(() =>
    search.from || search.to
      ? { from: search.from ?? "", to: search.to ?? "" }
      : usePrefs.getState().txPeriod === "month" && !search.q
        ? monthRange()
        : { from: "", to: "" },
  );
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const [showMore, setShowMore] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const exportFile = useExportFile();
  const advanced = !!(accountId || categoryIds.length || ((from || to) && !fullMonth(from, to)));

  useEffect(() => setQuery(search.q ?? ""), [search.q]);
  useEffect(() => {
    if (search.category === undefined && !search.from && !search.to) return;
    setCategoryIds(search.category !== undefined ? [search.category] : []);
    setFrom(search.from ?? "");
    setTo(search.to ?? "");
  }, [search.category, search.from, search.to]);

  const deferredQuery = useDeferredValue(query);
  const searching = deferredQuery.trim() !== "";
  const month = fullMonth(from, to);
  const searchScope = usePrefs((s) => s.searchScope);
  const setPref = usePrefs((s) => s.set);
  const [datesPicked, setDatesPicked] = useState(false);
  useEffect(() => {
    if (!searching) setDatesPicked(false);
  }, [searching]);
  const everywhere = searching && !!month && searchScope === "all" && !datesPicked;
  const activeFrom = everywhere ? "" : from;
  const activeTo = everywhere ? "" : to;
  const pickDates = (r: { from: string; to: string }) => {
    setDatesPicked(searching);
    setFrom(r.from);
    setTo(r.to);
  };
  const exact = searchSuggestions && picked !== "" && deferredQuery === picked;
  const filter = useMemo<TransactionFilter>(
    () => ({
      query: exact ? undefined : deferredQuery.trim() || undefined,
      title: exact ? picked : undefined,
      kind: kind === "all" ? undefined : kind,
      accountId: accountId || undefined,
      categoryIds: categoryIds.length ? categoryIds : undefined,
      from: activeFrom || undefined,
      to: activeTo || undefined,
    }),
    [deferredQuery, exact, picked, kind, accountId, categoryIds, activeFrom, activeTo],
  );
  const { data: items = [], isLoading } = useTransactions(filter);
  const totals = useTransactionTotals(filter).data;
  const filtered = Object.values(filter).some((v) => v !== undefined);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const swipe = useSwipe((dir) => {
    if (!month) return;
    const r = monthRange(addMonths(month, dir));
    setFrom(r.from);
    setTo(r.to);
  }, !!month && !everywhere && selected.size === 0);

  useEffect(() => setSelected(new Set()), [filter]);
  useEffect(() => {
    if (!selected.size) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("[role=dialog]") && setSelected(new Set());
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [selected.size]);

  function clear() {
    setQuery("");
    setKind("all");
    setAccountId("");
    setCategoryIds([]);
    setFrom("");
    setTo("");
    navigate({ to: "/transactions", search: {} });
  }

  return (
    <div className="flex flex-col">
      <PageHeader
        title={t("nav.transactions")}
        subtitle={t("tx.count", { count: Math.max(totals?.count ?? 0, items.length) })}
        actions={
          <>
            <Tip label={t("dataTransfer.exportSelection")}>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("dataTransfer.exportSelection")}
                disabled={!items.length}
                onClick={() => exportFile({ datasets: ["transactions"], filter }, "zcashflow-transactions")}
              >
                <Download className="size-4" />
              </Button>
            </Tip>
            <Tip label={t("settings.importCsv")}>
              <Button variant="ghost" size="icon" aria-label={t("settings.importCsv")} onClick={() => setImportOpen(true)}>
                <Upload className="size-4" />
              </Button>
            </Tip>
            <Button variant="primary" onClick={() => openNew()}>
              <Plus className="size-4" />
              <span className="hidden sm:inline">{t("tx.new")}</span>
            </Button>
          </>
        }
      />

      <Card className="overflow-hidden" {...swipe}>
        <div className="flex flex-col gap-2 border-b border-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <SearchInput aria-label={t("common.search")} placeholder={t("tx.searchPlaceholder")} value={query} onChange={setQuery} onPick={setPicked} suggestions={searchSuggestions ? (titles ?? []) : undefined} className="min-w-[11rem] flex-1 sm:min-w-64" />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t("tx.filters")}
              aria-expanded={showMore || advanced}
              onClick={() => setShowMore((v) => !v)}
              className={cn("relative sm:hidden", (showMore || advanced) && "bg-surface-2 text-fg")}
            >
              <SlidersHorizontal className="size-4" />
              {advanced && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-accent" />}
            </Button>
            <Segmented<KindFilter>
              aria-label={t("kind.expense")}
              value={kind}
              onChange={setKind}
              options={[
                { value: "all", label: t("common.all") },
                { value: "expense", label: t("kind.expense") },
                { value: "income", label: t("kind.income") },
                { value: "transfer", label: t("kind.transfer") },
              ]}
            />
          </div>
          <div className={cn("grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap", showMore || advanced ? "grid" : "hidden")}>
            <Select
              aria-label={t("tx.account")}
              value={accountId}
              onValueChange={setAccountId}
              className="w-full sm:w-44"
              items={[
                { value: "", label: `${t("tx.account")}: ${t("common.all")}` },
                ...accounts.map((a) => ({
                  value: a.id,
                  label: displayName(a),
                  icon: <span className="block size-2.5 rounded-full" style={{ background: a.color ?? "var(--accent)" }} />,
                })),
              ]}
            />
            <CategoryFilter value={categoryIds} onChange={setCategoryIds} base={filter} kind={kind === "all" ? undefined : kind} className="sm:w-48" />
            <div className="col-span-2 flex items-center gap-1.5">
              <DateInput clearable
                aria-label={t("tx.filterFrom")}
                placeholder={t("tx.filterFrom")}
                value={activeFrom}
                onChange={(v) => pickDates({ from: v, to: activeTo })}
                className="min-w-0 flex-1 sm:w-40 sm:flex-none"
              />
              <span className="text-muted">–</span>
              <DateInput clearable
                aria-label={t("tx.filterTo")}
                placeholder={t("tx.filterTo")}
                value={activeTo}
                onChange={(v) => pickDates({ from: activeFrom, to: v })}
                className="min-w-0 flex-1 sm:w-40 sm:flex-none"
              />
            </div>
            {filtered && (
              <Button variant="ghost" size="sm" onClick={clear} className="col-span-2 justify-self-start">
                <X className="size-3.5" />
                {t("tx.resetFilters")}
              </Button>
            )}
          </div>
        </div>

        {searching && month && (
          <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-1.5">
            <span className="truncate text-[12px] text-muted">{t("tx.searchIn")}</span>
            <Segmented<SearchScope>
              aria-label={t("tx.searchIn")}
              value={everywhere ? "all" : "month"}
              onChange={(v) => {
                setDatesPicked(false);
                setPref("searchScope", v);
              }}
              options={[
                { value: "all", label: t("tx.allTime") },
                { value: "month", label: monthLabel(month) },
              ]}
            />
          </div>
        )}
        {!everywhere && (
          <PeriodBar
            from={from}
            to={to}
            onChange={(r) => {
              setFrom(r.from);
              setTo(r.to);
            }}
          />
        )}
        {totals && kind !== "transfer" && (totals.count > 0 || totals.currencies.some((c) => c.closingMinor !== null)) && (
          <TotalsBar totals={totals} to={activeTo} />
        )}

        {isLoading ? (
          <p className="p-6 text-center text-muted">{t("common.loading")}</p>
        ) : items.length === 0 ? (
          filtered ? (
            <EmptyState title={t("tx.noResults")} icon={<Search className="size-8" />} />
          ) : (
            <EmptyState
              title={t("tx.empty")}
              hint={
                <Trans
                  i18nKey="tx.emptyHint"
                  values={{ shortcut: `${modKey} K` }}
                  components={{ kbd: <Kbd>{null}</Kbd> }}
                />
              }
              icon={<Receipt className="size-8" />}
            />
          )
        ) : (
          <div className={cn(selected.size > 0 && "pb-36 sm:pb-24")}>
            <TransactionList items={items} days={totals?.days} selection={{ selected, onChange: setSelected }} />
          </div>
        )}
      </Card>
      <ImportDialog open={importOpen} onOpenChange={setImportOpen} />
      {selected.size > 0 && <BulkBar selected={selected} items={items} onChange={setSelected} />}
    </div>
  );
}

function fullMonth(from: string, to: string): Date | null {
  if (!from || !to) return null;
  const start = parseISO(from);
  return isoDate(startOfMonth(start)) === from && isoDate(endOfMonth(start)) === to ? start : null;
}

function PeriodBar({ from, to, onChange }: { from: string; to: string; onChange: (r: { from: string; to: string }) => void }) {
  const { t } = useTranslation();
  const month = fullMonth(from, to);
  if (from || to) {
    if (!month) return null;
    const label = monthLabel(month);
    return (
      <div className="flex items-center justify-between gap-2 border-b border-border px-2 py-1.5">
        <Button variant="ghost" size="icon" aria-label={t("tx.prevMonth")} onClick={() => onChange(monthRange(addMonths(month, -1)))}>
          <ChevronLeft className="size-4" />
        </Button>
        <span className="text-[13.5px] font-semibold">{label}</span>
        <Button variant="ghost" size="icon" aria-label={t("tx.nextMonth")} onClick={() => onChange(monthRange(addMonths(month, 1)))}>
          <ChevronRight className="size-4" />
        </Button>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-1.5 text-[12px] text-muted">
      <span>{t("tx.allTime")}</span>
      <Button variant="ghost" size="sm" onClick={() => onChange(monthRange())}>
        <CalendarRange className="size-3.5" />
        {t("tx.monthView")}
      </Button>
    </div>
  );
}

function TotalsBar({ totals, to }: { totals: TransactionTotals; to: string }) {
  const { t } = useTranslation();
  const several = totals.currencies.length > 1;
  const today = isoDate();
  const endLabel = !to || to === today ? t("tx.balanceToday") : t("tx.balanceOn", { date: formatDay(to) });
  return (
    <div className="flex flex-col divide-y divide-border border-b border-border bg-surface-2/40">
      {totals.currencies.map((c) => (
        <div key={c.currency} className="flex flex-col gap-2 px-3 py-2.5 sm:px-4">
          {c.count > 0 && (
            <dl className="grid grid-cols-3 gap-1.5 text-center sm:gap-2">
              {[
                { label: t("kind.incomes"), value: <Money minor={c.incomeMinor} currency={c.currency} className="text-income" /> },
                { label: t("kind.expenses"), value: <Money minor={c.expenseMinor} currency={c.currency} className="text-expense" /> },
                {
                  label: several ? `${t("dashboard.net")} · ${c.currency}` : t("dashboard.net"),
                  value: <Money minor={c.incomeMinor - c.expenseMinor} currency={c.currency} signed tone="auto" />,
                },
              ].map((x) => (
                <div key={x.label} className="flex min-w-0 flex-col gap-0.5">
                  <dt className="truncate text-[11px] font-medium text-muted">{x.label}</dt>
                  <dd className="truncate text-[13px] font-semibold sm:text-[15px]">{x.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {c.closingMinor !== null && (
            <p
              className={cn(
                "flex flex-col items-center justify-center gap-x-4 gap-y-0.5 text-[12px] text-muted sm:flex-row sm:flex-wrap",
                c.count > 0 && "border-t border-border/60 pt-2",
              )}
            >
              {c.openingMinor !== null && (
                <Tip label={t("tx.carriedOverHint")}>
                  <span tabIndex={0} className="cursor-help underline decoration-dotted underline-offset-2 focus-visible:outline-none">
                    {t("tx.carriedOver")}: <Money minor={c.openingMinor} currency={c.currency} tone="auto" className="font-medium" />
                  </span>
                </Tip>
              )}
              {c.correctedOn && (
                <Tip label={t("tx.correctedHint")}>
                  <span tabIndex={0} className="cursor-help underline decoration-dotted underline-offset-2 focus-visible:outline-none">
                    {t("tx.correctedOn", { date: formatDay(c.correctedOn) })}
                  </span>
                </Tip>
              )}
              <span>
                {endLabel}: <Money minor={c.closingMinor} currency={c.currency} tone="auto" className="font-medium text-fg" />
              </span>
            </p>
          )}
          {c.count === 0 && c.openingMinor !== null && c.openingMinor !== 0 && (
            <p className="text-center text-[11.5px] text-muted/80">{t("tx.carriedOverHint")}</p>
          )}
        </div>
      ))}
    </div>
  );
}
