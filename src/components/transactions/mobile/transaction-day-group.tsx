import { decimal } from "@/lib/finance/money";
import { formatSignedEUR, type TransactionDayGroup } from "@/lib/finance/transaction-day-groups";
import { MobileTransactionRow } from "./mobile-transaction-row";

function dailyTone(result: string) {
  const value = decimal(result);
  if (value.gt(0)) return "text-emerald-700 dark:text-emerald-400";
  if (value.lt(0)) return "text-rose-700 dark:text-rose-400";
  return "text-slate-600 dark:text-slate-300";
}

export function TransactionDayGroupSection({ group }: { group: TransactionDayGroup }) {
  const tone = dailyTone(group.dailyResult);
  const signed = formatSignedEUR(group.dailyResult);

  return (
    <section className="min-w-0" aria-labelledby={`day-${group.civilDateIso}`}>
      <div className="mb-2 flex items-baseline justify-between gap-3 px-0.5">
        <h2 id={`day-${group.civilDateIso}`} className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          {group.label}
        </h2>
        <p className={`text-sm font-medium tabular-nums ${tone}`}>
          <span aria-hidden="true">{signed}</span>
          <span className="sr-only">Resultado do dia: {signed}</span>
        </p>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
        <ul className="list-none px-3 py-0">
          {group.rows.map((row) => (
            <MobileTransactionRow key={row.id} row={row} />
          ))}
        </ul>
      </div>
    </section>
  );
}