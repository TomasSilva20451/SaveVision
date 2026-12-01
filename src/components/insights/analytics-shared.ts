import { safePercentChange } from "@/lib/finance/kpi";
import type { AnalysisPeriod, FinancialInsightsOverview } from "@/server/services/financial-insights";

export type Analytics = FinancialInsightsOverview["analytics"];
export type Insight = FinancialInsightsOverview["insights"][number];

export const ANALYTICS_CHART_COLORS = [
  "#2f8df7",
  "#f6b73c",
  "#ef5361",
  "#9b4ee8",
  "#24b99a",
  "#0fa77a",
  "#94a3b8",
] as const;

export type MobileAnalyticsTabId =
  | "overview"
  | "expenses"
  | "income"
  | "savings"
  | "patrimony"
  | "comparisons"
  | "trends";

export const ANALYSIS_PERIOD_OPTIONS: Array<{ value: AnalysisPeriod; label: string; mobileLabel: string }> = [
  { value: "month", label: "Este mês", mobileLabel: "Este mês" },
  { value: "3", label: "Últimos 3 meses", mobileLabel: "3 meses" },
  { value: "6", label: "Últimos 6 meses", mobileLabel: "6 meses" },
  { value: "12", label: "Últimos 12 meses", mobileLabel: "12 meses" },
  { value: "year", label: "Este ano", mobileLabel: "Este ano" },
];

export const MOBILE_ANALYTICS_TABS: Array<{ id: MobileAnalyticsTabId; label: string }> = [
  { id: "overview", label: "Visão geral" },
  { id: "expenses", label: "Despesas" },
  { id: "income", label: "Receitas" },
  { id: "savings", label: "Poupança" },
  { id: "patrimony", label: "Património" },
  { id: "comparisons", label: "Comparações" },
  { id: "trends", label: "Tendências" },
];

export type EconomicResultTone = "positive" | "negative" | "neutral";

export function economicResultTone(result: string): EconomicResultTone {
  const value = Number(result);
  if (value > 0) return "positive";
  if (value < 0) return "negative";
  return "neutral";
}

export function periodChangePercent(current: string, previous: string): number | null {
  return safePercentChange(current, previous);
}

export type ExpenseChangeTone = "worse" | "better" | "neutral";

export function expenseChangeTone(changePercent: number | null): ExpenseChangeTone {
  if (changePercent == null) return "neutral";
  if (changePercent > 0) return "worse";
  if (changePercent < 0) return "better";
  return "neutral";
}

export type IncomeChangeTone = "better" | "worse" | "neutral";

export function incomeChangeTone(changePercent: number | null): IncomeChangeTone {
  if (changePercent == null) return "neutral";
  if (changePercent > 0) return "better";
  if (changePercent < 0) return "worse";
  return "neutral";
}

export type BudgetUtilizationState = "within" | "approaching" | "over";

export function budgetUtilizationState(utilizationPercent: number | null): BudgetUtilizationState {
  if (utilizationPercent == null) return "within";
  if (utilizationPercent > 100) return "over";
  if (utilizationPercent >= 75) return "approaching";
  return "within";
}

export function budgetUtilizationLabel(state: BudgetUtilizationState): string {
  if (state === "over") return "Ultrapassado";
  if (state === "approaching") return "A aproximar-se";
  return "Dentro do limite";
}

export function chartMotionEnabled(reducedMotion: boolean): boolean {
  return !reducedMotion;
}

export function chartAnimationDuration(reducedMotion: boolean): number {
  return reducedMotion ? 0 : 800;
}