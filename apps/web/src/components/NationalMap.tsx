"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, Loading } from "@/components/ui";
import { type DistrictResult, siteMeta, useDistricts } from "@/lib/data";
import { useLang } from "@/lib/i18n";

type Shapes = {
  width: number;
  height: number;
  districts: Record<string, string>;
};

const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");

// Harm ramp in the "dry = loss" colours: pale sand (few worse off) → dark sienna (most).
// Domain 40–100 %: every district sits between 50 % and 92 %, so a 0–100 ramp would wash
// out the differences. The legend shows the domain, so the scale stays honest.
const LO = 0.4;
const RAMP: [number, [number, number, number]][] = [
  [0, [246, 236, 222]],
  [0.5, [214, 150, 102]],
  [1, [122, 52, 18]],
];
function harm(v: number) {
  const t = Math.min(1, Math.max(0, (v - LO) / (1 - LO)));
  const i = t <= 0.5 ? 0 : 1;
  const [p0, c0] = RAMP[i] as [number, number[]];
  const [p1, c1] = RAMP[i + 1] as [number, number[]];
  const u = (t - p0) / (p1 - p0);
  return `rgb(${c0.map((c, k) => Math.round(c + ((c1[k] ?? c) - c) * u)).join(",")})`;
}

/** Expected-loss rule against a 15 June nursery, kg/ha: positive = saves loss. */
const vsFixed = (d: DistrictResult, f: "lowland" | "upland") =>
  d.decisions[f].fixed0615 - d.decisions[f].forecastBayes;

