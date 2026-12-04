import { describe, expect, it } from "vitest";
import {
  civilDayRangeForInstant,
  expenseAmountKey,
  incomeAmountKey,
  normalizeTransactionDescription,
  transferAmountKey,
} from "@/lib/finance/transaction-duplicate";

describe("transaction-duplicate", () => {
  it("normaliza descrições", () => {
    expect(normalizeTransactionDescription("  Mercadona  ")).toBe("Mercadona");
  });

  it("define intervalo do dia civil em Lisboa", () => {
    const instant = new Date("2026-12-01T15:00:00.000Z");
    const { start, end } = civilDayRangeForInstant(instant);
    expect(end.getTime()).toBeGreaterThan(start.getTime());
    expect(instant.getTime()).toBeGreaterThanOrEqual(start.getTime());
    expect(instant.getTime()).toBeLessThan(end.getTime());
  });

  it("expenseAmountKey usa montante negativo fixo", () => {
    expect(expenseAmountKey("23.72")).toBe("-23.72");
    expect(expenseAmountKey("-23.72")).toBe("-23.72");
  });

  it("incomeAmountKey e transferAmountKey usam montante positivo fixo", () => {
    expect(incomeAmountKey("14")).toBe("14.00");
    expect(transferAmountKey("14")).toBe("14.00");
  });
});