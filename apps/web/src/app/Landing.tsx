"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Mark } from "@/components/Mark";
import { Footer } from "@/components/Shell";
import { type Backtest, useBacktest } from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";

/** B-roll stills, stored in public/media so the page runs offline. Each needs its credit and licence. */
const UNSPLASH = ["Unsplash License", "https://unsplash.com/license"] as const;
const BY_SA = [
  "CC BY-SA 4.0",
  "https://creativecommons.org/licenses/by-sa/4.0/",
] as const;
const BY = [
  "CC BY 4.0",
  "https://creativecommons.org/licenses/by/4.0/",
] as const;
type Bi = { en: string; bn: string };
const BROLL: {
  src: string;
  alt: Bi;
  place: Bi;
  credit: string;
  license: readonly [string, string];
  url: string;
}[] = [
  {
    src: "/media/broll-planting-gazipur.webp",
    alt: {
      en: "Two farmers bent over, transplanting rice seedlings into a flooded field",
      bn: "দুজন কৃষক পানিভরা জমিতে ধানের চারা রোপণ করছেন",
    },
    place: { en: "Gazipur", bn: "গাজীপুর" },
    credit: "fardouse lomat jahan rumpa",
    license: UNSPLASH,
    url: "https://unsplash.com/photos/42MnwWLx0rw",
  },
  {
    src: "/media/broll-new-seedlings.webp",
    alt: {
      en: "Rows of newly transplanted seedlings standing in water, July",
      bn: "জুলাইয়ে পানিতে দাঁড়ানো সদ্য রোপা চারার সারি",
    },
    place: { en: "Monsoon, July", bn: "বর্ষা, জুলাই" },
    credit: "Gautam Paul",
    license: BY_SA,
    url: "https://commons.wikimedia.org/wiki/File:%E0%A6%A7%E0%A6%BE%E0%A6%A8%E0%A6%95%E0%A7%8D%E0%A6%B7%E0%A7%87%E0%A6%A4.jpg",
  },
  {
    src: "/media/broll-monsoon-cloud.webp",
    alt: {
      en: "Green paddy field under a heavy grey monsoon sky",
      bn: "ঘন ধূসর বর্ষার মেঘের নিচে সবুজ ধানক্ষেত",
    },
    place: { en: "Rainy season", bn: "বর্ষাকাল" },
    credit: "Sadek Husein",
    license: UNSPLASH,
    url: "https://unsplash.com/photos/oS2AK15fCCI",
  },
  {
    src: "/media/broll-field-chilmari.webp",
    alt: {
      en: "A person standing in a wide flooded rice field",
      bn: "পানিভরা বিস্তৃত ধানক্ষেতে দাঁড়িয়ে একজন মানুষ",
    },
    place: { en: "Chilmari", bn: "চিলমারী" },
    credit: "Kabiur Rahman Riyad",
    license: UNSPLASH,
    url: "https://unsplash.com/photos/oTtL2Z-4i1s",
  },
  {
    src: "/media/broll-ponded-field.webp",
    alt: {
      en: "Ponded field of young seedlings reflecting trees at dusk",
      bn: "সন্ধ্যায় পানি জমা ক্ষেতে কচি চারা, পানিতে গাছের ছায়া",
    },
    place: { en: "After transplanting", bn: "রোপণের পর" },
    credit: "MdRamjanAliWiki",
    license: BY,
    url: "https://commons.wikimedia.org/wiki/File:Rice_seedlings_after_transplantation_in_rural_Bangladesh.jpg",
  },
  {
    src: "/media/broll-brri-rajshahi.webp",
    alt: {
      en: "Rice trial plots with variety signboards at the Bangladesh Rice Research Institute",
      bn: "বাংলাদেশ ধান গবেষণা ইনস্টিটিউটে জাতের সাইনবোর্ডসহ ধানের পরীক্ষামূলক প্লট",
    },
    place: { en: "BRRI Rajshahi", bn: "ব্রি রাজশাহী" },
    credit: "Tahmid Reza",
    license: BY_SA,
    url: "https://commons.wikimedia.org/wiki/File:A_Paddy_Field_in_BRRI_Rajshahi.jpg",
  },
];

// Headline numbers. Skill and who-benefits come from backtest.json (the same file the
// Findings page reads), so they follow every pipeline rerun. Seasons and the false-onset
// share are fixed facts of the 4-site, 45-season CHIRPS record.
type Num = (x: number, d?: number) => string;
const pct = (n: Num, x: number, d = 0) => `${n(x * 100, d)}%`;
const worseOff = (n: Num, b: Backtest) =>
  `${pct(n, b.pooled.whoBenefits.broadcastLoss)} → ${pct(n, b.pooled.whoBenefits.probabilisticLoss)}`;
