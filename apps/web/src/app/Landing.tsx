"use client";

import { ArrowRight, Pause, Play } from "lucide-react";
import { motion, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Mark } from "@/components/Mark";
import { InstallButton } from "@/components/Pwa";
import { CountUp, Reveal, RevealText, SmoothScroll } from "@/components/Reveal";
import { Footer } from "@/components/Shell";
import { type Backtest, useBacktest, useLive } from "@/lib/data";
import { type TKey, useLang } from "@/lib/i18n";
import { SatelliteStory } from "./SatelliteStory";

/**
 * Landing page, one idea per screen, in the order a judge's questions come:
 * why care (hero) → how (satellite) → what goes wrong (problem) → what we found
 * (finding) → can I trust it (trust) → go try it (tool).
 */

type Bi = { en: string; bn: string };
interface Photo {
  src: string;
  alt: Bi;
  place: Bi;
  credit: string;
  license: readonly [string, string];
  url: string;
}
/** Stored in public/media so they load without a third party; each needs its credit and licence. */
const PROBLEM_PHOTO: Photo = {
  src: "/media/broll-new-seedlings.webp",
  alt: {
    en: "Rows of newly transplanted seedlings standing in water, July",
    bn: "জুলাইয়ে পানিতে দাঁড়ানো সদ্য রোপা চারার সারি",
  },
  place: { en: "Monsoon, July", bn: "বর্ষা, জুলাই" },
  credit: "Gautam Paul",
  license: ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"],
  url: "https://commons.wikimedia.org/wiki/File:%E0%A6%A7%E0%A6%BE%E0%A6%A8%E0%A6%95%E0%A7%8D%E0%A6%B7%E0%A7%87%E0%A6%A4.jpg",
};
const TRUST_PHOTO: Photo = {
  src: "/media/broll-brri-rajshahi.webp",
  alt: {
    en: "Rice trial plots with variety signboards at the Bangladesh Rice Research Institute",
    bn: "বাংলাদেশ ধান গবেষণা ইনস্টিটিউটে জাতের সাইনবোর্ডসহ ধানের পরীক্ষামূলক প্লট",
  },
  place: { en: "BRRI Rajshahi", bn: "ব্রি রাজশাহী" },
  credit: "Tahmid Reza",
  license: ["CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"],
  url: "https://commons.wikimedia.org/wiki/File:A_Paddy_Field_in_BRRI_Rajshahi.jpg",
};
const PHOTOS = [PROBLEM_PHOTO, TRUST_PHOTO];

/** Share of the 180 site-seasons with at least one false onset: a fixed fact of the CHIRPS record. */
const FALSE_SHARE = 72;

const MODULES: [TKey, TKey, string][] = [
  ["tool1Title", "tool1Body", "/app/observatory/"],
  ["tool2Title", "tool2Body", "/app/forecast/"],
  ["tool3Title", "tool3Body", "/app/decision/"],
  ["tool4Title", "tool4Body", "/app/validation/"],
];

/** Seconds of overlap where the next copy fades in: hides the cut at the loop point. */
const XFADE = 1.5;

