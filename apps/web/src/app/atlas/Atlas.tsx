"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { DivisionMap, SHARE_RAMP } from "@/components/DivisionMap";
import { dayIso, siteMeta, useDivisions } from "@/lib/data";
import { useLang } from "@/lib/i18n";

const FROM = 44; // 15 May
const TO = 136; // 15 Aug
const TICKS = [44, 75, 105, 136];
const q = (s: number[], p: number) => s[Math.round((s.length - 1) * p)] ?? 0;
const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
const pos = (d: number) => ((d - FROM) / (TO - FROM)) * 100;

export function Atlas() {
  const { t, num, date, lang } = useLang();
  const { data, error } = useDivisions();
  const [day, setDay] = useState(80); // 20 June
  const [sel, setSel] = useState("barishal");
  const [hover, setHover] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const d = (i: number) => date(dayIso(i));

  // Play sweeps the date forward a day at a time, from the start if it is at the end.
  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setDay((x) => {
        if (x >= TO) {
          setPlaying(false);
          return TO;
        }
        return x + 1;
      });
    }, 90);
    return () => clearInterval(timer);
  }, [playing]);

  // Per-division summaries that do not depend on the date.
  const base = useMemo(
    () =>
      data?.divisions.map((v) => {
        // Every place-season counts once: 5 sample points × 45 seasons.
        const all = v.onsets.flat();
        const hs = all
          .flatMap((o) => (o.han === null ? [] : [o.han]))
          .sort((a, b) => a - b);
        return {
          ...v,
          all,
          places: v.points.length,
          n: all.length,
          med: q(hs, 0.5),
          p10: q(hs, 0.1),
          p90: q(hs, 0.9),
          none: all.length - hs.length,
          falsePct:
            (all.filter((o) => o.falseDays > 0).length / all.length) * 100,
        };
      }) ?? [],
    [data],
  );
  // Share of seasons whose real onset happened on or before the chosen day.
  const rows = useMemo(
    () =>
      base.map((v) => {
        const k = v.all.filter((o) => o.han !== null && o.han <= day).length;
        return { ...v, k, share: k / v.n };
      }),
    [base, day],
  );
  const nm = (v: { name: string; nameBn: string }) =>
    lang === "bn" ? v.nameBn : v.name;
  const siteName = (id: Parameters<typeof siteMeta>[0]) => {
    const m = siteMeta(id);
    return lang === "bn" ? (m.nameBn ?? m.name) : m.name;
  };

  const views = useMemo(
    () =>
      rows.map((v) => ({
        id: v.id,
        share: v.share,
        borrowed: !v.rule.calibrated,
        name: lang === "bn" ? v.nameBn : v.name,
        sub: `${num(v.share * 100)}%`,
      })),
    [rows, lang, num],
  );
  // Every sample point, drawn on its division's block; stations as survey triangles.
  const markers = useMemo(
    () =>
      base.flatMap((v) =>
        v.points.map((p) => ({
          division: v.id,
          lon: p.lon,
          lat: p.lat,
          station: p.station !== null,
        })),
      ),
    [base],
  );

  const focus = rows.find((v) => v.id === (hover ?? sel));
  const ranked = [...rows].sort((a, b) => b.share - a.share);
  const ramp = `linear-gradient(90deg, ${SHARE_RAMP.map(([p, c]) => `rgb(${c.join(",")}) ${p * 100}%`).join(", ")})`;

  if (error) return <p className="text-risk">{t("loadError")}</p>;

  return (
    <div className="space-y-20">
      <section className="grid grid-cols-[minmax(0,1fr)] gap-8 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] xl:gap-12">
        <figure className="m-0">
          {data ? (
            <DivisionMap
              divisions={views}
              selected={sel}
              sites={markers}
              ariaLabel={t("atAria")}
              noWebgl={t("noWebgl")}
              bayLabel={t("bay")}
              onSelect={setSel}
              onHover={setHover}
            />
          ) : (
            <div className="grid h-[clamp(440px,66vh,700px)] place-items-center border border-line text-fg-muted">
              {t("loading")}
            </div>
          )}
          <figcaption className="mt-2 text-[13px] text-fg-subtle">
            {t("atHint")} · {t("atNote")}
          </figcaption>
        </figure>

        <div>
          <h1 className="text-balance font-display font-bold text-[clamp(2.25rem,3.8vw,3.25rem)] leading-[1]">
            {t("atTitle")}
          </h1>
          <p className="mt-4 max-w-[62ch] text-[17px] text-fg-muted leading-relaxed">
            {t("atBody")}
          </p>

          {/* The date: the one control. Play sweeps it through the season. */}
          <div className="mt-6 border border-line px-4 pt-3 pb-4">
            <div className="flex items-center justify-between gap-4">
              <label
                htmlFor="atlas-day"
                className="font-display font-semibold text-[15px] uppercase tracking-[0.06em]"
              >
                {t("atDate")}
              </label>
              <span className="font-display font-bold text-[28px] leading-none">
                {d(day)}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!playing && day >= TO) setDay(FROM);
                  setPlaying((p) => !p);
                }}
                className="inline-flex items-center gap-1.5 border border-line px-3 py-1.5 font-display text-[15px] hover:bg-sea"
              >
                {playing ? (
                  <Pause className="size-4" />
                ) : (
                  <Play className="size-4" />
                )}
                {playing ? t("atPause") : t("atPlay")}
              </button>
            </div>
            <input
              id="atlas-day"
              type="range"
              min={FROM}
              max={TO}
              step={1}
              value={day}
              aria-valuetext={d(day)}
              onChange={(e) => {
                setPlaying(false);
                setDay(Number(e.target.value));
              }}
              className="mt-4 w-full"
            />
            <div
              aria-hidden
              className="relative mt-1 h-4 text-[12px] text-fg-muted"
            >
              {TICKS.map((x, i) => (
                <span
                  key={x}
                  className="absolute whitespace-nowrap"
                  style={{
                    left: `${pos(x)}%`,
                    transform:
                      i === 0
                        ? "none"
                        : i === TICKS.length - 1
                          ? "translateX(-100%)"
                          : "translateX(-50%)",
                  }}
                >
                  {d(x)}
                </span>
              ))}
            </div>
          </div>

          <ol className="mt-5 grid gap-2">
            {(["atRead1", "atRead2", "atRead3"] as const).map((k, i) => (
              <li
                key={k}
                className="grid grid-cols-[28px_1fr] items-start text-[15px] leading-snug"
              >
                <span
                  aria-hidden
                  className="grid size-[22px] place-items-center border border-line font-display font-bold text-[14px]"
                >
                  {num(i + 1)}
                </span>
                {t(k)}
              </li>
            ))}
          </ol>
          <div
            aria-hidden
            className="mt-3 flex items-center gap-2.5 text-[13px]"
          >
            <span>{num(0)}%</span>
            <span
              className="h-3.5 flex-1 border border-line"
              style={{ background: ramp }}
            />
            <span>{num(100)}%</span>
            <span
              className="ml-2 inline-block h-3.5 w-8 border border-line"
              style={{
                background:
                  "repeating-linear-gradient(45deg,#fff 0 4px,#9a9a9a 4px 6px)",
              }}
            />
            <span>{t("atBor")}</span>
          </div>

          <div
            aria-live="polite"
            className="mt-4 min-h-[124px] border border-line px-4 py-3"
          >
            {focus && (
              <>
                <p className="font-display font-semibold text-[20px] tracking-[0.02em]">
                  {nm(focus)}
                </p>
                <p className="mt-1 text-[15px] leading-snug">
                  <strong>
                    {fill(t("atShare"), {
                      date: d(day),
                      k: num(focus.k),
                      n: num(focus.n),
                      pts: num(focus.places),
                      p: num(focus.share * 100),
                    })}
                  </strong>{" "}
                  {fill(t("atStats"), {
                    med: d(focus.med),
                    p10: d(focus.p10),
                    p90: d(focus.p90),
                    false: num(focus.falsePct),
                    none: num(focus.none),
                  })}
                </p>
                <p className="mt-1.5 text-[14px] text-fg-muted">
                  {focus.rule.calibrated
                    ? fill(t("atCalibrated"), {
                        site: siteName(focus.rule.site),
                      })
                    : fill(t("atBorrowed"), {
                        site: siteName(focus.rule.site),
                        km: num(focus.rule.distanceKm),
                      })}
                </p>
              </>
            )}
          </div>
        </div>
      </section>

      {data && (
        <section aria-labelledby="rank">
          <h2 id="rank" className="font-display font-bold text-[34px]">
            {fill(t("atRank"), { date: d(day) })}
          </h2>
          <table className="mt-5 w-full border-collapse border-line border-t">
            <thead>
              <tr className="border-line border-b">
                <th
                  scope="col"
                  className="py-2 text-left font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  {t("division")}
                </th>
                <th
                  scope="col"
                  className="w-1/2 py-2 text-left font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  <span className="sr-only">{t("atRead2")}</span>
                </th>
                <th
                  scope="col"
                  className="py-2 text-right font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  %
                </th>
                <th
                  scope="col"
                  className="py-2 pl-6 text-left font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  {t("metaRule")}
                </th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((v) => (
                <tr
                  key={v.id}
                  className={
                    v.id === sel
                      ? "border-rule border-b bg-sea"
                      : "border-rule border-b"
                  }
                >
                  <th scope="row" className="py-1.5 text-left font-normal">
                    <button
                      type="button"
                      aria-pressed={v.id === sel}
                      onClick={() => setSel(v.id)}
                      className="px-1.5 py-0.5 font-display font-semibold text-[18px] tracking-[0.03em] hover:underline"
                    >
                      {nm(v)}
                    </button>
                  </th>
                  <td className="pr-4">
                    <span className="relative block h-3 bg-ink-800">
                      <span
                        className="absolute inset-y-0 left-0 bg-rain transition-[width] duration-200"
                        style={{ width: `${v.share * 100}%` }}
                      />
                    </span>
                  </td>
                  <td className="text-right text-[17px]">
                    {num(v.k)}/{num(v.n)} · {num(v.share * 100)}%
                  </td>
                  <td className="pl-6 text-[15px] text-fg-muted">
                    {v.rule.calibrated
                      ? `${siteName(v.rule.site)} · ${t("atOwn")}`
                      : `${siteName(v.rule.site)} · ${t("atBor")}, ${num(v.rule.distanceKm)} km`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {data && (
        <section aria-labelledby="check" className="max-w-5xl">
          <h2 id="check" className="font-display font-bold text-[34px]">
            {t("atCheckTitle")}
          </h2>
          <p className="mt-3 max-w-[68ch] text-[17px] text-fg-muted leading-relaxed">
            {t("atCheckBody")}
          </p>
          <table className="mt-5 w-full border-collapse border-line border-t">
            <thead>
              <tr className="border-line border-b">
                <th
                  scope="col"
                  className="py-2 text-left font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  {t("division")}
                </th>
                <th
                  scope="col"
                  className="py-2 text-right font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  {t("atColMed")}
                </th>
                <th
                  scope="col"
                  className="py-2 text-right font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  {t("atColWithin")}
                </th>
                <th
                  scope="col"
                  className="py-2 text-right font-display font-medium text-[13px] uppercase tracking-[0.06em]"
                >
                  {t("atColBy20")}
                </th>
              </tr>
            </thead>
            <tbody>
              {base.flatMap((v) =>
                v.check
                  ? [
                      <tr key={v.id} className="border-rule border-b">
                        <th
                          scope="row"
                          className="py-2 text-left font-display font-semibold text-[17px]"
                        >
                          {nm(v)}{" "}
                          <span className="font-sans font-normal text-[14px] text-fg-muted">
                            ({siteName(v.check.station)})
                          </span>
                        </th>
                        <td className="text-right text-[16px]">
                          {v.check.medianStation === null
                            ? "–"
                            : d(v.check.medianStation)}
                        </td>
                        <td className="text-right text-[16px]">
                          {v.check.otherMedians
                            .map((m) => (m === null ? "–" : d(m)))
                            .join(", ")}
                        </td>
                        <td className="text-right text-[16px]">
                          {num((v.check.by20Station / v.years.length) * 100)}% /{" "}
                          {num(
                            (v.check.by20Others / v.check.othersSeasons) * 100,
                          )}
                          %
                        </td>
                      </tr>,
                    ]
                  : [],
              )}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