const NUMBERS: {
  value: (n: Num, b: Backtest) => string;
  label: TKey;
  note?: (n: Num, b: Backtest) => string;
}[] = [
  {
    value: (n) => n(180),
    label: "statSeasons",
    note: (n) => `${n(4)} × ${n(45)}`,
  },
  { value: (n) => `${n(72)}%`, label: "statFalse" },
  {
    value: (n, b) => {
      const r = b.pooled.verification.rpss.analog.vsEvolving;
      return r ? `${r.value >= 0 ? "+" : ""}${pct(n, r.value, 1)}` : "–";
    },
    label: "statSkill",
    note: (n, b) => {
      const r = b.pooled.verification.rpss.analog.vsEvolving;
      return r ? `[${n(r.lo * 100, 1)}, ${n(r.hi * 100, 1)}]` : "";
    },
  },
  { value: worseOff, label: "kWorseOff" },
];

const MODULES: [TKey, TKey][] = [
  ["m1Title", "m1Body"],
  ["m2Title", "m2Body"],
  ["m3Title", "m3Body"],
  ["m4Title", "m4Body"],
];

function HeroVideo() {
  const { t } = useLang();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  // Always loop (Zarif's call). Slow ambient footage with a pause button (WCAG 2.2.2).
  // Some browsers block autoplay until the page settles: try again once loaded.
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.play().catch(() => setPlaying(false));
  }, []);
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play();
    else v.pause();
  };
  return (
    <>
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-cover"
        src="/media/hero-planting.mp4"
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        tabIndex={-1}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? t("landPause") : t("landPlay")}
        className="glass glass-dark glass-capsule absolute right-4 bottom-4 z-10 grid size-11 place-items-center sm:right-8 sm:bottom-8"
      >
        {playing ? <Pause size={18} /> : <Play size={18} />}
      </button>
    </>
  );
}

