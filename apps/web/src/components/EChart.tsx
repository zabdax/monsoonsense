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

/** Survey-sheet chart tokens: black lettering, cyan water, sienna dryness on the white sheet. */
export const C = {
  text: "#111111",
  muted: "#474747",
  subtle: "#666666",
  grid: "#e4e1d8",
  axis: "#111111",
  surface: "#ffffff",
  rain: "#0b6fa8",
  rainSoft: "#5fa5d3",
  aqua: "#00715f",
  dry: "#a64b1c",
  sun: "#b07d00",
  risk: "#b8322a",
  neutral: "#8a8478",
};

export const axisStyle = {
  axisLine: { lineStyle: { color: C.axis } },
  axisTick: { show: false },
  axisLabel: { color: C.muted, fontSize: 12, hideOverlap: true },
  splitLine: { lineStyle: { color: C.grid } },
  nameTextStyle: { color: C.muted, fontSize: 12 },
};

export const tooltipStyle = {
  backgroundColor: "rgba(251,251,248,0.82)",
  borderColor: "rgba(17,17,17,0.14)",
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: C.text, fontSize: 13 },
  extraCssText:
    "border-radius:12px;backdrop-filter:blur(14px) saturate(180%);-webkit-backdrop-filter:blur(14px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.7),0 2px 6px -1px rgba(17,17,17,.14),0 12px 28px -6px rgba(17,17,17,.18);",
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