function HeroVideo() {
  const { t } = useLang();
  const a = useRef<HTMLVideoElement>(null);
  const b = useRef<HTMLVideoElement>(null);
  const cur = useRef<0 | 1>(0);
  const [playing, setPlaying] = useState(true);
  // Always loop (Zarif's call), with a pause button (WCAG 2.2.2). The clip's last frame does
  // not match its first, so instead of `loop` two copies take turns: near the end of one,
  // the other restarts on top of it at opacity 0 and fades in while the first plays out.
  useEffect(() => {
    const [va, vb] = [a.current, b.current];
    if (!va || !vb) return;
    const vids = [va, vb] as const;
    vids[0].play().catch(() => setPlaying(false));
    let raf = 0;
    let switching = false;
    // A finished copy rewinds at once, so its first frame is decoded long before it is needed.
    const rewind = (e: Event) => {
      (e.target as HTMLVideoElement).currentTime = 0;
    };
    for (const v of vids) v.addEventListener("ended", rewind);
    const tick = () => {
      const v = vids[cur.current] as HTMLVideoElement;
      const next = vids[cur.current ^ 1] as HTMLVideoElement;
      if (next.preload === "none" && v.currentTime > 2) next.preload = "auto";
      // Start early enough that the fade ends before the outgoing copy runs out.
      if (
        !switching &&
        !v.paused &&
        v.duration &&
        v.currentTime > v.duration - XFADE - 0.5
      ) {
        switching = true;
        next.style.transition = "none";
        next.style.opacity = "0";
        next.style.zIndex = "1";
        v.style.zIndex = "0";
        if (next.currentTime > 0.05) next.currentTime = 0;
        const fadeIn = () => {
          next.style.transition = `opacity ${XFADE}s ease-in-out`;
          next.style.opacity = "1";
          cur.current = (cur.current ^ 1) as 0 | 1;
          switching = false;
        };
        // Fade only once the new copy has really drawn a frame: no blank or stalled start.
        next
          .play()
          .then(() => {
            if ("requestVideoFrameCallback" in next)
              next.requestVideoFrameCallback(() => fadeIn());
            else requestAnimationFrame(fadeIn);
          })
          .catch(() => {
            switching = false;
          });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      for (const v of vids) v.removeEventListener("ended", rewind);
    };
  }, []);
  const toggle = () => {
    const v = (cur.current ? b : a).current;
    if (!v) return;
    if (v.paused) {
      void v.play();
      setPlaying(true);
    } else {
      a.current?.pause();
      b.current?.pause();
      setPlaying(false);
    }
  };
  return (
    <>
      {[a, b].map((r, i) => (
        <video
          // biome-ignore lint/suspicious/noArrayIndexKey: two fixed copies of one clip.
          key={i}
          ref={r}
          className="absolute inset-0 h-full w-full object-cover"
          style={{ zIndex: i === 0 ? 1 : 0 }}
          src="/media/hero-farmer.mp4"
          poster="/media/hero-farmer-poster.webp" // first frame: the hero shows before video data arrives
          muted
          playsInline
          // The second copy downloads only once the first is playing: no contention on slow links.
          preload={i === 0 ? "auto" : "none"}
          tabIndex={-1}
          aria-hidden="true"
        />
      ))}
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

/** 144 farmer types as dots: the first `worse` in risk red, the rest pale. */
function Dots({
  worse,
  total,
  label,
}: {
  worse: number;
  total: number;
  label: string;
}) {
  return (
    <motion.div
      role="img"
      aria-label={label}
      className="grid w-full max-w-[22rem] grid-cols-12 gap-1.5"
      initial="off"
      whileInView="on"
      viewport={{ once: true, margin: "0px 0px -15% 0px" }}
      transition={{ staggerChildren: 0.006 }}
    >
      {Array.from({ length: total }, (_, i) => (
        <motion.span
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-size dot grid, order never changes.
          key={i}
          variants={{
            off: { scale: 0.2, opacity: 0 },
            on: { scale: 1, opacity: 1 },
          }}
          transition={{ type: "spring", stiffness: 420, damping: 22 }}
          className={`aspect-square rounded-full ${i < worse ? "bg-risk" : "bg-ink-600"}`}
        />
      ))}
    </motion.div>
  );
}

function Figure({ p, className }: { p: Photo; className?: string }) {
  const { lang } = useLang();
  return (
    <figure className={className}>
      <img
        src={p.src}
        alt={p.alt[lang]}
        loading="lazy"
        decoding="async"
        width={1200}
        height={900}
        className="aspect-[4/3] w-full rounded-[20px] object-cover"
      />
      <figcaption className="mt-2 font-water text-[15px] text-fg-muted italic">
        {p.place[lang]}
      </figcaption>
    </figure>
  );
}

/** Counts of farmer types worse off than their usual date, over all four sites. */
function worseCounts(b: Backtest) {
  const all = Object.values(b.sites).flatMap((s) => s.whoBenefits);
  return {
    total: all.length,
    one: all.filter((x) => x.broadcast.value < 0).length,
    own: all.filter((x) => x.probabilistic.value < 0).length,
  };
}

export function Landing() {
  const { t, lang, setLang, num, date } = useLang();
  const { data } = useBacktest();
  const { data: live } = useLive();
  const counts = data ? worseCounts(data) : null;
  const skill = data?.pooled.verification.rpss.analog.vsEvolving ?? null;
  const signed = (x: number) => `${x >= 0 ? "+" : ""}${num(x * 100, 1)}%`;
  const heroWrap = useRef<HTMLDivElement>(null);
  const { scrollYProgress: heroP } = useScroll({
    target: heroWrap,
    offset: ["start start", "end start"],
  });
  // No pinning: the hero fades to paper as it scrolls away, so the satellite follows at once.
  const whiteOut = useTransform(heroP, [0.05, 0.7], [0, 1]);
  const heroLift = useTransform(heroP, [0, 1], [0, 160]); // text lags behind: parallax
  // A small header with "Open the tool" once the hero has gone.
  const [pastHero, setPastHero] = useState(false);
  useEffect(() => {
    const on = () => setPastHero(scrollY > innerHeight * 1.1);
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);

  return (
    <>
      <SmoothScroll />
      <div
        className={`fixed inset-x-0 top-0 z-50 flex justify-center pt-3 transition-[opacity,translate] duration-300 ${pastHero ? "opacity-100" : "pointer-events-none -translate-y-3 opacity-0"}`}
      >
        <div className="flex items-center gap-2 rounded-full border border-rule bg-white/95 py-1.5 pr-1.5 pl-2 shadow-[0_8px_24px_-14px_rgb(17_17_17/0.4)]">
          <a
            href="/"
            className="flex items-center gap-2 pr-2 text-fg no-underline"
          >
            <Mark size={26} />
            <span className="font-display font-bold text-[16px]">
              {t("brand")}
            </span>
          </a>
          <InstallButton
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-[14px] hover:bg-ink-800"
            labelClassName="max-sm:sr-only"
          />
          <button
            type="button"
            onClick={() => setLang(lang === "en" ? "bn" : "en")}
            className="rounded-full px-3 py-1.5 font-display text-[14px] hover:bg-ink-800"
          >
            {t("langToggle")}
          </button>
          <a
            href="/app/"
            className="inline-flex items-center gap-1.5 rounded-full bg-fg px-4 py-1.5 font-display font-semibold text-[14px] text-white no-underline hover:bg-rain"
          >
            {t("landNav")}
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* 1. Hero: who it is for, the question, the answer in one sentence, one button.
          It fades through white as it scrolls away. */}
      <div ref={heroWrap} className="relative">
        <section className="relative isolate flex h-[100svh] flex-col overflow-hidden bg-[#1d2a1f] text-white">
          <HeroVideo />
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
              <InstallButton
                className="glass glass-dark glass-capsule inline-flex items-center gap-2 px-3.5 py-2 font-display text-[16px] sm:px-4"
                labelClassName="max-sm:sr-only"
                size={17}
              />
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
          <div className="relative z-10 mx-auto mt-auto w-[calc(100%-2rem)] max-w-[1440px] pt-24 pb-20 sm:w-[calc(100%-4rem)] sm:pb-24">
            <motion.div className="max-w-[56rem]" style={{ y: heroLift }}>
              <motion.p
                key={`eyebrow-${lang}`}
                className="text-[15px] text-white/85"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              >
                {t("heroEyebrow")}
              </motion.p>
              {live?.mode === "live" && live.asOf && (
                <motion.a
                  href="/farmer/"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.3 }}
                  className="glass glass-dark glass-capsule mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 text-[14px] text-white no-underline"
                >
                  <i className="relative size-2 rounded-full bg-[#ff6b5e]">
                    <i className="absolute inset-0 animate-ping rounded-full bg-[#ff6b5e]/70" />
                  </i>
                  {t("liveNow")} {date(live.asOf)}
                  <ArrowRight size={14} aria-hidden="true" />
                </motion.a>
              )}
              <RevealText
                key={`title-${lang}`}
                as="h1"
                onLoad
                delay={0.15}
                stagger={0.09}
                lines={[t("heroTitle1"), t("heroTitle2")]}
                className="mt-4 font-display font-bold text-[clamp(3.25rem,9vw,8.25rem)] leading-[0.92]"
              />
              <motion.p
                key={`claim-${lang}`}
                className="mt-6 max-w-[44ch] text-[clamp(1.15rem,1.8vw,1.4rem)] text-white/95 leading-snug"
                initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{
                  duration: 1,
                  delay: 0.65,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {t("heroClaim")}
              </motion.p>
              <motion.div
                className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4"
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.9,
                  delay: 0.85,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                <a
                  href="/app/"
                  className="glass glass-tinted glass-capsule inline-flex items-center gap-3 px-7 py-3.5 font-display font-semibold text-[20px] text-white no-underline"
                >
                  {t("landNav")}
                  <ArrowRight size={20} aria-hidden="true" />
                </a>
                {/* Farmers skip the research tool: a quieter text link to their own page. */}
                <a
                  href="/farmer/"
                  className="inline-flex items-center gap-1.5 font-display text-[18px] text-white underline decoration-white/50 underline-offset-[6px] hover:decoration-white"
                >
                  {t("landFarmer")}
                  <ArrowRight size={17} aria-hidden="true" />
                </a>
              </motion.div>
            </motion.div>
          </div>
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-ink-900"
            style={{ opacity: whiteOut }}
          />
        </section>
      </div>

      {/* Everything after the hero sits on one paper page. */}
      <main className="relative flow-root bg-ink-900">
        {/* 2. How: the satellite. */}
        <SatelliteStory bt={data} />

        <div className="mx-auto w-[calc(100%-2rem)] max-w-[1440px] pt-24 pb-8 sm:w-[calc(100%-4rem)] sm:pt-32">
          {/* 3. What goes wrong: false onsets. */}
          <section className="grid items-center gap-10 lg:grid-cols-[7fr_5fr]">
            <div>
              <RevealText
                key={`prob-${lang}`}
                text={t("problemTitle")}
                className="font-display font-bold text-[clamp(2.1rem,4vw,3.4rem)] leading-[1.02]"
              />
              <Reveal
                as="p"
                delay={0.15}
                className="mt-4 max-w-[50ch] text-[18px] text-fg-muted leading-relaxed"
              >
                {t("probShort")}
              </Reveal>
              <p className="mt-10 font-display font-bold text-[clamp(4.5rem,11vw,9rem)] text-dry leading-[0.85]">
                <CountUp
                  to={FALSE_SHARE}
                  format={(x) => `${num(Math.round(x))}%`}
                />
              </p>
              <Reveal
                as="p"
                delay={0.2}
                className="mt-3 text-[18px] text-fg-muted"
              >
                {t("statFalse")}
              </Reveal>
            </div>
            <Reveal y={48}>
              <Figure p={PROBLEM_PHOTO} />
            </Reveal>
          </section>

          {/* 4. What we found: 144 dots, twice. */}
          <section className="mt-28">
            <RevealText
              key={`find-${lang}`}
              text={t("findHead")}
              className="max-w-[20ch] font-display font-bold text-[clamp(2.1rem,4vw,3.4rem)] leading-[1.02]"
            />
            <Reveal
              as="p"
              delay={0.15}
              className="mt-4 max-w-[60ch] text-[18px] text-fg-muted leading-relaxed"
            >
              {t("findIntro")}
            </Reveal>
            {counts && (
              <div className="mt-10 grid gap-12 md:grid-cols-2">
                {(
                  [
                    ["findOne", counts.one],
                    ["findOwn", counts.own],
                  ] as const
                ).map(([k, n], j) => (
                  <Reveal key={k} delay={j * 0.15}>
                    <h3 className="font-display font-semibold text-[22px]">
                      {t(k)}
                    </h3>
                    <p className="mt-1 mb-4 font-display font-bold text-[clamp(2.6rem,5vw,4rem)] leading-none">
                      <CountUp
                        to={(100 * n) / counts.total}
                        format={(x) => `${num(Math.round(x))}%`}
                      />{" "}
                      <span className="font-semibold text-[18px] text-fg-muted">
                        {t("findWorse")} ({num(n)}/{num(counts.total)})
                      </span>
                    </p>
                    <Dots
                      worse={n}
                      total={counts.total}
                      label={`${t(k)}: ${num(n)}/${num(counts.total)} ${t("findWorse")}`}
                    />
                  </Reveal>
                ))}
              </div>
            )}
            <p className="mt-6 text-[14px] text-fg-subtle">
              {t("kWorseOffHint")}
            </p>
          </section>

          {/* 5. Why trust it: how it was tested, how good it is, what it is not. */}
          <section className="mt-28 grid gap-10 lg:grid-cols-[5fr_7fr]">
            <Reveal y={48} className="order-last lg:order-first">
              <Figure p={TRUST_PHOTO} />
            </Reveal>
            <div>
              <RevealText
                key={`trust-${lang}`}
                text={t("trustTitle")}
                className="font-display font-bold text-[clamp(2.1rem,4vw,3.4rem)] leading-[1.02]"
              />
              <dl className="mt-8">
                <div className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-6 border-rule border-t py-5">
                  <dt className="font-display font-bold text-[clamp(2rem,3.4vw,2.8rem)] leading-none">
                    <CountUp to={180} format={(x) => num(Math.round(x))} />
                  </dt>
                  <dd>
                    <p className="text-[17px] text-fg">{t("trust1")}</p>
                    <p className="mt-1 text-[14px] text-fg-subtle">
                      {t("trust1Note")}
                    </p>
                  </dd>
                </div>
                <div className="grid grid-cols-[minmax(8rem,auto)_1fr] gap-x-6 border-rule border-t py-5">
                  <dt className="font-display font-bold text-[clamp(2rem,3.4vw,2.8rem)] leading-none">
                    {skill ? signed(skill.value) : "…"}
                  </dt>
                  <dd>
                    <p className="text-[17px] text-fg">{t("trust2")}</p>
                    <p className="mt-1 text-[14px] text-fg-subtle">
                      {t("trust2Note")}
                      {skill && `: ${signed(skill.lo)} … ${signed(skill.hi)}`}
                    </p>
                  </dd>
                </div>
                <div className="border-rule border-y py-5">
                  <dt className="font-display font-semibold text-[18px]">
                    {t("trust3Title")}
                  </dt>
                  <dd className="mt-1 text-[16px] text-fg-muted leading-relaxed">
                    {t("trust3")}
                  </dd>
                </div>
              </dl>
              <a
                href="/app/validation/"
                className="mt-6 inline-flex items-center gap-2 font-display font-semibold text-[18px] text-rain"
              >
                {t("trustLink")}
                <ArrowRight size={18} aria-hidden="true" />
              </a>
            </div>
          </section>

          {/* 6. Go try it. */}
          <section className="mt-28">
            <RevealText
              key={`tool-${lang}`}
              text={t("toolTitle")}
              className="border-rule border-b pb-3 font-display font-bold text-[clamp(1.9rem,3vw,2.5rem)]"
            />
            <ol className="grid md:grid-cols-2">
              {MODULES.map(([title, body, href], i) => (
                <Reveal
                  as="li"
                  key={title}
                  delay={(i % 2) * 0.1 + Math.floor(i / 2) * 0.08}
                  className="border-rule border-b md:odd:border-r"
                >
                  <a
                    href={href}
                    className="grid h-full grid-cols-[2.5rem_1fr] gap-x-3 py-6 text-fg no-underline transition-colors hover:bg-ink-800 md:px-6"
                  >
                    <span className="font-display font-bold text-[28px] text-rain leading-none">
                      {num(i + 1)}
                    </span>
                    <span>
                      <span className="block font-display font-semibold text-[22px]">
                        {t(title)}
                      </span>
                      <span className="mt-1.5 block text-[16px] text-fg-muted leading-relaxed">
                        {t(body)}
                      </span>
                    </span>
                  </a>
                </Reveal>
              ))}
            </ol>
            <a
              href="/app/"
              className="mt-10 inline-flex items-center gap-3 rounded-full bg-line px-7 py-3 font-display font-semibold text-[19px] text-ink-900 no-underline transition-[background-color,scale] hover:bg-rain active:scale-[0.97]"
            >
              {t("landNav")}
              <ArrowRight size={20} aria-hidden="true" />
            </a>
          </section>

          {/* 7. Footer, with photo credits. */}
          <Footer />
          <p className="mt-3 text-fg-subtle text-xs">
            {t("landPhotos")}:{" "}
            {PHOTOS.map((p, i) => (
              <span key={p.src}>
                {i > 0 && " · "}
                <a href={p.url}>{p.credit}</a> (
                <a href={p.license[1]}>{p.license[0]}</a>)
              </span>
            ))}
            . {t("landResized")}
          </p>
        </div>
      </main>
    </>
  );
}
