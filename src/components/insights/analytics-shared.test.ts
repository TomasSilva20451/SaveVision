import { describe, expect, it } from "vitest";
import {
  budgetUtilizationLabel,
  budgetUtilizationState,
  economicResultTone,
  expenseChangeTone,
  incomeChangeTone,
} from "@/components/insights/analytics-shared";

describe("analytics-shared", () => {
  it("classifica resultado económico", () => {
    expect(economicResultTone("120")).toBe("positive");
    expect(economicResultTone("-0.01")).toBe("negative");
    expect(economicResultTone("0")).toBe("neutral");
  });

  it("interpreta variação de despesas", () => {
    expect(expenseChangeTone(5)).toBe("worse");
    expect(expenseChangeTone(-3)).toBe("better");
    expect(expenseChangeTone(null)).toBe("neutral");
  });

  it("interpreta variação de receitas", () => {
    expect(incomeChangeTone(4)).toBe("better");
    expect(incomeChangeTone(-2)).toBe("worse");
    expect(incomeChangeTone(null)).toBe("neutral");
  });

  it("estados de orçamento", () => {
    expect(budgetUtilizationState(50)).toBe("within");
    expect(budgetUtilizationState(80)).toBe("approaching");
    expect(budgetUtilizationState(110)).toBe("over");
    expect(budgetUtilizationLabel("within")).toBe("Dentro do limite");
    expect(budgetUtilizationLabel("approaching")).toBe("A aproximar-se");
    expect(budgetUtilizationLabel("over")).toBe("Ultrapassado");
  });
});