"use client";

import {
  ArrowRight,
  Check,
  CloudRain,
  Droplets,
  GitBranch,
  ShieldCheck,
  Sprout,
  X,
} from "lucide-react";
import { useMemo } from "react";
import { BangladeshMap } from "@/components/BangladeshMap";
import { Card, Stat } from "@/components/ui";
import { dayIso, SITE_IDS, type SiteId, useBacktest } from "@/lib/data";
import { useLang } from "@/lib/i18n";

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)] ?? 0;
};

export function Overview() {
  const { t, num, date } = useLang();
  const { data } = useBacktest();

  const stats = useMemo(() => {
    if (!data) return null;
    const all = SITE_IDS.flatMap((id) => data.sites[id].onsets.chirps);
    const falseFrac =
      all.filter((o) => o.falseOnsets.length > 0).length / all.length;
    const medians = Object.fromEntries(
      SITE_IDS.map((id) => [
        id,
        median(
          data.sites[id].onsets.chirps
            .map((o) => o.han)
            .filter((x): x is number => x !== null),
        ),
      ]),
    ) as Record<SiteId, number>;
    return {
      seasons: all.length,
      falseFrac,
      rpss: data.pooled.verification.rpss.analog.vsEvolving?.value ?? 0,
      headroom: data.pooled.verification.rpss.perfect15.vsEvolving?.value ?? 0,
      medians,
    };
  }, [data]);

  const modules = [
    {
      icon: CloudRain,
      title: t("m1Title"),
      body: t("m1Body"),
      href: "/observatory/",
    },
    {
      icon: GitBranch,
      title: t("m2Title"),
      body: t("m2Body"),
      href: "/forecast/",
    },
    {
      icon: Droplets,
      title: t("m3Title"),
      body: t("m3Body"),
      href: "/observatory/",
    },
    {
      icon: Sprout,
      title: t("m4Title"),
      body: t("m4Body"),
      href: "/decision/",
    },
  ];

  return (
    <div className="space-y-20">
      {/* Hero */}
      <section className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
        <div
          className="pointer-events-none absolute -inset-x-20 -top-24 bottom-0 rain-field"
          aria-hidden
        />
        <div className="relative animate-rise">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-rain/30 bg-rain/10 px-3 py-1 font-mono text-[11px] text-rain-soft uppercase tracking-[0.18em]">
            <span className="size-1.5 animate-pulse rounded-full bg-aqua" />
            {t("heroEyebrow")}
          </p>
          <h1 className="font-semibold text-5xl text-fg leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
            {t("heroTitle1")}
            <br />
            <span className="bg-gradient-to-r from-rain-soft via-rain to-aqua bg-clip-text text-transparent">
              {t("heroTitle2")}
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-fg-muted text-lg leading-relaxed">
            {t("heroBody")}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="/forecast/"
              className="group inline-flex items-center gap-2 rounded-xl bg-rain px-5 py-3 font-medium text-white shadow-[0_8px_30px_rgba(51,140,237,0.35)] transition hover:bg-rain/90"
            >
              {t("heroCta")}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
            </a>
            <a
              href="/validation/"
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-5 py-3 font-medium text-fg transition hover:border-white/25"
            >
              <ShieldCheck className="size-4 text-aqua" />
              {t("heroCta2")}
            </a>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md animate-rise [animation-delay:150ms]">
          <BangladeshMap
            labels={
              stats
                ? Object.fromEntries(
                    SITE_IDS.map((id) => [
                      id,
                      `${t("meanOnset")} ${date(dayIso(stats.medians[id]))}`,
                    ]),
                  )
                : undefined
            }
          />
        </div>
      </section>

      {/* Headline numbers, all computed from data/processed/backtest.json */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          value={stats ? num(stats.seasons) : "—"}
          label={t("statSeasons")}
          tone="rain"
          hint="1981–2025 · CHIRPS v2"
        />
        <Stat
          value={stats ? `${num(stats.falseFrac * 100)}%` : "—"}
          label={t("statFalse")}
          tone="dry"
        />
        <Stat
          value={
            stats
              ? `${stats.rpss >= 0 ? "+" : ""}${num(stats.rpss * 100, 1)}%`
              : "—"
          }
          label={t("statSkill")}
          tone="aqua"
          hint="leave-one-year-out"
        />
        <Stat
          value={
            stats
              ? `${stats.headroom >= 0 ? "+" : ""}${num(stats.headroom * 100)}%`
              : "—"
          }
          label={t("statLoss")}
          tone="rain"
          hint="upper bound, not a real forecast"
        />
      </section>

      {/* Problem */}
      <section className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 className="font-semibold text-3xl text-fg tracking-tight">
            {t("problemTitle")}
          </h2>
          <p className="mt-4 text-fg-muted leading-relaxed">
            {t("problemBody")}
          </p>
        </div>
        <FalseOnsetSketch />
      </section>

      {/* Modules */}
      <section>
        <h2 className="mb-6 font-semibold text-2xl text-fg tracking-tight">
          {t("modulesTitle")}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {modules.map((m, i) => (
            <a
              key={m.title}
              href={m.href}
              className="group relative overflow-hidden rounded-2xl border border-white/[0.07] bg-ink-850/80 p-6 transition hover:-translate-y-0.5 hover:border-rain/40"
            >
              <span className="font-mono text-[11px] text-fg-subtle">
                0{i + 1}
              </span>
              <m.icon className="mt-4 size-6 text-rain-soft" />
              <h3 className="mt-3 font-semibold text-fg">{m.title}</h3>
              <p className="mt-2 text-fg-muted text-sm leading-relaxed">
                {m.body}
              </p>
              <ArrowRight className="absolute top-6 right-6 size-4 text-fg-subtle transition group-hover:translate-x-0.5 group-hover:text-rain-soft" />
            </a>
          ))}
        </div>
      </section>

      {/* Claims */}
      <section>
        <h2 className="mb-6 font-semibold text-2xl text-fg tracking-tight">
          {t("claimsTitle")}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Card title={<span className="text-aqua">{t("claimsYes")}</span>}>
            <ul className="space-y-3 text-sm">
              {(["claimYes1", "claimYes2", "claimYes3"] as const).map((k) => (
                <li key={k} className="flex gap-3 text-fg">
                  <Check className="mt-0.5 size-4 shrink-0 text-aqua" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </Card>
          <Card title={<span className="text-dry">{t("claimsNo")}</span>}>
            <ul className="space-y-3 text-sm">
              {(["claimNo1", "claimNo2", "claimNo3"] as const).map((k) => (
                <li key={k} className="flex gap-3 text-fg-muted">
                  <X className="mt-0.5 size-4 shrink-0 text-dry" />
                  {t(k)}
                </li>
              ))}
            </ul>
          </Card>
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
  return (
    <Card>
      <svg
        viewBox="0 0 520 210"
        className="w-full"
        role="img"
        aria-label="Schematic: a wet spell, a damaging dry spell, then the true onset"
      >
        <line
          x1="10"
          y1="170"
          x2="510"
          y2="170"
          stroke="rgba(154,168,196,0.35)"
        />
        {bars.map((v, i) => (
          <rect
            // biome-ignore lint/suspicious/noArrayIndexKey: static schematic.
            key={i}
            x={14 + i * 19}
            y={170 - v * 6}
            width={13}
            height={v * 6}
            rx={3}
            fill={
              i >= 5 && i <= 7 ? "#e76624" : i >= 17 ? "#338ced" : "#5d6b8a"
            }
          />
        ))}
        <rect
          x={166}
          y={30}
          width={130}
          height={140}
          fill="rgba(235,98,99,0.08)"
          stroke="rgba(235,98,99,0.4)"
          strokeDasharray="4 4"
          rx={6}
        />
        <text
          x={231}
          y={22}
          textAnchor="middle"
          className="fill-risk text-[12px]"
        >
          {bn ? "ক্ষতিকর খরা" : "damaging dry spell"}
        </text>
        <text
          x={128}
          y={50}
          textAnchor="middle"
          className="fill-dry text-[12px] font-semibold"
        >
          {bn ? "ভুয়া শুরু" : "false onset"}
        </text>
        <text
          x={430}
          y={30}
          textAnchor="middle"
          className="fill-rain-soft text-[12px] font-semibold"
        >
          {bn ? "প্রকৃত কৃষিভিত্তিক শুরু" : "true agronomic onset"}
        </text>
        <line
          x1={337}
          y1={36}
          x2={337}
          y2={170}
          stroke="#84b9f3"
          strokeDasharray="3 3"
        />
        <text x={10} y={195} className="fill-fg-subtle text-[11px]">
          {bn ? "মে" : "May"}
        </text>
        <text x={480} y={195} className="fill-fg-subtle text-[11px]">
          {bn ? "জুলাই" : "July"}
        </text>
      </svg>
    </Card>
  );
}
