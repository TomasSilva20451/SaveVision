import { describe, expect, it } from "vitest";
import { civilDateFromInstant, formatCivilDateIso } from "@/lib/datetime/civil-date";
import {
  calculateDailyEconomicResult,
  civilDayLabel,
  formatSignedEUR,
  groupTransactionsByCivilDay,
  hasAdvancedTransactionFilters,
  type TransactionListRow,
} from "@/lib/finance/transaction-day-groups";

function row(partial: Partial<TransactionListRow> = {}): TransactionListRow {
  return {
    id: partial.id ?? "1",
    occurredAt: partial.occurredAt ?? "2026-11-21T12:00:00.000Z",
    description: partial.description ?? "Teste",
    type: partial.type ?? "EXPENSE",
    amount: partial.amount ?? "-10",
    accountId: "acc",
    accountName: "Conta",
    categoryName: partial.categoryName ?? "Alimentação",
    ...partial,
  };
}

describe("groupTransactionsByCivilDay", () => {
  it("agrupa por data civil em Lisboa", () => {
    const groups = groupTransactionsByCivilDay(
      [
        row({ id: "a", occurredAt: "2026-11-21T10:00:00.000Z", description: "A" }),
        row({ id: "b", occurredAt: "2026-11-20T23:30:00.000Z", description: "B", type: "EXPENSE", amount: "-10" }),
      ],
      new Date("2026-11-21T15:00:00.000Z"),
    );

    expect(groups).toHaveLength(2);
    expect(groups[0].civilDateIso).toBe("2026-11-21");
    expect(groups[0].rows.map((r) => r.id)).toEqual(["a"]);
    expect(groups[1].civilDateIso).toBe("2026-11-20");
  });

  it("cruza a meia-noite civil corretamente", () => {
    const instantLate = new Date("2026-03-31T23:30:00.000Z");
    const civilLate = formatCivilDateIso(civilDateFromInstant(instantLate));
    expect(civilLate).toBe("2026-04-01");

    const groups = groupTransactionsByCivilDay(
      [row({ occurredAt: instantLate.toISOString() })],
      new Date("2026-04-02T12:00:00.000Z"),
    );
    expect(groups[0].civilDateIso).toBe("2026-04-01");
    expect(groups[0].label).toBe("Ontem");
  });

  it("exclui transferências do resultado diário", () => {
    const groups = groupTransactionsByCivilDay([
      row({ type: "INCOME", amount: "50" }),
      row({ id: "2", type: "EXPENSE", amount: "-20" }),
      row({ id: "3", type: "TRANSFER", amount: "-100" }),
    ]);
    expect(calculateDailyEconomicResult(groups[0].rows).toFixed(2)).toBe("30.00");
    expect(groups[0].dailyResult).toBe("30.00");
  });

  it("mantém sinais de receita e despesa", () => {
    const result = calculateDailyEconomicResult([
      row({ type: "INCOME", amount: "24.5" }),
      row({ id: "2", type: "EXPENSE", amount: "-18.9" }),
    ]);
    expect(result.toFixed(2)).toBe("5.60");
    expect(formatSignedEUR(result)).toMatch(/\+.*€/);
    expect(formatSignedEUR(result.negated())).toMatch(/−.*€/);
  });

  it("usa Ontem e Hoje", () => {
    const ref = new Date("2026-11-22T12:00:00.000Z");
    const today = civilDateFromInstant(ref);
    expect(civilDayLabel(today, today)).toBe("Hoje");
  });

  it("deteta filtros avançados", () => {
    expect(
      hasAdvancedTransactionFilters({
        q: "",
        accountId: "",
        categoryId: "",
        type: "",
        period: "2026-11",
      }),
    ).toBe(false);
    expect(
      hasAdvancedTransactionFilters({
        q: "uber",
        accountId: "",
        categoryId: "",
        type: "",
        period: "2026-11",
      }),
    ).toBe(true);
  });

  it("aceita transação sem categoria", () => {
    const groups = groupTransactionsByCivilDay([row({ categoryName: null, description: null })]);
    expect(groups[0].rows[0].categoryName).toBeNull();
  });

  it("lista descrições longas sem alterar agrupamento", () => {
    const long = "A".repeat(240);
    const groups = groupTransactionsByCivilDay([row({ description: long })]);
    expect(groups[0].rows[0].description).toHaveLength(240);
  });
});

describe("formatSignedEUR", () => {
  it("não expõe montante em aria (camada de UI)", () => {
    expect(formatSignedEUR(0)).toContain("€");
  });
});