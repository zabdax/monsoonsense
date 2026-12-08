"use client";

import {
  falseStartEpisodes,
  onsetTiming,
  seasonIndex,
} from "@monsoonsense/engine";
import clsx from "clsx";
import { Pause, Play, Radio } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BangladeshMap } from "@/components/BangladeshMap";
import { Globe, type GlobeSite } from "@/components/Globe";
import { onsetRgb } from "@/components/TowerMap";
import { Card, Loading, SitePicker } from "@/components/ui";
import {
  type Backtest,
  dayIso,
  SITE_IDS,
  type SiteId,
  siteMeta,
  useBacktest,
  useDivisions,
} from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";
import { latestRainDate, prefetch } from "@/lib/imerg";

const FIRST = seasonIndex("05-01");
const LAST = seasonIndex("07-31");
const DAYS = LAST - FIRST + 1;
const RAIN_FROM = 2001; // first full monsoon in NASA's daily IMERG layer
const PLAY_MS = 250; // 4 days a second
const TIMING: Record<string, TKey> = {
  early: "gEarly",
  normal: "gNormal",
  late: "gLate",
  none: "gNone",
};
const rgb = (c: [number, number, number]) => `rgb(${c.join(",")})`;
const NO_ONSET = "#b8322a";

/** Phones and low-end devices get the light globe. */
function useLite() {
  const [lite, setLite] = useState(false);
  useEffect(() => {
    const q = matchMedia("(max-width: 767px)");
    const set = () =>
      setLite(q.matches || (navigator.hardwareConcurrency ?? 8) <= 4);
    set();
    q.addEventListener("change", set);
    return () => q.removeEventListener("change", set);
  }, []);
  return lite;
}

export function GlobeExplorer() {
  const { t } = useLang();
  const { data: bt, error } = useBacktest();
  return (
    <Card title={t("gTitle")} subtitle={t("gBody")}>
      {bt ? <Explorer bt={bt} /> : <Loading error={error} />}
    </Card>
  );
}

