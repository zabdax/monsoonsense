"use client";

import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  CirclePause,
  CloudRain,
  Droplet,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Search,
  Share2,
  ShieldCheck,
  Sprout,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Mark } from "@/components/Mark";
import { InstallButton } from "@/components/Pwa";
import { Reveal, RevealText, SmoothScroll } from "@/components/Reveal";
import { Loading } from "@/components/ui";
import {
  type Portal,
  type PortalDistrict,
  useDistricts,
  useLive,
  usePortal,
} from "@/lib/data";
import { type Lang, useLang } from "@/lib/i18n";
import { Assistant, type Tools } from "./Assistant";
import {
  C,
  downloadReminder,
  MoreHelp,
  MyFieldRow,
  OfflineBadge,
  seedlingStatus,
  useMyField,
} from "./FieldTools";
import { type Picto, PictoTile } from "./Pictos";

// The farmer-facing page: one district, one week, one answer, then what to do about it.
// Numbers come from packages/pipeline/src/portal.ts (2025 season replayed week by week).

type Verdict = "plant" | "ready" | "wait";
/** Plant at 6+ of 10, get ready at 4–5, else wait. The hindcast in portal.json uses the same cut-offs. */
const verdictOf = (keep: number): Verdict =>
  keep >= 6 ? "plant" : keep >= 4 ? "ready" : "wait";

const STYLE: Record<
  Verdict,
  { ink: string; tint: string; solid: string; Icon: typeof Sprout }
> = {
  plant: {
    ink: "#00715f",
    tint: "#e3f1ed",
    solid: "#00715f",
    Icon: CircleCheck,
  },
  ready: { ink: "#8a6100", tint: "#fbf3dd", solid: "#8a6100", Icon: Sprout },
  wait: {
    ink: "#a64b1c",
    tint: "#f8e9e1",
    solid: "#a64b1c",
    Icon: CirclePause,
  },
};

const EASE = [0.16, 1, 0.3, 1] as const;

/** Picture for each checklist line, in the same order as T[lang].todo[verdict]. */
const TODO_PICTOS: Record<Verdict, Picto[]> = {
  plant: ["transplant", "bunds", "spare"],
  ready: ["seedbed", "prepare", "checkSoon"],
  wait: ["oneShower", "saveWater", "nextWeek"],
};

const MONTHS: Record<Lang, string[]> = {
  bn: [
    "জানুয়ারি",
    "ফেব্রুয়ারি",
    "মার্চ",
    "এপ্রিল",
    "মে",
    "জুন",
    "জুলাই",
    "আগস্ট",
    "সেপ্টেম্বর",
    "অক্টোবর",
    "নভেম্বর",
    "ডিসেম্বর",
  ],
  en: [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "June",
    "July",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ],
};

