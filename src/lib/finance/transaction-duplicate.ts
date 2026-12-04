import {
  civilDateFromInstant,
  startOfCivilDay,
  zonedDateTimeToInstant,
  type CivilDate,
} from "@/lib/datetime/civil-date";
import { decimal } from "@/lib/finance/money";

function startOfNextCivilDay(date: CivilDate): Date {
  const noon = zonedDateTimeToInstant(date, { hour: 12, minute: 0, second: 0 });
  const nextCivil = civilDateFromInstant(new Date(noon.getTime() + 36 * 60 * 60 * 1000));
  return startOfCivilDay(nextCivil);
}

export function civilDayRangeForInstant(instant: Date): { start: Date; end: Date } {
  const civil = civilDateFromInstant(instant);
  return {
    start: startOfCivilDay(civil),
    end: startOfNextCivilDay(civil),
  };
}

export function normalizeTransactionDescription(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function expenseAmountKey(amount: string): string {
  return decimal(amount).abs().negated().toFixed(2);
}

export function incomeAmountKey(amount: string): string {
  return decimal(amount).abs().toFixed(2);
}

export function transferAmountKey(amount: string): string {
  return decimal(amount).abs().toFixed(2);
}