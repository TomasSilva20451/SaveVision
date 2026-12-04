"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";

const MobileAnalyticsDashboard = dynamic(
  () =>
    import("@/components/insights/mobile-analytics-dashboard").then(
      (module) => module.MobileAnalyticsDashboard,
    ),
  {
    ssr: false,
    loading: () => (
      <div
        className="md:hidden min-h-[50vh] animate-pulse space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
        data-testid="mobile-analytics-skeleton"
        aria-busy
        aria-label="A carregar análises"
      >
        <div className="h-8 w-32 rounded-lg bg-slate-200/80 dark:bg-slate-700/60" />
        <div className="h-40 rounded-2xl bg-slate-200/70 dark:bg-slate-700/50" />
        <div className="h-28 rounded-2xl bg-slate-200/60 dark:bg-slate-700/40" />
      </div>
    ),
  },
);

export function MobileAnalyticsDashboardLazy(props: ComponentProps<typeof MobileAnalyticsDashboard>) {
  return <MobileAnalyticsDashboard {...props} />;
}