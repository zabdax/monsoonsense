"use client";

import { Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  axisStyle,
  C,
  type ChartOption,
  EChart,
  tooltipStyle,
} from "@/components/EChart";
import { Card, Legend, Loading, PageHeader, Segmented } from "@/components/ui";
import {
  type Backtest,
  SITE_IDS,
  siteMeta,
  useBacktest,
  type Verification,
} from "@/lib/data";
import { useLang } from "@/lib/i18n";

export function Validation() {
  const { t } = useLang();
  const { data, error } = useBacktest();
  return (
    <div>
      <PageHeader
        eyebrow="04 · Validation"
        title={t("valTitle")}
        body={t("valBody")}
      />
      {!data ? <Loading error={error} /> : <Body data={data} />}
    </div>
  );
}

export interface Row {
  label: string;
  value: number;
  lo: number;
  hi: number;
  color: string;
}

/** Dot-and-whisker skill plot (HTML, so it stays crisp and readable at any size). */
export function SkillPlot({ rows }: { rows: Row[] }) {
  const { num } = useLang();
  const lo = Math.min(-0.1, ...rows.map((r) => r.lo));
  const hi = Math.max(0.3, ...rows.map((r) => r.hi));
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const ticks = [lo, 0, hi / 2, hi].map((v) => Math.round(v * 100) / 100);
  return (
    <div className="space-y-4">
      {rows.map((r) => (
        <div
          key={r.label}
          className="grid grid-cols-[minmax(0,13rem)_1fr_4rem] items-center gap-3 text-sm"
        >
          <div className="truncate text-fg-muted text-xs">{r.label}</div>
          <div className="relative h-6">
            <div
              className="absolute inset-y-0 w-px bg-fg-subtle/60"
              style={{ left: x(0) }}
            />
            <div
              className="absolute top-1/2 h-0.5 -translate-y-1/2 rounded"
              style={{
                left: x(r.lo),
                width: `calc(${x(r.hi)} - ${x(r.lo)})`,
                background: r.color,
                opacity: 0.7,
              }}
            />
            <div
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink-850"
              style={{ left: x(r.value), background: r.color }}
              title={`${num(r.value * 100, 1)}% (90%: ${num(r.lo * 100, 1)} – ${num(r.hi * 100, 1)})`}
            />
          </div>
          <div className="text-right font-mono text-fg text-xs tabular-nums">
            {r.value >= 0 ? "+" : ""}
            {num(r.value * 100, 1)}%
          </div>
        </div>
      ))}
      <div className="grid grid-cols-[minmax(0,13rem)_1fr_4rem] gap-3">
        <div />
        <div className="relative h-4 font-mono text-[10px] text-fg-subtle">
          {ticks.map((v) => (
            <span
              key={v}
              className="absolute -translate-x-1/2"
              style={{ left: x(v) }}
            >
              {num(v * 100)}%
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function skillRows(
  v: Verification,
  key: "rpss" | "bss14",
  t: ReturnType<typeof useLang>["t"],
): Row[] {
  const s = v[key];
  return [
    {
      label: `${t("mAnalog")} · ${t("vsEvolving")}`,
      ...(s.analog.vsEvolving ?? { value: 0, lo: 0, hi: 0 }),
      color: C.rain,
    },
    {
      label: `${t("mAnalog")} · ${t("vsStatic")}`,
      ...s.analog.vsStatic,
      color: C.rain,
    },
    {
      label: `${t("mPerfect")} · ${t("vsEvolving")}`,
      ...(s.perfect15.vsEvolving ?? { value: 0, lo: 0, hi: 0 }),
      color: C.aqua,
    },
    {
      label: `${t("mPerfect")} · ${t("vsStatic")}`,
      ...s.perfect15.vsStatic,
      color: C.aqua,
    },
    {
      label: `${t("mEvolving")} · ${t("vsStatic")}`,
      ...s.evolving.vsStatic,
      color: C.neutral,
    },
  ];
}

function Body({ data }: { data: Backtest }) {
  const { t, num, lang, date } = useLang();
  const [score, setScore] = useState<"rpss" | "bss14">("rpss");
  const v = data.pooled.verification;

  const relOption: ChartOption = useMemo(() => {
    const series = (
      m: "analog" | "perfect15" | "evolving",
      name: string,
      color: string,
    ) => ({
      name,
      type: "line",
      symbol: "circle",
      symbolSize: (val: [number, number, number]) =>
        Math.max(8, Math.min(18, Math.sqrt(val[2]) * 1.6)),
      data: v.reliability[m]
        .filter((b) => b.meanForecast !== null && b.observedFrequency !== null)
        .map((b) => [b.meanForecast, b.observedFrequency, b.count]),
      lineStyle: { color, width: 2 },
      itemStyle: { color, borderColor: C.surface, borderWidth: 2 },
    });
    return {
      grid: { left: 52, right: 16, top: 16, bottom: 44 },
      tooltip: {
        ...tooltipStyle,
        trigger: "item",
        formatter: (p: {
          seriesName: string;
          value: [number, number, number];
        }) =>
          `${p.seriesName}<br/>${t("forecastProb")}: <b>${num(p.value[0] * 100)}%</b><br/>${t("observedFreq")}: <b>${num(p.value[1] * 100)}%</b><br/>n = ${num(p.value[2])}`,
      },
      xAxis: {
        type: "value",
        min: 0,
        max: 1,
        name: t("forecastProb"),
        nameLocation: "middle",
        nameGap: 28,
        ...axisStyle,
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (x: number) => `${x * 100}%`,
        },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 1,
        name: t("observedFreq"),
        nameLocation: "middle",
        nameGap: 38,
        ...axisStyle,
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (x: number) => `${x * 100}%`,
        },
      },
      series: [
        {
          type: "line",
          data: [
            [0, 0],
            [1, 1],
          ],
          showSymbol: false,
          silent: true,
          lineStyle: { color: C.subtle, type: "dashed", width: 1 },
          tooltip: { show: false },
        },
        series("evolving", t("mEvolving"), C.neutral),
        series("analog", t("mAnalog"), C.rain),
        series("perfect15", t("mPerfect"), C.aqua),
      ],
    };
  }, [v, t, num]);

  const sens = data.sensitivity;
  const baseNames: Record<string, string> = {
    fixed: t("sFixed"),
    threshold: t("sThreshold"),
    climMedian: t("sClim"),
    hanConfirmed: t("sHanConfirmed"),
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[1.2fr_1fr]">
        <Card
          title={
            score === "rpss"
              ? t("rpssTitle")
              : "Brier skill: onset within 14 days"
          }
          subtitle={`${t("rpssBody")} · ${num(v.cases)} ${t("cases")}`}
          action={
            <Segmented
              label="Score"
              value={score}
              onChange={setScore}
              options={[
                { value: "rpss", label: "RPSS" },
                { value: "bss14", label: "BSS" },
              ]}
            />
          }
        >
          <SkillPlot rows={skillRows(v, score, t)} />
        </Card>
        <Card
          title={t("reliabilityTitle")}
          subtitle={t("reliabilityBody")}
          action={
            <Legend
              items={[
                { color: C.rain, label: t("mAnalog") },
                { color: C.aqua, label: t("mPerfect") },
                { color: C.neutral, label: t("mEvolving") },
              ]}
            />
          }
        >
          <EChart
            option={relOption}
            height={320}
            ariaLabel={t("reliabilityTitle")}
          />
        </Card>
      </div>

      <Card title={t("perSite")}>
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-fg-subtle text-xs">
                <th className="px-2 py-2 font-medium">{t("site")}</th>
                <th className="px-2 py-2 text-right font-medium">
                  {t("cases")}
                </th>
                <th className="px-2 py-2 text-right font-medium">
                  RPSS {t("mAnalog")}
                </th>
                <th className="px-2 py-2 text-right font-medium">
                  RPSS {t("mPerfect")}
                </th>
                <th className="px-2 py-2 text-right font-medium">
                  Brier {t("mAnalog")}
                </th>
                <th className="px-2 py-2 text-right font-medium">
                  Δ {t("meanLoss")} vs {t("sFixed")}
                </th>
              </tr>
            </thead>
            <tbody>
              {SITE_IDS.map((id) => {
                const s = data.sites[id];
                const m = siteMeta(id);
                const d = s.decisions.forecast?.vsFixed;
                const pct = (x: number | undefined) =>
                  x === undefined
                    ? "—"
                    : `${x >= 0 ? "+" : ""}${num(x * 100, 1)}%`;
                return (
                  <tr key={id} className="border-white/[0.05] border-t">
                    <td className="px-2 py-2.5 text-fg">
                      {lang === "bn" ? m.nameBn : m.name}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      {num(s.verification.cases)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      {pct(s.verification.rpss.analog.vsEvolving?.value)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      {pct(s.verification.rpss.perfect15.vsEvolving?.value)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      {num(s.verification.brier14.analog, 3)}
                    </td>
                    <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                      {d
                        ? `${d.mean > 0 ? "+" : ""}${num(d.mean)} [${num(d.lo)}, ${num(d.hi)}]`
                        : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[11px] text-fg-subtle">
          RPSS vs {t("mEvolving")}. Δ loss in {t("kgha")}, negative = forecast
          better; [90% year-bootstrap interval].
        </p>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title={t("sensTitle")} subtitle={t("sensBody")}>
          <p className="mb-3 text-fg-muted text-xs">{t("winRate")}:</p>
          <div className="space-y-3">
            {Object.keys(sens.forecastWinRate).map((k) => (
              <div key={k}>
                <div className="mb-1 text-fg text-xs">{baseNames[k] ?? k}</div>
                {[
                  {
                    w: sens.forecastWinRate[k] ?? 0,
                    label: "p* = 0.5",
                    c: "bg-rain",
                  },
                  {
                    w: sens.forecastLooWinRate[k] ?? 0,
                    label: t("looForecast"),
                    c: "bg-aqua",
                  },
                ].map((r) => (
                  <div
                    key={r.label}
                    className="mb-1 grid grid-cols-[9rem_1fr_3rem] items-center gap-2"
                  >
                    <span className="truncate text-[11px] text-fg-subtle">
                      {r.label}
                    </span>
                    <div className="h-2 rounded-full bg-ink-700">
                      <div
                        className={`h-2 rounded-full ${r.c}`}
                        style={{ width: `${r.w * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-mono text-fg text-xs">
                      {num(r.w * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
        <Card title={t("decisionValueTitle")} subtitle={t("decisionValueBody")}>
          <div className="space-y-3">
            {sens.byYieldDeclineDate.map((band) => (
              <div
                key={band.from}
                className="grid grid-cols-[10rem_1fr_3rem] items-center gap-2"
              >
                <span className="text-fg-muted text-xs">
                  {t("yieldDecline")} {date(`2001-${band.from}`)}–
                  {date(`2001-${band.to}`)}
                </span>
                <div className="h-2 rounded-full bg-ink-700">
                  <div
                    className="h-2 rounded-full bg-aqua"
                    style={{ width: `${band.forecastLooBeatsFixed * 100}%` }}
                  />
                </div>
                <span className="text-right font-mono text-fg text-xs">
                  {num(band.forecastLooBeatsFixed * 100)}%
                </span>
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-sun/30 bg-sun/[0.06] p-4">
            <p className="font-medium text-sm text-sun">{t("findingTitle")}</p>
            <p className="mt-1 text-fg-muted text-sm leading-relaxed">
              {t("findingBody")}
            </p>
          </div>
        </Card>
        <Card title={t("canTitle")} className="lg:col-span-2">
          <div className="grid gap-5 sm:grid-cols-2">
            <ul className="space-y-3 text-sm">
              {(["can1", "can2", "can3"] as const).map((k) => (
                <li key={k} className="flex gap-2.5 text-fg">
                  <Check className="mt-0.5 size-4 shrink-0 text-aqua" />
                  {t(k)}
                </li>
              ))}
            </ul>
            <ul className="space-y-3 text-sm">
              {(["cannot1", "cannot2", "cannot3"] as const).map((k) => (
                <li key={k} className="flex gap-2.5 text-fg-muted">
                  <X className="mt-0.5 size-4 shrink-0 text-dry" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
    </div>
  );
}
