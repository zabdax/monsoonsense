"use client";

import {
  DEFAULT_FARM,
  SEASON_LENGTH,
  type Season,
  scanOnset,
  seasonIndex,
  simulatePonding,
  THRESHOLD_RULE,
} from "@monsoonsense/engine";
import { useCallback, useMemo, useState } from "react";
import { BangladeshMap } from "@/components/BangladeshMap";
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
  SitePicker,
  Slider,
  Stat,
} from "@/components/ui";
import { dayIso, onsetParams, type SiteId, useSite } from "@/lib/data";
import { useLang } from "@/lib/i18n";
import { GlobeExplorer } from "./GlobeExplorer";

const quantile = (xs: number[], q: number) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? Number.NaN;
};

export function Observatory() {
  const { t } = useLang();
  const [site, setSite] = useState<SiteId>("rajshahi");
  const [year, setYear] = useState(2023);
  const { data, error } = useSite(site);

  return (
    <div>
      <PageHeader
        eyebrow="01 · Observatory"
        title={t("obsTitle")}
        body={t("obsBody")}
      />
      <div className="mb-10">
        <GlobeExplorer />
      </div>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <SitePicker value={site} onChange={setSite} />
      </div>
      {!data ? (
        <Loading error={error} />
      ) : (
        <ObservatoryBody
          seasons={data.seasons}
          seasonsEra5={data.seasonsEra5}
          site={site}
          setSite={setSite}
          year={year}
          setYear={setYear}
        />
      )}
    </div>
  );
}

