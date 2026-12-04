import { describe, expect, it } from "vitest";
import { prepareChartRows, seriesHasValues, yDomainPadding } from "@/components/insights/mobile-chart-utils";

describe("mobile chart utils", () => {
  it("duplica um único ponto para o Recharts renderizar série", () => {
    const rows = prepareChartRows([{ label: "jan", value: 10 }]);
    expect(rows).toHaveLength(2);
    expect(rows[1]?.value).toBe(10);
  });

  it("detecta séries sem valores", () => {
    expect(seriesHasValues([{ label: "a", v: 0 }], "v")).toBe(false);
    expect(seriesHasValues([{ label: "a", v: 1 }], "v")).toBe(true);
  });

  it("garante domínio mínimo quando tudo é zero", () => {
    expect(yDomainPadding(0, 0)).toEqual([0, 1]);
  });
});