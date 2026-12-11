"use client";

import {
  DEFAULT_CROP,
  DEFAULT_FARM,
  type FarmParams,
  runDecisions,
  type Season,
  STRATEGIES,
  type StrategyId,
  summarize,
  type Variety,
} from "@monsoonsense/engine";
import clsx from "clsx";
import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import {
  axisStyle,
  C,
  type ChartOption,
  EChart,
  tooltipStyle,
} from "@/components/EChart";
import {
  Card,
  Legend,
  Loading,
  PageHeader,
  Segmented,
  SitePicker,
  Slider,
} from "@/components/ui";
import {
  type Backtest,
  type DecisionSummary,
  dayIso,
  onsetParams,
  type SiteBacktest,
  type SiteId,
  useBacktest,
  useSite,
} from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";

const NAMES: Record<StrategyId, TKey> = {
  fixed: "sFixed",
  threshold: "sThreshold",
  climMedian: "sClim",
  hanConfirmed: "sHanConfirmed",
  forecast: "sForecast",
  calendarForecast: "sCalForecast",
  forecastPerfect15: "sPerfect",
  hanHindsight: "sHindsight",
};
const ORDER = [...STRATEGIES];
const BOUND: StrategyId[] = ["forecastPerfect15", "hanHindsight"];

interface Knobs {
  pStar: number;
  percolation: number;
  soak: number;
  latePenalty: number;
  resowCost: number;
  threshold: number;
  variety: Variety;
}
const DEFAULT_KNOBS: Knobs = {
  variety: DEFAULT_CROP.variety,
  pStar: 0.5,
  percolation: DEFAULT_FARM.water.percolation,
  soak: DEFAULT_FARM.water.soak ?? 100,
  latePenalty: DEFAULT_FARM.latePenalty,
  resowCost: DEFAULT_FARM.resowCost,
  threshold: DEFAULT_FARM.water.transplantThreshold,
};

export function DecisionLab() {
  const { t } = useLang();
  const [site, setSite] = useState<SiteId>("rajshahi");
  const s = useSite(site);
  const b = useBacktest();
  return (
    <div>
      <PageHeader
        eyebrow="03 · Decision lab"
        title={t("dlTitle")}
        body={t("dlBody")}
      />
      <div className="mb-6">
        <SitePicker value={site} onChange={setSite} />
      </div>
      {!s.data || !b.data ? (
        <Loading error={s.error ?? b.error} />
      ) : (
        <LabBody seasons={s.data.seasons} site={site} backtest={b.data} />
      )}
    </div>
  );
}

