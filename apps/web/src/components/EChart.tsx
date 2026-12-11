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
import { useEffect, useRef, useState } from "react";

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

/** Chart tokens (Monsoon Sky): Apple label greys, cyan water, sienna dryness. */
export const C = {
  text: "#1d1d1f",
  muted: "#515154",
  subtle: "#6e6e73",
  grid: "#e8e8e4",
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

/**
 * On phones a wide category-label column (e.g. strategy names) can leave the bars a few
 * pixels wide. Cap the left margin at 40 % of the chart and wrap the labels instead.
 */
function fitNarrow(option: ChartOption, width: number): ChartOption {
  const grid = option.grid as { left?: number } | undefined;
  const y = option.yAxis as
    | { type?: string; axisLabel?: Record<string, unknown> }
    | undefined;
  const cap = Math.round(width * 0.4);
  if (!width || !grid || typeof grid.left !== "number" || grid.left <= cap)
    return option;
  return {
    ...option,
    grid: { ...grid, left: cap },
    yAxis:
      y?.type === "category"
        ? {
            ...y,
            axisLabel: {
              ...y.axisLabel,
              width: cap - 12,
              overflow: "break",
              lineHeight: 14,
            },
          }
        : y,
  };
}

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
  // Width in 40 px steps: enough to re-fit label columns without re-rendering on every pixel.
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!el.current) return;
    const c = echarts.init(el.current, undefined, { renderer: "svg" });
    chart.current = c;
    const ro = new ResizeObserver(([e]) => {
      c.resize();
      setWidth(Math.round((e?.contentRect.width ?? 0) / 40) * 40);
    });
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
        // The real family, not "inherit": ECharts measures label widths with it.
        textStyle: { fontFamily: chartFont() },
        ...fitNarrow(option, width),
      },
      { notMerge: true },
    );
  }, [option, width]);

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

/** The page font stack (Hanken Grotesk + Hind Siliguri) as next/font named it. */
function chartFont() {
  if (typeof document === "undefined") return "sans-serif";
  const s = getComputedStyle(document.documentElement);
  return [
    s.getPropertyValue("--font-hanken"),
    s.getPropertyValue("--font-bengali"),
  ]
    .map((f) => f.trim())
    .filter(Boolean)
    .concat("sans-serif")
    .join(", ");
}
