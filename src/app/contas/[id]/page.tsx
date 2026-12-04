import { notFound, redirect } from "next/navigation";
import { PageSuspenseFallback } from "@/components/ui/loading";
import { Suspense } from "react";
import { AppShell } from "@/components/shell/app-shell";
import { AccountStatementDesktop } from "@/components/accounts/account-statement-desktop";
import { MobileAccountStatement } from "@/components/accounts/mobile-account-statement";
import { requireAuthenticatedUser } from "@/lib/auth/auth";
import { ensureRequestDynamic } from "@/lib/auth/ensure-dynamic";
import { readPageFlash } from "@/lib/ui/page-shell";
import { requireWorkspaceAccess } from "@/lib/auth/workspace-access";
import { calculateAccountBalance } from "@/lib/finance/aggregates";
import { formatEUR } from "@/lib/finance/money";
import type { TransactionListRow } from "@/lib/finance/transaction-day-groups";
import { db } from "@/lib/db";
import { listWorkspaceMovements } from "@/server/repositories/ledger";
import { resolveWorkspaceContext } from "@/server/services/workspace-context";

type PageProps = { params: Promise<{ id: string }> };

async function ContaDetailContent({ accountId }: { accountId: string }) {
  await ensureRequestDynamic();
  const flash = await readPageFlash();
  const user = await requireAuthenticatedUser();
  if (!user) redirect("/login");

  const account = await db.financialAccount.findUnique({ where: { id: accountId } });
  if (!account) notFound();

  const membership = await requireWorkspaceAccess(user.id, account.workspaceId);
  if (!membership) notFound();

  const { workspaces, selected } = await resolveWorkspaceContext(user.id);
  const movements = await listWorkspaceMovements(account.workspaceId);
  const balance = calculateAccountBalance(
    account.openingBalance.toString(),
    movements,
    account.id,
  );

  const transactions = await db.transaction.findMany({
    where: { accountId, deletedAt: null },
    orderBy: { occurredAt: "desc" },
    take: 120,
    include: { category: { select: { name: true } } },
  });

  const rows: TransactionListRow[] = transactions.map((tx) => ({
    id: tx.id,
    occurredAt: tx.occurredAt.toISOString(),
    description: tx.description,
    type: tx.type,
    amount: tx.amount.toString(),
    accountId: tx.accountId,
    accountName: account.name,
    categoryName: tx.category?.name ?? null,
  }));

  const balanceFormatted = formatEUR(balance.toFixed(2));

  return (
    <AppShell
      userName={user.name}
      workspaces={workspaces}
      activeWorkspaceId={selected?.id ?? null}
      flash={flash}
    >
      <div className="hidden md:block">
        <h1 className="text-2xl font-semibold">{account.name}</h1>
        <p className="mt-2 text-lg" data-testid="account-statement-balance">
          {balanceFormatted}
        </p>
      </div>

      <MobileAccountStatement
        accountId={account.id}
        accountName={account.name}
        accountType={account.type}
        institution={account.institution}
        balance={balance.toFixed(2)}
        rows={rows}
      />

      <AccountStatementDesktop accountId={account.id} rows={rows} />
    </AppShell>
  );
}

async function ContaDetailRoute({ params }: PageProps) {
  const { id } = await params;
  return <ContaDetailContent accountId={id} />;
}

export default function ContaDetailPage({ params }: PageProps) {
  return (
    <Suspense fallback={<PageSuspenseFallback shape="accounts" />}>
      <ContaDetailRoute params={params} />
    </Suspense>
  );
}