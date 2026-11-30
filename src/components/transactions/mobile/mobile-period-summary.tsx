import { decimal, formatEUR } from "@/lib/finance/money";
import { AnimatedValue } from "@/components/ui/animated-value";

function resultTone(result: string) {
  const value = decimal(result);
  if (value.gt(0)) return "text-emerald-700 dark:text-emerald-400";
  if (value.lt(0)) return "text-rose-700 dark:text-rose-400";
  return "text-blue-700 dark:text-sky-300";
}

export function MobilePeriodSummary({
  result,
  income,
  expense,
  count,
}: {
  result: string;
  income: string;
  expense: string;
  count: number;
}) {
  const tone = resultTone(result);

  return (
    <article
      data-tone="accent"
      className="finance-metric-card overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-sm font-medium text-slate-500">Resultado do período</h2>
      <p className={`mt-1 text-3xl font-semibold tabular-nums tracking-tight ${tone}`}>
        <AnimatedValue animationKey="mobile-tx-result">{formatEUR(result)}</AnimatedValue>
      </p>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-slate-500">Entradas</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-emerald-700 dark:text-emerald-400">
            <AnimatedValue animationKey="mobile-tx-income">{formatEUR(income)}</AnimatedValue>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Saídas</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-rose-700 dark:text-rose-400">
            <AnimatedValue animationKey="mobile-tx-expense">{formatEUR(expense)}</AnimatedValue>
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Movimentos</dt>
          <dd className="mt-0.5 font-medium tabular-nums text-slate-800 dark:text-slate-100">{count}</dd>
        </div>
      </dl>
    </article>
  );
}