function LabBody({
  seasons,
  site,
  backtest,
}: {
  seasons: Season[];
  site: SiteId;
  backtest: Backtest;
}) {
  const { t, num, date } = useLang();
  const [k, setK] = useState<Knobs>(DEFAULT_KNOBS);
  const [year, setYear] = useState(2019);
  const set = (p: Partial<Knobs>) => setK((o) => ({ ...o, ...p }));
  const bt = backtest.sites[site];
  const from = backtest.config.readinessFrom;

  const farm: FarmParams = useMemo(
    () => ({
      ...DEFAULT_FARM,
      water: {
        ...DEFAULT_FARM.water,
        percolation: k.percolation,
        soak: k.soak,
        transplantThreshold: k.threshold,
      },
      latePenalty: k.latePenalty,
      resowCost: k.resowCost,
      crop: { ...DEFAULT_CROP, variety: k.variety },
    }),
    [k],
  );
  const outcomes = useMemo(
    () =>
      runDecisions(
        seasons,
        onsetParams(site),
        farm,
        bt.readiness,
        from,
        k.pStar,
        bt.climMedianLoo,
      ),
    [seasons, site, farm, bt, from, k.pStar],
  );
  const summary = useMemo(
    () =>
      Object.fromEntries(
        STRATEGIES.map((id) => [id, summarize(outcomes[id])]),
      ) as Record<StrategyId, ReturnType<typeof summarize>>,
    [outcomes],
  );

  const lossOption: ChartOption = useMemo(
    () => ({
      grid: { left: 210, right: 40, top: 10, bottom: 34 },
      tooltip: {
        ...tooltipStyle,
        trigger: "axis",
        axisPointer: {
          type: "shadow",
          shadowStyle: { color: "rgba(14,134,200,0.06)" },
        },
        formatter: (
          ps: { name: string; seriesName: string; value: number }[],
        ) =>
          `${ps[0]?.name ?? ""}<br/>${ps.map((p) => `${p.seriesName}: <b>${num(p.value)} ${t("kgha")}</b>`).join("<br/>")}`,
      },
      xAxis: {
        type: "value",
        name: t("kgha"),
        nameLocation: "middle",
        nameGap: 24,
        ...axisStyle,
      },
      yAxis: {
        type: "category",
        inverse: true,
        data: ORDER.map((id) => t(NAMES[id])),
        ...axisStyle,
        axisLabel: { ...axisStyle.axisLabel, color: C.text, fontSize: 12 },
      },
      series: [
        {
          name: t("meanLoss"),
          type: "bar",
          barWidth: 16,
          data: ORDER.map((id) => ({
            value: Math.round(summary[id].meanLoss),
            itemStyle: {
              color: BOUND.includes(id)
                ? "#cfcac0"
                : id === "forecast"
                  ? C.aqua
                  : C.rain,
              borderRadius: [0, 4, 4, 0],
            },
          })),
          label: {
            show: true,
            position: "right",
            color: C.text,
            fontSize: 11,
            formatter: (p: { value: number }) => num(p.value),
          },
        },
        {
          name: t("cvar"),
          type: "scatter",
          symbol: "diamond",
          symbolSize: 11,
          itemStyle: { color: C.dry, borderColor: C.surface, borderWidth: 2 },
          data: ORDER.map((id) => Math.round(summary[id].cvar10)),
        },
      ],
    }),
    [summary, t, num],
  );

  const yr =
    bt.readiness.find((r) => r.year === year) ??
    bt.readiness[bt.readiness.length - 1];
  const yi = seasons.findIndex((s) => s.year === yr?.year);
  const readinessOption: ChartOption = useMemo(() => {
    const xs = (yr?.analog ?? []).map((_, i) => from + i);
    const sowMarks = (
      ["forecast", "fixed", "hanConfirmed"] as StrategyId[]
    ).map((id, j) => {
      const o = outcomes[id][yi];
      return {
        xAxis: o?.sow ?? 0,
        lineStyle: {
          color: [C.aqua, C.rain, C.sun][j],
          width: 1.5,
          type: j === 0 ? "solid" : "dotted",
        },
        label: {
          formatter: t(NAMES[id]),
          color: [C.aqua, C.rainSoft, C.sun][j],
          position: "insideEndTop",
          fontSize: 10,
        },
      };
    });
    return {
      grid: { left: 44, right: 16, top: 24, bottom: 30 },
      tooltip: {
        ...tooltipStyle,
        trigger: "axis",
        formatter: (ps: { seriesName: string; value: [number, number] }[]) =>
          `${date(dayIso(ps[0]?.value[0] ?? from, yr?.year))}<br/>${ps.map((p) => `${p.seriesName}: <b>${num(p.value[1] * 100)}%</b>`).join("<br/>")}`,
      },
      xAxis: {
        type: "value",
        min: from,
        max: Math.max(from + 1, (xs[xs.length - 1] ?? from) + 25),
        ...axisStyle,
        splitLine: { show: false },
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (v: number) => date(dayIso(v)),
        },
      },
      yAxis: {
        type: "value",
        min: 0,
        max: 1,
        ...axisStyle,
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (v: number) => `${v * 100}%`,
        },
      },
      series: [
        {
          name: t("mAnalog"),
          type: "line",
          showSymbol: false,
          data: (yr?.analog ?? []).map((p, i) => [xs[i], p]),
          lineStyle: { color: C.aqua, width: 2 },
          markLine: {
            symbol: "none",
            silent: true,
            data: [
              {
                yAxis: k.pStar,
                lineStyle: { color: C.muted, type: "dashed" },
                label: { formatter: "p*", color: C.muted },
              },
              ...sowMarks,
            ],
          },
        },
        {
          name: t("mPerfect"),
          type: "line",
          showSymbol: false,
          data: (yr?.perfect15 ?? []).map((p, i) => [xs[i], p]),
          lineStyle: { color: C.neutral, width: 1.5, type: "dashed" },
        },
      ],
    };
  }, [yr, yi, from, outcomes, k.pStar, t, num, date]);

  const maxLoss = Math.max(
    1,
    ...STRATEGIES.flatMap((id) => outcomes[id].map((o) => o.loss)),
  );

  return (
    <div className="grid gap-6 xl:grid-cols-[300px_1fr]">
      <aside className="space-y-4 xl:sticky xl:top-24 xl:self-start">
        <Card
          title={t("assumptions")}
          action={
            <button
              type="button"
              onClick={() => setK(DEFAULT_KNOBS)}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-fg-muted text-xs hover:text-fg"
            >
              <RotateCcw className="size-3.5" /> {t("resetDefaults")}
            </button>
          }
        >
          <div className="space-y-5">
            <div>
              <p className="mb-2 text-fg-muted text-sm">{t("variety")}</p>
              <Segmented
                label={t("variety")}
                value={k.variety}
                onChange={(v) => set({ variety: v })}
                options={[
                  { value: "sensitive", label: t("varSensitive") },
                  { value: "insensitive", label: t("varInsensitive") },
                ]}
              />
            </div>
            <Slider
              label={t("pStar")}
              value={k.pStar}
              min={0.1}
              max={0.9}
              step={0.05}
              onChange={(v) => set({ pStar: v })}
              display={num(k.pStar, 2)}
            />
            <Slider
              label={t("percolation")}
              value={k.percolation}
              min={0.5}
              max={6}
              step={0.5}
              onChange={(v) => set({ percolation: v })}
              display={num(k.percolation, 1)}
            />
            <Slider
              label={t("soak")}
              value={k.soak}
              min={0}
              max={250}
              step={10}
              onChange={(v) => set({ soak: v })}
              display={num(k.soak)}
            />
            <Slider
              label={t("threshold")}
              value={k.threshold}
              min={10}
              max={60}
              step={5}
              onChange={(v) => set({ threshold: v })}
              display={num(k.threshold)}
            />
            <Slider
              label={t("latePenalty")}
              value={k.latePenalty}
              min={20}
              max={110}
              step={5}
              onChange={(v) => set({ latePenalty: v })}
              display={num(k.latePenalty)}
            />
            <Slider
              label={t("resowCost")}
              value={k.resowCost}
              min={0}
              max={500}
              step={25}
              onChange={(v) => set({ resowCost: v })}
              display={num(k.resowCost)}
            />
          </div>
          <p className="mt-5 text-[11px] text-fg-subtle leading-relaxed">
            {t("assumptionsNote")} {t("modelNote")}
          </p>
        </Card>
      </aside>

      <div className="min-w-0 space-y-6">
        <div className="rounded-[14px] border border-sun bg-[#fbf3dd] p-5">
          <p className="font-medium text-sm text-sun">{t("findingTitle")}</p>
          <p className="mt-1 text-fg-muted text-sm leading-relaxed">
            {t("findingBody")}
          </p>
        </div>
        <Card
          title={t("lossChart")}
          subtitle={t("boundNote")}
          action={
            <Legend
              items={[
                { color: C.rain, label: t("meanLoss") },
                { color: C.aqua, label: t("sForecast") },
                { color: C.dry, label: `◆ ${t("cvar")}` },
              ]}
            />
          }
        >
          <EChart option={lossOption} height={320} ariaLabel={t("lossChart")} />
        </Card>

        <TunedCard bt={bt} />

        <Card title={t("strategy")}>
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-fg-subtle text-xs">
                  <th className="px-2 py-2 font-medium">{t("strategy")}</th>
                  <th className="px-2 py-2 text-right font-medium">
                    {t("meanLoss")}
                  </th>
                  <th className="px-2 py-2 text-right font-medium">CVaR 10%</th>
                  <th className="px-2 py-2 text-right font-medium">
                    {t("failure")}
                  </th>
                  <th className="px-2 py-2 text-right font-medium">
                    {t("resow")}
                  </th>
                  <th className="px-2 py-2 text-right font-medium">
                    {t("transplantDate")}
                  </th>
                </tr>
              </thead>
              <tbody>
                {ORDER.map((id) => {
                  const s = summary[id];
                  return (
                    <tr
                      key={id}
                      className={clsx(
                        "border-rule border-t",
                        BOUND.includes(id) && "text-fg-subtle",
                        id === "forecast" && "bg-aqua/[0.06]",
                      )}
                    >
                      <td className="px-2 py-2.5">{t(NAMES[id])}</td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                        {num(s.meanLoss)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                        {num(s.cvar10)}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                        {num(s.failureRate * 100)}%
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                        {num(s.resowRate * 100)}%
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                        {s.meanTransplant !== null
                          ? date(dayIso(Math.round(s.meanTransplant)))
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card
          title={t("seasonGrid")}
          subtitle={`${seasons[0]?.year}–${seasons[seasons.length - 1]?.year} · ${t("kgha")}`}
        >
          <div className="overflow-x-auto">
            <div className="min-w-[720px] space-y-1">
              {ORDER.map((id) => (
                <div key={id} className="flex items-center gap-2">
                  <div className="w-44 shrink-0 truncate text-fg-muted text-xs">
                    {t(NAMES[id])}
                  </div>
                  <div className="flex flex-1 gap-[2px]">
                    {outcomes[id].map((o, i) => {
                      const v = o.loss / maxLoss;
                      const yrI = seasons[i]?.year ?? 0;
                      return (
                        <button
                          type="button"
                          key={yrI}
                          onClick={() => setYear(yrI)}
                          title={`${yrI}: ${num(o.loss)} ${t("kgha")}${o.failure ? ` · ${t("failure")}` : ""}${o.resows ? ` · ${t("resow")} ×${o.resows}` : ""}`}
                          className={clsx(
                            "h-5 flex-1 transition hover:ring-1 hover:ring-fg",
                            yrI === yr?.year && "ring-1 ring-sun",
                          )}
                          style={{
                            background:
                              o.loss === 0
                                ? "#e4e1d8"
                                : `rgba(166,75,28,${0.18 + 0.82 * v})`,
                          }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="flex items-center gap-2 pt-1">
                <div className="w-44 shrink-0" />
                <div className="flex flex-1 justify-between font-mono text-[10px] text-fg-subtle">
                  <span>{seasons[0]?.year}</span>
                  <span>{seasons[Math.floor(seasons.length / 2)]?.year}</span>
                  <span>{seasons[seasons.length - 1]?.year}</span>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card
          title={`${t("readinessTitle")} · ${yr?.year ?? ""}`}
          subtitle={t("readinessBody")}
        >
          <div className="mb-4 max-w-sm">
            <Slider
              label={t("year")}
              value={yr?.year ?? year}
              min={seasons[0]?.year ?? 1981}
              max={seasons[seasons.length - 1]?.year ?? 2025}
              onChange={setYear}
              display={String(yr?.year ?? year)}
            />
          </div>
          <EChart
            option={readinessOption}
            height={260}
            ariaLabel={t("readinessTitle")}
          />
        </Card>
      </div>
    </div>
  );
}

// Threshold rules versus the expected-loss rule (S-2), from the precomputed backtest at default assumptions.
// The expected-loss rule is too slow to rerun in the browser, so it lives only in this card.
const TUNED_ROWS = [
  { id: "fixed", name: "sFixed" },
  { id: "forecast", name: "sForecast" },
  { id: "forecastLoo", name: "sForecastTuned" },
  { id: "forecastPerfect15", name: "sPerfect" },
  { id: "forecastBayes", name: "sBayes" },
  { id: "forecastBayesPerfect15", name: "sBayesPerfect" },
] as const satisfies readonly { id: string; name: TKey }[];

function TunedCard({ bt }: { bt: SiteBacktest }) {
  const { t, num } = useLang();
  const rows = TUNED_ROWS.map((r) => ({ ...r, d: bt.decisions[r.id] })).filter(
    (r): r is typeof r & { d: DecisionSummary } => r.d !== undefined,
  );
  const dec = bt.decisions;
  const chosen = dec.forecastLoo?.pStarChosen ?? [];
  const counts = new Map<number, number>();
  for (const p of chosen) counts.set(p, (counts.get(p) ?? 0) + 1);
  const [top, topN] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0] ?? [
    0, 0,
  ];
  const atEdge =
    chosen.filter((p) => p <= 0.1 || p >= 0.9).length >= 0.9 * chosen.length;
  const sameAsPerfect =
    dec.forecast !== undefined &&
    dec.forecastPerfect15 !== undefined &&
    Math.abs(dec.forecast.meanLoss - dec.forecastPerfect15.meanLoss) < 0.5;
  const maxLoss = Math.max(1, ...rows.map((r) => r.d.meanLoss));

  return (
    <Card title={t("tunedTitle")} subtitle={t("tunedBody")}>
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead>
            <tr className="text-left text-fg-subtle text-xs">
              <th className="px-2 py-2 font-medium">{t("strategy")}</th>
              <th className="px-2 py-2 font-medium">{t("meanLoss")}</th>
              <th className="px-2 py-2 text-right font-medium">CVaR 10%</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className={clsx(
                  "border-rule border-t",
                  r.id === "forecastBayes" && "bg-aqua/[0.06] font-medium",
                  r.id.endsWith("Perfect15") && "text-fg-subtle",
                )}
              >
                <td className="px-2 py-2.5">
                  {t(r.name)}
                  {r.id === "forecastLoo" && chosen.length > 0 && (
                    <span className="ml-2 text-fg-subtle text-xs">
                      {t("tunedChosen")} {num(top, 2)} · {num(topN)}/
                      {num(chosen.length)} {t("tunedYears")}
                    </span>
                  )}
                </td>
                <td className="px-2 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="w-32 shrink-0">
                      <div
                        className="h-2 rounded-sm bg-aqua/70"
                        style={{
                          width: `${(r.d.meanLoss / maxLoss) * 100}%`,
                          minWidth: 2,
                        }}
                      />
                    </div>
                    <span className="font-mono tabular-nums">
                      {num(r.d.meanLoss)}
                    </span>
                  </div>
                </td>
                <td className="px-2 py-2.5 text-right font-mono tabular-nums">
                  {num(r.d.cvar10)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(sameAsPerfect || atEdge) && (
        <div className="mt-4 space-y-3">
          {sameAsPerfect && (
            <Callout title={t("tunedSameTitle")} body={t("tunedSameBody")} />
          )}
          {atEdge && (
            <Callout title={t("tunedEdgeTitle")} body={t("tunedEdgeBody")} />
          )}
        </div>
      )}
    </Card>
  );
}

function Callout({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-[14px] border border-sun/30 bg-sun/[0.06] p-4">
      <p className="font-medium text-sm text-sun">{title}</p>
      <p className="mt-1 text-fg-muted text-sm leading-relaxed">{body}</p>
    </div>
  );
}
