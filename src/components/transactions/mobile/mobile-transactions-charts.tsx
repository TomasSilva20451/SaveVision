"use client";

import { useState, type ReactNode } from "react";

export function MobileTransactionsCharts({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="mt-6 md:hidden" aria-label="Análise do período">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-11 w-full items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-left text-sm font-semibold text-slate-800 shadow-[var(--shadow-card)] dark:text-slate-100"
        aria-expanded={open}
      >
        Ver análise do período
        <span aria-hidden className="text-slate-400">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open ? <div className="mt-4 space-y-4">{children}</div> : null}
    </section>
  );
}