export function NationalSection() {
  const { t, num, lang } = useLang();
  const { data, error } = useDistricts();
  const [shapes, setShapes] = useState<Shapes | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  useEffect(() => {
    // Outlines are ~45 KB gzipped: load them only when this section mounts.
    void import("@/data/districts-map.json").then((m) =>
      setShapes(m.default as Shapes),
    );
  }, []);
  const byId = useMemo(
    () => new Map((data?.districts ?? []).map((d) => [d.id, d])),
    [data],
  );
  const pct = (x: number) => `${num(x * 100)}%`;
  const kg = (x: number) =>
    `${x >= 0 ? "+" : "−"}${num(Math.abs(x))} ${t("kgha")}`;

  if (!data || !shapes)
    return (
      <Card title={t("natTitle")} subtitle={t("natBody")}>
        <Loading error={error} />
      </Card>
    );

  const N = data.national;
  const d = hot ? byId.get(hot) : undefined;
  const site = (id: string) => {
    const m = siteMeta(id as Parameters<typeof siteMeta>[0]);
    return lang === "bn" ? (m.nameBn ?? m.name) : m.name;
  };
  const maxKm = Math.max(...data.districts.map((x) => x.rule.distanceKm));
  const yv = data.yieldValidation;

  return (
    <Card title={t("natTitle")} subtitle={t("natBody")}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <figure className="m-0">
          {/* biome-ignore lint/a11y/useSemanticElements: an SVG map cannot be a <fieldset>; "group" names its focusable districts. */}
          <svg
            viewBox={`0 0 ${shapes.width} ${shapes.height}`}
            className="mx-auto block h-auto w-full max-w-[560px]"
            role="group"
            aria-label={t("natMapLabel")}
          >
            {data.districts.map((x) => {
              const on = x.id === hot;
              return (
                // biome-ignore lint/a11y/useSemanticElements: an SVG shape cannot be a <button>.
                <path
                  key={x.id}
                  d={shapes.districts[x.id]}
                  fill={harm(x.whoBenefits.broadcastLoss)}
                  stroke={on ? "#111" : "#fff"}
                  strokeWidth={on ? 2 : 0.8}
                  strokeLinejoin="round"
                  fillRule="evenodd"
                  role="button"
                  tabIndex={0}
                  aria-label={`${x.name}: ${pct(x.whoBenefits.broadcastLoss)} ${t("natBroadcast")}, ${pct(x.whoBenefits.probabilisticLoss)} ${t("natOwn")}`}
                  className="cursor-pointer outline-none transition-[stroke-width] focus-visible:stroke-[#0b6fa8]"
                  onMouseEnter={() => setHot(x.id)}
                  onFocus={() => setHot(x.id)}
                  onClick={() => setHot(x.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setHot(null);
                  }}
                />
              );
            })}
            {/* Draw the active outline last so its stroke is not covered by neighbours. */}
            {hot && shapes.districts[hot] && (
              <path
                d={shapes.districts[hot]}
                fill="none"
                stroke="#111"
                strokeWidth={2}
                strokeLinejoin="round"
                pointerEvents="none"
              />
            )}
          </svg>
          <figcaption className="mx-auto mt-3 max-w-[560px]">
            <div
              className="h-2.5 rounded-full"
              style={{
                background: `linear-gradient(90deg, ${harm(LO)}, ${harm(0.7)}, ${harm(1)})`,
              }}
            />
            <div className="mt-1 flex justify-between text-[12px] text-fg-subtle">
              <span>{pct(LO)}</span>
              <span>{t("natLegend")}</span>
              <span>{pct(1)}</span>
            </div>
          </figcaption>
        </figure>

        <div className="space-y-5">
          <div className="rounded-[14px] border border-rule bg-ink-900 p-4">
            <p className="text-[13px] text-fg-subtle">{t("natAll")}</p>
            <p className="mt-1 font-bold font-display text-[40px] text-dry leading-none">
              {pct(N.broadcastLoss)} → {pct(N.probabilisticLoss)}
            </p>
            <p className="mt-2 text-[15px] text-fg-muted">{t("kWorseOff")}</p>
          </div>

          <div
            className="min-h-[188px] rounded-[14px] border border-rule bg-ink-850 p-4"
            aria-live="polite"
          >
            {d ? (
              <>
                <p className="font-display font-semibold text-[22px]">
                  {d.name}
                </p>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px]">
                  <dt className="font-semibold text-dry">
                    {pct(d.whoBenefits.broadcastLoss)}
                  </dt>
                  <dd className="text-fg-muted">{t("natBroadcast")}</dd>
                  <dt className="font-semibold text-aqua">
                    {pct(d.whoBenefits.probabilisticLoss)}
                  </dt>
                  <dd className="text-fg-muted">{t("natOwn")}</dd>
                </dl>
                <p className="mt-3 text-[14px] text-fg-muted">
                  {t("natBayes")}: {t("fieldLow")}{" "}
                  <b className="text-fg">{kg(vsFixed(d, "lowland"))}</b>,{" "}
                  {t("fieldUp")}{" "}
                  <b
                    className={
                      vsFixed(d, "upland") < 0 ? "text-risk" : "text-fg"
                    }
                  >
                    {kg(vsFixed(d, "upland"))}
                  </b>
                </p>
                <p className="mt-2 text-[13px] text-fg-subtle">
                  {d.rule.hasStation
                    ? t("natStation")
                    : fill(t("natRule"), {
                        site: site(d.rule.site),
                        km: num(d.rule.distanceKm),
                      })}
                </p>
              </>
            ) : (
              <p className="text-[15px] text-fg-muted">{t("natHint")}</p>
            )}
          </div>

          <p className="text-[15px] text-fg-muted">
            {fill(t("natSafe"), {
              low: pct(N.bayesNotWorseThanFixed.lowland),
              up: pct(N.bayesNotWorseThanFixed.upland),
            })}{" "}
            <span className="text-fg-subtle">{t("natGainNote")}</span>
          </p>

          <div className="space-y-2 rounded-[14px] border border-sun bg-[#fbf3dd] p-4 text-[14px]">
            {yv && (
              <p>
                {fill(t("natYield"), {
                  n: num(yv.observations),
                  r: num(yv.districtEffectsRemoved.rainJJAS.r, 2),
                })}
              </p>
            )}
            <p className="text-fg-muted">
              {fill(t("natBorrow"), { km: num(maxKm) })}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
