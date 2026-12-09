import { addDays, addMonths, differenceInCalendarDays, differenceInCalendarMonths, endOfMonth, format, isValid, parseISO, startOfMonth } from "date-fns";

export interface DateRange {
  from: string;
  to: string;
}

const iso = (d: Date) => format(d, "yyyy-MM-dd");

export function orderedRange(from: string, to: string): DateRange {
  return from <= to ? { from, to } : { from: to, to: from };
}

export function wholeMonths({ from, to }: DateRange): number {
  const start = parseISO(from);
  const end = parseISO(to);
  if (!isValid(start) || !isValid(end) || from > to) return 0;
  if (iso(startOfMonth(start)) !== from || iso(endOfMonth(end)) !== to) return 0;
  return differenceInCalendarMonths(end, start) + 1;
}

export function rangeDays({ from, to }: DateRange): number {
  return differenceInCalendarDays(parseISO(to), parseISO(from)) + 1;
}

export function shiftRange(range: DateRange, dir: number): DateRange {
  const { from, to } = orderedRange(range.from, range.to);
  const months = wholeMonths({ from, to });
  if (months) {
    const start = addMonths(parseISO(from), dir * months);
    return { from: iso(start), to: iso(endOfMonth(addMonths(start, months - 1))) };
  }
  const days = rangeDays({ from, to });
  return { from: iso(addDays(parseISO(from), dir * days)), to: iso(addDays(parseISO(to), dir * days)) };
}
