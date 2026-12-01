import { requireWorkspaceAccess, requireWorkspaceEditor } from "@/lib/auth/workspace-access";
import { getOrSet, workspaceCacheKey } from "@/lib/cache/redis-cache";
import { db } from "@/lib/db";
import {
  findAccountInWorkspace,
  findCategoryInWorkspace,
} from "@/server/repositories/account-guard";
import {
  civilDayRangeForInstant,
  expenseAmountKey,
  normalizeTransactionDescription,
} from "@/lib/finance/transaction-duplicate";
import {
  rememberTransactionCategorizationDecision,
  type CategorizationDecision,
} from "@/server/services/transaction-categorization-rules";
import { observeTransactionPersisted } from "@/lib/observability/finance-events";
import { writeFinancialAuditLog } from "@/server/audit/financial-audit";

const DEFAULT_CATEGORIES = [
  { name: "Habitação", nature: "NECESSARY" as const, behavior: "FIXED" as const },
  { name: "Alimentação", nature: "NECESSARY" as const, behavior: "VARIABLE" as const },
  { name: "Transportes", nature: "NECESSARY" as const, behavior: "VARIABLE" as const },
  { name: "Lazer", nature: "DISCRETIONARY" as const, behavior: "VARIABLE" as const },
  { name: "Comissões / Serviços bancários", nature: "NECESSARY" as const, behavior: "VARIABLE" as const },
  { name: "Numerário / Levantamentos", nature: "NECESSARY" as const, behavior: "VARIABLE" as const },
  { name: "Transferências pessoais", nature: "DISCRETIONARY" as const, behavior: "VARIABLE" as const },
];

export async function ensureDefaultCategories(workspaceId: string) {
  for (const category of DEFAULT_CATEGORIES) {
    await db.category.upsert({
      where: {
        workspaceId_name: { workspaceId, name: category.name },
      },
      update: {},
      create: { workspaceId, ...category },
    });
  }
}

export async function listWorkspaceDefaultCategories(workspaceId: string) {
  return getOrSet(workspaceCacheKey(workspaceId, "default-categories"), 120, async () => {
    await ensureDefaultCategories(workspaceId);
    return db.category.findMany({
      where: { workspaceId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, nature: true, behavior: true },
    });
  });
}

export async function createExpense(
  userId: string,
  workspaceId: string,
  input: {
    accountId: string;
    amount: string;
    description: string;
    categoryId?: string;
    occurredAt: Date;
    categorization?: CategorizationDecision;
  },
) {
  const membership = await requireWorkspaceEditor(userId, workspaceId);
  if (!membership) return null;

  const account = await findAccountInWorkspace(workspaceId, input.accountId);
  if (!account) return null;

  if (input.categoryId) {
    const category = await findCategoryInWorkspace(workspaceId, input.categoryId);
    if (!category) return null;
  }

  await ensureDefaultCategories(workspaceId);

  const amount = expenseAmountKey(input.amount);
  const description = normalizeTransactionDescription(input.description);
  const { start, end } = civilDayRangeForInstant(input.occurredAt);

  const duplicate = await db.transaction.findFirst({
    where: {
      workspaceId,
      deletedAt: null,
      type: "EXPENSE",
      status: "COMPLETED",
      accountId: input.accountId,
      amount,
      description,
      occurredAt: { gte: start, lt: end },
    },
    orderBy: { createdAt: "asc" },
  });
  if (duplicate) return duplicate;

  const transaction = await db.transaction.create({
    data: {
      workspaceId,
      accountId: input.accountId,
      userId,
      type: "EXPENSE",
      status: "COMPLETED",
      amount,
      occurredAt: input.occurredAt,
      description,
      categoryId: input.categoryId,
    },
  });

  observeTransactionPersisted("expense");

  await rememberTransactionCategorizationDecision({
    userId,
    workspaceId,
    description,
    transactionType: "EXPENSE",
    selectedCategoryId: input.categoryId,
    decision: input.categorization,
  });

  await writeFinancialAuditLog({
    workspaceId,
    actorUserId: userId,
    action: "TRANSACTION_CREATED",
    entityType: "Transaction",
    entityId: transaction.id,
    metadata: { type: "EXPENSE", accountId: input.accountId },
  });

  return transaction;
}

export async function listExpenses(userId: string, workspaceId: string) {
  const membership = await requireWorkspaceAccess(userId, workspaceId);
  if (!membership) return null;

  await ensureDefaultCategories(workspaceId);

  const [categories, transactions] = await Promise.all([
    db.category.findMany({ where: { workspaceId }, orderBy: { name: "asc" } }),
    db.transaction.findMany({
      where: { workspaceId, type: "EXPENSE", deletedAt: null },
      orderBy: { occurredAt: "desc" },
      include: { category: true, account: { select: { name: true } } },
    }),
  ]);

  return { categories, transactions };
}
