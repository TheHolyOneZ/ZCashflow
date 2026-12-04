import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/misc";
import { Dialog } from "@/components/ui/dialog";
import { DateInput } from "@/components/ui/date-input";
import { Field } from "@/components/ui/field";
import { Badge, FormFooter, Money, MoneyInput } from "@/components/ui/extra";
import { RowMenu, type MenuEntry } from "@/components/ui/context-menu";
import { CategoryIcon } from "@/components/category-icon";
import { RecurringDialog } from "@/features/recurring/RecurringDialog";
import { bookedOnDefault, openPlans } from "@/features/recurring/rule-input";
import { planning, type RecurringRule } from "@/lib/api";
import { formatDay, isoDate } from "@/lib/dates";
import { daysFromToday, relativeDays } from "@/lib/format";
import { activeLocale, displayName } from "@/lib/i18n";
import { minorToInput, parseMoney } from "@/lib/money";
import { useAccounts, useAppMutation, useCategories, useRecurring } from "@/lib/queries";

export function PlannedCard() {
  const { t } = useTranslation();
  const plans = openPlans(useRecurring().data ?? []);
  const [edit, setEdit] = useState<{ rule?: RecurringRule } | null>(null);
  const [done, setDone] = useState<RecurringRule | null>(null);

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={t("planned.title")}
        action={
          <Button size="sm" variant="ghost" onClick={() => setEdit({})}>
            <Plus className="size-3.5" />
            {t("planned.new")}
          </Button>
        }
      />
      {plans.length === 0 ? (
        <p className="px-4 pb-4 text-[12.5px] text-muted">{t("planned.emptyHint")}</p>
      ) : (
        <ul className="divide-y divide-border border-t border-border">
          {plans.map((r) => (
            <PlannedRow key={r.id} rule={r} onEdit={() => setEdit({ rule: r })} onDone={() => setDone(r)} />
          ))}
        </ul>
      )}
      <RecurringDialog open={!!edit} rule={edit?.rule} once onClose={() => setEdit(null)} />
      <Dialog open={!!done} onOpenChange={(o) => !o && setDone(null)} title={t("planned.done")} description={t("planned.doneHint")}>
        {done && <DoneForm key={done.id} rule={done} onClose={() => setDone(null)} />}
      </Dialog>
    </Card>
  );
}

function PlannedRow({ rule: r, onEdit, onDone }: { rule: RecurringRule; onEdit: () => void; onDone: () => void }) {
  const { t } = useTranslation();
  const category = (useCategories().data ?? []).find((c) => c.id === r.categoryId);
  const account = (useAccounts().data ?? []).find((a) => a.id === r.accountId);
  const del = useAppMutation(planning.deleteRecurring, { success: t("common.deleted") });
  const days = daysFromToday(r.startOn);
  const menu: MenuEntry[] = [
    { label: t("planned.done"), icon: Check, onSelect: onDone },
    { label: t("common.edit"), icon: Pencil, onSelect: onEdit },
    "separator",
    { label: t("common.delete"), icon: Trash2, danger: true, confirm: true, onSelect: () => del.mutate(r.id) },
  ];
  return (
    <RowMenu items={menu}>
      <li className="flex items-center gap-2 pr-2 hover:bg-surface-2">
        <button type="button" onClick={onEdit} className="flex min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left active:scale-100">
          <CategoryIcon category={category} kind={r.kind} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate font-medium">{r.title}</span>
              {days < 0 && <Badge tone="warn">{t("planned.overdue")}</Badge>}
            </div>
            <div className="truncate text-[12px] text-muted">
              {days <= 7 && days >= -1 ? relativeDays(days) : formatDay(r.startOn)}
              {account && ` · ${displayName(account)}`}
            </div>
          </div>
          <Money
            flow
            minor={r.kind === "expense" ? -r.amountMinor : r.amountMinor}
            currency={r.currency}
            signed={r.kind === "income"}
            className={r.kind === "income" ? "font-semibold text-income" : r.kind === "transfer" ? "font-semibold text-transfer" : "font-semibold"}
          />
        </button>
        <Button size="sm" variant="ghost" onClick={onDone} aria-label={t("planned.done")} title={t("planned.done")}>
          <Check className="size-4" />
          <span className="hidden sm:inline">{t("planned.doneShort")}</span>
        </Button>
      </li>
    </RowMenu>
  );
}

function DoneForm({ rule: r, onClose }: { rule: RecurringRule; onClose: () => void }) {
  const { t } = useTranslation();
  const [on, setOn] = useState(bookedOnDefault(r.startOn, isoDate()));
  const [amount, setAmount] = useState(minorToInput(r.amountMinor, r.currency, activeLocale()));
  const [invalid, setInvalid] = useState(false);
  const book = useAppMutation(
    (v: { amountMinor: number; on: string }) => planning.confirmOccurrence(r.id, r.startOn, v.amountMinor, v.on),
    { success: t("planned.booked") },
  );

  async function submit(e: FormEvent) {
    e.preventDefault();
    const amountMinor = parseMoney(amount, r.currency);
    if (amountMinor === null) {
      setInvalid(true);
      return;
    }
    try {
      await book.mutateAsync({ amountMinor, on });
      onClose();
    } catch {
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label={t("planned.bookedOn")} htmlFor="pl-on">
          <DateInput id="pl-on" required value={on} onChange={setOn} />
        </Field>
        <Field label={t("tx.amount")} htmlFor="pl-amount">
          <MoneyInput
            id="pl-amount"
            value={amount}
            currency={r.currency}
            invalid={invalid}
            onChange={(v) => {
              setAmount(v);
              setInvalid(false);
            }}
          />
        </Field>
      </div>
      <FormFooter onCancel={onClose} saving={book.isPending} />
    </form>
  );
}
