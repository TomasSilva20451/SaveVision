"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { InsightExplainButton } from "@/components/insights/insight-explain-button";
import {
  ANALYTICS_CHART_COLORS,
  ANALYSIS_PERIOD_OPTIONS,
  MOBILE_ANALYTICS_TABS,
  budgetUtilizationLabel,
  budgetUtilizationState,
  chartAnimationDuration,
  chartMotionEnabled,
  economicResultTone,
  expenseChangeTone,
  incomeChangeTone,
  periodChangePercent,
  type Analytics,
  type Insight,
  type MobileAnalyticsTabId,
} from "@/components/insights/analytics-shared";
import { AnalyticsSnapCarousel } from "@/components/insights/analytics-snap-carousel";
import { AnalyticsPrivacyTooltip } from "@/components/insights/analytics-privacy-tooltip";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { AnimatedValue } from "@/components/ui/animated-value";
import { formatEUR } from "@/lib/finance/money";
import type { AnalysisPeriod } from "@/server/services/financial-insights";
import { useReducedMotion } from "@/components/insights/use-reduced-motion";
import {
  FintechAreaChart,
  FintechBarSpark,
  MobileChartEmpty,
  NetFlowComparisonBars,
} from "@/components/insights/mobile-fintech-charts";
import { seriesHasValues } from "@/components/insights/mobile-chart-utils";
import "@/components/insights/mobile-analytics.css";

type MobileAnalyticsDashboardProps = {
  analytics: Analytics;
  insights: Insight[];
  period: AnalysisPeriod;
  workspaceName: string;
  initialTab?: MobileAnalyticsTabId;
};

