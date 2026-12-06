"use client";

import {
  analogForecast,
  climatologyProbs,
  type OnsetForecast,
  onsetDensity,
  onsetQuantile,
  probFalseOnset,
  SEASON_LENGTH,
  type Season,
  scanOnset,
  seasonIndex,
  seasonOnsets,
  weeklyOnsetProbs,
} from "@monsoonsense/engine";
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
  Stat,
} from "@/components/ui";
import { dayIso, onsetParams, type SiteId, useSite } from "@/lib/data";
import { useLang } from "@/lib/i18n";

/** Same analog settings as the published backtest (packages/pipeline/src/backtest.ts). */
const ANALOG = { k: 10, jitter: 3, window: 30 };
type M = "analog" | "perfect15" | "evolving";

function weightedQuantile(xs: { x: number; w: number }[], q: number): number {
  const s = [...xs].sort((a, b) => a.x - b.x);
  const total = s.reduce((a, v) => a + v.w, 0);
  let acc = 0;
  for (const v of s) {
    acc += v.w;
    if (acc >= q * total) return v.x;
  }
  return s[s.length - 1]?.x ?? 0;
}

/** Cumulative onset probability by season day. */
function cdf(f: OnsetForecast): number[] {
  const out = new Array<number>(SEASON_LENGTH).fill(0);
  for (const m of f.members)
    if (m.onset !== null) out[m.onset] = (out[m.onset] as number) + m.weight;
  let a = 0;
  return out.map((p) => {
    a += p;
    return a;
  });
}

export function Forecast() {
  const { t } = useLang();
  const [site, setSite] = useState<SiteId>("rajshahi");
  const [year, setYear] = useState(2019);
  const [issue, setIssue] = useState(seasonIndex("06-08"));
  const { data, error } = useSite(site);
  return (
    <div>
      <PageHeader
        eyebrow="02 · Onset intelligence"
        title={t("fcTitle")}
        body={t("fcBody")}
      />
      <div className="mb-6">
        <SitePicker value={site} onChange={setSite} />
      </div>
      {!data ? (
        <Loading error={error} />
      ) : (
        <ForecastBody
          seasons={data.seasons}
          site={site}
          year={year}
          setYear={setYear}
          issue={issue}
          setIssue={setIssue}
        />
      )}
    </div>
  );
}

