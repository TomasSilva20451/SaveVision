import Link from "next/link";
import { civilDateFromInstant, formatCivilDate, formatCivilTimeFromInstant } from "@/lib/datetime/civil-date";
import { formatEUR } from "@/lib/finance/money";
import type { TransactionListRow } from "@/lib/finance/transaction-day-groups";
import { transactionListTitle } from "@/lib/finance/transaction-display";
import {
  FinanceTable,
  FinanceTableBody,
  FinanceTableCell,
  FinanceTableHead,
  FinanceTableHeaderCell,
  FinanceTableRow,
} from "@/components/ui/finance-table";
import { StatusBadge } from "@/components/ui/status-badge";

function typeBadge(type: TransactionListRow["type"]) {
  if (type === "INCOME") return <StatusBadge variant="success">Receita</StatusBadge>;
  if (type === "EXPENSE") return <StatusBadge variant="danger">Despesa</StatusBadge>;
  if (type === "TRANSFER") return <StatusBadge variant="info">Transferência</StatusBadge>;
  return <StatusBadge variant="muted">Ajustamento</StatusBadge>;
}

export function AccountStatementDesktop({
  accountId,
  rows,
}: {
  accountId: string;
  rows: TransactionListRow[];
}) {
  return (
    <div className="mt-6 hidden min-w-0 md:block">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">Movimentos recentes</h2>
        <Link
          href={`/transacoes?accountId=${accountId}`}
          className="text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          Abrir em transações
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">Ainda não há movimentos nesta conta.</p>
      ) : (
        <FinanceTable caption="Extrato da conta" className="rounded-2xl border border-[var(--border)] shadow-[var(--shadow-card)]">
          <FinanceTableHead>
            <FinanceTableRow>
              <FinanceTableHeaderCell>Data</FinanceTableHeaderCell>
              <FinanceTableHeaderCell>Tipo</FinanceTableHeaderCell>
              <FinanceTableHeaderCell>Descrição</FinanceTableHeaderCell>
              <FinanceTableHeaderCell>Categoria</FinanceTableHeaderCell>
              <FinanceTableHeaderCell align="right">Montante</FinanceTableHeaderCell>
            </FinanceTableRow>
          </FinanceTableHead>
          <FinanceTableBody>
            {rows.map((row) => {
              const title = transactionListTitle(row);
              return (
                <FinanceTableRow key={row.id}>
                  <FinanceTableCell>
                    <span className="block text-sm">
                      {formatCivilDate(civilDateFromInstant(new Date(row.occurredAt)))}
                    </span>
                    <span className="text-xs text-slate-500">
                      {formatCivilTimeFromInstant(new Date(row.occurredAt))}
                    </span>
                  </FinanceTableCell>
                  <FinanceTableCell>{typeBadge(row.type)}</FinanceTableCell>
                  <FinanceTableCell className="max-w-xs">
                    <span className="font-medium text-slate-900 dark:text-slate-50">{title}</span>
                    {row.description && row.description !== title ? (
                      <span className="mt-0.5 block truncate text-xs text-slate-500">{row.description}</span>
                    ) : null}
                  </FinanceTableCell>
                  <FinanceTableCell>{row.categoryName ?? "—"}</FinanceTableCell>
                  <FinanceTableCell align="right" className="font-semibold tabular-nums">
                    {formatEUR(row.amount)}
                  </FinanceTableCell>
                </FinanceTableRow>
              );
            })}
          </FinanceTableBody>
        </FinanceTable>
      )}
    </div>
  );
}