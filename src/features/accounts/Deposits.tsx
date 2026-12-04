import { CalendarPlus, ChevronRight, Lock, Pencil, Plus, Trash2, Undo2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { RowMenu, type MenuEntry } from "@/components/ui/context-menu";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DateInput } from "@/components/ui/date-input";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { Card, CardHeader } from "@/components/ui/misc";
import { Badge, ConfirmDeleteButton, FormFooter, Money, SwitchRow } from "@/components/ui/extra";
import { AccountSelect, CategorySelect } from "@/components/selects";
import { planning, type Deposit, type DepositEvery } from "@/lib/api";
import { cn } from "@/lib/cn";
import { formatDay, isoDate } from "@/lib/dates";
import { activeLocale, displayName } from "@/lib/i18n";
import { formatRate, parseRate, rateInput } from "@/lib/rate";
import { selectOnFocus } from "@/lib/select-on-focus";
import { useAccounts, useAppMutation, useDepositClosePreview, useDeposits } from "@/lib/queries";

const EVERY: DepositEvery[] = ["month", "quarter", "year", "end"];

const running = (d: Deposit) => d.status === "active" || d.status === "upcoming";

export function Deposits() {
  const { t } = useTranslation();
  const deposits = useDeposits().data ?? [];
  const [edit, setEdit] = useState<{ deposit?: Deposit } | null>(null);
  const [extend, setExtend] = useState<Deposit | null>(null);
  const [closing, setClosing] = useState<Deposit | null>(null);
  const [showEnded, setShowEnded] = useState(false);
  const current = deposits.filter(running);
  const ended = deposits.filter((d) => !running(d)).reverse();
  const row = (d: Deposit) => (
    <DepositRow key={d.id} deposit={d} onEdit={() => setEdit({ deposit: d })} onExtend={() => setExtend(d)} onClose={() => setClosing(d)} />
  );

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={t("deposits.title")}
        action={
          <Button size="sm" variant="ghost" onClick={() => setEdit({})}>
            <Plus className="size-3.5" />
            {t("deposits.new")}
          </Button>
        }
      />
      {deposits.length === 0 && <p className="px-4 pb-4 text-[12.5px] text-muted">{t("deposits.emptyHint")}</p>}
      {current.length > 0 && <ul className="divide-y divide-border border-t border-border">{current.map(row)}</ul>}
      {ended.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={showEnded}
            onClick={() => setShowEnded((v) => !v)}
            className="flex w-full items-center gap-1.5 border-t border-border px-4 py-2.5 text-left text-[12px] font-medium text-muted hover:bg-surface-2 active:scale-100"
          >
            <ChevronRight className={cn("size-3.5 transition-transform", showEnded && "rotate-90")} />
            {t("deposits.ended", { count: ended.length })}
          </button>
          {showEnded && <ul className="divide-y divide-border border-t border-border opacity-75">{ended.map(row)}</ul>}
        </>
      )}

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)} title={edit?.deposit ? t("deposits.edit") : t("deposits.new")}>
        {edit && <DepositForm key={edit.deposit?.id ?? "new"} deposit={edit.deposit} onDone={() => setEdit(null)} />}
      </Dialog>
      <Dialog open={!!extend} onOpenChange={(o) => !o && setExtend(null)} title={t("deposits.extend")} description={extend?.name}>
        {extend && <ExtendForm key={extend.id} deposit={extend} onDone={() => setExtend(null)} />}
      </Dialog>
      <Dialog open={!!closing} onOpenChange={(o) => !o && setClosing(null)} title={t("deposits.closeEarly")} description={closing?.name}>
        {closing && <CloseForm key={closing.id} deposit={closing} onDone={() => setClosing(null)} />}
      </Dialog>
    </Card>
  );
}

