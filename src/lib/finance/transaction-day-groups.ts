import {
  civilDateFromInstant,
  formatCivilDate,
  formatCivilDateIso,
  parseCivilDateIso,
  startOfCivilDay,
  type CivilDate,
} from "@/lib/datetime/civil-date";
import { decimal, formatEUR, roundMoney } from "@/lib/finance/money";

export type TransactionListRow = {
  id: string;
  occurredAt: string;
  description: string | null;
  type: "INCOME" | "EXPENSE" | "TRANSFER" | "ADJUSTMENT";
  amount: string;
  accountId: string;
  accountName: string;
  categoryName: string | null;
};

export type TransactionDayGroup = {
  civilDateIso: string;
  label: string;
  dailyResult: string;
  rows: TransactionListRow[];
};

export function previousCivilDate(date: CivilDate): CivilDate {
  const start = startOfCivilDay(date);
  return civilDateFromInstant(new Date(start.getTime() - 1));
}

export function civilDayLabel(date: CivilDate, reference: CivilDate): string {
  const iso = formatCivilDateIso(date);
  if (iso === formatCivilDateIso(reference)) return "Hoje";
  if (iso === formatCivilDateIso(previousCivilDate(reference))) return "Ontem";
  return formatCivilDate(date);
}

/** Resultado económico do dia: receitas − despesas (sem transferências nem ajustamentos). */
export function calculateDailyEconomicResult(rows: readonly TransactionListRow[]) {
  let income = decimal(0);
  let expense = decimal(0);
  for (const row of rows) {
    if (row.type === "INCOME") income = income.plus(row.amount);
    if (row.type === "EXPENSE") expense = expense.plus(decimal(row.amount).abs());
  }
  return income.minus(expense);
}

export function formatSignedEUR(value: Parameters<typeof formatEUR>[0]): string {
  const rounded = roundMoney(value);
  const formatted = formatEUR(rounded);
  if (rounded.gt(0)) return `+${formatted}`;
  if (rounded.lt(0)) return `−${formatted.replace(/^-/, "")}`;
  return formatted;
}

export function groupTransactionsByCivilDay(
  rows: readonly TransactionListRow[],
  referenceInstant: Date = new Date(),
): TransactionDayGroup[] {
  const reference = civilDateFromInstant(referenceInstant);
  const buckets = new Map<string, TransactionListRow[]>();

  for (const row of rows) {
    const key = formatCivilDateIso(civilDateFromInstant(new Date(row.occurredAt)));
    const list = buckets.get(key) ?? [];
    list.push(row);
    buckets.set(key, list);
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([civilDateIso, dayRows]) => {
      const civil = parseCivilDateIso(civilDateIso);
      return {
        civilDateIso,
        label: civilDayLabel(civil, reference),
        dailyResult: calculateDailyEconomicResult(dayRows).toFixed(2),
        rows: dayRows,
      };
    });
}

export function hasAdvancedTransactionFilters(input: {
  q: string;
  accountId: string;
  categoryId: string;
  type: string;
  period: string;
}): boolean {
  return Boolean(input.q.trim() || input.accountId || input.categoryId || input.type || !input.period);
}