export function Landing() {
  const { t, lang, setLang, num } = useLang();
  const { data } = useBacktest();
  // "…" only for the moment before backtest.json arrives (a few ms, it is local).
  const show = (f: (n: Num, b: Backtest) => string) =>
    data ? f(num, data) : "…";
  return (
    <>
      <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#1d2a1f] text-white">
        <HeroVideo />
        {/* Scrims: dark at the top for the nav, darker bottom-left where the headline sits. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_bottom,rgb(0_0_0/0.45),transparent_22%),linear-gradient(to_top,rgb(0_0_0/0.78),rgb(0_0_0/0.25)_55%,transparent_80%)]"
        />

        <header className="relative z-10 mx-auto mt-4 flex w-[calc(100%-2rem)] max-w-[1440px] items-center justify-between gap-3 sm:mt-6 sm:w-[calc(100%-4rem)]">
          <a
            href="/"
            className="glass glass-dark glass-capsule flex items-center gap-2.5 py-1.5 pr-5 pl-2 text-white no-underline"
          >
            <Mark size={32} />
            <span className="font-display font-bold text-[20px]">
              {t("brand")}
            </span>
          </a>
          <nav aria-label="Main" className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className="glass glass-dark glass-capsule px-4 py-2 font-display text-[16px]"
            >
              {t("langToggle")}
            </button>
            <a
              href="/app/"
              className="glass glass-dark glass-capsule hidden px-5 py-2 font-display text-[16px] text-white no-underline sm:block"
            >
              {t("landNav")}
            </a>
          </nav>
        </header>

        <div className="relative z-10 mx-auto mt-auto grid w-[calc(100%-2rem)] max-w-[1440px] items-end gap-8 pt-24 pb-20 sm:w-[calc(100%-4rem)] sm:pb-24 lg:grid-cols-[1fr_320px]">
          <div className="animate-rise">
            <p className="text-[15px] text-white/85">{t("heroEyebrow")}</p>
            <h1 className="mt-4 font-display font-bold text-[clamp(3.25rem,9vw,8.25rem)] leading-[0.88]">
              {t("heroTitle1")}
              <br />
              {t("heroTitle2")}
            </h1>
            <p className="mt-6 max-w-[58ch] text-[18px] text-white/90 leading-relaxed">
              {t("heroBody")}
            </p>
            <a
              href="/app/"
              className="glass glass-tinted glass-capsule mt-8 inline-flex items-center gap-3 px-7 py-3.5 font-display font-semibold text-[20px] text-white no-underline"
            >
              {t("landCta")}
              <ArrowRight size={20} aria-hidden="true" />
            </a>
          </div>
          <aside className="glass glass-dark animate-rise p-5 [animation-delay:150ms]">
            <p className="font-display text-[14px] text-white/80">
              {t("findingTitle")}
            </p>
            <p className="mt-2 font-display font-bold text-[52px] leading-none">
              {show(worseOff)}
            </p>
            <p className="mt-3 text-[15px] text-white/90 leading-snug">
              {t("kWorseOff")}
            </p>
            <p className="mt-2 text-[13px] text-white/70">
              {t("kWorseOffHint")}
            </p>
          </aside>
        </div>
      </section>

      <div className="sky-panel mx-auto my-6 w-[calc(100%-1.5rem)] max-w-[1440px] px-4 pt-10 pb-6 sm:my-10 sm:w-[calc(100%-3rem)] sm:px-10 sm:pt-14">
        <section className="grid gap-10 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 className="font-display font-bold text-[clamp(2.25rem,4vw,3.5rem)] leading-[0.95]">
              {t("problemTitle")}
            </h2>
            <p className="mt-5 max-w-[60ch] text-[17px] text-fg-muted leading-relaxed">
              {t("problemBody")}
            </p>
          </div>
          <div>
            <h2 className="border-rule border-b pb-2 font-display text-[15px] text-fg-subtle">
              {t("findTitle")}
            </h2>
            <dl>
              {NUMBERS.map((r) => (
                <div
                  key={r.label}
                  className="grid grid-cols-[minmax(9rem,auto)_1fr] items-baseline gap-x-6 border-rule border-b py-4"
                >
                  <dt className="font-display font-bold text-[clamp(1.9rem,3.4vw,2.75rem)] leading-none">
                    {show(r.value)}
                  </dt>
                  <dd className="text-[16px] text-fg-muted">
                    {t(r.label)}
                    {r.note && (
                      <span className="ml-2 text-fg-subtle">
                        {show(r.note)}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {BROLL.length > 0 && (
          <section aria-label={t("landPhotos")} className="mt-20">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {BROLL.map((p) => (
                <li key={p.src}>
                  <figure>
                    <img
                      src={p.src}
                      alt={p.alt[lang]}
                      loading="lazy"
                      decoding="async"
                      width={1200}
                      height={900}
                      className="aspect-[4/3] w-full rounded-[14px] object-cover shadow-[0_1px_2px_rgb(17_17_17/0.08),0_10px_24px_-12px_rgb(17_17_17/0.25)]"
                    />
                    <figcaption className="mt-2 font-water text-[15px] text-fg-muted italic">
                      {p.place[lang]}
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-20">
          <h2 className="border-rule border-b pb-3 font-display font-bold text-[clamp(1.9rem,3vw,2.5rem)]">
            {t("modulesTitle")}
          </h2>
          <ol className="grid md:grid-cols-2">
            {MODULES.map(([title, body], i) => (
              <li
                key={title}
                className="grid grid-cols-[2.5rem_1fr] gap-x-3 border-rule border-b py-6 md:odd:border-r md:odd:pr-8 md:even:pl-8"
              >
                <span className="font-display font-bold text-[28px] text-rain leading-none">
                  {num(i + 1)}
                </span>
                <div>
                  <h3 className="font-display font-semibold text-[22px]">
                    {t(title)}
                  </h3>
                  <p className="mt-1.5 text-[16px] text-fg-muted leading-relaxed">
                    {t(body)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <a
            href="/app/"
            className="mt-10 inline-flex items-center gap-3 rounded-full bg-line px-7 py-3 transition-[background-color,scale] active:scale-[0.97] font-display font-semibold text-[19px] text-ink-900 no-underline hover:bg-rain"
          >
            {t("landCta")}
            <ArrowRight size={20} aria-hidden="true" />
          </a>
        </section>

        <Footer />
        {BROLL.length > 0 && (
          <p className="mt-3 text-fg-subtle text-xs">
            {t("landPhotos")}:{" "}
            {BROLL.map((p, i) => (
              <span key={p.src}>
                {i > 0 && " · "}
                <a href={p.url}>{p.credit}</a> (
                <a href={p.license[1]}>{p.license[0]}</a>)
              </span>
            ))}
            . {t("landResized")}
          </p>
        )}
      </div>
    </>
  );
}