export function MobileAnalyticsDashboard({
  analytics,
  insights,
  period,
  workspaceName,
  initialTab = "overview",
}: MobileAnalyticsDashboardProps) {
  const reducedMotion = useReducedMotion();
  const animate = chartMotionEnabled(reducedMotion);
  const animDuration = chartAnimationDuration(reducedMotion);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<MobileAnalyticsTabId>(initialTab);
  const [exploreOpen, setExploreOpen] = useState(false);

  const selectTab = useCallback(
    (next: MobileAnalyticsTabId) => {
      setTab(next);
      const params = new URLSearchParams(searchParams.toString());
      params.set("mobileView", next);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const expenseChange = periodChangePercent(analytics.expense, analytics.comparison.previous.expense);
  const incomeChange = periodChangePercent(analytics.income, analytics.comparison.previous.income);
  const resultChange = periodChangePercent(analytics.economicResult, analytics.comparison.previous.economicResult);

  const monthlyResult = useMemo(
    () =>
      analytics.monthly.map((row) => ({
        label: row.label,
        resultNumber: Number(row.income) - Number(row.expense),
        expenseNumber: Number(row.expense),
        incomeNumber: Number(row.income),
        cashNumber: Number(row.cumulativeCashMovement),
        savingsRate: row.savingsRate,
      })),
    [analytics.monthly],
  );

  const savingsTrendRows = useMemo(
    () =>
      analytics.monthly
        .filter((row) => row.savingsRate != null)
        .map((row) => ({ label: row.label, savingsRate: row.savingsRate as number })),
    [analytics.monthly],
  );

  const categoryChart = analytics.categories.map((row, index) => ({
    id: row.id,
    name: row.name,
    amountNumber: Number(row.amount),
    amount: row.amount,
    color: ANALYTICS_CHART_COLORS[index % ANALYTICS_CHART_COLORS.length],
  }));

  const totalExpenseNumber = Number(analytics.expense);
  const resultTone = economicResultTone(analytics.economicResult);

  const expenseDelta =
    periodChangePercent(analytics.expense, analytics.comparison.previous.expense) != null
      ? Number(analytics.expense) - Number(analytics.comparison.previous.expense)
      : null;

  return (
    <div
      data-testid="mobile-analytics-dashboard"
      className="mobile-analytics min-w-0 space-y-5 pb-8 md:hidden"
    >
      <MobileHeader
        analytics={analytics}
        period={period}
        workspaceName={workspaceName}
        mobileTab={tab}
        onPeriodChange={(next) => {
          const params = new URLSearchParams(searchParams.toString());
          params.set("period", next);
          params.set("mobileView", tab);
          router.replace(`${pathname}?${params.toString()}`);
        }}
      />

      {tab === "overview" ? (
        <MobileExpenseHero
          analytics={analytics}
          monthlyResult={monthlyResult}
          expenseChange={expenseChange}
          expenseDelta={expenseDelta}
          animate={animate}
          animDuration={animDuration}
        />
      ) : null}

      <MobileTabNav
        active={tab}
        onSelect={selectTab}
        onExplore={() => setExploreOpen(true)}
        collapsePills={tab === "overview"}
      />

      {(tab === "expenses" || tab === "income" || tab === "comparisons") && (
        <MobileEconomicSummary
          analytics={analytics}
          resultTone={resultTone}
          resultChange={resultChange}
          monthlyResult={monthlyResult}
          animate={animate}
          animDuration={animDuration}
        />
      )}

      {(tab === "overview" || tab === "expenses" || tab === "income" || tab === "savings" || tab === "comparisons" || tab === "trends") &&
        buildCarouselSlides({
          tab,
          analytics,
          monthlyResult,
          savingsTrendRows,
          expenseChange,
          incomeChange,
          animate,
          animDuration,
        }).length > 0 && (
          <AnalyticsSnapCarousel
            aria-label="Resumos de despesas, receitas, poupança e caixa"
            testId="mobile-analytics-carousel"
            slideClassName={tab === "overview" ? "w-[min(94vw,26rem)]" : "w-[min(88vw,22rem)]"}
          >
            {buildCarouselSlides({
              tab,
              analytics,
              monthlyResult,
              savingsTrendRows,
              expenseChange,
              incomeChange,
              animate,
              animDuration,
            })}
          </AnalyticsSnapCarousel>
        )}

      {(tab === "expenses" || tab === "savings") && <MobileKpiGrid analytics={analytics} />}

      {tab === "expenses" && (
        <MobileExpenseDistribution
          data={categoryChart}
          total={analytics.expense}
          totalNumber={totalExpenseNumber}
          animate={animate}
          animDuration={animDuration}
        />
      )}

      {(tab === "overview" || tab === "expenses") && <MobileBudgetList rows={analytics.budgets} />}

      {(tab === "overview" || tab === "patrimony" || tab === "savings") && (
        <MobilePatrimonyCard analytics={analytics} animate={animate} animDuration={animDuration} />
      )}

      {(tab === "overview" || tab === "trends") && (
        <MobileInsightsSection
          insights={insights}
          onShowAll={() => selectTab("trends")}
        />
      )}

      {tab === "comparisons" && <MobileHomologous analytics={analytics} />}

      {tab === "trends" && insights.length > 3 ? (
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
          <h2 className="text-base font-semibold">Todos os insights</h2>
          <InsightCards insights={insights} />
        </section>
      ) : null}

      <BottomSheet open={exploreOpen} onClose={() => setExploreOpen(false)} titleId="mobile-analytics-explore-title">
        <h2 id="mobile-analytics-explore-title" className="text-lg font-semibold">
          Explorar análises
        </h2>
        <ul className="mt-4 space-y-2">
          {MOBILE_ANALYTICS_TABS.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                className="flex h-11 w-full items-center rounded-xl border border-[var(--border)] px-4 text-left text-sm font-medium"
                onClick={() => {
                  selectTab(item.id);
                  setExploreOpen(false);
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </div>
  );
}

function MobileHeader({
  analytics,
  period,
  workspaceName,
  mobileTab,
  onPeriodChange,
}: {
  analytics: Analytics;
  period: AnalysisPeriod;
  workspaceName: string;
  mobileTab: MobileAnalyticsTabId;
  onPeriodChange: (period: AnalysisPeriod) => void;
}) {
  const workspaceInitial = workspaceName.trim().charAt(0).toLocaleUpperCase("pt-PT") || "?";

  return (
    <header className="space-y-3" data-testid="mobile-analytics-header">
      <h2 className="mobile-analytics__title text-slate-900 dark:text-slate-50">Análise</h2>
      <div className="mobile-analytics__pills">
        <div className="mobile-analytics__pill mobile-analytics__pill--grow min-w-0">
          <span className="mobile-analytics__pill-avatar" aria-hidden>
            {workspaceInitial}
          </span>
          <span className="truncate">{workspaceName}</span>
        </div>
        <div className="mobile-analytics__pill mobile-analytics__pill--period min-w-0">
          <label htmlFor="mobile-analysis-period" className="sr-only">
            Período de análise
          </label>
          <select
            id="mobile-analysis-period"
            name="period"
            className="mobile-analytics__period-select"
            value={period}
            onChange={(event) => {
              const next = event.target.value as AnalysisPeriod;
              if (next !== period) onPeriodChange(next);
            }}
          >
            {ANALYSIS_PERIOD_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.mobileLabel}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="sr-only">
        {analytics.periodLabel}
        <span className="sr-only"> · perspetiva {mobileTab}</span>
      </p>
    </header>
  );
}

function MobileExpenseHero({
  analytics,
  monthlyResult,
  expenseChange,
  expenseDelta,
  animate,
  animDuration,
}: {
  analytics: Analytics;
  monthlyResult: Array<{ label: string; expenseNumber: number }>;
  expenseChange: number | null;
  expenseDelta: number | null;
  animate: boolean;
  animDuration: number;
}) {
  const tone = expenseChangeTone(expenseChange);
  const deltaClass =
    tone === "better" ? "text-emerald-600" : tone === "neutral" ? "text-slate-500" : "text-rose-600";

  return (
    <section
      data-testid="mobile-expense-hero"
      className="mobile-analytics__hero"
      aria-labelledby="mobile-expense-hero-title"
    >
      <h2 id="mobile-expense-hero-title" className="mobile-analytics__hero-label">
        Gasto
      </h2>
      <p className="mobile-analytics__hero-value">
        <AnimatedValue animationKey="mobile-hero-expense">{formatEUR(analytics.expense)}</AnimatedValue>
      </p>
      {expenseDelta != null ? (
        <p className={`mt-1 text-xs font-semibold tabular-nums ${deltaClass}`}>
          <span aria-hidden>{expenseDelta > 0 ? "▲" : expenseDelta < 0 ? "▼" : "•"}</span>{" "}
          {formatEUR(String(Math.abs(expenseDelta)))}
          <span className="sr-only"> face ao período anterior</span>
        </p>
      ) : (
        <p className="mt-1 text-xs text-slate-500">Sem comparação com o período anterior</p>
      )}
      <div className="mobile-analytics__hero-grid">
        <div className="mobile-analytics__hero-cats">
          <TopCategories rows={analytics.categories} tone="expense" />
        </div>
        <FintechAreaChart
          data={monthlyResult}
          dataKey="expenseNumber"
          paletteKey="expense"
          animate={animate}
          animDuration={animDuration}
          className="mobile-analytics__chart-tall"
          summary={`Evolução de despesas em ${analytics.monthly.length} meses.`}
        />
      </div>
      <Link href="/despesas" className="mt-3 inline-block text-sm font-semibold text-blue-600">
        Ver despesas
      </Link>
    </section>
  );
}

function MobileTabNav({
  active,
  onSelect,
  onExplore,
  collapsePills,
}: {
  active: MobileAnalyticsTabId;
  onSelect: (id: MobileAnalyticsTabId) => void;
  onExplore: () => void;
  collapsePills?: boolean;
}) {
  return (
    <nav
      className={collapsePills ? "mobile-analytics__tabs-collapsed space-y-2" : "space-y-2"}
      aria-label="Perspetivas de análise"
    >
      <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {MOBILE_ANALYTICS_TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-current={active === item.id ? "page" : undefined}
            className={`shrink-0 rounded-full border px-4 py-2.5 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600 ${
              active === item.id
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-[var(--border)] bg-[var(--surface)] text-slate-700 dark:text-slate-200"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={onExplore}
        className="w-full rounded-xl border border-dashed border-[var(--border)] py-2.5 text-sm font-medium text-blue-600"
        data-testid="mobile-analytics-explore"
      >
        Explorar análises
      </button>
    </nav>
  );
}

function MobileEconomicSummary({
  analytics,
  resultTone,
  resultChange,
  monthlyResult,
  animate,
  animDuration,
}: {
  analytics: Analytics;
  resultTone: ReturnType<typeof economicResultTone>;
  resultChange: number | null;
  monthlyResult: Array<{ label: string; resultNumber: number }>;
  animate: boolean;
  animDuration: number;
}) {
  const toneClass =
    resultTone === "positive"
      ? "from-emerald-500/15 to-blue-500/10 text-emerald-700 dark:text-emerald-300"
      : resultTone === "negative"
        ? "from-rose-500/15 to-amber-500/5 text-rose-700 dark:text-rose-300"
        : "from-slate-500/10 to-blue-500/10 text-slate-800 dark:text-slate-100";

  return (
    <section
      data-testid="mobile-economic-summary"
      className={`mobile-analytics__fintech-card bg-gradient-to-br ${toneClass}`}
    >
      <h2 className="mobile-analytics__hero-label">Resultado económico</h2>
      <p className="mobile-analytics__card-value mt-1">
        <AnimatedValue animationKey="mobile-economic-result">{formatEUR(analytics.economicResult)}</AnimatedValue>
      </p>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
        {resultChange == null
          ? "Sem comparação com o período anterior"
          : `${resultChange > 0 ? "+" : ""}${resultChange.toFixed(1)}% vs período anterior`}
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-slate-500">Receitas realizadas</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatEUR(analytics.income)}
          </dd>
        </div>
        <div>
          <dt className="text-slate-500">Despesas económicas</dt>
          <dd className="mt-0.5 font-semibold tabular-nums text-rose-700 dark:text-rose-300">
            {formatEUR(analytics.expense)}
          </dd>
        </div>
      </dl>
      <FintechAreaChart
        data={monthlyResult}
        dataKey="resultNumber"
        paletteKey="cash"
        animate={animate}
        animDuration={animDuration}
        className="mt-4 h-28"
        summary="Evolução mensal do resultado económico"
      />
    </section>
  );
}

function CarouselCard({
  title,
  children,
  testId,
}: {
  title: string;
  children: ReactNode;
  testId?: string;
}) {
  return (
    <section data-testid={testId} className="mobile-analytics__fintech-card">
      <h3 className="mobile-analytics__hero-label">{title}</h3>
      <div className="mt-3 space-y-2">{children}</div>
    </section>
  );
}

function MobileIncomeMiniCard({
  analytics,
  monthlyResult,
  incomeChange,
  animate,
  animDuration,
}: {
  analytics: Analytics;
  monthlyResult: Array<{ label: string; incomeNumber: number }>;
  incomeChange: number | null;
  animate: boolean;
  animDuration: number;
}) {
  const incomeDelta =
    incomeChange != null
      ? Number(analytics.income) - Number(analytics.comparison.previous.income)
      : null;
  const deltaClass =
    incomeDelta == null
      ? "text-slate-500"
      : incomeDelta >= 0
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-rose-600";

  return (
    <article data-testid="mobile-card-income" className="mobile-analytics__mini-card">
      <h3 className="mobile-analytics__hero-label">Rendimento</h3>
      <p className="mobile-analytics__mini-card-value text-emerald-700 dark:text-emerald-300">
        {formatEUR(analytics.income)}
      </p>
      {incomeDelta != null ? (
        <p className={`text-[11px] font-semibold tabular-nums ${deltaClass}`}>
          <span aria-hidden>{incomeDelta > 0 ? "▲" : incomeDelta < 0 ? "▼" : "•"}</span>{" "}
          {formatEUR(String(Math.abs(incomeDelta)))}
        </p>
      ) : (
        <p className="text-[11px] text-slate-500">Sem comparação</p>
      )}
      <div className="mobile-analytics__mini-card-chart">
        <FintechBarSpark
          data={monthlyResult}
          dataKey="incomeNumber"
          paletteKey="income"
          summary={`Receitas por mês (${analytics.periodLabel}).`}
          animate={animate}
          animDuration={animDuration}
        />
      </div>
    </article>
  );
}

function MobileNetFlowMiniCard({ analytics }: { analytics: Analytics }) {
  const resultTone = economicResultTone(analytics.economicResult);
  const resultColor =
    resultTone === "positive"
      ? "text-emerald-700 dark:text-emerald-400"
      : resultTone === "negative"
        ? "text-rose-700 dark:text-rose-300"
        : "";

  return (
    <article data-testid="mobile-card-net-flow" className="mobile-analytics__mini-card">
      <h3 className="mobile-analytics__hero-label">Fluxo líquido</h3>
      <p className={`mobile-analytics__mini-card-value ${resultColor}`}>{formatEUR(analytics.economicResult)}</p>
      <NetFlowComparisonBars income={analytics.income} expense={analytics.expense} layout="inline" />
    </article>
  );
}

function MobileSavingsMiniCard({
  analytics,
  savingsTrendRows,
  animate,
  animDuration,
}: {
  analytics: Analytics;
  savingsTrendRows: Array<{ label: string; savingsRate: number }>;
  animate: boolean;
  animDuration: number;
}) {
  return (
    <article data-testid="mobile-card-savings" className="mobile-analytics__mini-card">
      <h3 className="mobile-analytics__hero-label">Poupança</h3>
      <p className="mobile-analytics__mini-card-value">
        {analytics.savingsRate == null ? "N/D" : `${analytics.savingsRate.toFixed(1)}%`}
      </p>
      <p className="text-[11px] text-slate-500">
        {analytics.savingsRateChangePoints == null
          ? "Sem comparação"
          : `${analytics.savingsRateChangePoints >= 0 ? "+" : ""}${analytics.savingsRateChangePoints.toFixed(1)} p.p.`}
      </p>
      <div className="mobile-analytics__mini-card-chart">
        {savingsTrendRows.length > 0 ? (
          <FintechAreaChart
            data={savingsTrendRows}
            dataKey="savingsRate"
            paletteKey="savings"
            animate={animate}
            animDuration={animDuration}
            className="h-16"
            summary="Taxa de poupança por mês"
            showGrid={false}
          />
        ) : (
          <MobileChartEmpty message="Receitas necessárias para calcular a taxa." />
        )}
      </div>
    </article>
  );
}

function MobileCashMiniCard({
  analytics,
  monthlyResult,
  animate,
  animDuration,
}: {
  analytics: Analytics;
  monthlyResult: Array<{ label: string; cashNumber: number }>;
  animate: boolean;
  animDuration: number;
}) {
  return (
    <article data-testid="mobile-card-cashflow" className="mobile-analytics__mini-card">
      <h3 className="mobile-analytics__hero-label">Caixa acum.</h3>
      <p className="mobile-analytics__mini-card-value">
        {formatEUR(analytics.monthly.at(-1)?.cumulativeCashMovement ?? "0")}
      </p>
      <p className="text-[11px] text-slate-500">Sem transferências internas</p>
      <div className="mobile-analytics__mini-card-chart">
        {seriesHasValues(monthlyResult, "cashNumber") ? (
          <FintechAreaChart
            data={monthlyResult}
            dataKey="cashNumber"
            paletteKey="cash"
            animate={animate}
            animDuration={animDuration}
            className="h-16"
            summary="Movimento acumulado de caixa."
            showGrid={false}
          />
        ) : (
          <MobileChartEmpty message="Sem movimento de caixa no intervalo." />
        )}
      </div>
    </article>
  );
}

function buildCarouselSlides({
  tab,
  analytics,
  monthlyResult,
  savingsTrendRows,
  expenseChange,
  incomeChange,
  animate,
  animDuration,
}: {
  tab: MobileAnalyticsTabId;
  analytics: Analytics;
  monthlyResult: Array<{
    label: string;
    expenseNumber: number;
    incomeNumber: number;
    cashNumber: number;
  }>;
  savingsTrendRows: Array<{ label: string; savingsRate: number }>;
  expenseChange: number | null;
  incomeChange: number | null;
  animate: boolean;
  animDuration: number;
}): ReactNode[] {
  const slides: ReactNode[] = [];

  if (tab === "expenses" || tab === "comparisons") {
    slides.push(
      <CarouselCard key="expenses" title="Despesas" testId="mobile-card-expenses">
        <p className="mobile-analytics__card-value">{formatEUR(analytics.expense)}</p>
        <ChangeLine tone={expenseChangeTone(expenseChange)} value={expenseChange} semantics="expense" />
        <FintechAreaChart
          data={monthlyResult}
          dataKey="expenseNumber"
          paletteKey="expense"
          animate={animate}
          animDuration={animDuration}
          summary={`Evolução de despesas em ${analytics.monthly.length} meses.`}
        />
        <TopCategories rows={analytics.categories} tone="expense" />
        <Link href="/despesas" className="mt-3 inline-block text-sm font-medium text-blue-600">
          Ver despesas
        </Link>
      </CarouselCard>,
    );
  }

  if (tab === "overview") {
    slides.push(
      <div key="overview-row-1" className="mobile-analytics__pair-grid">
        <MobileIncomeMiniCard
          analytics={analytics}
          monthlyResult={monthlyResult}
          incomeChange={incomeChange}
          animate={animate}
          animDuration={animDuration}
        />
        <MobileNetFlowMiniCard analytics={analytics} />
      </div>,
    );
    const showSecondary =
      savingsTrendRows.length > 0 ||
      seriesHasValues(monthlyResult, "cashNumber") ||
      analytics.savingsRate != null;
    if (showSecondary) {
      slides.push(
        <div key="overview-row-2" className="mobile-analytics__pair-grid">
          <MobileSavingsMiniCard
            analytics={analytics}
            savingsTrendRows={savingsTrendRows}
            animate={animate}
            animDuration={animDuration}
          />
          <MobileCashMiniCard
            analytics={analytics}
            monthlyResult={monthlyResult}
            animate={animate}
            animDuration={animDuration}
          />
        </div>,
      );
    }
  }

  if (tab === "income" || tab === "comparisons") {
    slides.push(
      <CarouselCard key="income" title="Rendimento" testId="mobile-card-income">
        <p className="mobile-analytics__card-value text-emerald-700 dark:text-emerald-400">
          {formatEUR(analytics.income)}
        </p>
        <ChangeLine tone={incomeChangeTone(incomeChange)} value={incomeChange} semantics="income" />
        <FintechBarSpark
          data={monthlyResult}
          dataKey="incomeNumber"
          paletteKey="income"
          summary={`Receitas realizadas por mês (${analytics.periodLabel}).`}
          animate={animate}
          animDuration={animDuration}
        />
        <TopOrigins rows={analytics.incomeOrigins} />
        <Link href="/receitas" className="mt-3 inline-block text-sm font-medium text-blue-600">
          Ver receitas
        </Link>
      </CarouselCard>,
    );
  }

  if (tab === "comparisons") {
    const resultTone = economicResultTone(analytics.economicResult);
    const resultColor =
      resultTone === "positive"
        ? "text-emerald-700 dark:text-emerald-400"
        : resultTone === "negative"
          ? "text-rose-700 dark:text-rose-300"
          : "";
    slides.push(
      <CarouselCard key="net-flow" title="Fluxo líquido" testId="mobile-card-net-flow">
        <p className={`mobile-analytics__card-value ${resultColor}`}>{formatEUR(analytics.economicResult)}</p>
        <NetFlowComparisonBars income={analytics.income} expense={analytics.expense} />
      </CarouselCard>,
    );
  }

  if (tab === "savings") {
    slides.push(
      <CarouselCard key="savings" title="Poupança" testId="mobile-card-savings">
        <p className="text-2xl font-semibold tabular-nums">
          {analytics.savingsRate == null ? "N/D" : `${analytics.savingsRate.toFixed(1)}%`}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {analytics.savingsRateChangePoints == null
            ? "Sem período anterior comparável"
            : `${analytics.savingsRateChangePoints >= 0 ? "+" : ""}${analytics.savingsRateChangePoints.toFixed(1)} p.p. vs período anterior`}
        </p>
        <p className="mt-2 text-xs text-slate-500">Taxa de poupança = resultado económico / receitas realizadas.</p>
        {savingsTrendRows.length > 0 ? (
          <FintechAreaChart
            data={savingsTrendRows}
            dataKey="savingsRate"
            paletteKey="savings"
            animate={animate}
            animDuration={animDuration}
            summary="Evolução da taxa de poupança"
          />
        ) : (
          <MobileChartEmpty message="Sem meses com receitas para calcular a taxa." />
        )}
      </CarouselCard>,
    );
  }

  if (tab === "comparisons" || tab === "trends") {
    slides.push(
      <CarouselCard key="cashflow" title="Movimento de caixa" testId="mobile-card-cashflow">
        <p className="text-2xl font-semibold tabular-nums">
          {formatEUR(analytics.monthly.at(-1)?.cumulativeCashMovement ?? "0")}
        </p>
        <p className="mt-1 text-xs text-slate-500">Acumulado no período; transferências internas excluídas.</p>
        <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
          <li>Receitas: {formatEUR(analytics.income)}</li>
          <li>Despesas: {formatEUR(analytics.expense)}</li>
        </ul>
        <FintechAreaChart
          data={monthlyResult}
          dataKey="cashNumber"
          paletteKey="cash"
          animate={animate}
          animDuration={animDuration}
          summary="Movimento acumulado de caixa por mês."
        />
      </CarouselCard>,
    );
  }

  return slides;
}

function ChangeLine({
  value,
  tone,
  semantics,
}: {
  value: number | null;
  tone: "worse" | "better" | "neutral";
  semantics: "expense" | "income";
}) {
  if (value == null) {
    return <p className="text-xs text-slate-500">N/D vs período anterior</p>;
  }
  const good =
    semantics === "expense"
      ? tone === "better"
      : tone === "better";
  const className = good ? "text-emerald-600" : tone === "neutral" ? "text-slate-500" : "text-rose-600";
  const arrow = value > 0 ? "▲" : value < 0 ? "▼" : "•";
  return (
    <p className={`text-xs font-medium ${className}`}>
      <span aria-hidden>{arrow}</span> {value > 0 ? "+" : ""}
      {value.toFixed(1)}% vs período anterior
      <span className="sr-only">
        {semantics === "expense" ? " Variação de despesas face ao período anterior" : " Variação de receitas"}
      </span>
    </p>
  );
}

function TopCategories({ rows, tone }: { rows: Analytics["categories"]; tone: "expense" }) {
  if (!rows.length) return <p className="text-xs text-slate-500">Sem categorias no período.</p>;
  return (
    <ul className="space-y-1">
      {rows.slice(0, 3).map((row) => (
        <li key={row.id}>
          <span className="tabular-nums">
            {row.name} <span className="opacity-80">·</span>{" "}
            <strong className={tone === "expense" ? "text-rose-700 dark:text-rose-300" : ""}>
              {formatEUR(row.amount)}
            </strong>
          </span>
        </li>
      ))}
    </ul>
  );
}

function TopOrigins({ rows }: { rows: Analytics["incomeOrigins"] }) {
  if (!rows.length) return <p className="text-xs text-slate-500">Sem receitas realizadas.</p>;
  return (
    <ul className="mt-2 space-y-1 text-xs">
      {rows.slice(0, 3).map((row) => (
        <li key={row.name} className="flex justify-between gap-2">
          <span className="truncate text-slate-600">{row.name}</span>
          <span className="shrink-0 font-semibold tabular-nums text-blue-700">{formatEUR(row.amount)}</span>
        </li>
      ))}
    </ul>
  );
}

function MobileKpiGrid({ analytics }: { analytics: Analytics }) {
  const items = [
    {
      label: "Taxa de poupança",
      value: analytics.savingsRate == null ? "N/D" : `${analytics.savingsRate.toFixed(1)}%`,
      hint: analytics.savingsRateChangePoints == null ? "Sem comparação" : `${analytics.savingsRateChangePoints >= 0 ? "+" : ""}${analytics.savingsRateChangePoints.toFixed(1)} p.p.`,
      tone: "text-emerald-700",
    },
    {
      label: "Despesa média diária",
      value: formatEUR(analytics.averageDailyExpense),
      hint: `${analytics.observedDays} dias observados`,
      tone: "text-blue-700",
    },
    {
      label: "Rácio de essencialidade",
      value: analytics.essentialityRatio == null ? "N/D" : `${analytics.essentialityRatio.toFixed(1)}%`,
      hint: "Categorias necessárias",
      tone: "text-violet-700",
    },
    {
      label: "Cumprimento dos orçamentos",
      value: analytics.budgetCompliancePercent == null ? "N/D" : `${analytics.budgetCompliancePercent.toFixed(1)}%`,
      hint: analytics.budgets.length ? "No mês atual" : "Sem orçamentos",
      tone: "text-amber-800",
    },
  ];

  return (
    <section
      className="grid min-w-0 grid-cols-1 gap-3 min-[360px]:grid-cols-2"
      data-testid="mobile-analytics-kpis"
      aria-label="Indicadores financeiros rápidos"
    >
      {items.map((item) => (
        <article
          key={item.label}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
        >
          <p className="text-xs text-slate-500">{item.label}</p>
          <p className={`mt-1 text-xl font-semibold tabular-nums ${item.tone}`}>{item.value}</p>
          <p className="mt-1 text-[11px] text-slate-500">{item.hint}</p>
        </article>
      ))}
    </section>
  );
}

function MobileExpenseDistribution({
  data,
  total,
  totalNumber,
  animate,
  animDuration,
}: {
  data: Array<{ id: string; name: string; amountNumber: number; amount: string; color: string }>;
  total: string;
  totalNumber: number;
  animate: boolean;
  animDuration: number;
}) {
  if (!data.length || totalNumber === 0) {
    return (
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-slate-500 shadow-[var(--shadow-card)]">
        Sem despesas económicas neste período.
      </section>
    );
  }

  return (
    <section
      data-testid="mobile-expense-distribution"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-base font-semibold">Distribuição de despesas</h2>
      <div className="relative mx-auto mt-4 h-44 w-44">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="amountNumber"
              innerRadius={52}
              outerRadius={76}
              isAnimationActive={animate}
              animationDuration={animDuration}
            >
              {data.map((row) => (
                <Cell key={row.id} fill={row.color} />
              ))}
            </Pie>
            <Tooltip content={<AnalyticsPrivacyTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center text-sm font-semibold">
          {formatEUR(total)}
          <span className="block text-[10px] font-normal text-slate-500">total</span>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-xs">
        {data.slice(0, 6).map((row) => {
          const pct = totalNumber > 0 ? (row.amountNumber / totalNumber) * 100 : 0;
          return (
            <li key={row.id} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
              <span className="min-w-0 flex-1 truncate">{row.name}</span>
              <span className="tabular-nums text-slate-600">{formatEUR(row.amount)}</span>
              <span className="w-12 text-right tabular-nums text-slate-500">{pct.toFixed(0)}%</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MobileBudgetList({ rows }: { rows: Analytics["budgets"] }) {
  if (!rows.length) {
    return (
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-slate-500 shadow-[var(--shadow-card)]">
        Sem limites orçamentais configurados para o mês atual.
      </section>
    );
  }

  return (
    <section
      data-testid="mobile-budget-list"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-base font-semibold">Orçamentos</h2>
      <ul className="mt-3 space-y-4">
        {rows.map((row) => {
          const state = budgetUtilizationState(row.utilizationPercent);
          const barColor =
            state === "over" ? "bg-rose-500" : state === "approaching" ? "bg-amber-500" : "bg-emerald-500";
          const pct = row.utilizationPercent ?? 0;
          return (
            <li key={row.categoryId}>
              <div className="flex items-start justify-between gap-2 text-sm">
                <p className="font-medium">{row.categoryName}</p>
                <span
                  className={`text-xs font-semibold ${
                    state === "over" ? "text-rose-600" : state === "approaching" ? "text-amber-700" : "text-emerald-700"
                  }`}
                >
                  {budgetUtilizationLabel(state)}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {formatEUR(row.spentAmount)} / {formatEUR(row.limitAmount)}
                {row.utilizationPercent != null ? ` (${row.utilizationPercent.toFixed(0)}%)` : ""}
              </p>
              <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full ${barColor}`}
                  style={{ width: `${Math.min(pct, 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function MobilePatrimonyCard({
  analytics,
  animate,
  animDuration,
}: {
  analytics: Analytics;
  animate: boolean;
  animDuration: number;
}) {
  const snapshots = analytics.patrimonySnapshots;
  const hasHistory = snapshots.length >= 2;
  const latest = snapshots.at(-1);
  const assetsN = latest ? Math.max(0, Number(latest.assets)) : 0;
  const liabilitiesN = latest ? Math.max(0, Number(latest.liabilities)) : 0;
  const donutRows =
    latest && assetsN + liabilitiesN > 0
      ? [
          { name: "Ativos", value: assetsN, color: "#2f8df7" },
          { name: "Passivos", value: liabilitiesN, color: "#94a3b8" },
        ].filter((row) => row.value > 0)
      : [];

  return (
    <section data-testid="mobile-patrimony-card" className="mobile-analytics__fintech-card">
      <h2 className="mobile-analytics__hero-label">Ativos totais</h2>
      <div className="mobile-analytics__patrimony-row mt-2">
        <div className="min-w-0">
          <p className="mobile-analytics__card-value">{latest ? formatEUR(latest.netWorth) : "Sem snapshots"}</p>
          <p className="mt-1 text-xs text-slate-500">Património líquido (último registo)</p>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-300">
            Investimentos manuais: {formatEUR(analytics.investments.currentStandaloneValue)}
            {analytics.investments.positionCount > 0
              ? ` · ${analytics.investments.positionCount} posições`
              : ""}
          </p>
        </div>
        {donutRows.length ? (
          <div className="mobile-analytics__donut shrink-0" role="img" aria-label="Ativos e passivos no último snapshot">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donutRows}
                  dataKey="value"
                  innerRadius="72%"
                  outerRadius="100%"
                  paddingAngle={2}
                  isAnimationActive={animate}
                  animationDuration={animDuration}
                >
                  {donutRows.map((row) => (
                    <Cell key={row.name} fill={row.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : null}
      </div>
      {!hasHistory ? (
        <p className="mt-3 text-xs text-slate-500">
          São necessários pelo menos dois registos reais para mostrar a evolução.
        </p>
      ) : (
        <h3 className="sr-only">Evolução do património líquido</h3>
      )}
      {hasHistory ? (
        <FintechAreaChart
          data={snapshots.map((row) => ({
            label: new Intl.DateTimeFormat("pt-PT", {
              month: "short",
              year: "2-digit",
              timeZone: "Europe/Lisbon",
            })
              .format(new Date(row.date))
              .replace(".", ""),
            netWorth: Number(row.netWorth),
          }))}
          dataKey="netWorth"
          paletteKey="cash"
          animate={animate}
          animDuration={animDuration}
          className="mt-3 h-28"
          summary="Evolução do património líquido"
        />
      ) : null}
      <Link href="/patrimonio" className="mt-3 inline-block text-sm font-semibold text-blue-600">
        Ver património
      </Link>
    </section>
  );
}

function MobileInsightsSection({
  insights,
  onShowAll,
}: {
  insights: Insight[];
  onShowAll: () => void;
}) {
  if (!insights.length) {
    return (
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-slate-500 shadow-[var(--shadow-card)]">
        Ainda não existem dados suficientes para gerar insights.
      </section>
    );
  }

  return (
    <section
      data-testid="mobile-insights-preview"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-base font-semibold">Insights para ti</h2>
      <InsightCards insights={insights.slice(0, 3)} />
      {insights.length > 3 ? (
        <button
          type="button"
          onClick={onShowAll}
          className="mt-4 w-full rounded-xl border border-[var(--border)] py-2.5 text-sm font-medium text-blue-600"
        >
          Ver todos os insights
        </button>
      ) : null}
    </section>
  );
}

function InsightCards({ insights }: { insights: Insight[] }) {
  const tone: Record<Insight["severity"], string> = {
    INFORMATION: "text-blue-600",
    POSITIVE: "text-emerald-600",
    ATTENTION: "text-amber-600",
    WARNING: "text-rose-600",
  };

  return (
    <ul className="mt-3 space-y-3">
      {insights.map((insight) => (
        <li
          key={insight.id}
          className="rounded-xl border border-[var(--border)] p-3"
          data-testid="financial-insight-item"
        >
          <p className={`text-xs font-semibold uppercase ${tone[insight.severity]}`}>{insight.severity}</p>
          <p className="mt-1 text-sm font-semibold">{insight.title}</p>
          <p className="mt-1 text-xs text-slate-500">{insight.description}</p>
          {insight.evidence[0] ? <p className="mt-1 text-[11px] text-slate-400">Evidência: {insight.evidence[0]}</p> : null}
          {insight.linkHref ? (
            <Link href={insight.linkHref} className="mt-1 inline-block text-xs font-medium text-blue-600">
              Abrir detalhe
            </Link>
          ) : null}
          <InsightExplainButton insightId={insight.id} />
        </li>
      ))}
    </ul>
  );
}

function MobileHomologous({ analytics }: { analytics: Analytics }) {
  if (!analytics.comparison.homologous.available) {
    return (
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-sm text-slate-500 shadow-[var(--shadow-card)]">
        Sem movimentos realizados no período homólogo.
      </section>
    );
  }

  const rows = [
    { label: "Receitas", current: analytics.income, previous: analytics.comparison.homologous.income },
    { label: "Despesas", current: analytics.expense, previous: analytics.comparison.homologous.expense },
    { label: "Resultado económico", current: analytics.economicResult, previous: analytics.comparison.homologous.economicResult },
  ];

  return (
    <section
      data-testid="mobile-homologous"
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-base font-semibold">Comparação homóloga</h2>
      <ul className="mt-3 space-y-3 text-sm">
        {rows.map((row) => {
          const change = periodChangePercent(row.current, row.previous);
          return (
            <li key={row.label} className="flex items-center justify-between gap-2">
              <span>{row.label}</span>
              <div className="text-right">
                <span className="font-semibold tabular-nums">{formatEUR(row.current)}</span>
                <span className="block text-xs text-slate-500">
                  Anterior: {formatEUR(row.previous)}{" "}
                  {change == null ? "" : `(${change > 0 ? "+" : ""}${change.toFixed(1)}%)`}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}