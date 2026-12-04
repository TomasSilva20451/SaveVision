"use client";

import Link from "next/link";
import { useMemo } from "react";
import { AccountMark, accountTypeLabel } from "@/components/accounts/account-mark";
import { AnalyticsSnapCarousel } from "@/components/insights/analytics-snap-carousel";
import { appConfig } from "@/lib/config";
import { formatEUR } from "@/lib/finance/money";
import "@/components/accounts/mobile-accounts-wallet.css";

export type MobileWalletAccount = {
  id: string;
  name: string;
  type: string;
  institution: string | null;
  currentBalance: string;
};

function walletToneClass(type: string) {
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

export function MobileAccountsWalletCarousel({
  accounts,
  totalBalance,
}: {
  accounts: MobileWalletAccount[];
  totalBalance: string;
}) {
  const slides = useMemo(
    () => [
      <div key="all" className="mobile-wallet-card mobile-wallet-card--all">
        <p className="mobile-wallet-card__eyebrow">Pessoal · Todas as contas</p>
        <p className="mobile-wallet-card__balance" data-testid="mobile-wallet-total">
          {formatEUR(totalBalance)}
        </p>
        <p className="mobile-wallet-card__meta">
          {accounts.length === 1 ? "1 conta ativa" : `${accounts.length} contas ativas`}
        </p>
        <div className="mobile-wallet-card__actions">
          <span className="mobile-wallet-card__chip">EUR · {appConfig.name}</span>
        </div>
      </div>,
      ...accounts.map((account) => (
        <div
          key={account.id}
          className={`mobile-wallet-card mobile-wallet-card--${walletToneClass(account.type)}`}
          data-testid="mobile-wallet-account"
        >
          <p className="mobile-wallet-card__eyebrow">
            {accountTypeLabel[account.type] ?? account.type} · EUR
          </p>
          <p className="mobile-wallet-card__balance" data-testid="account-balance">
            {formatEUR(account.currentBalance)}
          </p>
          <p className="mobile-wallet-card__name">{account.name}</p>
          <p className="mobile-wallet-card__meta">{account.institution?.trim() || "Sem instituição"}</p>
          <div className="mobile-wallet-card__actions">
            <span className="mobile-wallet-card__chip">
              <AccountMark type={account.type} bare />
              {account.name}
            </span>
            <Link href={`/contas/${account.id}`} className="mobile-wallet-card__link">
              Ver conta
            </Link>
          </div>
        </div>
      )),
    ],
    [accounts, totalBalance],
  );

  return (
    <AnalyticsSnapCarousel aria-label="Carteiras e contas" testId="mobile-accounts-wallet">
      {slides}
    </AnalyticsSnapCarousel>
  );
}