function Explorer({ bt }: { bt: Backtest }) {
  const { t, lang, date, num } = useLang();
  const lite = useLite();
  const years = bt.sites.barishal.years;
  const [year, setYear] = useState(2025);
  const [day, setDay] = useState(seasonIndex("06-01"));
  const [site, setSite] = useState<SiteId>("barishal");
  const [playing, setPlaying] = useState(false);
  const [live, setLive] = useState<string | null>(null);
  const [liveBusy, setLiveBusy] = useState(false);
  const [showDiv, setShowDiv] = useState(false);
  const { data: divData } = useDivisions();

  // NASA frames: the current day and the week after it at first; the whole May-July window
  // only once the reader presses play (92 frames ≈ 4-5 MB is too much to fetch unasked).
  const [ready, setReady] = useState<Map<number, boolean>>(new Map());
  const [wantAll, setWantAll] = useState(false);
  useEffect(() => {
    if (playing) setWantAll(true);
  }, [playing]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new year resets; days load on demand.
  useEffect(() => {
    setReady(new Map());
    setWantAll(false);
  }, [year]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: refetch per year / play, not per day.
  useEffect(() => {
    if (year < RAIN_FROM) return;
    const signal = { cancelled: false };
    const dates = Array.from({ length: DAYS }, (_, i) =>
      dayIso(FIRST + i, year),
    );
    // Start at the current day so the frames shown first arrive first.
    const k = Math.max(0, day - FIRST);
    const order = [...dates.slice(k), ...dates.slice(0, k)];
    prefetch(
      wantAll ? order : order.slice(0, 8),
      (d, f) => {
        const idx = FIRST + dates.indexOf(d);
        setReady((m) => new Map(m).set(idx, !!f));
      },
      signal,
      wantAll ? 6 : 3,
    );
    return () => {
      signal.cancelled = true;
    };
  }, [year, wantAll]);

  // Play: step a day every PLAY_MS, but only onto frames already loaded.
  const dayRef = useRef(day);
  dayRef.current = day;
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      const next = dayRef.current >= LAST ? FIRST : dayRef.current + 1;
      if (year < RAIN_FROM || ready.has(next)) setDay(next);
    }, PLAY_MS);
    return () => clearInterval(id);
  }, [playing, ready, year]);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      setPlaying(false);
  }, []);

  const goLive = async () => {
    setPlaying(false);
    setLiveBusy(true);
    setLive(await latestRainDate());
    setLiveBusy(false);
  };

  const sb = bt.sites[site];
  const yi = sb.years.indexOf(year);
  const rainDate = live ?? (year >= RAIN_FROM ? dayIso(day, year) : null);
  const loaded = year >= RAIN_FROM ? ready.size : DAYS;

  const sites: GlobeSite[] = useMemo(
    () =>
      SITE_IDS.map((id) => {
        const m = siteMeta(id);
        const s = bt.sites[id];
        const han = s.onsets.chirps[s.years.indexOf(year)]?.han ?? null;
        return {
          id,
          lat: m.lat,
          lon: m.lon,
          color: han === null ? NO_ONSET : rgb(onsetRgb(han)),
          label: lang === "bn" ? (m.nameBn ?? m.name) : m.name,
          labelLeft: id === "jashore",
        };
      }),
    [bt, year, lang],
  );

  // Division fill: median onset of its sample places that year (not validated).
  const divisions = useMemo(() => {
    if (!showDiv || !divData) return null;
    return Object.fromEntries(
      divData.divisions.map((d) => {
        const i = d.years.indexOf(year);
        const hans = d.onsets
          .map((p) => p[i]?.han ?? null)
          .filter((x): x is number => x !== null)
          .sort((a, b) => a - b);
        const mid = hans[Math.floor(hans.length / 2)];
        return [d.id, mid === undefined ? null : rgb(onsetRgb(mid))];
      }),
    );
  }, [showDiv, divData, year]);
  const borrowed = divData?.divisions.filter((d) => !d.rule.calibrated) ?? [];

  const onset = sb.onsets.chirps[yi];
  const ticks = onset
    ? [
        ...falseStartEpisodes(onset.falseOnsets).map((d) => ({
          d,
          kind: "false",
        })),
        ...(onset.han !== null ? [{ d: onset.han, kind: "onset" }] : []),
      ].filter((x) => x.d >= FIRST && x.d <= LAST)
    : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <label className="text-sm">
            <span className="mb-1 block text-fg-muted">{t("gYear")}</span>
            <select
              value={year}
              onChange={(e) => {
                setLive(null);
                setYear(Number(e.target.value));
              }}
              className="h-11 rounded-[11px] border border-rule bg-white px-3 text-[15px] font-semibold"
            >
              {[...years].reverse().map((y) => (
                <option key={y} value={y}>
                  {num(y).replace(/[,٬]/g, "")}
                </option>
              ))}
            </select>
          </label>
          <SitePicker value={site} onChange={setSite} />
        </div>

        <div className="relative overflow-hidden rounded-[20px] border border-rule bg-[#cfdde5]">
          <Globe
            className="h-[min(92vw,520px)] lg:h-[clamp(440px,62vh,640px)]"
            sites={sites}
            selected={site}
            onSelect={setSite}
            rainDate={rainDate}
            divisions={divisions}
            view={{ site }}
            lite={lite}
            interactive
            ariaLabel={t("gAria")}
            noWebgl={t("gNoWebgl")}
            fallback={<BangladeshMap selected={site} onSelect={setSite} />}
          />
          <p className="pointer-events-none absolute left-3 top-3 rounded-full bg-white/85 px-3 py-1 text-[13px] font-semibold">
            {live
              ? `${t("gLiveOn")} · ${date(live)}`
              : `${date(dayIso(day, year))} ${num(year).replace(/[,٬]/g, "")}`}
          </p>
          {year >= RAIN_FROM && wantAll && loaded < DAYS && !live && (
            <p className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/85 px-3 py-1 text-[12px] text-fg-muted">
              {t("gLoadingRain")} {num(loaded)}/{num(DAYS)}
            </p>
          )}
        </div>

        {/* Time: play, day slider with onset and false-start ticks, live. */}
        <div className="mt-4 flex flex-wrap items-center gap-3 sm:flex-nowrap">
          <button
            type="button"
            onClick={() => {
              setLive(null);
              setPlaying((p) => !p);
            }}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-fg text-white"
            aria-label={playing ? t("gPause") : t("gPlay")}
          >
            {playing ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <div className="relative order-first w-full min-w-0 sm:order-none sm:w-auto sm:flex-1">
            <input
              type="range"
              min={FIRST}
              max={LAST}
              value={day}
              onChange={(e) => {
                setLive(null);
                setDay(Number(e.target.value));
              }}
              aria-label={t("gDay")}
              aria-valuetext={date(dayIso(day, year))}
              className="w-full"
              style={{
                ["--fill" as string]: `${((day - FIRST) / (DAYS - 1)) * 100}%`,
              }}
            />
            <div
              className="pointer-events-none relative mt-1 h-3"
              aria-hidden="true"
            >
              {ticks.map((x) => (
                <span
                  key={`${x.kind}${x.d}`}
                  className={clsx(
                    "absolute top-0 -translate-x-1/2",
                    x.kind === "onset"
                      ? "h-3 w-[3px] bg-rain"
                      : "h-2 w-[2px] bg-dry",
                  )}
                  style={{ left: `${((x.d - FIRST) / (DAYS - 1)) * 100}%` }}
                />
              ))}
            </div>
            <div className="flex justify-between text-[12px] text-fg-subtle">
              <span>{date(dayIso(FIRST, year))}</span>
              <span>{date(dayIso(LAST, year))}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={goLive}
            disabled={liveBusy}
            className={clsx(
              "ml-auto inline-flex h-11 shrink-0 sm:ml-0 items-center gap-2 rounded-full border px-4 text-[14px] font-semibold",
              live ? "border-rain bg-rain text-white" : "border-rule bg-white",
            )}
          >
            <Radio size={16} aria-hidden="true" />
            {t("gLive")}
          </button>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-[3px] bg-rain" aria-hidden="true" />
            {t("gOnset")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-[2px] bg-dry" aria-hidden="true" />
            {t("gFalseStarts")}
          </span>
          <span>{t("gSatNow")}</span>
        </div>
        {year < RAIN_FROM && (
          <p className="mt-2 text-[14px] text-fg-muted">{t("gNoImageYear")}</p>
        )}
        {rainDate && ready.get(day) === false && !live && (
          <p className="mt-2 text-[14px] text-fg-muted">{t("gNoImage")}</p>
        )}

        <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 text-[14px]">
          <input
            type="checkbox"
            className="size-5 accent-[#0b6fa8]"
            checked={showDiv}
            onChange={(e) => setShowDiv(e.target.checked)}
          />
          {t("gDivisions")}
        </label>
        {showDiv && borrowed.length > 0 && (
          <p className="mt-1 text-[13px] text-fg-muted">
            {borrowed
              .map((d) => (lang === "bn" ? d.nameBn : d.name))
              .join(", ")}
            : {t("gBorrowed")}
          </p>
        )}
        <p className="mt-4 text-[12px] leading-relaxed text-fg-subtle">
          {t("gCredit")}
        </p>
      </div>

      <SeasonPanel bt={bt} site={site} year={year} />
    </div>
  );
}

