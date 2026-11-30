"use client";

import { MobileTransactionFiltersDrawer } from "./mobile-transaction-filters-drawer";

const fieldClassName =
  "h-11 min-h-11 min-w-0 flex-1 rounded-full border border-[var(--border)] bg-[var(--surface)] py-2 pl-10 pr-3 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30";

type Option = { id: string; name: string };

export function MobileTransactionsToolbar({
  period,
  months,
  from,
  to,
  q,
  accountId,
  categoryId,
  type,
  accounts,
  categories,
  showReview,
  filtersActive,
}: {
  period: string;
  months: { value: string; label: string }[];
  from: string;
  to: string;
  q: string;
  accountId: string;
  categoryId: string;
  type: string;
  accounts: Option[];
  categories: Option[];
  showReview: boolean;
  filtersActive: boolean;
}) {
  return (
    <div className="mb-4 flex min-w-0 items-center gap-2">
      <form method="get" className="relative flex min-w-0 flex-1">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <input type="hidden" name="period" value={period} />
        {accountId ? <input type="hidden" name="accountId" value={accountId} /> : null}
        {categoryId ? <input type="hidden" name="categoryId" value={categoryId} /> : null}
        {type ? <input type="hidden" name="type" value={type} /> : null}
        {!period ? (
          <>
            <input type="hidden" name="from" value={from} />
            <input type="hidden" name="to" value={to} />
          </>
        ) : null}
        {showReview ? <input type="hidden" name="review" value="1" /> : null}
        <input
          name="q"
          defaultValue={q}
          placeholder="Pesquisar movimentos"
          aria-label="Pesquisar movimentos"
          className={fieldClassName}
        />
      </form>
      <MobileTransactionFiltersDrawer
        period={period}
        months={months}
        from={from}
        to={to}
        q={q}
        accountId={accountId}
        categoryId={categoryId}
        type={type}
        accounts={accounts}
        categories={categories}
        showReview={showReview}
        filtersActive={filtersActive}
      />
    </div>
  );
}