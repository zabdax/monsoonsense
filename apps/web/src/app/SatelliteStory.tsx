"use client";

import { useMotionValueEvent, useScroll } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { RevealText } from "@/components/Reveal";
import { SatelliteScene, type SceneSite } from "@/components/SatelliteScene";
import { onsetRgb } from "@/components/TowerMap";
import { type Backtest, dayIso, SITE_IDS, siteMeta } from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";

const BEATS: [TKey, TKey][] = [
  ["satS1", "satS1Sub"],
  ["satS2", "satS2Sub"],
  ["satS3", "satS3Sub"],
];

/** Sites coloured and labelled by their median onset (1981-2025), the app's ramp. */
function useSites(bt: Backtest | undefined): SceneSite[] {
  const { lang, date } = useLang();
  return useMemo(
    () =>
      SITE_IDS.map((id) => {
        const m = siteMeta(id);
        const hans = (bt?.sites[id].onsets.chirps ?? [])
          .map((o) => o.han)
          .filter((x): x is number => x !== null)
          .sort((a, b) => a - b);
        const mid = hans[Math.floor(hans.length / 2)];
        const name = lang === "bn" ? (m.nameBn ?? m.name) : m.name;
        return {
          label: mid === undefined ? name : `${name} · ${date(dayIso(mid))}`,
          labelLeft: id === "jashore",
          lat: m.lat,
          lon: m.lon,
          color:
            mid === undefined ? "#0b6fa8" : `rgb(${onsetRgb(mid).join(",")})`,
        };
      }),
    [bt, lang, date],
  );
}

/**
 * Screen 2 of the landing page: the real NASA GPM satellite, three scroll steps, one line each.
 * Every screen gets the scroll story (the camera moves only as the reader scrolls); phones
 * get lighter textures. With reduced motion the scene adds no motion of its own.
 */
export function SatelliteStory({ bt }: { bt: Backtest | undefined }) {
  const [lite, setLite] = useState(false);
  useEffect(() => {
    setLite(matchMedia("(max-width: 767px)").matches);
  }, []);
  return <Scroll sites={useSites(bt)} lite={lite} />;
}

function Scroll({ sites, lite }: { sites: SceneSite[]; lite: boolean }) {
  const { t } = useLang();
  const track = useRef<HTMLElement>(null);
  const progress = useRef(0);
  const { scrollYProgress } = useScroll({
    target: track,
    offset: ["start start", "end end"],
  });
  const [beat, setBeat] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    progress.current = p;
    setBeat(Math.min(BEATS.length - 1, Math.floor(p * BEATS.length)));
  });
  const [line, sub] = BEATS[beat] as [TKey, TKey];
  return (
    <section
      ref={track}
      className="relative h-[260svh]"
      aria-label={t("satS1")}
    >
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <SatelliteScene
          className="h-full w-full"
          progress={progress}
          sites={sites}
          labels={{ dpr: t("satDpr"), gmi: t("satGmi") }}
          ariaLabel={t("satAria")}
          noWebgl={t("satNoWebgl")}
          lite={lite}
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 mx-auto w-[calc(100%-2rem)] max-w-[1440px] pb-10 sm:w-[calc(100%-4rem)] sm:pb-14">
          <div className="max-w-[36rem] rounded-[20px] border border-rule bg-white/95 p-6 shadow-[0_10px_30px_-18px_rgb(17_17_17/0.35)] sm:p-7">
            <ol className="mb-3 flex gap-1.5" aria-hidden="true">
              {BEATS.map(([k], i) => (
                <li
                  key={k}
                  className={`h-1 w-8 rounded-full ${i <= beat ? "bg-fg" : "bg-fg/20"}`}
                />
              ))}
            </ol>
            <RevealText
              key={`${line}-${t(line)}`}
              as="p"
              onLoad
              stagger={0.045}
              text={t(line)}
              className="font-display font-bold text-[clamp(1.7rem,3.2vw,2.6rem)] leading-[1.08]"
            />
            <p
              key={`${sub}-${t(sub)}`}
              className="mt-3 max-w-[48ch] animate-rise text-[16px] text-fg-muted leading-relaxed [animation-delay:0.25s]"
            >
              {t(sub)}
            </p>
            {beat === BEATS.length - 1 && (
              <p className="mt-2 text-[13px] text-fg-subtle">
                {t("satSitesNote")}
              </p>
            )}
          </div>
          <p className="mt-3 max-w-[36rem] text-[12px] text-fg-subtle">
            {t("satCaption")}
          </p>
        </div>
      </div>
    </section>
  );
}
