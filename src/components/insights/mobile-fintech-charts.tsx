"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AnalyticsPrivacyTooltip } from "@/components/insights/analytics-privacy-tooltip";
import { formatEUR } from "@/lib/finance/money";

type SeriesRow = { label: string } & Record<string, string | number | null>;

export function FintechAreaChart({
  data,
  dataKey,
  color,
  animate,
  animDuration,
  className = "mobile-analytics__chart",
  summary,
}: {
  data: SeriesRow[];
  dataKey: string;
  color: string;
  animate: boolean;
  animDuration: number;
  className?: string;
  summary: string;
}) {
  const values = data.map((row) => Number(row[dataKey] ?? 0));
  if (!values.some((v) => v !== 0)) {
    return <p className="text-xs text-slate-500">Sem dados para este período.</p>;
  }

  const lastRow = data.at(-1);
  const lastY = lastRow ? Number(lastRow[dataKey] ?? 0) : 0;

  return (
    <div className={className} role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`fma-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" hide />
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip content={<AnalyticsPrivacyTooltip />} cursor={false} />
          <Area
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#fma-${dataKey})`}
            isAnimationActive={animate}
            animationDuration={animDuration}
            animationEasing="ease-out"
            dot={false}
            activeDot={false}
          />
          {lastRow ? (
            <ReferenceDot
              x={lastRow.label}
              y={lastY}
              r={5}
              fill={color}
              stroke="var(--surface)"
              strokeWidth={2}
              ifOverflow="extendDomain"
            />
          ) : null}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FintechBarSpark({
  data,
  dataKey,
  color,
  animate,
  animDuration,
  summary,
}: {
  data: SeriesRow[];
  dataKey: string;
  color: string;
  animate: boolean;
  animDuration: number;
  summary: string;
}) {
  const values = data.map((row) => Number(row[dataKey] ?? 0));
  if (!values.some((v) => v !== 0)) {
    return <p className="text-xs text-slate-500">Sem dados.</p>;
  }

  return (
    <div className="mobile-analytics__chart" role="img" aria-label={summary}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <XAxis dataKey="label" hide />
          <YAxis hide />
          <Tooltip content={<AnalyticsPrivacyTooltip />} cursor={{ fill: "transparent" }} />
          <Bar
            dataKey={dataKey}
            fill={color}
            radius={[3, 3, 0, 0]}
            isAnimationActive={animate}
            animationDuration={animDuration}
            animationEasing="ease-out"
            maxBarSize={28}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function NetFlowComparisonBars({
  income,
  expense,
}: {
  income: string;
  expense: string;
}) {
  const incomeN = Math.max(0, Number(income));
  const expenseN = Math.max(0, Number(expense));
  const max = Math.max(incomeN, expenseN, 1);
  const incomeH = Math.round((incomeN / max) * 100);
  const expenseH = Math.round((expenseN / max) * 100);

  return (
    <div className="space-y-2" aria-label="Comparação receitas e despesas no período">
      <div className="mobile-analytics__net-bars">
        <div
          className="mobile-analytics__net-bar bg-emerald-500"
          style={{ height: `${Math.max(incomeH, 8)}%` }}
        />
        <div
          className="mobile-analytics__net-bar bg-rose-500"
          style={{ height: `${Math.max(expenseH, 8)}%` }}
        />
      </div>
      <div className="flex justify-center gap-6 text-[11px] tabular-nums">
        <span className="text-emerald-600 dark:text-emerald-400">+{formatEUR(income)}</span>
        <span className="text-rose-600 dark:text-rose-300">−{formatEUR(expense)}</span>
      </div>
    </div>
  );
}