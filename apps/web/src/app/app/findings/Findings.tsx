"use client";

import { seasonIndex } from "@monsoonsense/engine";
import clsx from "clsx";
import { Check } from "lucide-react";
import { useMemo, useState } from "react";
import {
  axisStyle,
  C,
  type ChartOption,
  EChart,
  tooltipStyle,
} from "@/components/EChart";
import { NationalSection } from "@/components/NationalMap";
import {
  Card,
  Legend,
  Loading,
  PageHeader,
  Segmented,
  SitePicker,
  Stat,
} from "@/components/ui";
import {
  type Backtest,
  dayIso,
  type FarmerType,
  type PredictorSet,
  type RelBin,
  SITE_IDS,
  type SiteId,
  siteMeta,
  type TrendKey,
  useBacktest,
} from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";
import { type Row, SkillPlot } from "../validation/Validation";

export function Findings() {
  const { t } = useLang();
  const { data, error } = useBacktest();
  return (
    <div>
      <PageHeader
        eyebrow="Research findings"
        title={t("findTitle")}
        body={t("findBody")}
      />
      {!data ? <Loading error={error} /> : <Body data={data} />}
    </div>
  );
}

const pct = (x: number) => `${x >= 0 ? "+" : ""}${Math.round(x * 1000) / 10}%`;

function Body({ data }: { data: Backtest }) {
  const { t, num } = useLang();
  const P = data.pooled;
  const w = P.whoBenefits;
  const sigTrends = SITE_IDS.flatMap((id) =>
    Object.values(data.sites[id].trends.tests),
  ).filter((x) => x.p < 0.05).length;
  const nTrends = SITE_IDS.length * 6;
  return (
    <div className="space-y-6">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat
          tone="aqua"
          value={pct(P.readinessSkill.ensembleVsStatic.value)}
          label={t("kReadiness")}
          hint={t("kReadinessHint")}
        />
        <Stat
          tone="rain"
          value={pct(P.predictors.enso.vsRainOnly.value)}
          label={t("kEnso")}
          hint={`90%: ${pct(P.predictors.enso.vsRainOnly.lo)} … ${pct(P.predictors.enso.vsRainOnly.hi)}`}
        />
        <Stat
          tone="dry"
          value={`${num(w.broadcastLoss * 100)}% → ${num(w.probabilisticLoss * 100)}%`}
          label={t("kWorseOff")}
          hint={t("kWorseOffHint")}
        />
        <Stat
          value={`${sigTrends} / ${nTrends}`}
          label={t("kTrends")}
          hint={t("kTrendsHint")}
        />
      </section>

      <ReadinessSection data={data} />
      <PredictorSection data={data} />
      <WhoBenefits data={data} />
      <NationalSection />
      <TrendsSection data={data} />
      <Checklist />
    </div>
  );
}

function ReliabilityChart({ bins }: { bins: RelBin[] }) {
  const { t } = useLang();
  const pts = bins
    .filter((b) => b.meanForecast !== null && b.count > 0)
    .map((b) => [b.meanForecast, b.observedFrequency, b.count]);
  const option: ChartOption = {
    grid: { left: 48, right: 16, top: 16, bottom: 44 },
    tooltip: { ...tooltipStyle, trigger: "item" },
    xAxis: {
      type: "value",
      min: 0,
      max: 1,
      name: t("forecastProb"),
      nameLocation: "middle",
      nameGap: 28,
      ...axisStyle,
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 1,
      name: t("observedFreq"),
      nameLocation: "middle",
      nameGap: 34,
      ...axisStyle,
    },
    series: [
      {
        type: "line",
        data: [
          [0, 0],
          [1, 1],
        ],
        symbol: "none",
        lineStyle: { color: C.subtle, type: "dashed", width: 1 },
        silent: true,
      },
      {
        type: "scatter",
        data: pts,
        symbolSize: (v: number[]) =>
          Math.max(6, Math.min(26, Math.sqrt(v[2] ?? 0) / 2)),
        itemStyle: { color: C.aqua, borderColor: C.surface, borderWidth: 1 },
      },
    ],
  };
  return <EChart option={option} height={260} ariaLabel={t("relReadiness")} />;
}

function ReadinessSection({ data }: { data: Backtest }) {
  const { t } = useLang();
  const rows: Row[] = [
    {
      label: `${t("pooled")} · ${t("mEnsemble")}`,
      ...data.pooled.readinessSkill.ensembleVsStatic,
      color: C.aqua,
    },
    {
      label: `${t("pooled")} · ${t("mAnalog10")}`,
      ...data.pooled.readinessSkill.analog10VsStatic,
      color: C.dry,
    },
    {
      label: `${t("pooled")} · ${t("mPerfect")}`,
      ...data.pooled.readinessSkill.perfect15VsStatic,
      color: C.rainSoft,
    },
    ...SITE_IDS.map((id) => ({
      label: `${siteMeta(id).name} · ${t("mEnsemble")}`,
      ...data.sites[id].readinessSkill.bss.ensembleVsStatic,
      color: C.neutral,
    })),
  ];
  return (
    <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <Card title={t("f1Title")} subtitle={t("f1Body")}>
        <SkillPlot rows={rows} />
        <p className="mt-4 text-fg-subtle text-xs leading-relaxed">
          {t("f1Note")}
        </p>
      </Card>
      <Card title={t("relReadiness")} subtitle={t("relReadinessBody")}>
        <ReliabilityChart bins={data.pooled.readinessSkill.reliability} />
      </Card>
    </div>
  );
}

