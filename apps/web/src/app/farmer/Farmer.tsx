"use client";

import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CirclePause,
  Sprout,
  Volume2,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Mark } from "@/components/Mark";
import { Loading } from "@/components/ui";
import { type Portal, usePortal } from "@/lib/data";
import { type Lang, useLang } from "@/lib/i18n";

// The farmer-facing page: one district, one week, one answer. Numbers come from
// packages/pipeline/src/portal.ts (2025 season replayed week by week).

type Verdict = "plant" | "ready" | "wait";
/** Plant at 6+ of 10, get ready at 4–5, else wait. The hindcast in portal.json uses the same cut-offs. */
const verdictOf = (keep: number): Verdict =>
  keep >= 6 ? "plant" : keep >= 4 ? "ready" : "wait";

const STYLE: Record<
  Verdict,
  { ink: string; tint: string; Icon: typeof Sprout }
> = {
  plant: { ink: "#00715f", tint: "#e3f1ed", Icon: CircleCheck },
  ready: { ink: "#8a6100", tint: "#fbf3dd", Icon: Sprout },
  wait: { ink: "#a64b1c", tint: "#f8e9e1", Icon: CirclePause },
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
    title: "ধান রোপণের পরামর্শ",
    district: "আপনার জেলা",
    plant: "এখন রোপণ করুন",
    ready: "প্রস্তুত হোন",
    wait: "অপেক্ষা করুন",
    why: {
      plant: "আসল বর্ষা শুরু হয়ে গেছে বলে মনে হচ্ছে। জমিতে পানি জমলে চারা রোপণ করুন।",
      ready:
        "বর্ষা শুরুর পথে, কিন্তু এখনো নিশ্চিত নয়। চারা তৈরি রাখুন, কয়েক দিন পর আবার দেখুন।",
      wait: "এখনো আসল বর্ষা শুরু হয়নি। বৃষ্টির পর লম্বা শুকনো সময় আসতে পারে, তখন রোপণ করা চারা শুকিয়ে যেতে পারে।",
    } as Record<Verdict, string>,
    dots: (k: string, end: string) =>
      `সামনের দিনগুলো অতীতের এমন ১০টি বছরের মতো গেলে, তার ${k}টিতে ${end}-এর মধ্যে আসল বর্ষা শুরু হয়ে যায়`,
    own: "এই জেলার নিজস্ব পরীক্ষিত বর্ষার নিয়ম ব্যবহার করা হয়েছে।",
    borrowed: (site: string, km: string) =>
      `এই জেলার নিজস্ব নিয়ম নেই, তাই ${site}-এর নিয়ম ব্যবহার করা হয়েছে (${km} কিমি দূরে)।`,
    far: " দূরত্ব বেশি, তাই এই পরামর্শ কম নিশ্চিত।",
    listen: "শুনুন",
    noVoice: "এই ফোনে বাংলা কণ্ঠ পাওয়া যায়নি।",
    prev: "আগের সপ্তাহ",
    next: "পরের সপ্তাহ",
    replay: "২০২৫ সালের আসল বৃষ্টির তথ্য দিয়ে মৌসুমটি সপ্তাহে সপ্তাহে আবার চালানো হয়েছে।",
  },
  en: {
    title: "Rice planting advice",
    district: "Your district",
    plant: "Plant now",
    ready: "Get ready",
    wait: "Wait",
    why: {
      plant:
        "The real monsoon looks to have started. Transplant once water stands in the field.",
      ready:
        "The monsoon is coming but isn't certain yet. Keep seedlings ready and check again in a few days.",
      wait: "The real monsoon hasn't started yet. A long dry spell may follow the rain, and seedlings planted now may dry out.",
    } as Record<Verdict, string>,
    dots: (k: string, end: string) =>
      `If the coming days go like 10 similar past years, the real monsoon starts by ${end} in ${k} of them`,
    own: "Uses this district's own tested monsoon rule.",
    borrowed: (site: string, km: string) =>
      `No rule of its own, so it uses ${site}'s rule (${km} km away).`,
    far: " That's far, so this advice is less certain.",
    listen: "Listen",
    noVoice: "No voice found on this device.",
    prev: "Previous week",
    next: "Next week",
    replay: "The 2025 season replayed week by week with real 2025 rainfall.",
  },
};

const STORE_KEY = "ms-farmer-district";
// Storage can be blocked (private mode): the page must still work.
const readStored = () => {
  try {
    return localStorage.getItem(STORE_KEY);
  } catch {
    return null;
  }
};

/** Standalone page for farmers: plain background over the sky, no research toolbar. */
export function Farmer() {
  const { data, error } = usePortal();
  const { t, lang, setLang } = useLang();
  return (
    <div className="flex min-h-screen flex-col bg-ink-900">
      <header className="mx-auto flex w-full max-w-[520px] items-center justify-between px-6 py-4">
        <a href="/" className="flex items-center gap-2 text-fg no-underline">
          <Mark size={26} />
          <span className="font-semibold text-[15px] text-fg-muted">
            {t("brand")}
          </span>
        </a>
        <button
          type="button"
          onClick={() => setLang(lang === "en" ? "bn" : "en")}
          className="rounded-full border border-rule px-3.5 py-1 text-[15px] text-fg"
        >
          {t("langToggle")}
        </button>
      </header>
      <main className="w-full flex-1 px-6 pt-4 pb-10">
        {!data ? <Loading error={error} /> : <Body data={data} />}
      </main>
      <footer className="mx-auto w-full max-w-[520px] px-6 pb-8 text-[13px] text-fg-subtle leading-normal">
        {t("disclaimer")}
      </footer>
    </div>
  );
}

