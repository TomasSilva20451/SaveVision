"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { accountTypeLabel } from "@/components/accounts/account-mark";
import { groupTransactionsByCivilDay, type TransactionListRow } from "@/lib/finance/transaction-day-groups";
import { formatEUR } from "@/lib/finance/money";
import { transactionMatchesSearch } from "@/lib/finance/transaction-display";
import { AccountStatementDayGroup } from "./account-statement-day-group";
import "@/components/accounts/mobile-accounts-wallet.css";
import "@/components/accounts/mobile-account-statement.css";

export function MobileAccountStatement({
  accountId,
  accountName,
  accountType,
  institution,
  balance,
  rows,
}: {
  accountId: string;
  accountName: string;
  accountType: string;
  institution: string | null;
  balance: string;
  rows: TransactionListRow[];
}) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => rows.filter((row) => transactionMatchesSearch(row, query)),
    [rows, query],
  );
  const groups = useMemo(() => groupTransactionsByCivilDay(filtered), [filtered]);
  const typeLabel = accountTypeLabel[accountType] ?? accountType;

  return (
    <div className="mobile-account-statement md:hidden" data-testid="mobile-account-statement">
      <div className="mobile-account-statement__nav">
        <Link href="/contas" className="mobile-account-statement__back" aria-label="Voltar às contas">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M14.5 5 8 11.5 14.5 18"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>

      <h1 className="mobile-account-statement__title">Operações</h1>
      <p className="sr-only">{accountName}</p>
      <p className="sr-only" data-testid="account-statement-balance">
        {formatEUR(balance)}
      </p>

      <div className="mobile-account-statement__search-wrap">
        <span className="mobile-account-statement__search-icon" aria-hidden>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15Z"
              stroke="currentColor"
              strokeWidth="2"
            />
            <path d="M16.5 16.5 21 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Pesquisar"
          aria-label="Pesquisar operações"
          className="mobile-account-statement__search"
        />
      </div>

      <div className="mobile-account-statement__hero">
        <div className={`mobile-wallet-card mobile-wallet-card--${walletTone(accountType)}`}>
          <p className="mobile-wallet-card__eyebrow">
            {typeLabel}
            {institution ? ` · ${institution}` : ""}
          </p>
          <p className="mobile-wallet-card__name">{accountName}</p>
          <p className="mobile-wallet-card__balance" data-testid="mobile-account-statement-balance">
            {formatEUR(balance)}
          </p>
        </div>
      </div>

      <div className="mobile-account-statement__groups">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {query.trim() ? "Nenhuma operação corresponde à pesquisa." : "Ainda não há movimentos nesta conta."}
          </p>
        ) : (
          groups.map((group) => <AccountStatementDayGroup key={group.civilDateIso} group={group} />)
        )}
      </div>

      <Link href={`/transacoes?accountId=${accountId}`} className="mobile-account-statement__footer-link">
        Ver todos os movimentos com filtros
      </Link>
    </div>
  );
}

function walletTone(type: string) {
  const key = type.toLowerCase();
  const allowed = new Set([
    "current",
    "savings",
    "cash",
    "investment",
    "brokerage",
    "crypto",
    "liability",
    "other",
  ]);
  return allowed.has(key) ? key : "other";
}