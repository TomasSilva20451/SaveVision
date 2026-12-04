import type { TransactionListRow } from "@/lib/finance/transaction-day-groups";

export function transactionTypeLabelPt(type: TransactionListRow["type"]): string {
  if (type === "INCOME") return "Receita";
  if (type === "EXPENSE") return "Despesa";
  if (type === "TRANSFER") return "Transferência";
  return "Ajustamento";
}

/** Título legível para listas (evita mostrar o enum em inglês). */
export function transactionListTitle(row: Pick<TransactionListRow, "description" | "categoryName" | "type">): string {
  const raw = row.description?.trim();
  if (raw) {
    const segment = raw.split("·")[0]?.trim();
    if (segment) return segment;
  }
  const category = row.categoryName?.trim();
  if (category) return category;
  return transactionTypeLabelPt(row.type);
}

export function transactionMatchesSearch(
  row: TransactionListRow,
  query: string,
): boolean {
  const q = query.trim().toLocaleLowerCase("pt-PT");
  if (!q) return true;
  const haystack = [
    row.description,
    row.categoryName,
    transactionTypeLabelPt(row.type),
    row.amount,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("pt-PT");
  return haystack.includes(q);
}