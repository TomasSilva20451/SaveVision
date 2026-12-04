"use client";

import { useRouter } from "next/navigation";

export function MonthFilterSelect({
  value,
  options,
  className,
}: {
  value: string;
  options: { value: string; label: string }[];
  className?: string;
}) {
  const router = useRouter();

  const applyPeriod = (select: HTMLSelectElement) => {
    const form = select.form;
    if (!form) return;
    const params = new URLSearchParams();
    for (const [key, field] of new FormData(form).entries()) {
      if (typeof field === "string" && field) params.set(key, field);
    }
    params.set("period", select.value);
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    router.push(nextUrl);
    router.refresh();
  };

  return (
    <select
      name="period"
      defaultValue={value}
      aria-label="Mês"
      className={className ?? "h-9 min-w-0 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"}
      onChange={(event) => applyPeriod(event.currentTarget)}
    >
      {value === "" ? <option value="">Intervalo personalizado</option> : null}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
