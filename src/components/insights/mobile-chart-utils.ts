type LabeledRow = { label: string } & Record<string, string | number | null>;

export const MOBILE_CHART_COLORS = {
  expense: { light: "#334155", dark: "#f8fafc" },
  income: { light: "#2563eb", dark: "#93c5fd" },
  cash: { light: "#2563eb", dark: "#60a5fa" },
  savings: { light: "#059669", dark: "#34d399" },
  grid: { light: "rgb(148 163 184 / 0.22)", dark: "rgb(148 163 184 / 0.16)" },
  dotRing: { light: "#ffffff", dark: "#1e232e" },
} as const;

export function seriesHasValues(rows: LabeledRow[], key: string) {
  return rows.some((row) => Number(row[key] ?? 0) !== 0);
}

/** Recharts needs ≥2 pontos e domínio estável para séries curtas. */
export function prepareChartRows<T extends LabeledRow>(rows: T[]): T[] {
  if (rows.length === 0) return rows;
  if (rows.length >= 2) return rows;
  const point = rows[0]!;
  const padLabel = "\u00a0";
  return [{ ...point, label: padLabel }, point];
}

export function chartCurveForLength(length: number): "monotone" | "stepAfter" {
  return length >= 4 ? "stepAfter" : "monotone";
}

export function yDomainPadding(dataMax: number, dataMin = 0) {
  const max = Math.max(dataMax, dataMin, 0);
  if (max === 0) return [0, 1] as const;
  const min = Math.min(dataMin, 0);
  const span = max - min || max;
  return [min - span * 0.05, max + span * 0.12] as const;
}

export function mobileChartColor(palette: keyof typeof MOBILE_CHART_COLORS, dark: boolean) {
  const entry = MOBILE_CHART_COLORS[palette];
  return dark ? entry.dark : entry.light;
}