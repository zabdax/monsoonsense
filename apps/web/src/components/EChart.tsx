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
  backgroundColor: "#ffffff",
  borderColor: "#111111",
  borderWidth: 1,
  padding: [8, 12],
  textStyle: { color: C.text, fontSize: 13 },
  extraCssText: "border-radius:0;box-shadow:0 4px 12px rgba(0,0,0,.12);",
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