const PRED_LABEL: Record<PredictorSet, TKey> = {
  enso: "predEnso",
  mjo: "predMjo",
  all: "predAll",
};

function PredictorSection({ data }: { data: Backtest }) {
  const { t } = useLang();
  const [site, setSite] = useState<SiteId | "pooled">("pooled");
  const src =
    site === "pooled" ? data.pooled.predictors : data.sites[site].predictors;
  const rows: Row[] = (["enso", "mjo", "all"] as const).map((k) => ({
    label: `${t(PRED_LABEL[k])} (${src[k].fromYear}–)`,
    ...src[k].vsRainOnly,
    color: k === "enso" ? C.rain : k === "mjo" ? C.aqua : C.sun,
  }));
  return (
    <Card
      title={t("f2Title")}
      subtitle={t("f2Body")}
      action={
        <Segmented
          label={t("site")}
          value={site}
          onChange={setSite}
          options={[
            { value: "pooled", label: t("pooled") },
            ...SITE_IDS.map((id) => ({ value: id, label: siteMeta(id).name })),
          ]}
        />
      }
    >
      <SkillPlot rows={rows} />
      <p className="mt-4 text-fg-subtle text-xs leading-relaxed">
        {t("f2Note")}
      </p>
    </Card>
  );
}

const FIELD_LABEL: Record<FarmerType["field"], TKey> = {
  lowland: "fieldLow",
  upland: "fieldUp",
};
const VAR_LABEL: Record<FarmerType["variety"], TKey> = {
  sensitive: "varSensitive",
  insensitive: "varInsensitive",
};

