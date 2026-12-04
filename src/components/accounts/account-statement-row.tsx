import { formatCivilTimeFromInstant } from "@/lib/datetime/civil-date";
import { decimal, formatEUR } from "@/lib/finance/money";
import type { TransactionListRow } from "@/lib/finance/transaction-day-groups";
import { transactionListTitle, transactionTypeLabelPt } from "@/lib/finance/transaction-display";
import { TransactionTypeMark } from "@/components/transactions/mobile/transaction-type-mark";

function amountClass(type: TransactionListRow["type"], amount: string) {
  if (type === "TRANSFER") return "account-statement-row__amount--transfer";
  if (type === "ADJUSTMENT") return "account-statement-row__amount--muted";
  if (type === "INCOME" || decimal(amount).gte(0)) return "account-statement-row__amount--in";
  return "account-statement-row__amount--out";
}

function signedAmount(type: TransactionListRow["type"], amount: string) {
  const formatted = formatEUR(amount);
  if (type === "INCOME" && decimal(amount).gt(0)) return `+${formatted}`;
  return formatted;
}

export function AccountStatementRow({ row }: { row: TransactionListRow }) {
  const title = transactionListTitle(row);
  const time = formatCivilTimeFromInstant(new Date(row.occurredAt));
  const typeLabel = transactionTypeLabelPt(row.type);

  return (
    <li className="account-statement-row">
      <div className="account-statement-row__inner">
        <TransactionTypeMark row={row} />
        <div className="account-statement-row__copy">
          <p className="account-statement-row__title">{title}</p>
          <p className="account-statement-row__meta">{time}</p>
          <span className="sr-only">
            {typeLabel}, {title}, {time}, {signedAmount(row.type, row.amount)}
          </span>
        </div>
        <p className={`account-statement-row__amount tabular-nums ${amountClass(row.type, row.amount)}`}>
          {signedAmount(row.type, row.amount)}
        </p>
      </div>
    </li>
  );
}