const T = {
  bn: {
    eyebrow: "এই সপ্তাহের পরামর্শ",
    title: "ধান রোপণের পরামর্শ",
    district: "আপনার জেলা",
    change: "জেলা বদলান",
    plant: "এখন রোপণ করুন",
    ready: "প্রস্তুত হোন",
    wait: "অপেক্ষা করুন",
    short: { plant: "রোপণ", ready: "প্রস্তুতি", wait: "অপেক্ষা" } as Record<
      Verdict,
      string
    >,
    why: {
      plant: "আসল বর্ষা শুরু হয়ে গেছে বলে মনে হচ্ছে। জমিতে পানি জমলে চারা রোপণ করুন।",
      ready:
        "বর্ষা শুরুর পথে, কিন্তু এখনো নিশ্চিত নয়। চারা তৈরি রাখুন, কয়েক দিন পর আবার দেখুন।",
      wait: "এখনো আসল বর্ষা শুরু হয়নি। বৃষ্টির পর লম্বা শুকনো সময় আসতে পারে, তখন রোপণ করা চারা শুকিয়ে যেতে পারে।",
    } as Record<Verdict, string>,
    todoTitle: "এখন কী করবেন",
    todo: {
      plant: [
        "জমিতে পানি দাঁড়ালে চারা রোপণ করুন",
        "আইল মেরামত করুন, যাতে বৃষ্টির পানি জমিতে থাকে",
        "শুকনো সময় এলে কাজে লাগাতে বীজতলায় কিছু বাড়তি চারা রাখুন",
      ],
      ready: [
        "বীজতলায় চারা সুস্থ রাখুন",
        "জমি চাষ দিয়ে তৈরি রাখুন, আইল ঠিক করুন",
        "৩–৪ দিন পর এই পাতা আবার দেখুন",
      ],
      wait: [
        "এক দিনের ভারী বৃষ্টির পরেই রোপণ করবেন না",
        "চারা বীজতলায় রাখুন, বীজ ও সেচের পানি বাঁচান",
        "আগামী সপ্তাহে আবার দেখুন",
      ],
    } as Record<Verdict, string[]>,
    seasonTitle: "মৌসুম, সপ্তাহে সপ্তাহে",
    seasonHint: "যেকোনো সপ্তাহে চাপ দিয়ে সেই সপ্তাহের পরামর্শ দেখুন।",
    arrived: "আসল বর্ষা এল",
    chanceTitle: "বর্ষা শুরুর সম্ভাবনা",
    outOf: (k: string) => `১০-এ ${k}`,
    dots: (k: string, end: string) =>
      `সামনের দিনগুলো অতীতের এমন ১০টি বছরের মতো গেলে, তার ${k}টিতে ${end}-এর মধ্যে আসল বর্ষা শুরু হয়ে যায়।`,
    trackTitle: "এই পরামর্শ কতটা ঠিক?",
    track: {
      plant: (p: string) =>
        `অতীতের মৌসুমে পরীক্ষা করে দেখা গেছে: যখন এই পাতা "এখন রোপণ করুন" বলেছে, তখন ১০০ বারের মধ্যে ${p} বার আসল বর্ষা সত্যিই শুরু হয়ে গিয়েছিল।`,
      ready: (p: string) =>
        `যখন এই পাতা "প্রস্তুত হোন" বলেছে, তখন ১০০ বারের মধ্যে ${p} বার বর্ষা শুরু হয়েছিল। তাই এটি রোপণ নয়, প্রস্তুতির সময়।`,
      wait: (p: string) =>
        `যখন এই পাতা "অপেক্ষা করুন" বলেছে, তখন ১০০ বারের মধ্যে ${p} বার আসল বর্ষা তখনো শুরু হয়নি।`,
    } as Record<Verdict, (p: string) => string>,
    trackN: (n: string) => `${n}টি জেলা-সপ্তাহে পরীক্ষিত`,
    own: "এই জেলার নিজস্ব পরীক্ষিত বর্ষার নিয়ম ব্যবহার করা হয়েছে।",
    borrowed: (site: string, km: string) =>
      `এই জেলার নিজস্ব নিয়ম নেই, তাই ${site}-এর নিয়ম ব্যবহার করা হয়েছে (${km} কিমি দূরে)।`,
    far: " দূরত্ব বেশি, তাই এই পরামর্শ কম নিশ্চিত।",
    listen: "শুনুন",
    stop: "থামান",
    share: "শেয়ার করুন",
    copied: "কপি হয়েছে",
    noVoice:
      "এই ফোনে বাংলা কণ্ঠ নেই। যোগ করতে: সেটিংস → ভাষা → টেক্সট-টু-স্পিচ → Google → বাংলা ডাউনলোড করুন।",
    search: "জেলার নাম লিখুন",
    locate: "আমার অবস্থান ব্যবহার করুন",
    locating: "অবস্থান খোঁজা হচ্ছে…",
    locateFail: "অবস্থান পাওয়া যায়নি। তালিকা থেকে বেছে নিন।",
    none: "কোনো জেলা পাওয়া যায়নি",
    replay: "২০২৫ সালের আসল বৃষ্টির তথ্য দিয়ে মৌসুমটি সপ্তাহে সপ্তাহে আবার চালানো হয়েছে।",
    replayTag: "২০২৫ মৌসুমের পুনরাবৃত্তি",
    live: "লাইভ",
    replayShort: "২০২৫",
    liveFrom: "লাইভ পরামর্শ ২৫ মে থেকে",
    updated: (d: string) => `হালনাগাদ ${d}`,
    dataTo: (d: string) => `বৃষ্টির তথ্য ${d} পর্যন্ত`,
    provisional: " (শেষ কয়েক দিন প্রাথমিক উপগ্রহ তথ্য)",
    upcoming: "আসছে",
    thisWeek: "এই সপ্তাহ",
    outlook: (mm: string) => `আবহাওয়ার পূর্বাভাস: আগামী ৭ দিনে প্রায় ${mm} মিমি বৃষ্টি।`,
    dry: (n: string) =>
      `সতর্কতা: আগামী ${n} দিন তেমন বৃষ্টি নেই বলে পূর্বাভাস। সদ্য রোপা চারা শুকিয়ে যেতে পারে।`,
    stale: "এই জেলার বৃষ্টির তথ্য দেরিতে আসছে, তাই পরামর্শ পুরোনো হতে পারে।",
    liveNote:
      "এই মৌসুমের আসল বৃষ্টি (CHIRPS ও NASA IMERG উপগ্রহ তথ্য) দিয়ে প্রতিদিন সকালে হালনাগাদ হয়।",
    research: "গবেষণা টুল খুলুন",
  },
  en: {
    eyebrow: "This week's advice",
    title: "Rice planting advice",
    district: "Your district",
    change: "Change district",
    plant: "Plant now",
    ready: "Get ready",
    wait: "Wait",
    short: { plant: "Plant", ready: "Ready", wait: "Wait" } as Record<
      Verdict,
      string
    >,
    why: {
      plant:
        "The real monsoon looks to have started. Transplant once water stands in the field.",
      ready:
        "The monsoon is coming but isn't certain yet. Keep seedlings ready and check again in a few days.",
      wait: "The real monsoon hasn't started yet. A long dry spell may follow the rain, and seedlings planted now may dry out.",
    } as Record<Verdict, string>,
    todoTitle: "What to do now",
    todo: {
      plant: [
        "Transplant once water stands in the field",
        "Repair the bunds so the field holds rain water",
        "Keep some spare seedlings in the seedbed in case a dry spell comes",
      ],
      ready: [
        "Keep seedlings healthy in the seedbed",
        "Prepare the field and repair the bunds",
        "Check this page again in 3–4 days",
      ],
      wait: [
        "Don't transplant after just one heavy shower",
        "Keep seedlings in the seedbed; save seed and irrigation water",
        "Check again next week",
      ],
    } as Record<Verdict, string[]>,
    seasonTitle: "The season, week by week",
    seasonHint: "Tap any week to see the advice for that week.",
    arrived: "Real monsoon arrived",
    chanceTitle: "Chance the monsoon has started",
    outOf: (k: string) => `${k} in 10`,
    dots: (k: string, end: string) =>
      `If the coming days go like 10 similar past years, the real monsoon starts by ${end} in ${k} of them.`,
    trackTitle: "How often is this advice right?",
    track: {
      plant: (p: string) =>
        `Tested on past seasons: when this page said "Plant now", the real monsoon had already started ${p} times out of 100.`,
      ready: (p: string) =>
        `When this page said "Get ready", the monsoon had started ${p} times out of 100. That's why it says get ready, not plant.`,
      wait: (p: string) =>
        `When this page said "Wait", the real monsoon had not started yet ${p} times out of 100.`,
    } as Record<Verdict, (p: string) => string>,
    trackN: (n: string) => `Tested on ${n} district-weeks`,
    own: "Uses this district's own tested monsoon rule.",
    borrowed: (site: string, km: string) =>
      `No rule of its own, so it uses ${site}'s rule (${km} km away).`,
    far: " That's far, so this advice is less certain.",
    listen: "Listen",
    stop: "Stop",
    share: "Share",
    copied: "Copied",
    noVoice:
      "No Bangla voice on this phone. To add one: Settings → Language → Text-to-speech → Google → download Bangla.",
    search: "Type a district name",
    locate: "Use my location",
    locating: "Finding you…",
    locateFail: "Couldn't get your location. Pick from the list.",
    none: "No district found",
    replay: "The 2025 season replayed week by week with real 2025 rainfall.",
    replayTag: "2025 season replay",
    live: "Live",
    replayShort: "2025",
    liveFrom: "Live advice from 25 May",
    updated: (d: string) => `Updated ${d}`,
    dataTo: (d: string) => `rain data to ${d}`,
    provisional: " (last few days are early satellite estimates)",
    upcoming: "Soon",
    thisWeek: "This week",
    outlook: (mm: string) =>
      `Weather forecast: about ${mm} mm of rain in the next 7 days.`,
    dry: (n: string) =>
      `Warning: little rain is forecast for the next ${n} days. Newly transplanted seedlings may dry out.`,
    stale:
      "Rain data for this district is late, so this advice may be out of date.",
    liveNote:
      "Updated every morning with this season's real rain (CHIRPS and NASA IMERG satellite data).",
    research: "Open the research tool",
  },
};
type Copy = (typeof T)["en"];

