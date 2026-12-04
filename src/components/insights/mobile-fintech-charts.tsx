"use client";

import { useId, useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnalyticsPrivacyTooltip } from "@/components/insights/analytics-privacy-tooltip";
import {
  chartCurveForLength,
  mobileChartColor,
  prepareChartRows,
  seriesHasValues,
  yDomainPadding,
} from "@/components/insights/mobile-chart-utils";
import { usePrefersDark } from "@/components/insights/use-prefers-dark";
import { formatEUR } from "@/lib/finance/money";

type SeriesRow = { label: string } & Record<string, string | number | null>;

export function MobileChartEmpty({ message }: { message: string }) {
  return (
    <div className="mobile-analytics__chart-empty" aria-hidden>
      {message}
    </div>
  );
}

export function FintechAreaChart({
  data,
  dataKey,
  color,
  paletteKey,
  animate,
  animDuration,
  className = "mobile-analytics__chart",
  summary,
  showGrid = true,
  allowZeroLine = false,
}: {
  data: SeriesRow[];
  dataKey: string;
  color?: string;
  paletteKey?: "expense" | "income" | "cash" | "savings";
  animate: boolean;
  animDuration: number;
  className?: string;
  summary: string;
  showGrid?: boolean;
  allowZeroLine?: boolean;
}) {
  const dark = usePrefersDark();
  const stroke =
    color ?? (paletteKey ? mobileChartColor(paletteKey, dark) : mobileChartColor("expense", dark));
  const chartUid = useId().replace(/:/g, "");
  const rows = useMemo(() => prepareChartRows(data), [data]);
  const hasValues = seriesHasValues(rows, dataKey);

  if (!hasValues && !allowZeroLine) {
    return <MobileChartEmpty message="Sem dados neste intervalo." />;
  }

  const values = rows.map((row) => Number(row[dataKey] ?? 0));
  const [yMin, yMax] = yDomainPadding(Math.max(...values, 0), Math.min(...values, 0));
  const curve = chartCurveForLength(rows.length);
  const lastIndex = rows.length - 1;

  return (
    <div className={className} role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`fma-fill-${chartUid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity={0.38} />
              <stop offset="100%" stopColor={stroke} stopOpacity={0.04} />
            </linearGradient>
          </defs>
          {showGrid ? (
            <CartesianGrid strokeDasharray="4 6" vertical={false} stroke={mobileChartColor("grid", dark)} />
          ) : null}
          <XAxis dataKey="label" hide />
          <YAxis hide domain={[yMin, yMax]} />
          <Tooltip content={<AnalyticsPrivacyTooltip />} cursor={false} />
          <Area
            type={curve}
            dataKey={dataKey}
            stroke={stroke}
            strokeWidth={2.25}
            fill={`url(#fma-fill-${chartUid})`}
            isAnimationActive={animate}
            animationDuration={animDuration}
            animationEasing="ease-out"
            dot={(props) => {
              const { cx, cy, index } = props;
              if (cx == null || cy == null || index !== lastIndex) return null;
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={4.5}
                  fill={stroke}
                  stroke={mobileChartColor("dotRing", dark)}
                  strokeWidth={2}
                />
              );
            }}
            activeDot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FintechBarSpark({
  data,
  dataKey,
  color,
  paletteKey = "income",
  animate,
  animDuration,
  summary,
  className = "mobile-analytics__chart",
  allowZeroLine = false,
}: {
  data: SeriesRow[];
  dataKey: string;
  color?: string;
  paletteKey?: "expense" | "income" | "cash" | "savings";
  animate: boolean;
  animDuration: number;
  summary: string;
  className?: string;
  allowZeroLine?: boolean;
}) {
  const dark = usePrefersDark();
  const fill =
    color ?? (paletteKey ? mobileChartColor(paletteKey, dark) : mobileChartColor("income", dark));
  const rows = useMemo(() => prepareChartRows(data), [data]);
  const hasValues = seriesHasValues(rows, dataKey);

  if (!hasValues && !allowZeroLine) {
    return <MobileChartEmpty message="Sem receitas neste intervalo." />;
  }

  const values = rows.map((row) => Number(row[dataKey] ?? 0));
  const [yMin, yMax] = yDomainPadding(Math.max(...values, 0), 0);

  return (
    <div className={className} role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 6" vertical={false} stroke={mobileChartColor("grid", dark)} />
          <XAxis dataKey="label" hide />
          <YAxis hide domain={[yMin, yMax]} />
          <Tooltip content={<AnalyticsPrivacyTooltip />} cursor={{ fill: "transparent" }} />
          <Bar
            dataKey={dataKey}
            fill={fill}
            radius={[3, 3, 0, 0]}
            isAnimationActive={animate}
            animationDuration={animDuration}
            animationEasing="ease-out"
            maxBarSize={22}
            minPointSize={2}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function NetFlowComparisonBars({
  income,
  expense,
  layout = "stacked",
}: {
  income: string;
  expense: string;
  layout?: "stacked" | "inline";
}) {
  const incomeN = Math.max(0, Number(income));
  const expenseN = Math.max(0, Number(expense));
  const max = Math.max(incomeN, expenseN, 1);
  const incomeH = Math.round((incomeN / max) * 100);
  const expenseH = Math.round((expenseN / max) * 100);

  const bars = (
    <div className="mobile-analytics__net-bars" aria-hidden>
      <div
        className="mobile-analytics__net-bar bg-emerald-500"
        style={{ height: `${Math.max(incomeH, incomeN > 0 ? 12 : 4)}%` }}
      />
      <div
        className="mobile-analytics__net-bar bg-rose-500"
        style={{ height: `${Math.max(expenseH, expenseN > 0 ? 12 : 4)}%` }}
      />
    </div>
  );

  const legend = (
    <div className="flex flex-col gap-1 text-[11px] tabular-nums">
      <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
        <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
        + {formatEUR(income)}
      </span>
      <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-300">
        <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden />
        − {formatEUR(expense)}
      </span>
    </div>
  );

  if (layout === "inline") {
    return (
      <div className="mobile-analytics__net-inline" aria-label="Comparação receitas e despesas no período">
        {legend}
        {bars}
      </div>
    );
  }

  return (
    <div className="space-y-2" aria-label="Comparação receitas e despesas no período">
      {bars}
      <div className="flex justify-center gap-6 text-[11px] tabular-nums">
        <span className="text-emerald-600 dark:text-emerald-400">+{formatEUR(income)}</span>
        <span className="text-rose-600 dark:text-rose-300">−{formatEUR(expense)}</span>
      </div>
    </div>
  );
}