function DepositRow({
  deposit: d,
  onEdit,
  onExtend,
  onClose,
}: {
  deposit: Deposit;
  onEdit: () => void;
  onExtend: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const loc = activeLocale();
  const accounts = useAccounts().data ?? [];
  const account = accounts.find((a) => a.id === d.accountId);
  const del = useAppMutation(planning.deleteDeposit, { success: t("common.deleted") });
  const reopen = useAppMutation(planning.reopenDeposit, { success: t("common.saved") });
  const today = isoDate();
  const canExtend = !!d.endOn && !d.closedOn && !d.renewedBy;
  const canClose = !d.closedOn && d.startOn <= today && (!d.endOn || d.endOn > today);
  const items: MenuEntry[] = [
    { label: t("common.edit"), icon: Pencil, onSelect: onEdit },
    ...(canExtend ? [{ label: t("deposits.extend"), icon: CalendarPlus, onSelect: onExtend }] : []),
    ...(canClose ? [{ label: t("deposits.closeEarly"), icon: Lock, onSelect: onClose }] : []),
    ...(d.closedOn ? [{ label: t("deposits.reopen"), icon: Undo2, onSelect: () => reopen.mutate(d.id) }] : []),
    "separator",
    { label: t("common.delete"), icon: Trash2, danger: true, confirm: true, onSelect: () => del.mutate(d.id) },
  ];
  const badge =
    d.status === "upcoming"
      ? { tone: "accent" as const, text: t("deposits.status.upcoming", { date: formatDay(d.startOn) }) }
      : d.status === "matured"
        ? { tone: "neutral" as const, text: t("deposits.status.matured") }
        : d.status === "renewed"
          ? { tone: "neutral" as const, text: t("deposits.status.renewed") }
          : d.status === "closed"
            ? { tone: "warn" as const, text: t("deposits.status.closed") }
            : null;

  return (
    <RowMenu items={items}>
      <li>
        <button type="button" onClick={onEdit} className="flex w-full flex-col gap-1.5 px-4 py-3 text-left hover:bg-surface-2 active:scale-100 sm:flex-row sm:items-start sm:gap-3">
          <div className="min-w-0 sm:flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium">{d.name}</span>
              {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
            </div>
            <div className="text-[12px] text-muted">
              {t("deposits.perYear", { rate: formatRate(d.ratePpm, loc) })} · {t(`deposits.everyOptions.${d.every}`)}
              {account && <> · {displayName(account)}</>}
              {d.endOn && <> · {t("deposits.until", { date: formatDay(d.endOn) })}</>}
            </div>
            {d.closedOn && (
              <div className="text-[12px] text-muted">
                {t("deposits.closedOn", { date: formatDay(d.closedOn), rate: formatRate(d.closeRatePpm ?? 0, loc) })}
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 sm:block sm:shrink-0 sm:text-right">
            <div className="flex items-baseline gap-1.5 sm:block">
              <div className="text-[11px] text-muted">{t("deposits.interestSoFar")}</div>
              <Money minor={d.interestMinor} currency={d.currency} tone="auto" className="font-semibold" />
            </div>
            {d.nextPaymentOn && d.nextPaymentMinor !== null && (
              <div className="text-[11.5px] text-muted">
                {t("deposits.next", { date: formatDay(d.nextPaymentOn) })} ≈{" "}
                <Money minor={d.nextPaymentMinor} currency={d.currency} className="whitespace-nowrap" />
              </div>
            )}
          </div>
        </button>
      </li>
    </RowMenu>
  );
}

function RateInput({ id, value, onChange, invalid }: { id: string; value: string; onChange: (v: string) => void; invalid?: boolean }) {
  return (
    <div className="relative">
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className={cn("pr-8 tabular-nums", invalid && "border-expense focus:border-expense")}
        {...selectOnFocus}
      />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-[13px] text-muted">%</span>
    </div>
  );
}

function DepositForm({ deposit, onDone }: { deposit?: Deposit; onDone: () => void }) {
  const { t } = useTranslation();
  const loc = activeLocale();
  const accounts = (useAccounts().data ?? []).filter((a) => !a.archived);
  const fallback = accounts.find((a) => a.kind === "savings") ?? accounts[0];
  const [name, setName] = useState(deposit?.name ?? "");
  const [accountId, setAccountId] = useState(deposit?.accountId ?? fallback?.id ?? "");
  const [rate, setRate] = useState(deposit ? rateInput(deposit.ratePpm, loc) : "");
  const [every, setEvery] = useState<DepositEvery>(deposit?.every ?? "month");
  const [startOn, setStartOn] = useState(deposit?.startOn ?? isoDate());
  const [endOn, setEndOn] = useState(deposit?.endOn ?? "");
  const [firstOn, setFirstOn] = useState(deposit?.firstPaymentOn ?? "");
  const [capitalize, setCapitalize] = useState(!deposit?.payoutAccountId);
  const [payoutId, setPayoutId] = useState(deposit?.payoutAccountId ?? "");
  const [categoryId, setCategoryId] = useState(deposit?.categoryId ?? "");
  const [note, setNote] = useState(deposit?.note ?? "");
  const [backfill, setBackfill] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const save = useAppMutation(planning.upsertDeposit, { success: t("common.saved") });
  const del = useAppMutation(planning.deleteDeposit, { success: t("common.deleted") });
  const currency = accounts.find((a) => a.id === accountId)?.currency;
  const pastStart = startOn < isoDate() && (!deposit || startOn < deposit.postFrom);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ratePpm = parseRate(rate);
    setInvalid(ratePpm === null);
    if (ratePpm === null) return;
    try {
      await save.mutateAsync({
        id: deposit?.id,
        name,
        accountId,
        payoutAccountId: capitalize ? null : payoutId || null,
        categoryId: categoryId || null,
        ratePpm,
        every,
        startOn,
        endOn: endOn || null,
        firstPaymentOn: every === "end" ? null : firstOn || null,
        note: note.trim() || null,
        backfill: pastStart && backfill,
      });
      onDone();
    } catch {
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label={t("deposits.name")} htmlFor="dep-name">
        <Input id="dep-name" required autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder={t("deposits.namePlaceholder")} />
      </Field>
      <Field label={t("deposits.account")} htmlFor="dep-account">
        <AccountSelect id="dep-account" value={accountId} onChange={setAccountId} includeId={deposit?.accountId} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("deposits.rate")} htmlFor="dep-rate">
          <RateInput id="dep-rate" value={rate} onChange={setRate} invalid={invalid} />
        </Field>
        <Field label={t("deposits.every")} htmlFor="dep-every">
          <Select id="dep-every" value={every} onChange={(e) => setEvery(e.target.value as DepositEvery)}>
            {EVERY.map((k) => (
              <option key={k} value={k}>
                {t(`deposits.everyOptions.${k}`)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("deposits.start")} htmlFor="dep-start">
          <DateInput id="dep-start" required value={startOn} onChange={setStartOn} />
        </Field>
        <Field label={t("deposits.end")} htmlFor="dep-end" hint={every === "end" ? undefined : t("common.optional")}>
          <DateInput clearable id="dep-end" value={endOn} onChange={setEndOn} min={startOn} />
        </Field>
      </div>
      {every !== "end" && (
        <Field label={t("deposits.firstPayment")} htmlFor="dep-first" hint={t("deposits.firstPaymentHint")}>
          <DateInput clearable id="dep-first" value={firstOn} onChange={setFirstOn} min={startOn} max={endOn || undefined} />
        </Field>
      )}

      <div className="flex flex-col gap-3 rounded-xl bg-surface-2/60 p-3">
        <SwitchRow label={t("deposits.capitalize")} hint={t("deposits.capitalizeHint")} checked={capitalize} onCheckedChange={setCapitalize} />
        {!capitalize && (
          <Field label={t("deposits.payoutAccount")} htmlFor="dep-payout">
            <AccountSelect
              id="dep-payout"
              value={payoutId}
              onChange={setPayoutId}
              exclude={accountId}
              includeId={deposit?.payoutAccountId ?? undefined}
            />
          </Field>
        )}
        <Field label={t("deposits.category")} htmlFor="dep-category">
          <CategorySelect id="dep-category" value={categoryId} onChange={setCategoryId} kind="income" />
        </Field>
        {pastStart && <SwitchRow label={t("deposits.backfill")} hint={t("deposits.backfillHint")} checked={backfill} onCheckedChange={setBackfill} />}
      </div>

      <Field label={t("tx.note")} htmlFor="dep-note" hint={t("common.optional")}>
        <Textarea id="dep-note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-14" />
      </Field>
      {!capitalize && currency && payoutId && accounts.find((a) => a.id === payoutId)?.currency !== currency && (
        <p className="text-[12px] text-expense">{t("deposits.currencyMismatch")}</p>
      )}

      <FormFooter
        onCancel={onDone}
        saving={save.isPending}
        saveDisabled={!accountId || (!capitalize && !payoutId) || (every === "end" && !endOn)}
        left={
          deposit && (
            <ConfirmDeleteButton
              onConfirm={async () => {
                try {
                  await del.mutateAsync(deposit.id);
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

function ExtendForm({ deposit, onDone }: { deposit: Deposit; onDone: () => void }) {
  const { t } = useTranslation();
  const loc = activeLocale();
  const end = deposit.endOn ?? isoDate();
  const term = Math.max(1, differenceInCalendarDays(parseISO(end), parseISO(deposit.startOn)));
  const [endOn, setEndOn] = useState(isoDate(addDays(parseISO(end), term)));
  const [rate, setRate] = useState(rateInput(deposit.ratePpm, loc));
  const [invalid, setInvalid] = useState(false);
  const renew = useAppMutation((v: { ratePpm: number }) => planning.renewDeposit(deposit.id, endOn, v.ratePpm), {
    success: t("common.saved"),
  });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const ratePpm = parseRate(rate);
    setInvalid(ratePpm === null);
    if (ratePpm === null) return;
    try {
      await renew.mutateAsync({ ratePpm });
      onDone();
    } catch {
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-[13px] text-muted">{t("deposits.extendHint", { date: formatDay(end) })}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("deposits.newEnd")} htmlFor="ext-end">
          <DateInput id="ext-end" required value={endOn} onChange={setEndOn} min={end} />
        </Field>
        <Field label={t("deposits.newRate")} htmlFor="ext-rate">
          <RateInput id="ext-rate" value={rate} onChange={setRate} invalid={invalid} />
        </Field>
      </div>
      <FormFooter onCancel={onDone} saving={renew.isPending} saveDisabled={!endOn || endOn <= end} />
    </form>
  );
}

function CloseForm({ deposit, onDone }: { deposit: Deposit; onDone: () => void }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(isoDate());
  const [rate, setRate] = useState("0");
  const ratePpm = parseRate(rate);
  const preview = useDepositClosePreview(deposit.id, on, ratePpm);
  const close = useAppMutation(() => planning.closeDeposit(deposit.id, on, ratePpm ?? 0), { success: t("common.saved") });
  const p = preview.data;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (ratePpm === null) return;
    try {
      await close.mutateAsync(undefined);
      onDone();
    } catch {
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <p className="text-[13px] text-muted">{t("deposits.closeHint")}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("deposits.closeDate")} htmlFor="close-on">
          <DateInput id="close-on" required value={on} onChange={setOn} min={deposit.startOn} max={isoDate()} />
        </Field>
        <Field label={t("deposits.closeRate")} htmlFor="close-rate">
          <RateInput id="close-rate" value={rate} onChange={setRate} invalid={ratePpm === null} />
        </Field>
      </div>
      {p && (
        <dl className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1.5 rounded-xl bg-surface-2/60 p-3 text-[13px]">
          <dt className="text-muted">{t("deposits.booked")}</dt>
          <dd className="text-right">
            <Money minor={p.bookedMinor} currency={deposit.currency} />
          </dd>
          <dt className="text-muted">{t("deposits.recalculated")}</dt>
          <dd className="text-right">
            <Money minor={p.recalculatedMinor} currency={deposit.currency} />
          </dd>
          <dt className="font-medium">{t("deposits.difference", { date: formatDay(on) })}</dt>
          <dd className="text-right font-semibold">
            <Money minor={p.differenceMinor} currency={deposit.currency} signed tone="auto" />
          </dd>
        </dl>
      )}
      {preview.isError && <p className="text-[12px] text-expense">{t("deposits.closeInvalid")}</p>}
      <div className="flex items-center justify-end gap-2 pt-2">
        <Button onClick={onDone}>{t("common.cancel")}</Button>
        <Button type="submit" variant="primary" disabled={close.isPending || ratePpm === null || !p}>
          <Lock className="size-4" />
          {t("deposits.closeConfirm")}
        </Button>
      </div>
    </form>
  );
}