function WhoBenefits({ data }: { data: Backtest }) {
  const { t, num, date } = useLang();
  const [site, setSite] = useState<SiteId>("rajshahi");
  const [mode, setMode] = useState<"probabilistic" | "broadcast">(
    "probabilistic",
  );
  const types = data.sites[site].whoBenefits;
  const usuals = [...new Set(types.map((x) => x.usual))];
  const gammas = [...new Set(types.map((x) => x.gamma))];
  const rowsKey = [
    ...new Set(types.map((x) => `${x.field}|${x.variety}`)),
  ] as `${FarmerType["field"]}|${FarmerType["variety"]}`[];
  const cell = (r: string, u: string, g: number) =>
    types.find(
      (x) => `${x.field}|${x.variety}` === r && x.usual === u && x.gamma === g,
    );
  const color = (v: number) => {
    const a = Math.min(1, Math.abs(v) / 150);
    return v >= 0
      ? `rgba(0,113,95,${0.12 + 0.6 * a})`
      : `rgba(166,75,28,${0.12 + 0.6 * a})`;
  };
  const W = data.pooled.whoBenefits;
  return (
    <Card
      title={t("f3Title")}
      subtitle={t("f3Body")}
      action={
        <div className="flex flex-wrap gap-2">
          <SitePicker value={site} onChange={setSite} />
          <Segmented
            label={t("f3Mode")}
            value={mode}
            onChange={setMode}
            options={[
              { value: "probabilistic", label: t("modeProb") },
              { value: "broadcast", label: t("modeBroadcast") },
            ]}
          />
        </div>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-separate border-spacing-1 text-xs">
          <thead>
            <tr>
              <th className="text-left font-normal text-fg-subtle">
                {t("usualDate")} →
              </th>
              {usuals.map((u) => (
                <th
                  key={u}
                  colSpan={gammas.length}
                  className="font-medium text-fg-muted"
                >
                  {date(dayIso(seasonIndex(u)))}
                </th>
              ))}
            </tr>
            <tr>
              <th className="text-left font-normal text-fg-subtle">
                {t("riskAversion")} γ →
              </th>
              {usuals.flatMap((u) =>
                gammas.map((g) => (
                  <th
                    key={`${u}${g}`}
                    className="font-mono font-normal text-fg-subtle"
                  >
                    {g}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {rowsKey.map((r) => {
              const [field, variety] = r.split("|") as [
                FarmerType["field"],
                FarmerType["variety"],
              ];
              return (
                <tr key={r}>
                  <th className="pr-2 text-left font-normal text-fg-muted">
                    {t(FIELD_LABEL[field])} · {t(VAR_LABEL[variety])}
                  </th>
                  {usuals.flatMap((u) =>
                    gammas.map((g) => {
                      const c = cell(r, u, g);
                      const v = c?.[mode];
                      if (!v) return <td key={`${u}${g}`} />;
                      const sig = v.lo > 0 || v.hi < 0;
                      return (
                        <td
                          key={`${u}${g}`}
                          title={`${num(v.value)} kg/ha (90%: ${num(v.lo)} … ${num(v.hi)})`}
                          className={clsx(
                            "h-10 min-w-12 rounded-md text-center font-mono tabular-nums",
                            sig ? "font-semibold text-fg" : "text-fg-muted",
                          )}
                          style={{ background: color(v.value) }}
                        >
                          {v.value > 0 ? "+" : ""}
                          {Math.abs(v.value) >= 1000
                            ? `${num(v.value / 1000, 1)}k`
                            : num(v.value)}
                          {sig && "*"}
                        </td>
                      );
                    }),
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <Stat
          tone="aqua"
          value={`${num(W.probabilisticGain * 100)}% / ${num(W.broadcastGain * 100)}%`}
          label={t("shareGain")}
        />
        <Stat
          tone="dry"
          value={`${num(W.probabilisticLoss * 100)}% / ${num(W.broadcastLoss * 100)}%`}
          label={t("shareLoss")}
        />
        <Stat
          value={`${num(W.probabilisticSignificant * 100)}% / ${num(W.broadcastSignificant * 100)}%`}
          label={t("shareSig")}
        />
      </div>
      <p className="mt-4 text-fg-subtle text-xs leading-relaxed">
        {t("f3Note")}
      </p>
    </Card>
  );
}

const TREND_LABEL: Record<TrendKey, TKey> = {
  onset: "trOnset",
  falseOnsets: "trFalse",
  longestDrySpellJJAS: "trDry",
  rainJJAS: "trJjas",
  rainOct: "trOct",
  preOnsetRainMay: "trMay",
};
const TREND_UNIT: Record<TrendKey, string> = {
  onset: "d",
  falseOnsets: "",
  longestDrySpellJJAS: "d",
  rainJJAS: "mm",
  rainOct: "mm",
  preOnsetRainMay: "mm",
};

function TrendsSection({ data }: { data: Backtest }) {
  const { t, num } = useLang();
  const [key, setKey] = useState<TrendKey>("onset");
  const option = useMemo<ChartOption>(() => {
    const colors = [C.rain, C.aqua, C.dry, C.sun];
    return {
      grid: { left: 48, right: 16, top: 16, bottom: 30 },
      tooltip: { ...tooltipStyle, trigger: "axis" },
      xAxis: {
        type: "category",
        data: data.sites.barishal.trends.years,
        ...axisStyle,
      },
      yAxis: { type: "value", scale: true, ...axisStyle },
      series: SITE_IDS.map((id, i) => ({
        name: siteMeta(id).name,
        type: "line",
        data: data.sites[id].trends.series[key],
        symbol: "circle",
        symbolSize: 4,
        connectNulls: false,
        lineStyle: { width: 1.5, color: colors[i] },
        itemStyle: { color: colors[i] },
      })),
    };
  }, [data, key]);
  return (
    <Card
      title={t("f4Title")}
      subtitle={t("f4Body")}
      action={
        <Segmented
          label={t("f4Title")}
          value={key}
          onChange={setKey}
          options={(Object.keys(TREND_LABEL) as TrendKey[]).map((k) => ({
            value: k,
            label: t(TREND_LABEL[k]),
          }))}
        />
      }
    >
      <Legend
        items={SITE_IDS.map((id, i) => ({
          color: [C.rain, C.aqua, C.dry, C.sun][i] as string,
          label: siteMeta(id).name,
        }))}
      />
      <EChart option={option} height={260} ariaLabel={t("f4Title")} />
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[560px] text-xs">
          <thead className="text-fg-subtle">
            <tr>
              <th className="py-1.5 text-left font-normal">{t("indicator")}</th>
              {SITE_IDS.map((id) => (
                <th key={id} className="py-1.5 text-right font-normal">
                  {siteMeta(id).name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(Object.keys(TREND_LABEL) as TrendKey[]).map((k) => (
              <tr key={k} className="border-rule border-t">
                <td className="py-1.5 text-fg-muted">{t(TREND_LABEL[k])}</td>
                {SITE_IDS.map((id) => {
                  const r = data.sites[id].trends.tests[k];
                  return (
                    <td
                      key={id}
                      className={clsx(
                        "py-1.5 text-right font-mono tabular-nums",
                        r.p < 0.05 ? "font-semibold text-fg" : "text-fg-subtle",
                      )}
                    >
                      {r.slopePerDecade > 0 ? "+" : ""}
                      {num(r.slopePerDecade, 1)} {TREND_UNIT[k]}
                      {r.p < 0.05 ? " *" : ""}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-fg-subtle text-xs leading-relaxed">
        {t("f4Note")}
      </p>
    </Card>
  );
}

const CHECKS: TKey[] = ["chk1", "chk2", "chk3", "chk4", "chk5", "chk6"];

function Checklist() {
  const { t } = useLang();
  return (
    <Card title={t("f5Title")} subtitle={t("f5Body")}>
      <ul className="grid gap-2 sm:grid-cols-2">
        {CHECKS.map((k) => (
          <li key={k} className="flex gap-2 text-fg-muted text-sm">
            <Check className="mt-0.5 size-4 shrink-0 text-good" />
            {t(k)}
          </li>
        ))}
      </ul>
    </Card>
  );
}
