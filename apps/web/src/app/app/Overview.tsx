"use client";

import { ArrowRight, Check, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  ONSET_RAMP,
  onsetRgb,
  RAMP_FROM,
  RAMP_TO,
  type Tower,
  TowerMap,
  type TowerSeason,
} from "@/components/TowerMap";
import { Segmented } from "@/components/ui";
import {
  dayIso,
  SITE_IDS,
  type SiteId,
  siteMeta,
  useBacktest,
} from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";
import { Atlas } from "./atlas/Atlas";

const quantile = (sorted: number[], p: number) =>
  sorted[Math.round((sorted.length - 1) * p)] ?? 0;
const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const pos = (d: number) =>
  ((Math.min(Math.max(d, RAMP_FROM), RAMP_TO) - RAMP_FROM) /
    (RAMP_TO - RAMP_FROM)) *
  100;
// Map order runs north to south so the table reads like the map.
const ORDER: SiteId[] = ["dinajpur", "rajshahi", "jashore", "barishal"];

export function Overview() {
  const { t, num, date, lang } = useLang();
  const { data } = useBacktest();
  const [sel, setSel] = useState<SiteId>("barishal");
  const [view, setView] = useState<"divisions" | "stations">("divisions");
  const [hover, setHover] = useState<{
    id: SiteId;
    season: TowerSeason;
  } | null>(null);
  const d = (index: number) => date(dayIso(index));
  const name = (id: SiteId) => {
    const m = siteMeta(id);
    return lang === "bn" ? (m.nameBn ?? m.name) : m.name;
  };

  const model = useMemo(() => {
    if (!data) return null;
    const sites = Object.fromEntries(
      SITE_IDS.map((id) => {
        const s = data.sites[id];
        const on = s.onsets.chirps;
        const v = on
          .map((o) => o.han)
          .filter((x): x is number => x !== null)
          .sort((a, b) => a - b);
        return [
          id,
          {
            towers: {
              id,
              seasons: s.years.map((year, i) => ({
                year,
                han: on[i]?.han ?? null,
                falseDays: on[i]?.falseOnsets.length ?? 0,
              })),
            } satisfies Tower,
            p10: quantile(v, 0.1),
            med: quantile(v, 0.5),
            p90: quantile(v, 0.9),
            none: on.length - v.length,
            withOnset: v.length,
            total: on.length,
            falsePct:
              (on.filter((o) => o.falseOnsets.length > 0).length / on.length) *
              100,
          },
        ];
      }),
    ) as Record<
      SiteId,
      {
        towers: Tower;
        p10: number;
        med: number;
        p90: number;
        none: number;
        falsePct: number;
        withOnset: number;
        total: number;
      }
    >;
    const all = SITE_IDS.flatMap((id) => data.sites[id].onsets.chirps);
    return {
      sites,
      towers: ORDER.map((id) => sites[id].towers),
      seasons: all.length,
      falseFrac:
        all.filter((o) => o.falseOnsets.length > 0).length / all.length,
      rpss: data.pooled.verification.rpss.analog.vsEvolving?.value ?? 0,
      headroom: data.pooled.verification.rpss.perfect15.vsEvolving?.value ?? 0,
    };
  }, [data]);

  // Labels inside the 3D scene; t and date are new objects only when the language changes.
  const labels = useMemo(
    () =>
      Object.fromEntries(
        SITE_IDS.map((id) => {
          const m = siteMeta(id);
          return [
            id,
            {
              name: lang === "bn" ? (m.nameBn ?? m.name) : m.name,
              sub: model
                ? `${t("meanOnset")} ${date(dayIso(model.sites[id].med))}`
                : "",
            },
          ];
        }),
      ) as Record<SiteId, { name: string; sub: string }>,
    [model, lang, t, date],
  );

  const readout = (() => {
    if (!model) return null;
    if (hover) {
      const { id, season: s } = hover;
      const first =
        s.han == null ? t("yrNone") : fill(t("yrOnset"), { date: d(s.han) });
      const second =
        s.falseDays === 0
          ? t("yrNoFalse")
          : s.falseDays === 1
            ? t("yrFalse1")
            : fill(t("yrFalse"), { n: num(s.falseDays) });
      return {
        head: `${name(id)} · ${num(s.year).replace(/[,٬]/g, "")}`,
        body: `${first} ${second}`,
      };
    }
    const s = model.sites[sel];
    return {
      head: name(sel),
      body: fill(t("sumText"), {
        n: num(s.withOnset),
        total: num(s.total),
        med: d(s.med),
        p10: d(s.p10),
        p90: d(s.p90),
        false: num(s.falsePct),
        none: num(s.none),
      }),
    };
  })();

  const ticks = [44, 105, 167]; // 15 May, 15 Jul, 15 Sep: three fit the narrow column
  const ramp = `linear-gradient(90deg, ${ONSET_RAMP.map(([p, c]) => `rgb(${c.join(",")}) ${p * 100}%`).join(", ")})`;
  const results: { value: string; label: TKey; hint?: string }[] = model
    ? [
        {
          value: num(model.seasons),
          label: "statSeasons",
          hint: "1981–2025 · CHIRPS v2",
        },
        { value: `${num(model.falseFrac * 100)}%`, label: "statFalse" },
        {
          value: `${model.rpss >= 0 ? "+" : ""}${num(model.rpss * 100, 1)}%`,
          label: "statSkill",
          hint: "leave-one-year-out",
        },
        {
          value: `${model.headroom >= 0 ? "+" : ""}${num(model.headroom * 100)}%`,
          label: "statLoss",
          hint: "upper bound, not a real forecast",
        },
      ]
    : [];
  const modules: { title: TKey; body: TKey; href: string; to: TKey }[] = [
    {
      title: "m1Title",
      body: "m1Body",
      href: "/app/observatory/",
      to: "navObservatory",
    },
    {
      title: "m2Title",
      body: "m2Body",
      href: "/app/forecast/",
      to: "navForecast",
    },
    {
      title: "m3Title",
      body: "m3Body",
      href: "/app/observatory/",
      to: "navObservatory",
    },
    {
      title: "m4Title",
      body: "m4Body",
      href: "/app/decision/",
      to: "navDecision",
    },
  ];

  return (
    <div className="space-y-24">
      <div className="space-y-6">
        <Segmented
          label={t("viewLabel")}
          value={view}
          onChange={setView}
          options={[
            { value: "divisions", label: t("viewDivisions") },
            { value: "stations", label: t("viewStations") },
          ]}
        />
        {view === "divisions" ? (
          <Atlas />
        ) : (
          <section className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-12">
            <figure className="m-0 xl:order-none">
              {model ? (
                <TowerMap
                  towers={model.towers}
                  selected={sel}
                  labels={labels}
                  bayLabel={t("bay")}
                  ariaLabel={t("mapAria")}
                  noWebgl={t("noWebgl")}
                  onSelect={setSel}
                  onHover={setHover}
                />
              ) : (
                <div className="grid h-[min(118vw,500px)] lg:h-[clamp(420px,62vh,660px)] place-items-center rounded-[18px] border border-rule text-fg-muted">
                  {t("loading")}
                </div>
              )}
              <figcaption className="mt-2 text-[13px] text-fg-subtle">
                {t("hint3d")}
              </figcaption>
            </figure>

            <div>
              <h1 className="text-balance font-display font-bold text-[clamp(2.5rem,4.4vw,3.75rem)] leading-[0.98]">
                {t("heroTitle1")} {t("heroTitle2")}
              </h1>
              <p className="mt-4 max-w-[62ch] text-[17px] text-fg-muted leading-relaxed">
                {t("heroBody")}
              </p>

              <h2 className="mt-8 font-display font-semibold text-[24px]">
                {t("towerTitle")}
              </h2>
              <ol className="mt-3 grid gap-2">
                {(["read1", "read2", "read3"] as const).map((k, i) => (
                  <li
                    key={k}
                    className="grid grid-cols-[28px_1fr] items-start text-[15px] leading-snug"
                  >
                    <span
                      aria-hidden
                      className="grid size-[22px] place-items-center border border-rule font-display font-bold text-[14px]"
                    >
                      {num(i + 1)}
                    </span>
                    {t(k)}
                  </li>
                ))}
              </ol>

              <div className="mt-4" aria-hidden>
                <div className="flex items-start gap-2.5 text-[13px]">
                  <span>{t("keyEarly")}</span>
                  {/* Date anchors sit under the ramp so colour reads as a date. */}
                  <span className="relative mb-5 flex-1">
                    <span
                      className="block h-3.5 border border-rule"
                      style={{ background: ramp }}
                    />
                    {ticks.map((x, i) => (
                      <span
                        key={x}
                        className="absolute top-4 whitespace-nowrap text-[12px] text-fg-muted"
                        style={{
                          left: `${pos(x)}%`,
                          transform:
                            i === 0
                              ? "none"
                              : i === ticks.length - 1
                                ? "translateX(-100%)"
                                : "translateX(-50%)",
                        }}
                      >
                        {d(x)}
                      </span>
                    ))}
                  </span>
                  <span>{t("keyLate")}</span>
                  <span className="ml-2 inline-flex items-center gap-1.5">
                    <i className="inline-block size-3.5 border border-rule bg-white" />
                    {t("keyNone")}
                  </span>
                </div>
              </div>

              <div
                aria-live="polite"
                className="mt-4 min-h-[92px] rounded-[14px] border border-rule bg-ink-850 px-4 py-3"
              >
                {readout && (
                  <>
                    <p className="font-display font-semibold text-[20px]">
                      {readout.head}
                    </p>
                    <p className="mt-1 text-[15px] leading-snug">
                      {readout.body}
                    </p>
                  </>
                )}
              </div>

              {model && (
                <table className="mt-4 w-full border-collapse">
                  <thead>
                    <tr className="border-rule border-b">
                      <th
                        scope="col"
                        className="pb-1.5 text-left font-display font-medium text-[13px]"
                      >
                        {t("site")}
                      </th>
                      <th
                        scope="col"
                        className="w-[44%] pr-4 pb-1.5 text-left font-normal"
                      >
                        <span className="sr-only">{t("colRange")}</span>
                        <span
                          aria-hidden
                          className="relative block h-4 text-[12px] text-fg-muted"
                        >
                          {ticks.map((x, i) => (
                            <span
                              key={x}
                              className="absolute whitespace-nowrap"
                              style={{
                                left: `${pos(x)}%`,
                                transform:
                                  i === 0
                                    ? "none"
                                    : i === ticks.length - 1
                                      ? "translateX(-100%)"
                                      : "translateX(-50%)",
                              }}
                            >
                              {d(x)}
                            </span>
                          ))}
                        </span>
                      </th>
                      <th
                        scope="col"
                        className="pb-1.5 text-right font-display font-medium text-[12px]"
                      >
                        {t("meanOnset")}
                      </th>
                      <th
                        scope="col"
                        className="pb-1.5 pl-3 text-right font-display font-medium text-[12px] leading-tight"
                      >
                        {t("colFalse")}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {ORDER.map((id) => {
                      const s = model.sites[id];
                      const on = id === sel;
                      return (
                        <tr
                          key={id}
                          className={
                            on
                              ? "border-rule border-b bg-sea"
                              : "border-rule border-b"
                          }
                        >
                          <th
                            scope="row"
                            className="py-1.5 text-left font-normal"
                          >
                            <button
                              type="button"
                              aria-pressed={on}
                              onClick={() => setSel(id)}
                              className="block px-1.5 py-0.5 text-left hover:underline"
                            >
                              <span className="block font-display font-semibold text-[18px]">
                                {name(id)}
                              </span>
                            </button>
                          </th>
                          <td className="pr-4">
                            <span
                              className="relative block h-5"
                              role="img"
                              aria-label={`${d(s.p10)} – ${d(s.p90)}`}
                            >
                              <span
                                className="absolute top-[7px] h-1.5 bg-rain"
                                style={{
                                  left: `${pos(s.p10)}%`,
                                  width: `${pos(s.p90) - pos(s.p10)}%`,
                                }}
                              />
                              <span
                                className="absolute top-0.5 -ml-[1.5px] h-[18px] w-[3px] bg-line"
                                style={{ left: `${pos(s.med)}%` }}
                              />
                            </span>
                          </td>
                          <td className="text-right text-[17px]">{d(s.med)}</td>
                          <td className="text-right text-[17px]">
                            {num(s.falsePct)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href="/app/forecast/"
                  className="group inline-flex items-center gap-2 rounded-full bg-line px-6 py-3 transition-[background-color,scale] active:scale-[0.97] font-display font-semibold text-[17px] text-ink-900 no-underline hover:bg-rain"
                >
                  {t("heroCta")}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <a
                  href="/app/validation/"
                  className="inline-flex items-center gap-2 rounded-full border border-rule px-6 py-3 transition-[background-color,scale] active:scale-[0.97] font-display font-semibold text-[17px] text-fg no-underline hover:bg-sea"
                >
                  {t("heroCta2")}
                </a>
              </div>
            </div>
          </section>
        )}
      </div>
      {/* Results, set like a map legend: figure, statement, source note. */}
      <section aria-labelledby="results">
        <h2 id="results" className="font-display font-bold text-[34px]">
          {t("resultsTitle")}
        </h2>
        <table className="mt-5 w-full border-collapse border-rule border-t">
          <tbody>
            {results.map((r) => (
              <tr key={r.label} className="border-rule border-b">
                <th
                  scope="row"
                  className="w-[7.5rem] py-3 pr-6 text-right align-baseline font-display font-semibold text-[26px]"
                >
                  {r.value}
                </th>
                <td className="py-3 pr-6 align-baseline text-[16px]">
                  {t(r.label)}
                </td>
                <td className="hidden py-3 text-right align-baseline text-[13px] text-fg-subtle sm:table-cell">
                  {r.hint}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {/* The problem: what a false onset looks like. */}
      <section className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 className="font-display font-bold text-[34px] leading-tight">
            {t("problemTitle")}
          </h2>
          <p className="mt-4 max-w-[62ch] text-[17px] text-fg-muted leading-relaxed">
            {t("problemBody")}
          </p>
        </div>
        <FalseOnsetSketch />
      </section>
      {/* The four modules, listed like adjoining sheets. */}
      <section aria-labelledby="modules">
        <h2 id="modules" className="font-display font-bold text-[34px]">
          {t("modulesTitle")}
        </h2>
        <ul className="mt-5 grid border-rule border-t md:grid-cols-2">
          {modules.map((m) => (
            <li key={m.title} className="border-rule border-b md:odd:border-r">
              <a
                href={m.href}
                className="group block h-full p-5 pl-0 text-fg no-underline hover:bg-sea md:odd:pl-0 md:even:pl-6"
              >
                <h3 className="font-display font-semibold text-[22px]">
                  {t(m.title)}
                </h3>
                <p className="mt-1.5 max-w-[60ch] text-[15px] text-fg-muted leading-relaxed">
                  {t(m.body)}
                </p>
                <span className="mt-3 inline-flex items-center gap-1.5 font-display text-[15px] text-rain">
                  {t(m.to)}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>
      {/* Claims, both sides stated. */}
      <section aria-labelledby="claims">
        <h2 id="claims" className="font-display font-bold text-[34px]">
          {t("claimsTitle")}
        </h2>
        <div className="mt-5 grid gap-10 border-rule border-t pt-5 md:grid-cols-2">
          <div>
            <h3 className="font-display font-semibold text-[20px] text-aqua">
              {t("claimsYes")}
            </h3>
            <ul className="mt-3 space-y-3 text-[15px]">
              {(["claimYes1", "claimYes2", "claimYes3"] as const).map((k) => (
                <li key={k} className="flex gap-3">
                  <Check className="mt-0.5 size-4 shrink-0 text-aqua" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display font-semibold text-[20px] text-dry">
              {t("claimsNo")}
            </h3>
            <ul className="mt-3 space-y-3 text-[15px] text-fg-muted">
              {(["claimNo1", "claimNo2", "claimNo3"] as const).map((k) => (
                <li key={k} className="flex gap-3">
                  <X className="mt-0.5 size-4 shrink-0 text-dry" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Schematic of a true vs false onset (illustrative shapes, not data). */
function FalseOnsetSketch() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const bars = [
    2, 1, 0, 3, 1, 22, 18, 16, 0, 0, 1, 0, 0, 0, 2, 0, 4, 14, 20, 12, 17, 9, 15,
    19, 11, 16,
  ];
  const early = `rgb(${onsetRgb(RAMP_FROM).join(",")})`;
  return (
    <figure className="m-0 rounded-[18px] border border-rule bg-ink-850 p-5 shadow-[0_1px_2px_rgb(17_17_17/0.05),0_10px_28px_-14px_rgb(17_17_17/0.18)]">
      <svg
        viewBox="0 0 520 210"
        className="w-full"
        role="img"
        aria-label="Schematic: a wet spell, a damaging dry spell, then the true onset"
      >
        <line x1="10" y1="170" x2="510" y2="170" stroke="#111111" />
        {bars.map((v, i) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: static schematic.
            key={i}
            x={14 + i * 19}
            y={170 - v * 6}
            width={13}
            height={v * 6}
            fill={i >= 5 && i <= 7 ? "#a64b1c" : i >= 17 ? early : "#b9b3a6"}
          />
        ))}
        <rect
          x={166}
          y={30}
          width={130}
          height={140}
          fill="rgba(184,50,42,0.06)"
          stroke="#b8322a"
          strokeDasharray="4 4"
        />
        <text
          x={231}
          y={22}
          textAnchor="middle"
          className="fill-risk text-[13px]"
        >
          {bn ? "ক্ষতিকর খরা" : "damaging dry spell"}
        </text>
        <text
          x={128}
          y={50}
          textAnchor="middle"
          className="fill-dry font-semibold text-[13px]"
        >
          {bn ? "ভুয়া শুরু" : "false onset"}
        </text>
        <text
          x={430}
          y={30}
          textAnchor="middle"
          className="fill-rain font-semibold text-[13px]"
        >
          {bn ? "প্রকৃত কৃষিভিত্তিক শুরু" : "true agronomic onset"}
        </text>
        <line
          x1={337}
          y1={36}
          x2={337}
          y2={170}
          stroke="#0b6fa8"
          strokeDasharray="3 3"
        />
        <text x={10} y={195} className="fill-fg-subtle text-[12px]">
          {bn ? "মে" : "May"}
        </text>
        <text x={480} y={195} className="fill-fg-subtle text-[12px]">
          {bn ? "জুলাই" : "July"}
        </text>
      </svg>
      <figcaption className="mt-2 text-[13px] text-fg-subtle">
        {bn ? "ব্যাখ্যামূলক চিত্র, প্রকৃত ডেটা নয়।" : "Illustration, not data."}
      </figcaption>
    </figure>
  );
}
