"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { MonthFilterSelect } from "@/components/transactions/month-filter-select";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { secondaryButtonClassName } from "@/components/ui/form-styles";

const fieldClassName =
  "h-11 min-w-0 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30";

type Option = { id: string; name: string };

export function MobileTransactionFiltersDrawer({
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
  const [open, setOpen] = useState(false);
  const titleId = useId();
  const formId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-slate-700 shadow-sm transition hover:border-blue-400 hover:text-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:text-slate-200"
        aria-label="Filtrar movimentos"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M4 7h16M7 12h10M10 17h4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
        {filtersActive ? (
          <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full bg-blue-600 ring-2 ring-[var(--surface)]" />
        ) : null}
      </button>
      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        titleId={titleId}
        returnFocusRef={triggerRef}
        footer={
          <div className="flex items-center gap-3">
            <button
              type="submit"
              form={formId}
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Aplicar filtros
            </button>
            <Link
              href="/transacoes"
              className={`${secondaryButtonClassName} min-h-11 inline-flex flex-1 items-center justify-center`}
            >
              Limpar filtros
            </Link>
          </div>
        }
      >
        <div className="sticky top-0 z-10 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id={titleId} className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Filtros
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">Período, conta, categoria e tipo</p>
            </div>
            <button
              type="button"
              className={`${secondaryButtonClassName} min-h-11 shrink-0 px-3 py-2 text-sm`}
              onClick={() => setOpen(false)}
            >
              Fechar
            </button>
          </div>
        </div>
        <form id={formId} method="get" className="px-4 py-4">
          <div className="grid gap-3">
            <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
              Mês
              <MonthFilterSelect value={period} options={months} className={fieldClassName} />
            </label>
            <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
              Pesquisa
              <input name="q" defaultValue={q} className={fieldClassName} aria-label="Pesquisar movimentos" />
            </label>
            <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
              Conta
              <select name="accountId" defaultValue={accountId} className={fieldClassName} aria-label="Conta">
                <option value="">Todas as contas</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
              Categoria
              <select name="categoryId" defaultValue={categoryId} className={fieldClassName} aria-label="Categoria">
                <option value="">Todas as categorias</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
              Tipo
              <select name="type" defaultValue={type} className={fieldClassName} aria-label="Tipo de transação">
                <option value="">Todos os tipos</option>
                <option value="INCOME">Receita</option>
                <option value="EXPENSE">Despesa</option>
                <option value="TRANSFER">Transferência</option>
                <option value="ADJUSTMENT">Ajustamento</option>
              </select>
            </label>
            <div className="grid gap-2 sm:grid-cols-2">
              <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
                De
                <input name="from" type="date" defaultValue={from} className={fieldClassName} aria-label="Data inicial" />
              </label>
              <label className="grid gap-1 text-sm text-slate-600 dark:text-slate-300">
                Até
                <input name="to" type="date" defaultValue={to} className={fieldClassName} aria-label="Data final" />
              </label>
            </div>
          </div>
          {showReview ? <input type="hidden" name="review" value="1" /> : null}
        </form>
      </BottomSheet>
    </>
  );
}