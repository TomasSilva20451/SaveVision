import type { TransactionListRow } from "@/lib/finance/transaction-day-groups";

const pastelByKey = [
  "bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200",
  "bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-200",
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
  "bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200",
  "bg-rose-100 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200",
  "bg-cyan-100 text-cyan-900 dark:bg-cyan-950/50 dark:text-cyan-200",
];

function hashKey(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function initialsFromDescription(description: string | null, categoryName: string | null): string {
  const source = (description?.trim() || categoryName?.trim() || "").trim();
  if (!source) return "··";
  const words = source.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0]!.charAt(0)}${words[1]!.charAt(0)}`.toLocaleUpperCase("pt-PT");
  }
  const word = words[0]!;
  return word.slice(0, 2).toLocaleUpperCase("pt-PT");
}

export function TransactionTypeMark({ row }: { row: TransactionListRow }) {
  let label = initialsFromDescription(row.description, row.categoryName);
  let paletteKey = row.categoryName ?? row.description ?? row.type;

  if (row.type === "INCOME") {
    label = "↗";
    paletteKey = "income";
  } else if (row.type === "TRANSFER") {
    label = "⇄";
    paletteKey = "transfer";
  } else if (row.type === "ADJUSTMENT") {
    label = "=";
    paletteKey = "adjustment";
  }

  const palette = pastelByKey[hashKey(paletteKey) % pastelByKey.length]!;

  return (
    <div
      className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-sm font-semibold ${palette}`}
      aria-hidden
    >
      {label}
    </div>
  );
}