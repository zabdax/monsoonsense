"use client";

import { BarChart, LineChart, ScatterChart } from "echarts/charts";
import {
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
} from "echarts/components";
import type { EChartsType } from "echarts/core";
import * as echarts from "echarts/core";
import { SVGRenderer } from "echarts/renderers";
import { useEffect, useRef } from "react";

echarts.use([
  BarChart,
  LineChart,
  ScatterChart,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  TooltipComponent,
  SVGRenderer,
]);

/** Options are built per chart; ECharts validates them at runtime. */
export type ChartOption = Record<string, unknown>;

/** Dark-surface chart tokens (validated with the dataviz palette checker). */
export const C = {
  text: "#e8eefb",
  muted: "#9aa8c4",
  subtle: "#6b7a99",
  grid: "rgba(154,168,196,0.12)",
  axis: "rgba(154,168,196,0.35)",
  surface: "#0e1526",
  rain: "#338ced",
  rainSoft: "#84b9f3",
  aqua: "#00a888",
  dry: "#e76624",
  sun: "#d28e05",
  risk: "#eb6263",
  neutral: "#5d6b8a",
};

export const axisStyle = {
  axisLine: { lineStyle: { color: C.axis } },
  axisTick: { show: false },
  axisLabel: { color: C.muted, fontSize: 11, hideOverlap: true },
  splitLine: { lineStyle: { color: C.grid } },
  nameTextStyle: { color: C.muted, fontSize: 11 },
};

export const tooltipStyle = {
  backgroundColor: "rgba(10,16,32,0.96)",
  borderColor: "rgba(154,168,196,0.25)",
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: C.text, fontSize: 12 },
  extraCssText: "border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.4);",
};

export function EChart({
  option,
  height = 300,
  className,
  ariaLabel,
}: {
  option: ChartOption;
  height?: number;
  className?: string;
  ariaLabel: string;
}) {
  const el = useRef<HTMLDivElement>(null);
  const chart = useRef<EChartsType | null>(null);

  useEffect(() => {
    if (!el.current) return;
    const c = echarts.init(el.current, undefined, { renderer: "svg" });
    chart.current = c;
    const ro = new ResizeObserver(() => c.resize());
    ro.observe(el.current);
    return () => {
      ro.disconnect();
      c.dispose();
      chart.current = null;
    };
  }, []);

  useEffect(() => {
    chart.current?.setOption(
      {
        animationDuration: 500,
        animationDurationUpdate: 350,
        textStyle: { fontFamily: "inherit" },
        ...option,
      },
      { notMerge: true },
    );
  }, [option]);

  return (
    <div
      ref={el}
      role="img"
      aria-label={ariaLabel}
      className={className}
      style={{ height, width: "100%" }}
    />
  );
}
