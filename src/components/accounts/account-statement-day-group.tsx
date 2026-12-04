import type { TransactionDayGroup } from "@/lib/finance/transaction-day-groups";
import { AccountStatementRow } from "./account-statement-row";

export function AccountStatementDayGroup({ group }: { group: TransactionDayGroup }) {
  return (
    <section className="account-statement-day" aria-labelledby={`stmt-day-${group.civilDateIso}`}>
      <h2 id={`stmt-day-${group.civilDateIso}`} className="account-statement-day__label">
        {group.label}
      </h2>
      <ul className="account-statement-day__list">
        {group.rows.map((row) => (
          <AccountStatementRow key={row.id} row={row} />
        ))}
      </ul>
    </section>
  );
}