const STORE_KEY = "ms-farmer-district";
// Storage can be blocked (private mode): the page must still work.
const readStored = () => {
  try {
    return localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
};

/** Standalone page for farmers: big type, one answer, no research toolbar. */
export function Farmer() {
  const { data: replay, error } = usePortal();
  const live = useLive();
  const { t, lang, setLang } = useLang();
  const [view, setView] = useState<"live" | "replay">("live");
  const liveOk = !!live.data && live.data.mode !== "preseason";
  const data = view === "live" && liveOk ? (live.data as Portal) : replay;
  const ready = !!replay && (live.data !== undefined || !!live.error);
  return (
    <div className="flex min-h-screen flex-col bg-ink-900">
      <SmoothScroll />
      <header className="sticky top-0 z-40 border-rule/70 border-b bg-ink-900/85 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <a href="/" className="flex items-center gap-2 text-fg no-underline">
            <Mark size={30} />
            <span className="font-display font-bold text-[17px]">
              {t("brand")}
            </span>
          </a>
          <div className="flex items-center gap-2">
            <InstallButton
              className="inline-flex items-center gap-1.5 rounded-full bg-fg px-3.5 py-2 font-semibold text-[15px] text-white hover:bg-rain"
              labelClassName="max-[420px]:sr-only"
              size={17}
            />
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "bn" : "en")}
              className="rounded-full border border-rule bg-ink-850 px-4 py-2 font-semibold text-[15px] text-fg hover:bg-ink-800"
            >
              {t("langToggle")}
            </button>
          </div>
        </div>
      </header>
      <main className="w-full flex-1 px-5 pt-6 pb-32 sm:px-8 lg:pb-12">
        {!ready || !data ? (
          <Loading error={error} />
        ) : (
          <Body
            key={data.mode ?? "replay"}
            data={data}
            liveOk={liveOk}
            preseason={live.data?.mode === "preseason"}
            view={view}
            setView={setView}
          />
        )}
      </main>
      <footer className="mx-auto w-full max-w-[1120px] px-5 pb-28 text-[13px] text-fg-subtle leading-normal sm:px-8 lg:pb-10">
        {t("disclaimer")}
      </footer>
    </div>
  );
}