function ForecastBody({
  seasons,
  site,
  year,
  setYear,
  issue,
  setIssue,
}: {
  seasons: Season[];
  site: SiteId;
  year: number;
  setYear: (y: number) => void;
  issue: number;
  setIssue: (i: number) => void;
}) {
  const { t, num, date } = useLang();
  const [method, setMethod] = useState<M>("analog");
  const params = onsetParams(site);
  const first = seasons[0]?.year ?? 1981;
  const last = seasons[seasons.length - 1]?.year ?? 2025;
  const y = Math.min(last, Math.max(first, year));
  const target = seasons.find((s) => s.year === y) as Season;
  const lib = useMemo(() => seasons.filter((s) => s.year !== y), [seasons, y]);

  const result = useMemo(() => {
    const analog = analogForecast(target, lib, issue, params, ANALOG);
    const perfect = analogForecast(target, lib, issue, params, {
      ...ANALOG,
      perfectLead: 15,
    });
    const libOnsets = seasonOnsets(lib, params);
    // Evolving expectations: climatology conditioned on "no onset confirmable yet".
    // An onset needs LWS + check-window days of observations before it is known.
    const knownNotBefore = issue - params.lws - params.checkWindow;
    const evolvingWeekly = climatologyProbs(
      libOnsets,
      issue,
      4,
      knownNotBefore,
    );
    const dens = onsetDensity(libOnsets);
    const before = dens
      .slice(0, Math.max(0, knownNotBefore))
      .reduce((a, b) => a + b, 0);
    const rest = 1 - before;
    const evolvingCdf: number[] = [];
    let acc = 0;
    for (let d = 0; d < SEASON_LENGTH; d++) {
      if (d >= knownNotBefore) acc += dens[d] as number;
      evolvingCdf.push(rest > 0 ? acc / rest : 0);
    }
    const truth = scanOnset(
      target.rain,
      seasonIndex(params.searchStart),
      params,
    );
    return { analog, perfect, evolvingWeekly, evolvingCdf, truth };
  }, [target, lib, issue, params]);

  const xMin = Math.min(issue - 7, result.truth ?? issue);
  const xMax = Math.min(SEASON_LENGTH - 1, issue + 70);

  const cdfOption: ChartOption = useMemo(() => {
    const series = (
      name: string,
      values: number[],
      color: string,
      dashed = false,
    ) => ({
      name,
      type: "line",
      showSymbol: false,
      step: "end",
      data: values.slice(xMin, xMax + 1).map((p, i) => [xMin + i, p]),
      lineStyle: { color, width: 2, type: dashed ? "dashed" : "solid" },
      itemStyle: { color },
      emphasis: { focus: "series" },
    });
    return {
      grid: { left: 44, right: 20, top: 24, bottom: 32 },
      tooltip: {
        ...tooltipStyle,
        trigger: "axis",
        formatter: (
          ps: { seriesName: string; color: string; value: [number, number] }[],
        ) => {
          const d = ps[0]?.value[0] ?? 0;
          return `${date(dayIso(d, y))}<br/>${ps
            .map(
              (p) =>
                `<span style="color:${p.color}">●</span> ${p.seriesName}: <b>${num(p.value[1] * 100)}%</b>`,
            )
            .join("<br/>")}`;
        },
      },
      xAxis: {
        type: "value",
        min: xMin,
        max: xMax,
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
          ...series(t("mEvolving"), result.evolvingCdf, C.neutral, true),
          markLine: {
            symbol: "none",
            silent: true,
            data: [
              {
                xAxis: issue,
                lineStyle: { color: C.muted, width: 1 },
                label: {
                  formatter: t("issueDate"),
                  color: C.muted,
                  position: "insideEndTop",
                },
              },
              ...(result.truth !== null
                ? [
                    {
                      xAxis: result.truth,
                      lineStyle: { color: C.sun, width: 2 },
                      label: {
                        formatter: t("observedOnset"),
                        color: C.sun,
                        position: "insideEndBottom",
                      },
                    },
                  ]
                : []),
            ],
          },
        },
        series(t("mAnalog"), cdf(result.analog), C.rain),
        series(t("mPerfect"), cdf(result.perfect), C.aqua),
      ],
    };
  }, [result, issue, xMin, xMax, y, t, num, date]);

  const weekly =
    method === "evolving"
      ? result.evolvingWeekly
      : weeklyOnsetProbs(method === "analog" ? result.analog : result.perfect);
  const obsCat =
    result.truth === null
      ? 5
      : result.truth < issue
        ? 0
        : Math.min(5, 1 + Math.floor((result.truth - issue) / 7));
  const cats = useMemo(
    () => [
      t("before"),
      ...[1, 2, 3, 4].map((w) => `${t("week")} ${num(w)}`),
      t("later"),
    ],
    [t, num],
  );
  const weeklyOption: ChartOption = useMemo(
    () => ({
      grid: { left: 44, right: 12, top: 20, bottom: 40 },
      tooltip: {
        ...tooltipStyle,
        trigger: "item",
        formatter: (p: { name: string; value: number }) =>
          `${p.name}<br/><b>${num(p.value * 100)}%</b>`,
      },
      xAxis: {
        type: "category",
        data: cats,
        ...axisStyle,
        axisLabel: { ...axisStyle.axisLabel, interval: 0 },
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
          type: "bar",
          barWidth: "56%",
          data: weekly.map((p, i) => ({
            value: p,
            itemStyle: {
              color:
                method === "evolving"
                  ? C.neutral
                  : method === "analog"
                    ? C.rain
                    : C.aqua,
              borderRadius: [4, 4, 0, 0],
              borderColor: i === obsCat ? C.sun : "transparent",
              borderWidth: i === obsCat ? 2 : 0,
            },
          })),
          label: {
            show: true,
            position: "top",
            color: C.text,
            fontSize: 12,
            formatter: (p: { value: number }) =>
              p.value >= 0.05 ? `${num(p.value * 100)}%` : "",
          },
        },
      ],
    }),
    [weekly, method, obsCat, cats, num],
  );

  // Cumulative-rainfall fan from the analog members.
  const fanOption: ChartOption = useMemo(() => {
    const horizon = Math.min(45, SEASON_LENGTH - issue);
    const bySeason = new Map(lib.map((s) => [s.year, s]));
    const qs = [0.1, 0.25, 0.5, 0.75, 0.9];
    const bands: number[][] = qs.map(() => []);
    const cum = result.analog.members.map(() => 0);
    for (let d = 0; d < horizon; d++) {
      const pts = result.analog.members.map((m, j) => {
        const s = bySeason.get(m.year) as Season;
        const idx = Math.min(
          SEASON_LENGTH - 1,
          Math.max(0, issue + d + m.shift),
        );
        cum[j] = (cum[j] as number) + (s.rain[idx] as number);
        return { x: cum[j] as number, w: m.weight };
      });
      for (const [k, q] of qs.entries())
        bands[k]?.push(weightedQuantile(pts, q));
    }
    let o = 0;
    const observed = target.rain
      .slice(issue, issue + horizon)
      .map((r) => (o += r));
    const xs = Array.from({ length: horizon }, (_, d) => issue + d);
    const band = (lo: number[], hi: number[], color: string, name: string) => [
      {
        type: "line",
        stack: name,
        data: lo.map((v, i) => [xs[i], v]),
        showSymbol: false,
        lineStyle: { opacity: 0 },
        tooltip: { show: false },
        silent: true,
      },
      {
        name,
        type: "line",
        stack: name,
        data: hi.map((v, i) => [xs[i], v - (lo[i] as number)]),
        showSymbol: false,
        lineStyle: { opacity: 0 },
        areaStyle: { color },
        tooltip: { show: false },
        silent: true,
      },
    ];
    const [p10, p25, p50, p75, p90] = bands as [
      number[],
      number[],
      number[],
      number[],
      number[],
    ];
    return {
      grid: { left: 52, right: 16, top: 16, bottom: 32 },
      tooltip: {
        ...tooltipStyle,
        trigger: "axis",
        formatter: (ps: { seriesName: string; value: [number, number] }[]) => {
          const d = ps[0]?.value[0] ?? issue;
          const i = d - issue;
          return `${date(dayIso(d, y))}<br/>${t("observed")}: <b>${num(observed[i] ?? 0)} mm</b><br/>${t("analogMedian")}: <b>${num(p50[i] ?? 0)} mm</b><br/>${t("bandOuter")}: ${num(p10[i] ?? 0)}–${num(p90[i] ?? 0)} mm`;
        },
      },
      xAxis: {
        type: "value",
        min: issue,
        max: issue + horizon - 1,
        ...axisStyle,
        splitLine: { show: false },
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (v: number) => date(dayIso(v)),
        },
      },
      yAxis: { type: "value", name: "mm", ...axisStyle },
      series: [
        ...band(p10, p90, "rgba(11,111,168,0.14)", "outer"),
        ...band(p25, p75, "rgba(11,111,168,0.28)", "inner"),
        {
          name: t("analogMedian"),
          type: "line",
          data: p50.map((v, i) => [xs[i], v]),
          showSymbol: false,
          lineStyle: { color: C.rainSoft, width: 2, type: "dashed" },
        },
        {
          name: t("observed"),
          type: "line",
          data: observed.map((v, i) => [xs[i], v]),
          showSymbol: false,
          lineStyle: { color: C.sun, width: 2 },
        },
      ],
    };
  }, [result, lib, issue, target, y, t, num, date]);

  const f = method === "perfect15" ? result.perfect : result.analog;
  const pFalse = probFalseOnset(f);
  const q25 = onsetQuantile(f, 0.25);
  const q75 = onsetQuantile(f, 0.75);
  const p14 = (weekly[1] ?? 0) + (weekly[2] ?? 0);

  return (
    <div className="space-y-6">
      <Card>
        <div className="grid gap-6 md:grid-cols-[1fr_1fr_auto] md:items-end">
          <Slider
            label={t("year")}
            value={y}
            min={first}
            max={last}
            onChange={setYear}
            display={String(y)}
          />
          <Slider
            label={t("issueDate")}
            value={issue}
            min={seasonIndex("05-15")}
            max={seasonIndex("07-31")}
            onChange={setIssue}
            display={date(dayIso(issue, y))}
          />
          <Segmented
            label={t("method")}
            value={method}
            onChange={setMethod}
            options={[
              { value: "analog", label: t("mAnalog") },
              { value: "perfect15", label: t("mPerfect") },
              { value: "evolving", label: t("mEvolving") },
            ]}
          />
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          value={
            q25 !== null && q75 !== null
              ? `${date(dayIso(q25, y))} – ${date(dayIso(q75, y))}`
              : "—"
          }
          label={t("window50")}
          tone="rain"
          hint={method === "evolving" ? t("mAnalog") : undefined}
        />
        <Stat value={`${num(p14 * 100)}%`} label={t("pWithin14")} tone="aqua" />
        <Stat
          value={Number.isNaN(pFalse) ? "—" : `${num(pFalse * 100)}%`}
          label={t("falseGauge")}
          tone={pFalse > 0.4 ? "risk" : "dry"}
          hint={method === "evolving" ? t("mAnalog") : undefined}
        />
        <Stat
          value={
            result.truth !== null ? date(dayIso(result.truth, y)) : t("noOnset")
          }
          label={`${t("observedOnset")} (hindcast)`}
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Card
          title={t("cdfTitle")}
          action={
            <Legend
              items={[
                { color: C.rain, label: t("mAnalog") },
                { color: C.aqua, label: t("mPerfect") },
                { color: C.neutral, label: t("mEvolving"), dashed: true },
                { color: C.sun, label: t("observedOnset") },
              ]}
            />
          }
        >
          <EChart option={cdfOption} height={320} ariaLabel={t("cdfTitle")} />
        </Card>
        <Card
          title={t("weeklyTitle")}
          subtitle={`${t("method")}: ${t(method === "analog" ? "mAnalog" : method === "perfect15" ? "mPerfect" : "mEvolving")} · ▢ = ${t("observed")}`}
        >
          <EChart
            option={weeklyOption}
            height={320}
            ariaLabel={t("weeklyTitle")}
          />
        </Card>
      </div>

      <Card
        title={t("cumTitle")}
        action={
          <Legend
            items={[
              { color: C.sun, label: t("observed") },
              { color: C.rainSoft, label: t("analogMedian"), dashed: true },
              {
                color: "rgba(11,111,168,0.55)",
                label: `${t("bandInner")} / ${t("bandOuter")}`,
              },
            ]}
          />
        }
      >
        <EChart option={fanOption} height={260} ariaLabel={t("cumTitle")} />
      </Card>
      <div className="space-y-2 text-fg-subtle text-xs leading-relaxed">
        <p>{t("hindcastNote")}</p>
        <p>{t("perfectNote")}</p>
      </div>
    </div>
  );
}