function SeasonPanel({
  bt,
  site,
  year,
}: {
  bt: Backtest;
  site: SiteId;
  year: number;
}) {
  const { t, lang, date, num } = useLang();

  const sb = bt.sites[site];
  const i = sb.years.indexOf(year);
  const o = sb.onsets.chirps[i];
  const name =
    lang === "bn"
      ? (siteMeta(site).nameBn ?? siteMeta(site).name)
      : siteMeta(site).name;
  const timing = o
    ? onsetTiming(
        o.han,
        sb.onsets.chirps.map((x) => x.han),
      )
    : "none";
  const falses = o ? falseStartEpisodes(o.falseOnsets) : [];

  // A type is worse off when its certainty-equivalent gain over its usual date is below zero.
  const types = sb.whoBenefits;
  const worse = {
    broadcast: types.filter((x) => x.broadcast.value < 0).length,
    own: types.filter((x) => x.probabilistic.value < 0).length,
  };

  const w = bt.pooled.whoBenefits;
  const pct = (x: number) => num(Math.round(100 * x)); // stored as fractions of all types
  const yr = num(year).replace(/[,٬]/g, "");

  return (
    <aside className="space-y-5 rounded-[20px] border border-rule bg-white p-5 lg:self-start">
      <h3 className="text-[20px] font-bold">
        {name} · {yr}
      </h3>

      {/* 1. Onset */}
      <section>
        <h4 className="text-[13px] font-semibold uppercase tracking-wide text-fg-subtle">
          {t("gOnset")}
        </h4>
        <p className="mt-1 text-[22px] font-bold">
          {o?.han != null ? date(dayIso(o.han, year)) : t("gNone")}
        </p>
        {o?.han != null && (
          <p className="text-[14px] text-fg-muted">
            <span
              className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle"
              style={{ background: rgb(onsetRgb(o.han)) }}
              aria-hidden="true"
            />
            <strong className="text-fg">{t(TIMING[timing] as TKey)}</strong>{" "}
            {t("gVsRecord")}
          </p>
        )}
      </section>

      {/* 2. False starts */}
      <section>
        <h4 className="text-[13px] font-semibold uppercase tracking-wide text-fg-subtle">
          {t("gFalseStarts")} · {num(falses.length)}
        </h4>
        <p className="mt-1 text-[15px]">
          {falses.length === 0
            ? t("gFalseNone")
            : `${t("gFalseBody")} ${falses.map((d) => date(dayIso(d, year))).join(", ")}`}
        </p>
      </section>

      {/* 3. Who is worse off at this site, over all 45 seasons (the real study, not this year). */}
      <section>
        <h4 className="text-[13px] font-semibold uppercase tracking-wide text-fg-subtle">
          {t("gTypes").replace("{site}", name)}
        </h4>
        <dl className="mt-2 space-y-3">
          {(
            [
              ["gBroadcast", worse.broadcast, "bg-risk"],
              ["gOwn", worse.own, "bg-good"],
            ] as const
          ).map(([k, n, bar]) => (
            <div key={k}>
              <dt className="text-[14px] text-fg-muted">{t(k)}</dt>
              <dd className="text-[15px]">
                <strong className="text-[20px]">{num(n)}</strong>{" "}
                {t("gOfTypes").replace("{n}", num(types.length))}
                <span
                  className="mt-1 block h-1.5 rounded-full bg-ink-700"
                  aria-hidden="true"
                >
                  <span
                    className={`block h-full rounded-full ${bar}`}
                    style={{ width: `${(100 * n) / types.length}%` }}
                  />
                </span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-[12px] text-fg-subtle">{t("gTypesNote")}</p>
      </section>

      {/* 4. The same result pooled over all four sites */}
      <section className="rounded-[14px] bg-ink-800 p-3">
        <p className="text-[14px] text-fg-muted">
          {t("gAllSites")
            .replace("{a}", pct(w.broadcastLoss))
            .replace("{b}", pct(w.probabilisticLoss))}
        </p>
      </section>

      {/* 5. Link */}
      <Link
        href="/app/forecast/"
        className="inline-block py-2.5 text-[15px] font-semibold text-rain underline underline-offset-4"
      >
        {t("gOpenForecast").replace("{site}", name)} →
      </Link>
    </aside>
  );
}
