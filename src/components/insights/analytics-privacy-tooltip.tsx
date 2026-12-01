"use client";

import { formatEUR } from "@/lib/finance/money";

function privacyHidden(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("privacy-hidden");
}

type TooltipRow = { name?: string; value?: string | number; color?: string };

type AnalyticsTooltipProps = {
  active?: boolean;
  payload?: TooltipRow[];
  label?: string | number;
  valueFormatter?: (value: string) => string;
};

export function AnalyticsPrivacyTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: AnalyticsTooltipProps) {
  if (!active || !payload?.length) return null;
  const hidden = privacyHidden();
  const format = valueFormatter ?? ((value: string) => formatEUR(value));

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-slate-700 dark:text-slate-200">{label}</p>
      <ul className="mt-1 space-y-0.5">
        {payload.map((entry) => (
          <li key={String(entry.name)} className="text-slate-600 dark:text-slate-300">
            {entry.name}: {hidden ? "—" : format(String(entry.value ?? "0"))}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AnalyticsPrivacyPercentTooltip({ active, payload, label }: AnalyticsTooltipProps) {
  if (!active || !payload?.length) return null;
  const hidden = privacyHidden();

  return (
    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs shadow-md">
      <p className="font-medium text-slate-700 dark:text-slate-200">{label}</p>
      <ul className="mt-1 space-y-0.5">
        {payload.map((entry) => (
          <li key={String(entry.name)} className="text-slate-600 dark:text-slate-300">
            {entry.name}: {hidden ? "—" : `${Number(entry.value).toFixed(1)}%`}
          </li>
        ))}
      </ul>
    </div>
  );
}