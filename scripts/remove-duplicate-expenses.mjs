#!/usr/bin/env node
/**
 * Remove despesas duplicadas no mesmo dia civil (Lisboa), conta, montante e descrição.
 * Mantém o registo mais antigo.
 *
 * Uso:
 *   node scripts/remove-duplicate-expenses.mjs --email user@example --date 2026-12-01 --dry-run
 *   node scripts/remove-duplicate-expenses.mjs --email user@example --date 2026-12-01 --description Mercadona --amount 23.72
 */
import { config } from "dotenv";
import path from "node:path";

const envPath = path.resolve(".env.vercel-neon.local");
if (!process.env.DATABASE_URL) {
  const loaded = config({ path: envPath });
  if (loaded.error && !process.env.DATABASE_URL) {
    console.error("Define DATABASE_URL ou cria .env.vercel-neon.local");
    process.exit(1);
  }
}

const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const emailIdx = args.indexOf("--email");
const dateIdx = args.indexOf("--date");
const descIdx = args.indexOf("--description");
const amountIdx = args.indexOf("--amount");

const email = emailIdx >= 0 ? args[emailIdx + 1]?.trim().toLowerCase() : "";
const dateIso = dateIdx >= 0 ? args[dateIdx + 1]?.trim() : "";
const descriptionFilter = descIdx >= 0 ? args[descIdx + 1]?.trim() : "";
const amountFilter = amountIdx >= 0 ? args[amountIdx + 1]?.trim() : "";

const { db } = await import("../src/lib/db.ts");
const {
  civilDayRangeForInstant,
  civilDateIsoToInstant,
  expenseAmountKey,
  normalizeTransactionDescription,
} = await import("../src/lib/finance/transaction-duplicate.ts");

async function main() {
  if (!email || !dateIso) {
    console.error("Obrigatório: --email e --date YYYY-MM-DD");
    process.exit(1);
  }

  const user = await db.user.findUnique({ where: { email }, select: { id: true, name: true } });
  if (!user) {
    console.error(`Utilizador não encontrado: ${email}`);
    process.exit(1);
  }

  const membership = await db.workspaceMember.findFirst({
    where: {
      userId: user.id,
      status: "ACTIVE",
      workspace: { type: "PERSONAL" },
    },
    select: { workspaceId: true },
    orderBy: { createdAt: "asc" },
  });
  const workspaceId = membership?.workspaceId;
  if (!workspaceId) {
    console.error("Sem workspace pessoal para o utilizador.");
    process.exit(1);
  }

  const dayInstant = civilDateIsoToInstant(dateIso);
  const { start, end } = civilDayRangeForInstant(dayInstant);

  const rows = await db.transaction.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      type: "EXPENSE",
      status: "COMPLETED",
      occurredAt: { gte: start, lt: end },
    },
    orderBy: [{ occurredAt: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      description: true,
      amount: true,
      accountId: true,
      occurredAt: true,
      createdAt: true,
      category: { select: { name: true } },
    },
  });

  const filtered = rows.filter((row) => {
    if (descriptionFilter && !row.description.toLowerCase().includes(descriptionFilter.toLowerCase())) {
      return false;
    }
    if (amountFilter) {
      const key = expenseAmountKey(amountFilter);
      if (row.amount.toString() !== key) return false;
    }
    return true;
  });

  const groups = new Map();
  for (const row of filtered) {
    const key = [
      row.accountId,
      row.amount.toString(),
      normalizeTransactionDescription(row.description),
    ].join("|");
    const bucket = groups.get(key) ?? [];
    bucket.push(row);
    groups.set(key, bucket);
  }

  const toDelete = [];
  for (const [, bucket] of groups) {
    if (bucket.length <= 1) continue;
    const [keep, ...dupes] = bucket;
    console.log(`Manter ${keep.id} — ${keep.description} ${keep.amount} (${keep.createdAt.toISOString()})`);
    for (const row of dupes) {
      console.log(`  Remover duplicado ${row.id} (${row.createdAt.toISOString()})`);
      toDelete.push(row.id);
    }
  }

  if (!toDelete.length) {
    console.log("Nenhum duplicado encontrado.");
    return;
  }

  if (dryRun) {
    console.log(`[dry-run] Apagaria ${toDelete.length} movimento(s).`);
    return;
  }

  const deleted = await db.transaction.deleteMany({ where: { id: { in: toDelete }, workspaceId } });
  console.log(`Removidos ${deleted.count} movimento(s) duplicados.`);
}

await main();