import { describe, expect, it } from "vitest";
import {
  transactionListTitle,
  transactionMatchesSearch,
  transactionTypeLabelPt,
} from "./transaction-display";

describe("transaction-display", () => {
  it("traduz tipos para pt-PT", () => {
    expect(transactionTypeLabelPt("EXPENSE")).toBe("Despesa");
    expect(transactionTypeLabelPt("INCOME")).toBe("Receita");
  });

  it("usa a primeira parte da descrição como título", () => {
    expect(
      transactionListTitle({
        description: "Juros/encargos · Teste integração",
        categoryName: "Crédito",
        type: "EXPENSE",
      }),
    ).toBe("Juros/encargos");
  });

  it("filtra por texto na pesquisa", () => {
    const row = {
      id: "1",
      occurredAt: "2025-01-01T12:00:00.000Z",
      description: "Supermercado Continente",
      type: "EXPENSE" as const,
      amount: "-12.50",
      accountId: "a",
      accountName: "Conta",
      categoryName: "Alimentação",
    };
    expect(transactionMatchesSearch(row, "continente")).toBe(true);
    expect(transactionMatchesSearch(row, "uber")).toBe(false);
  });
});