function ObservatoryBody({
  seasons,
  seasonsEra5,
  site,
  setSite,
  year,
  setYear,
}: {
  seasons: Season[];
  seasonsEra5: Season[];
  site: SiteId;
  setSite: (s: SiteId) => void;
  year: number;
  setYear: (y: number) => void;
}) {
  const { t, num, date } = useLang();
  const params = onsetParams(site);
  const start = seasonIndex(params.searchStart);
  const first = seasons[0]?.year ?? 1981;
  const last = seasons[seasons.length - 1]?.year ?? 2025;
  const y = Math.min(last, Math.max(first, year));
  const season = seasons.find((s) => s.year === y) as Season;

  const all = useMemo(
    () =>
      seasons.map((s, i) => {
        const falses: number[] = [];
        const han = scanOnset(s.rain, start, params, (k) => falses.push(k));
        const e = seasonsEra5[i] as Season;
        return {
          year: s.year,
          han,
          falses,
          threshold: scanOnset(s.rain, start, THRESHOLD_RULE),
          era5: scanOnset(e.rain, start, params),
        };
      }),
    [seasons, seasonsEra5, start, params],
  );
  const cur = all.find((a) => a.year === y);
  const ponding = useMemo(
    () => simulatePonding(season.rain, season.et0, DEFAULT_FARM.water),
    [season],
  );

  const hanDays = all.map((a) => a.han).filter((x): x is number => x !== null);
  const diffs = all
    .filter((a) => a.han !== null && a.threshold !== null)
    .map((a) => (a.han as number) - (a.threshold as number));
  const jjas = [seasonIndex("06-01"), seasonIndex("10-01")] as const;
  const wetFrac = (ss: Season[]) =>
    ss.reduce(
      (a, s) => a + s.rain.slice(...jjas).filter((x) => x >= 1).length,
      0,
    ) /
    (ss.length * (jjas[1] - jjas[0]));

  const xAxis = useMemo(
    () => ({
      type: "value" as const,
      min: 30,
      max: SEASON_LENGTH - 1,
      ...axisStyle,
      splitLine: { show: false },
      axisLabel: {
        ...axisStyle.axisLabel,
        formatter: (v: number) => date(dayIso(v)),
      },
    }),
    [date],
  );
  const dayTip = useCallback((v: number) => date(dayIso(v, y)), [date, y]);

  const rainOption: ChartOption = useMemo(() => {
    const marks: object[] = [];
    if (cur?.han != null)
      marks.push({
        xAxis: cur.han,
        lineStyle: { color: C.rainSoft, width: 2 },
        label: {
          formatter: t("hanRule"),
          color: C.text,
          position: "insideEndTop",
        },
      });
    if (cur?.threshold != null)
      marks.push({
        xAxis: cur.threshold,
        lineStyle: { color: C.dry, width: 2, type: "dashed" },
        label: {
          formatter: t("thresholdRule"),
          color: C.dry,
          position: "insideEndBottom",
        },
      });
    return {
      grid: { left: 44, right: 16, top: 28, bottom: 30 },
      tooltip: {
        ...tooltipStyle,
        trigger: "axis",
        axisPointer: { type: "line", lineStyle: { color: C.axis } },
        formatter: (ps: { value: [number, number] }[]) => {
          const p = ps[0];
          return p
            ? `${dayTip(p.value[0])}<br/><b>${num(p.value[1], 1)} mm</b>`
            : "";
        },
      },
      xAxis,
      yAxis: { type: "value", name: "mm/day", ...axisStyle },
      series: [
        {
          type: "bar",
          barWidth: 3,
          data: season.rain.map((r, i) => [i, r]),
          itemStyle: { color: C.rain, borderRadius: [2, 2, 0, 0] },
          markLine: { symbol: "none", silent: true, data: marks },
          markArea:
            cur?.han != null
              ? {
                  silent: true,
                  itemStyle: { color: "rgba(14,134,200,0.07)" },
                  data: [
                    [
                      { xAxis: cur.han + params.lws },
                      { xAxis: cur.han + params.lws + params.checkWindow },
                    ],
                  ],
                }
              : undefined,
        },
        {
          type: "scatter",
          symbol: "triangle",
          symbolSize: 11,
          symbolRotate: 180,
          itemStyle: { color: C.dry },
          data: (cur?.falses ?? []).map((i) => [
            i,
            Math.max(...season.rain) * 1.04,
          ]),
          tooltip: { show: false },
        },
      ],
    };
  }, [season, cur, params, t, num, xAxis, dayTip]);

  const pondOption: ChartOption = useMemo(
    () => ({
      grid: { left: 44, right: 16, top: 16, bottom: 30 },
      tooltip: {
        ...tooltipStyle,
        trigger: "axis",
        formatter: (ps: { value: [number, number] }[]) => {
          const p = ps[0];
          return p
            ? `${dayTip(p.value[0])}<br/><b>${num(p.value[1])} mm</b>`
            : "";
        },
      },
      xAxis,
      yAxis: { type: "value", name: "mm", max: 160, ...axisStyle },
      series: [
        {
          type: "line",
          showSymbol: false,
          data: ponding.map((p, i) => [i, p.depth]),
          lineStyle: { color: C.aqua, width: 2 },
          areaStyle: {
            color: {
              type: "linear",
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: "rgba(0,113,95,0.3)" },
                { offset: 1, color: "rgba(0,113,95,0.02)" },
              ],
            },
          },
          markLine: {
            symbol: "none",
            silent: true,
            data: [
              {
                yAxis: DEFAULT_FARM.water.transplantThreshold,
                lineStyle: { color: C.sun, type: "dashed" },
                label: {
                  formatter: t("transplantLine"),
                  color: C.sun,
                  position: "insideStartTop",
                },
              },
            ],
          },
        },
      ],
    }),
    [ponding, t, num, xAxis, dayTip],
  );

  const yMax =
    Math.max(130, ...hanDays, ...all.map((a) => a.threshold ?? 0)) + 6;
  const climOption: ChartOption = useMemo(
    () => ({
      grid: { left: 56, right: 16, top: 16, bottom: 30 },
      tooltip: {
        ...tooltipStyle,
        trigger: "item",
        formatter: (p: { seriesName: string; value: [number, number] }) =>
          `${p.value[0]} · ${p.seriesName}<br/><b>${date(dayIso(p.value[1], p.value[0]))}</b>`,
      },
      xAxis: {
        type: "value",
        min: first - 1,
        max: last + 1,
        ...axisStyle,
        splitLine: { show: false },
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (v: number) => String(v),
        },
      },
      yAxis: {
        type: "value",
        min: 40,
        max: yMax,
        inverse: true,
        ...axisStyle,
        axisLabel: {
          ...axisStyle.axisLabel,
          formatter: (v: number) => date(dayIso(v)),
        },
      },
      series: [
        {
          name: t("thresholdRule"),
          type: "scatter",
          symbol: "diamond",
          symbolSize: 8,
          itemStyle: { color: C.dry, opacity: 0.85 },
          data: all
            .filter((a) => a.threshold !== null)
            .map((a) => [a.year, a.threshold]),
        },
        {
          name: t("hanRule"),
          type: "scatter",
          symbolSize: (v: [number, number, number]) => (v[0] === y ? 14 : 9),
          data: all
            .filter((a) => a.han !== null)
            .map((a) => ({
              value: [a.year, a.han],
              itemStyle:
                a.falses.length > 0
                  ? {
                      color: "transparent",
                      borderColor: C.rainSoft,
                      borderWidth: 2,
                    }
                  : { color: C.rain, borderColor: C.surface, borderWidth: 2 },
            })),
        },
        {
          name: t("noOnset"),
          type: "scatter",
          symbol: "path://M0,0L10,10M10,0L0,10",
          symbolSize: 9,
          itemStyle: {
            color: "transparent",
            borderColor: C.risk,
            borderWidth: 2,
          },
          tooltip: {
            formatter: (p: { value: [number, number] }) =>
              `${p.value[0]} · ${t("noOnset")}`,
          },
          data: all.filter((a) => a.han === null).map((a) => [a.year, yMax]),
        },
      ],
    }),
    [all, first, last, y, t, date, yMax],
  );

  const firstFalse = cur?.falses[0];

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <Card
          title={`${t("dailyRain")} · ${y}`}
          subtitle={
            cur?.han != null
              ? `${t("hanRule")}: ${date(dayIso(cur.han, y))}${firstFalse !== undefined ? ` · ${t("falseOnset")}: ${date(dayIso(firstFalse, y))}` : ""}`
              : t("noOnset")
          }
          action={
            <Legend
              items={[
                { color: C.rainSoft, label: t("hanRule") },
                { color: C.dry, label: t("thresholdRule"), dashed: true },
                { color: C.dry, label: `▼ ${t("falseOnset")}` },
              ]}
            />
          }
        >
          <div className="mb-4 max-w-md">
            <Slider
              label={t("year")}
              value={y}
              min={first}
              max={last}
              onChange={setYear}
              display={String(y)}
            />
          </div>
          <EChart
            option={rainOption}
            height={260}
            ariaLabel={`${t("dailyRain")} ${y}`}
          />
        </Card>
        <Card
          title={t("ponding")}
          subtitle="FAO-56 ET0 · 15 cm bund · 2 mm/day percolation · 100 mm soaking"
        >
          <EChart option={pondOption} height={190} ariaLabel={t("ponding")} />
        </Card>
        <Card
          title={t("onsetClimTitle")}
          subtitle={t("onsetClimBody")}
          action={
            <Legend
              items={[
                { color: C.rain, label: t("hanRule"), hollow: false },
                { color: C.rainSoft, label: t("falseOnset"), hollow: true },
                { color: C.dry, label: t("thresholdRule") },
                { color: C.risk, label: `✕ ${t("noOnset")}` },
              ]}
            />
          }
        >
          <EChart
            option={climOption}
            height={300}
            ariaLabel={t("onsetClimTitle")}
          />
        </Card>
      </div>
      <aside className="space-y-4">
        <Card>
          <BangladeshMap selected={site} onSelect={setSite} />
        </Card>
        <div className="grid grid-cols-2 gap-3">
          <Stat
            value={date(dayIso(quantile(hanDays, 0.5)))}
            label={t("medianOnset")}
            tone="rain"
            hint={`IQR ${date(dayIso(quantile(hanDays, 0.25)))} – ${date(dayIso(quantile(hanDays, 0.75)))}`}
          />
          <Stat
            value={`${num((all.filter((a) => a.falses.length > 0).length / all.length) * 100)}%`}
            label={t("falseSeasons")}
            tone="dry"
          />
          <Stat
            value={`${num(quantile(diffs, 0.5))} ${t("days")}`}
            label={t("thresholdEarlier")}
            hint="median"
          />
          <Stat
            value={`${num(all.length)}`}
            label={t("year")}
            hint={`${first}–${last}`}
          />
        </div>
        <Card title={t("sourceCheck")}>
          <div className="space-y-3 text-sm">
            <p className="text-fg-muted text-xs">{t("wetDays")}</p>
            {[
              { label: "CHIRPS v2", v: wetFrac(seasons), c: "bg-rain" },
              { label: "ERA5", v: wetFrac(seasonsEra5), c: "bg-fg-subtle" },
            ].map((r) => (
              <div key={r.label}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-fg">{r.label}</span>
                  <span className="font-mono text-fg">{num(r.v * 100)}%</span>
                </div>
                <div className="h-2 bg-ink-700">
                  <div
                    className={`h-2 ${r.c}`}
                    style={{ width: `${r.v * 100}%` }}
                  />
                </div>
              </div>
            ))}
            <p className="text-fg-muted text-xs leading-relaxed">
              {t("sourceNote")}
            </p>
          </div>
        </Card>
      </aside>
    </div>
  );
}