function Body({
  data,
  liveOk,
  preseason,
  view,
  setView,
}: {
  data: Portal;
  liveOk: boolean;
  preseason: boolean;
  view: "live" | "replay";
  setView: (v: "live" | "replay") => void;
}) {
  const { lang } = useLang();
  const t = T[lang];
  const reduce = useReducedMotion();
  const [district, setDistrict] = useState("barisal");
  const isLive = !!data.mode;
  // Live: this week. Replay: 15–21 June.
  const [week, setWeek] = useState(data.current ?? 2);
  const [picking, setPicking] = useState(false);
  const [field, saveField] = useMyField();
  // The assistant's tools, rebuilt every render so they always see the current page.
  const tools = useRef<Tools>({});
  const { data: dists } = useDistricts();
  const c = C[lang];
  useEffect(() => {
    const s = readStored();
    if (s && data.districts.some((d) => d.id === s)) setDistrict(s);
  }, [data]);
  const choose = (id: string) => {
    setDistrict(id);
    setPicking(false);
    try {
      localStorage.setItem(STORE_KEY, id);
    } catch {}
  };

  const num = (s: string | number) =>
    lang === "bn"
      ? String(s).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] as string)
      : String(s);
  // Season day 0 = 1 April.
  const day = (i: number) => {
    const d = new Date(Date.UTC(data.season, 3, 1 + i));
    return `${num(d.getUTCDate())} ${MONTHS[lang][d.getUTCMonth()]}`;
  };

  const d = data.districts.find((x) => x.id === district) ?? data.districts[0];
  if (!d) return null;
  const keep = d.keep[week] ?? 0;
  const v = verdictOf(keep);
  const { ink, tint, Icon } = STYLE[v];
  const issue = data.issues[week] ?? 0;
  const dotsText = t.dots(num(keep), day(issue + 6));
  const iso = (x: string) => {
    const dt = new Date(`${x}T00:00:00Z`);
    return `${num(dt.getUTCDate())} ${MONTHS[lang][dt.getUTCMonth()]}`;
  };
  // Live: forecast rain total and the longest run of near-dry days (< 2 mm) ahead.
  const ahead = d.outlook ?? null;
  const aheadMm = ahead ? Math.round(ahead.reduce((a, b) => a + b, 0)) : 0;
  let dryRun = 0;
  if (ahead)
    for (let i = 0, run = 0; i < ahead.length; i++) {
      run = (ahead[i] as number) < 2 ? run + 1 : 0;
      dryRun = Math.max(dryRun, run);
    }
  const rule = d.rules[0];
  const siteName = data.sites[rule?.site ?? ""]?.[lang === "bn" ? 1 : 0] ?? "";
  const basis = d.ownRule
    ? t.own
    : `${t.borrowed(siteName, num(rule?.km ?? 0))}${d.far ? t.far : ""}`;
  const name = (x: { en: string; bn: string }) => (lang === "bn" ? x.bn : x.en);
  const division = data.divisions[d.division]?.[lang === "bn" ? 1 : 0];
  const arrivedWeek =
    d.observed2025 === null
      ? -1
      : data.issues.findIndex(
          (s) => d.observed2025 !== null && d.observed2025 <= s + 6,
        );
  const hc = data.hindcast;
  const trackPct = hc
    ? Math.round(
        100 *
          (v === "plant"
            ? hc.plant.onsetHadCome
            : v === "ready"
              ? hc.ready.onsetHadCome
              : hc.wait.onsetNotYet),
      )
    : null;
  const shareText = `${name(d)} · ${day(issue)}–${day(issue + 6)}: ${t[v]}. ${t.why[v]}`;
  const swap = `${d.id}-${week}-${lang}`;
  const dateOf = (x: Date) =>
    `${num(x.getUTCDate())} ${MONTHS[lang][x.getUTCMonth()]}`;
  const weekStart = new Date(Date.UTC(data.season, 3, 1 + issue));
  const seedling = seedlingStatus(field.sown, weekStart, lang, dateOf);
  // Upland: did this district's forecast rule lose more than a fixed 15 June nursery?
  const up = dists?.districts.find((x) => x.id === d.id)?.decisions.upland;
  const upWorse = !!up && up.forecastBayes > up.fixed0615 + 1;
  const extra: [string, Picto][] = [
    ...(field.type === "up"
      ? [
          (upWorse ? [c.upWorse, "officer"] : [c.upNote, "upland"]) as [
            string,
            Picto,
          ],
        ]
      : []),
    ...(v !== "wait" ? [[c.deadline, "deadline"] as [string, Picto]] : []),
  ];
  const todo: [string, Picto][] = [
    ...t.todo[v].map(
      (x, i) => [x, TODO_PICTOS[v][i] as Picto] as [string, Picto],
    ),
    ...extra,
  ];
  const sms = `${name(d)}, ${day(issue)}-${day(issue + 6)}: ${t[v]}. ${t.why[v]} (MonsoonSense)`;

  const available = d.keep.length;
  tools.current = {
    read_advice: () => ({
      page: isLive
        ? `live advice, updated ${data.asOf}`
        : `replay of the ${data.season} season (not live)`,
      season: data.season,
      district: name(d),
      division,
      week: `${day(issue)}–${day(issue + 6)} ${num(data.season)}`,
      verdict: v,
      advice: t[v],
      chance: `${keep} in 10`,
      why: t.why[v],
      explanation: dotsText,
      checklist: todo.map(([x]) => x),
      field: field.type === "up" ? "upland" : "lowland",
      seedlings: seedling?.text ?? "seedbed date not given",
      rain_forecast_next_7_days_mm: ahead ? aheadMm : null,
      dry_days_ahead: ahead ? dryRun : null,
      how_often_right:
        hc && trackPct !== null ? t.track[v](String(trackPct)) : null,
      rule: basis,
      weeks: data.issues.map((s, i) => ({
        week: day(s),
        advice: i < available ? t[verdictOf(d.keep[i] ?? 0)] : "not issued yet",
      })),
    }),
    set_district: ({ name: q }) => {
      const s = String(q ?? "")
        .trim()
        .toLowerCase();
      const all = data.districts;
      const hit =
        all.find((x) => x.en.toLowerCase() === s || x.bn === s || x.id === s) ??
        all.find(
          (x) => x.en.toLowerCase().startsWith(s) || x.bn.startsWith(s),
        ) ??
        all.find(
          (x) => s && (x.en.toLowerCase().includes(s) || x.bn.includes(s)),
        );
      if (!hit)
        throw new Error(
          `No district matches "${q}". Names: ${all.map((x) => x.en).join(", ")}`,
        );
      choose(hit.id);
      return `Now showing ${hit.en} (${hit.bn}).`;
    },
    set_week: ({ which }) => {
      const w = String(which ?? "this").toLowerCase();
      let i = week;
      if (w === "this") i = data.current ?? 2;
      else if (w === "next") i = week + 1;
      else if (w === "previous") i = week - 1;
      else if (/^\d{4}-\d{2}-\d{2}$/.test(w)) {
        const at = Math.round(
          (Date.parse(`${w}T00:00:00Z`) - Date.UTC(data.season, 3, 1)) / 864e5,
        );
        i = data.issues.findIndex((s) => at >= s && at <= s + 6);
        if (i < 0)
          throw new Error(
            `The advice covers ${day(data.issues[0] ?? 0)} to ${day((data.issues.at(-1) ?? 0) + 6)} only.`,
          );
      } else
        throw new Error('Use "this", "next", "previous" or a YYYY-MM-DD date.');
      if (i < 0 || i >= available)
        throw new Error("That week has no advice yet.");
      setWeek(i);
      return `Now showing ${day(data.issues[i] ?? 0)}–${day((data.issues[i] ?? 0) + 6)}.`;
    },
    set_field: ({ field_type, seedbed_sown }) => {
      // Empty or missing values keep what is saved.
      const type =
        field_type === "upland"
          ? "up"
          : field_type === "lowland"
            ? "low"
            : field.type;
      let sown = field.sown;
      if (typeof seedbed_sown === "string" && seedbed_sown.trim()) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(seedbed_sown.trim()))
          throw new Error("seedbed_sown must be YYYY-MM-DD");
        sown = seedbed_sown.trim();
      }
      saveField({ type, sown });
      return `Saved: ${type === "up" ? "upland" : "lowland"}, seedbed ${sown ?? "not given"}.`;
    },
    list_districts: () => data.districts.map((x) => ({ en: x.en, bn: x.bn })),
    set_reminder: () => {
      downloadReminder(c.remindTitle(name(d)), location.href);
      return "Reminder file opened; the farmer confirms it in their calendar.";
    },
    call_helpline: () => {
      location.href = "tel:16123";
      return "Opened the phone dialer for 16123.";
    },
  };

  return (
    <div className="mx-auto grid max-w-[1120px] grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-10">
      {/* Left: the answer. */}
      <div className="lg:sticky lg:top-24 lg:self-start">
        <div className="flex flex-wrap items-center gap-2 text-[15px] text-fg-subtle">
          <h1 className="font-normal text-[15px]">{t.eyebrow}</h1>
          <OfflineBadge />
          {liveOk ? (
            <span className="inline-flex rounded-full bg-ink-800 p-0.5 text-[13px]">
              {(["live", "replay"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={view === k}
                  onClick={() => setView(k)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 ${view === k ? "bg-ink-850 font-semibold text-fg shadow-[0_1px_2px_rgb(17_17_17/0.15)]" : "text-fg-muted"}`}
                >
                  {k === "live" && data.mode !== "postseason" && (
                    <i className="relative size-2 rounded-full bg-risk">
                      {view === "live" && (
                        <i className="absolute inset-0 animate-ping rounded-full bg-risk/60" />
                      )}
                    </i>
                  )}
                  {k === "replay"
                    ? t.replayShort
                    : data.mode === "postseason"
                      ? num(data.season)
                      : t.live}
                </button>
              ))}
            </span>
          ) : (
            <span className="rounded-full bg-ink-800 px-2.5 py-0.5 text-[13px] text-fg-muted">
              {preseason ? `${t.liveFrom} · ${t.replayTag}` : t.replayTag}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setPicking(true)}
          aria-label={`${t.change}: ${name(d)}`}
          className="group mt-3 flex w-full items-center gap-3 rounded-[20px] border border-rule bg-ink-850 px-4 py-3.5 text-left shadow-[0_1px_2px_rgb(17_17_17/0.05)] transition-colors hover:border-fg/25"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sea text-rain">
            <MapPin size={22} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] text-fg-subtle">
              {t.district}
              {division ? ` · ${division}` : ""}
            </span>
            <span className="block truncate font-display font-bold text-[26px] leading-tight">
              {name(d)}
            </span>
          </span>
          <span className="flex items-center gap-1 rounded-full bg-ink-800 px-3 py-1.5 font-semibold text-[14px] text-fg-muted group-hover:bg-ink-700">
            {t.change}
            <ChevronDown size={16} aria-hidden />
          </span>
        </button>
        <MyFieldRow
          field={field}
          onSave={saveField}
          season={data.season}
          fmt={(iso) => dateOf(new Date(`${iso}T00:00:00Z`))}
        />

        <motion.section
          aria-live="polite"
          layout={!reduce}
          className="relative mt-4 overflow-hidden rounded-[28px] px-6 pt-6 pb-8 sm:px-8"
          animate={{ backgroundColor: tint, color: ink }}
          transition={{ duration: 0.5, ease: EASE }}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold text-[16px] opacity-85">
              {day(issue)} – {day(issue + 6)} · {num(data.season)}
            </span>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={v}
                initial={
                  reduce ? false : { scale: 0.4, rotate: -25, opacity: 0 }
                }
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                exit={{ scale: 0.4, opacity: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 20 }}
                className="grid size-16 place-items-center rounded-full bg-white/70"
              >
                <Icon aria-hidden size={38} strokeWidth={2} />
              </motion.span>
            </AnimatePresence>
          </div>
          <RevealText
            key={`v-${swap}`}
            as="p"
            onLoad
            stagger={0.07}
            text={t[v]}
            className="mt-3 font-display font-bold text-[clamp(3rem,9vw,4.75rem)] leading-[1.02] tracking-[-0.025em]"
          />
          <motion.p
            key={`why-${swap}`}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: EASE }}
            className="mt-4 max-w-[34ch] text-[20px] text-fg leading-[1.5]"
          >
            {t.why[v]}
          </motion.p>
        </motion.section>
        {isLive && data.asOf && (
          <p className="mt-2.5 px-1 text-[13px] text-fg-subtle">
            {t.updated(iso(data.asOf))}
            {d.dataThrough ? ` · ${t.dataTo(iso(d.dataThrough))}` : ""}
            {data.provisionalFrom ? t.provisional : ""}
          </p>
        )}
        {d.stale && (
          <p role="alert" className="mt-2 px-1 text-[14px] text-risk">
            {t.stale}
          </p>
        )}

        <Actions
          t={t}
          speech={`${name(d)}. ${t[v]}. ${t.why[v]} ${dotsText}`}
          share={shareText}
          className="mt-4 hidden gap-3 lg:flex"
        />
      </div>

      {/* Right: the season, the odds, what to do and why to trust it. */}
      <div className="space-y-5">
        <Reveal className="card p-5 sm:p-6">
          <h2 className="font-display font-bold text-[21px]">
            {t.seasonTitle}
          </h2>
          <p className="mt-0.5 text-[15px] text-fg-subtle">{t.seasonHint}</p>
          <div
            className="-mx-1 mt-4 flex gap-1.5 overflow-x-auto px-1 pt-1 pb-6 [scrollbar-width:none]"
            data-lenis-prevent
          >
            {data.issues.map((s, i) => {
              const k = d.keep[i] ?? 0;
              const wv = verdictOf(k);
              const on = i === week;
              if (i >= d.keep.length)
                return (
                  <span
                    // biome-ignore lint/suspicious/noArrayIndexKey: issue weeks are fixed.
                    key={i}
                    className="flex min-w-[4.4rem] flex-1 flex-col items-center gap-1.5 rounded-2xl border border-rule border-dashed px-1.5 pt-2.5 pb-2 text-fg-subtle"
                  >
                    <span className="text-[13px]">{day(s)}</span>
                    <span className="grid size-8 place-items-center rounded-full bg-ink-800">
                      ·
                    </span>
                    <span className="text-[13px]">{t.upcoming}</span>
                  </span>
                );
              return (
                <button
                  // biome-ignore lint/suspicious/noArrayIndexKey: issue weeks are fixed.
                  key={i}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${day(s)}–${day(s + 6)}: ${t[wv]}`}
                  onClick={() => setWeek(i)}
                  className={`relative flex min-w-[4.4rem] flex-1 flex-col items-center gap-1.5 rounded-2xl px-1.5 pt-2.5 pb-2 transition-[background-color,box-shadow] ${on ? "bg-ink-850 shadow-[0_0_0_2px_var(--color-fg),0_8px_20px_-10px_rgb(17_17_17/0.4)]" : "bg-ink-800 hover:bg-ink-700"}`}
                >
                  <span className="text-[13px] text-fg-muted">{day(s)}</span>
                  <span
                    className="grid size-8 place-items-center rounded-full text-white"
                    style={{ background: STYLE[wv].solid }}
                  >
                    {wv === "plant" ? (
                      <Check size={17} strokeWidth={3} aria-hidden />
                    ) : wv === "ready" ? (
                      <Sprout size={16} strokeWidth={2.5} aria-hidden />
                    ) : (
                      <CirclePause size={16} strokeWidth={2.5} aria-hidden />
                    )}
                  </span>
                  <span
                    className="font-semibold text-[13px]"
                    style={{ color: STYLE[wv].ink }}
                  >
                    {t.short[wv]}
                  </span>
                  {isLive && i === data.current && (
                    <span className="-bottom-5 absolute whitespace-nowrap font-semibold text-[11px] text-risk">
                      {t.thisWeek}
                    </span>
                  )}
                  {i === arrivedWeek && (
                    <span className="-bottom-5 absolute flex items-center gap-0.5 whitespace-nowrap text-[11px] text-rain">
                      <CloudRain size={12} aria-hidden />
                      {t.arrived}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Reveal>

        <Reveal className="card p-5 sm:p-6" delay={0.05}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display font-bold text-[21px]">
              {t.chanceTitle}
            </h2>
            <span className="font-display font-bold text-[28px] text-rain">
              {t.outOf(num(keep))}
            </span>
          </div>
          <div
            className="mt-4 grid grid-cols-10 gap-1.5"
            aria-hidden
            key={`drops-${swap}`}
          >
            {Array.from({ length: 10 }, (_, i) => (
              <motion.span
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed 10 drops
                key={i}
                initial={reduce ? false : { y: -14, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                  delay: i * 0.04,
                  type: "spring",
                  stiffness: 500,
                  damping: 18,
                }}
                className="grid place-items-center"
              >
                <Droplet
                  className={i < keep ? "text-rain" : "text-ink-600"}
                  fill="currentColor"
                  strokeWidth={0}
                  size={30}
                />
              </motion.span>
            ))}
          </div>
          <p className="mt-3 text-[16px] text-fg-muted leading-snug">
            {dotsText}
          </p>
          {ahead && week === data.current && (
            <p className="mt-3 border-rule border-t pt-3 text-[15px] text-fg-muted leading-snug">
              <CloudRain
                size={16}
                className="mr-1.5 inline align-[-3px] text-rain"
                aria-hidden
              />
              {t.outlook(num(aheadMm))}
            </p>
          )}
          {ahead && week === data.current && dryRun >= 5 && v !== "wait" && (
            <p
              role="alert"
              className="mt-2 rounded-2xl bg-[#f8e9e1] px-3 py-2.5 text-[15px] text-dry leading-snug"
            >
              {t.dry(num(dryRun))}
            </p>
          )}
        </Reveal>

        <Reveal className="card p-5 sm:p-6" delay={0.05}>
          <h2 className="font-display font-bold text-[21px]">{t.todoTitle}</h2>
          {seedling && (
            <p
              className="mt-3 flex items-start gap-2 rounded-2xl px-3 py-2.5 text-[15px] leading-snug"
              style={{
                background:
                  seedling.tone === "good"
                    ? STYLE.plant.tint
                    : seedling.tone === "wait"
                      ? STYLE.ready.tint
                      : STYLE.wait.tint,
                color:
                  seedling.tone === "good"
                    ? STYLE.plant.ink
                    : seedling.tone === "wait"
                      ? STYLE.ready.ink
                      : STYLE.wait.ink,
              }}
            >
              <Sprout size={18} className="mt-px shrink-0" aria-hidden />
              {seedling.text}
            </p>
          )}
          <ol className="mt-4 space-y-3" key={`todo-${swap}`}>
            {todo.map(([s, pic], i) => (
              <motion.li
                key={s}
                initial={reduce ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{
                  delay: 0.1 + i * 0.08,
                  duration: 0.5,
                  ease: EASE,
                }}
                className="flex items-center gap-3.5 text-[18px] leading-snug"
              >
                <span className="relative">
                  <PictoTile name={pic} />
                  <span
                    className="-top-1.5 -left-1.5 absolute grid size-6 place-items-center rounded-full font-bold text-[12px] text-white ring-2 ring-ink-850"
                    style={{ background: STYLE[v].solid }}
                  >
                    {num(i + 1)}
                  </span>
                </span>
                {s}
              </motion.li>
            ))}
          </ol>
        </Reveal>

        {hc && trackPct !== null && (
          <Reveal className="card p-5 sm:p-6" delay={0.05}>
            <div className="flex items-center gap-2.5">
              <ShieldCheck size={22} className="text-aqua" aria-hidden />
              <h2 className="font-display font-bold text-[21px]">
                {t.trackTitle}
              </h2>
            </div>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-ink-700">
              <motion.div
                key={`bar-${swap}`}
                className="h-full rounded-full bg-aqua"
                initial={reduce ? false : { width: 0 }}
                animate={{ width: `${trackPct}%` }}
                transition={{ duration: 1.1, ease: EASE }}
              />
            </div>
            <p className="mt-3 text-[16px] text-fg leading-snug">
              {t.track[v](num(trackPct))}
            </p>
            <p className="mt-2 text-[13px] text-fg-subtle">
              {t.trackN(num(hc.weeks.toLocaleString("en-US")))}. {basis}
            </p>
          </Reveal>
        )}
        {!hc && <p className="text-[15px] text-fg-subtle">{basis}</p>}

        <Reveal delay={0.05}>
          <MoreHelp district={name(d)} sms={sms} />
        </Reveal>

        <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-[13px] text-fg-subtle">
          <span>{isLive ? t.liveNote : t.replay}</span>
          <a
            href="/app/"
            className="inline-flex items-center gap-1 font-semibold text-rain"
          >
            {t.research}
            <ArrowUpRight size={15} aria-hidden />
          </a>
        </div>
      </div>

      {/* Phones: the two actions stay under the thumb. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-rule border-t bg-ink-900/90 px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <Actions
          t={t}
          speech={`${name(d)}. ${t[v]}. ${t.why[v]} ${dotsText}`}
          share={shareText}
          className="mx-auto flex max-w-[560px] gap-3"
        />
      </div>

      <Assistant tools={tools} />

      {picking && (
        <DistrictSheet
          t={t}
          data={data}
          current={d.id}
          week={week}
          onPick={choose}
          onClose={() => setPicking(false)}
        />
      )}
    </div>
  );
}

/** Listen (read aloud) and Share. */
function Actions({
  t,
  speech,
  share,
  className,
}: {
  t: Copy;
  speech: string;
  share: string;
  className?: string;
}) {
  const { lang } = useLang();
  const [speaking, setSpeaking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    // Chrome lists voices only after `voiceschanged`; asking early warms the list.
    speechSynthesis.getVoices();
    return () => speechSynthesis.cancel();
  }, []);
  useEffect(() => {
    if (!note) return;
    const id = setTimeout(() => setNote(null), note.length > 40 ? 6000 : 2600);
    return () => clearTimeout(id);
  }, [note]);

  const speak = () => {
    if (!("speechSynthesis" in window)) return setNote(t.noVoice);
    if (speaking) {
      speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(speech);
    u.lang = lang === "bn" ? "bn-BD" : "en-GB";
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((x) => x.lang.toLowerCase().startsWith(lang));
    if (voice) u.voice = voice;
    else if (lang === "bn" && voices.length) return setNote(t.noVoice);
    u.onend = () => setSpeaking(false);
    u.onerror = () => setSpeaking(false);
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    setSpeaking(true);
  };

  const doShare = async () => {
    const payload = { title: "MonsoonSense", text: share, url: location.href };
    try {
      if (navigator.share) return await navigator.share(payload);
      await navigator.clipboard.writeText(`${share} ${location.href}`);
      setNote(t.copied);
    } catch {}
  };

  return (
    <div className={`relative ${className ?? ""}`}>
      <button
        type="button"
        onClick={speak}
        aria-pressed={speaking}
        className="flex flex-[1.4] items-center justify-center gap-2.5 rounded-full bg-rain py-4 font-semibold text-[19px] text-white transition-[scale,background-color] hover:bg-[#095c8c] active:scale-[0.97]"
      >
        {speaking ? (
          <Square size={20} fill="currentColor" aria-hidden />
        ) : (
          <Volume2 size={24} aria-hidden />
        )}
        {speaking ? t.stop : t.listen}
      </button>
      <button
        type="button"
        onClick={doShare}
        className="flex flex-1 items-center justify-center gap-2 rounded-full border border-rule bg-ink-850 py-4 font-semibold text-[18px] text-fg transition-[scale,background-color] hover:bg-ink-800 active:scale-[0.97]"
      >
        <Share2 size={20} aria-hidden />
        {t.share}
      </button>
      <AnimatePresence>
        {note && (
          <motion.p
            role="status"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="-top-3 -translate-y-full absolute inset-x-0 mx-auto w-fit max-w-full rounded-2xl bg-fg px-4 py-2 text-center text-[14px] text-white leading-snug"
          >
            {note}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Full-height sheet: search, "use my location", and every district grouped by division. */
function DistrictSheet({
  t,
  data,
  current,
  week,
  onPick,
  onClose,
}: {
  t: Copy;
  data: Portal;
  current: string;
  week: number;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const { lang } = useLang();
  const ref = useRef<HTMLDialogElement>(null);
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState<"idle" | "busy" | "fail">("idle");
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  const name = (x: { en: string; bn: string }) => (lang === "bn" ? x.bn : x.en);
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const nm = (x: PortalDistrict) => (lang === "bn" ? x.bn : x.en);
    const hit = (x: PortalDistrict) =>
      !s || x.en.toLowerCase().includes(s) || x.bn.includes(s);
    return Object.keys(data.divisions)
      .map((div) => ({
        div,
        items: data.districts
          .filter((x) => x.division === div && hit(x))
          .sort((a, b) => nm(a).localeCompare(nm(b), lang)),
      }))
      .filter((g) => g.items.length);
  }, [q, data, lang]);

  // Nearest district centroid to the phone's GPS position. GPS works offline.
  const locate = () => {
    if (!("geolocation" in navigator)) return setLoc("fail");
    setLoc("busy");
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        try {
          const res = await fetch("/data/districts.json");
          const js = (await res.json()) as {
            districts: { id: string; centroid: [number, number] }[];
          };
          const { latitude: la, longitude: lo } = p.coords;
          const k = Math.cos((la * Math.PI) / 180);
          let best: string | null = null;
          let bd = Number.POSITIVE_INFINITY;
          for (const x of js.districts) {
            const dd =
              ((x.centroid[0] - lo) * k) ** 2 + (x.centroid[1] - la) ** 2;
            if (dd < bd && data.districts.some((y) => y.id === x.id)) {
              bd = dd;
              best = x.id;
            }
          }
          // More than ~3° away: not in Bangladesh, so don't guess.
          if (best && bd < 9) onPick(best);
          else setLoc("fail");
        } catch {
          setLoc("fail");
        }
      },
      () => setLoc("fail"),
      { timeout: 12000, maximumAge: 600000 },
    );
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click to close; Esc closes a modal dialog natively.
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={t.change}
      className="m-0 mt-auto h-[88svh] max-h-none w-full max-w-none rounded-t-[28px] border-0 bg-ink-900 p-0 text-fg backdrop:bg-black/45 backdrop:backdrop-blur-sm sm:m-auto sm:h-[80vh] sm:w-[min(32rem,calc(100%-2rem))] sm:rounded-[28px]"
    >
      <div className="flex h-full flex-col">
        <div className="border-rule border-b p-5 pb-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-[24px]">{t.change}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="grid size-10 place-items-center rounded-full bg-ink-800 text-fg-muted hover:bg-ink-700"
            >
              <X size={20} />
            </button>
          </div>
          <label className="mt-4 flex items-center gap-2.5 rounded-2xl border border-rule bg-ink-850 px-4 py-3 focus-within:border-rain">
            <Search size={20} className="text-fg-subtle" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t.search}
              aria-label={t.search}
              className="w-full bg-transparent text-[18px] outline-none placeholder:text-fg-subtle"
            />
          </label>
          <button
            type="button"
            onClick={locate}
            disabled={loc === "busy"}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl bg-sea py-3 font-semibold text-[16px] text-rain hover:bg-[#cde6f4] disabled:opacity-70"
          >
            {loc === "busy" ? (
              <LoaderCircle size={19} className="animate-spin" aria-hidden />
            ) : (
              <LocateFixed size={19} aria-hidden />
            )}
            {loc === "busy" ? t.locating : t.locate}
          </button>
          {loc === "fail" && (
            <p role="alert" className="mt-2 text-[14px] text-risk">
              {t.locateFail}
            </p>
          )}
        </div>
        <div
          className="flex-1 overflow-y-auto overscroll-contain px-3 pb-6"
          data-lenis-prevent
        >
          {groups.length === 0 && (
            <p className="p-6 text-center text-fg-subtle">{t.none}</p>
          )}
          {groups.map((g) => (
            <section key={g.div} className="mt-4">
              <h3 className="px-3 pb-1 font-semibold text-[13px] text-fg-subtle">
                {data.divisions[g.div]?.[lang === "bn" ? 1 : 0]}
              </h3>
              <ul>
                {g.items.map((x) => {
                  const v = verdictOf(x.keep[week] ?? 0);
                  return (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => onPick(x.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-[18px] hover:bg-ink-800 ${x.id === current ? "bg-ink-800 font-semibold" : ""}`}
                      >
                        {name(x)}
                        <span className="flex items-center gap-2">
                          {x.id === current && (
                            <Check
                              size={18}
                              className="text-rain"
                              aria-hidden
                            />
                          )}
                          <i
                            className="size-2.5 rounded-full"
                            style={{ background: STYLE[v].solid }}
                            aria-hidden
                          />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