function Body({ data }: { data: Portal }) {
  const { lang } = useLang();
  const t = T[lang];
  const [district, setDistrict] = useState("barisal");
  const [week, setWeek] = useState(2); // 15–21 June
  useEffect(() => {
    const s = readStored();
    if (s && data.districts.some((d) => d.id === s)) setDistrict(s);
  }, [data]);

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
  const rule = d.rules[0];
  const basis = d.ownRule
    ? t.own
    : `${t.borrowed(data.sites[rule?.site ?? ""]?.[lang === "bn" ? 1 : 0] ?? "", num(rule?.km ?? 0))}${d.far ? t.far : ""}`;

  const name = (x: { en: string; bn: string }) => (lang === "bn" ? x.bn : x.en);
  const groups = Object.keys(data.divisions).map((div) => ({
    div,
    items: data.districts
      .filter((x) => x.division === div)
      .sort((a, b) => name(a).localeCompare(name(b), lang)),
  }));

  const speak = () => {
    const u = new SpeechSynthesisUtterance(`${t[v]}. ${t.why[v]} ${dotsText}`);
    u.lang = lang === "bn" ? "bn-BD" : "en-GB";
    const voices = speechSynthesis.getVoices();
    const voice = voices.find((x) => x.lang.toLowerCase().startsWith(lang));
    if (voice) u.voice = voice;
    else if (lang === "bn" && voices.length) {
      alert(t.noVoice);
      return;
    }
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  };

  return (
    <div className="mx-auto max-w-[520px]">
      <h1 className="font-display font-bold text-[clamp(1.75rem,3vw,2.25rem)] text-fg leading-tight">
        {t.title}
      </h1>

      <label
        htmlFor="district"
        className="mt-8 block text-[15px] text-fg-subtle"
      >
        {t.district}
      </label>
      <select
        id="district"
        value={d.id}
        onChange={(e) => {
          setDistrict(e.target.value);
          try {
            localStorage.setItem(STORE_KEY, e.target.value);
          } catch {}
        }}
        className="mt-1 max-w-full cursor-pointer appearance-none bg-transparent bg-[length:20px] bg-[right_center] bg-no-repeat pr-8 font-bold text-[28px] text-fg tracking-[-0.01em] [field-sizing:content]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23515154' stroke-width='2.5' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
        }}
      >
        {groups.map((g) => (
          <optgroup
            key={g.div}
            label={data.divisions[g.div]?.[lang === "bn" ? 1 : 0]}
          >
            {g.items.map((x) => (
              <option key={x.id} value={x.id}>
                {name(x)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <section
        aria-live="polite"
        className="mt-7 rounded-[20px] px-6 pt-7 pb-9"
        style={{ background: tint, color: ink }}
      >
        <Icon aria-hidden size={56} strokeWidth={1.75} />
        <div className="mt-5 flex items-center gap-2.5 text-[15px] text-fg-muted">
          <WeekButton
            label={t.prev}
            disabled={week === 0}
            onClick={() => setWeek(week - 1)}
          >
            <ChevronLeft size={18} />
          </WeekButton>
          <span>
            {day(issue)}–{day(issue + 6)} · {num(data.season)}
          </span>
          <WeekButton
            label={t.next}
            disabled={week === data.issues.length - 1}
            onClick={() => setWeek(week + 1)}
          >
            <ChevronRight size={18} />
          </WeekButton>
        </div>
        <p className="mt-1 font-bold text-[44px] leading-[1.15] tracking-[-0.02em]">
          {t[v]}
        </p>
      </section>

      <p className="mt-7 text-[20px] text-fg leading-[1.55]">{t.why[v]}</p>

      <div className="mt-8 flex gap-1.5" aria-hidden>
        {Array.from({ length: 10 }, (_, i) => (
          <i
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed 10 dots
            key={i}
            className={`aspect-square max-w-[26px] flex-1 rounded-full ${i < keep ? "bg-rain" : "bg-ink-600"}`}
          />
        ))}
      </div>
      <p className="mt-2.5 text-[16px] text-fg-muted">{dotsText}</p>
      <p className="mt-5 text-[15px] text-fg-subtle">{basis}</p>

      <button
        type="button"
        onClick={speak}
        className="mt-8 flex w-full items-center justify-center gap-2.5 rounded-full bg-rain py-4 font-semibold text-[19px] text-white"
      >
        <Volume2 size={24} aria-hidden />
        {t.listen}
      </button>

      <p className="mt-6 text-[13px] text-fg-subtle">{t.replay}</p>
    </div>
  );
}

function WeekButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-9 place-items-center rounded-full border border-black/10 bg-white/60 text-fg disabled:cursor-default disabled:opacity-35"
    >
      {children}
    </button>
  );
}
