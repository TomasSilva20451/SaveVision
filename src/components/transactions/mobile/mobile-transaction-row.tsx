import Link from "next/link";
import { formatCivilTimeFromInstant } from "@/lib/datetime/civil-date";
import { decimal, formatEUR } from "@/lib/finance/money";
import type { TransactionListRow } from "@/lib/finance/transaction-day-groups";
import { TransactionTypeMark } from "./transaction-type-mark";

function amountTone(type: TransactionListRow["type"], amount: string) {
  if (type === "TRANSFER") return "text-sky-700 dark:text-sky-300";
  if (type === "ADJUSTMENT") return "text-slate-600 dark:text-slate-300";
  if (type === "INCOME" || decimal(amount).gte(0)) return "text-emerald-700 dark:text-emerald-400";
  return "text-rose-700 dark:text-rose-400";
}

function typeAriaLabel(type: TransactionListRow["type"]): string {
  if (type === "INCOME") return "Receita";
  if (type === "EXPENSE") return "Despesa";
  if (type === "TRANSFER") return "Transferência";
  return "Ajustamento";
}

export function MobileTransactionRow({ row }: { row: TransactionListRow }) {
  const time = formatCivilTimeFromInstant(new Date(row.occurredAt));
  const description = row.description?.trim() || "Movimento sem descrição";
  const category = row.categoryName?.trim() || "Sem categoria";
  const tone = amountTone(row.type, row.amount);
  const signedPrefix =
    row.type === "INCOME" && decimal(row.amount).gt(0)
      ? "+"
      : row.type === "EXPENSE" && decimal(row.amount).lt(0)
        ? ""
        : "";

  return (
    <li className="border-b border-[var(--border)] last:border-b-0">
      <Link
        href={`/contas/${row.accountId}`}
        className="flex min-h-11 min-w-0 items-center gap-3 py-3 pr-1 transition hover:bg-slate-50/80 active:bg-slate-100/80 dark:hover:bg-slate-900/40 dark:active:bg-slate-900/60"
      >
        <TransactionTypeMark row={row} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium text-slate-900 dark:text-slate-50">{description}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">
            {time} · {category} · {row.accountName}
          </p>
          <span className="sr-only">
            {typeAriaLabel(row.type)}, {description}, {time}, {category}, {row.accountName},{" "}
            {formatEUR(row.amount)}
          </span>
        </div>
        <p className={`shrink-0 text-right text-sm font-semibold tabular-nums ${tone}`}>
          <span aria-hidden="true">
            {signedPrefix}
            {formatEUR(row.amount)}
          </span>
        </p>
      </Link>
    </li>
  );
}