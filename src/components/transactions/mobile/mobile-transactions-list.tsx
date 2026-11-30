import { groupTransactionsByCivilDay, type TransactionListRow } from "@/lib/finance/transaction-day-groups";
import { ScrollToTransactionsTop } from "./scroll-to-transactions-top";
import { TransactionDayGroupSection } from "./transaction-day-group";
import { TransactionsPagination } from "./transactions-pagination";

export function MobileTransactionsList({
  rows,
  page,
  pageCount,
  paginationHref,
}: {
  rows: TransactionListRow[];
  page: number;
  pageCount: number;
  paginationHref: (page: number) => string;
}) {
  const groups = groupTransactionsByCivilDay(rows);

  return (
    <div
      id="transactions-list-top"
      data-testid="mobile-transactions-list"
      className="mt-5 min-w-0 space-y-5 pb-[calc(13rem+env(safe-area-inset-bottom))]"
    >
      <ScrollToTransactionsTop page={page} />
      {rows.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">Nenhum movimento corresponde a estes filtros.</p>
      ) : (
        <ol className="flex min-w-0 list-none flex-col gap-5 p-0">
          {groups.map((group) => (
            <li key={group.civilDateIso}>
              <TransactionDayGroupSection group={group} />
            </li>
          ))}
        </ol>
      )}
      <TransactionsPagination page={page} pageCount={pageCount} hrefForPage={paginationHref} layout="mobile" />
    </div>
  );
}