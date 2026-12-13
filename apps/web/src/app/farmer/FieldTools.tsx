"use client";

import {
  BellRing,
  ChevronRight,
  MessageSquareText,
  Phone,
  Sprout,
  WifiOff,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { type Lang, useLang } from "@/lib/i18n";

// Small helpers for the farmer page: "My field" (field type + seedbed date), seedling age,
// the offline badge and the "More help" list. Agronomic numbers come from the engine's
// DEFAULT_FARM (packages/engine/src/decision.ts): seedlings transplant at 21–45 days,
// 7 dry days after transplanting fail establishment, transplanting is best by 25 July.

export const SEEDLING_MIN = 21;
export const SEEDLING_MAX = 45;
/** Krishi Call Centre (Department of Agricultural Extension), Bangladesh. */
const HELPLINE = "16123";

export type FieldType = "low" | "up";
export interface MyField {
  type: FieldType;
  /** Seedbed (nursery) sowing date, YYYY-MM-DD, or null if not set. */
  sown: string | null;
}

const FIELD_KEY = "ms-farmer-field";
export function useMyField() {
  const [field, setField] = useState<MyField>({ type: "low", sown: null });
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(FIELD_KEY) ?? "null");
      if (s && (s.type === "low" || s.type === "up")) setField(s);
    } catch {}
  }, []);
  const save = (f: MyField) => {
    setField(f);
    try {
      localStorage.setItem(FIELD_KEY, JSON.stringify(f));
    } catch {}
  };
  return [field, save] as const;
}

export const C = {
  en: {
    myField: "My field",
    low: "Lowland",
    up: "Upland",
    lowHint: "Low, holds water",
    upHint: "Higher, drains fast",
    sown: "Seedbed sown on",
    notSet: "Add seedbed date",
    save: "Save",
    fieldTitle: "About your field",
    fieldWhy: "This tunes the advice to your land and your seedlings.",
    age: (n: string) => `Seedlings ${n} days old`,
    young: (d: string) => `Too young. Ready to transplant from ${d}.`,
    right: (d: string) => `Right age to transplant (21–45 days), until ${d}.`,
    old: "Past 45 days. Transplant as soon as water stands, or start a new seedbed.",
    notYet: "Seedbed not sown yet this week.",
    upNote:
      "Upland fields dry out first. If a field stays dry for 7 days after transplanting, seedlings can fail.",
    upWorse:
      "In this district, upland fields did worse following forecasts like this than sowing the seedbed on 15 June. Ask your local agriculture officer before transplanting.",
    deadline: "Aim to transplant by 25 July: later planting loses yield.",
    help: "More help",
    remind: "Weekly reminder",
    remindSub: "Adds a reminder to your phone's calendar",
    sms: "Send by SMS",
    smsSub: "For neighbours with a basic phone",
    call: "Call Krishi Call Centre",
    callSub: `${HELPLINE} · ask an agriculture officer`,
    offline: "Offline · showing saved advice",
    remindTitle: (d: string) => `Check rice planting advice (${d})`,
  },
  bn: {
    myField: "আমার জমি",
    low: "নিচু জমি",
    up: "উঁচু জমি",
    lowHint: "নিচু, পানি ধরে রাখে",
    upHint: "উঁচু, পানি দ্রুত নেমে যায়",
    sown: "বীজতলায় বীজ বোনা হয়েছে",
    notSet: "বীজতলার তারিখ দিন",
    save: "সংরক্ষণ করুন",
    fieldTitle: "আপনার জমি সম্পর্কে",
    fieldWhy: "এতে পরামর্শ আপনার জমি ও চারার সাথে মিলিয়ে দেখানো হবে।",
    age: (n: string) => `চারার বয়স ${n} দিন`,
    young: (d: string) => `এখনো ছোট। ${d} থেকে রোপণের উপযোগী।`,
    right: (d: string) => `রোপণের সঠিক বয়স (২১–৪৫ দিন), ${d} পর্যন্ত।`,
    old: "৪৫ দিন পেরিয়ে গেছে। পানি জমলেই রোপণ করুন, নয়তো নতুন বীজতলা করুন।",
    notYet: "এই সপ্তাহে এখনো বীজতলা করা হয়নি।",
    upNote: "উঁচু জমি আগে শুকায়। রোপণের পর ৭ দিন জমি শুকনো থাকলে চারা মরে যেতে পারে।",
    upWorse:
      "এই জেলায় উঁচু জমিতে এমন পূর্বাভাস মেনে চলার ফল ১৫ জুন বীজতলা করার চেয়ে খারাপ হয়েছে। রোপণের আগে স্থানীয় কৃষি কর্মকর্তার পরামর্শ নিন।",
    deadline: "২৫ জুলাইয়ের মধ্যে রোপণের চেষ্টা করুন: দেরিতে রোপণে ফলন কমে।",
    help: "আরও সাহায্য",
    remind: "সাপ্তাহিক রিমাইন্ডার",
    remindSub: "ফোনের ক্যালেন্ডারে রিমাইন্ডার যোগ হবে",
    sms: "এসএমএস পাঠান",
    smsSub: "সাধারণ ফোন আছে এমন প্রতিবেশীর জন্য",
    call: "কৃষি কল সেন্টারে ফোন করুন",
    callSub: "১৬১২৩ · কৃষি কর্মকর্তার পরামর্শ নিন",
    offline: "ইন্টারনেট নেই · সংরক্ষিত পরামর্শ দেখানো হচ্ছে",
    remindTitle: (d: string) => `ধান রোপণের পরামর্শ দেখুন (${d})`,
  },
};

const bnDigits = (s: string) =>
  s.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] as string);

/** One compact row under the district: tap to set field type and seedbed date. */
export function MyFieldRow({
  field,
  onSave,
  season,
  fmt,
}: {
  field: MyField;
  onSave: (f: MyField) => void;
  season: number;
  fmt: (iso: string) => string;
}) {
  const { lang } = useLang();
  const c = C[lang];
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${c.myField}: ${field.type === "low" ? c.low : c.up}${field.sown ? `, ${fmt(field.sown)}` : ""}`}
        className="mt-2 flex w-full items-center gap-2 rounded-2xl px-2 py-2 text-left text-[15px] text-fg-muted hover:bg-ink-800"
      >
        <Sprout size={18} className="shrink-0 text-aqua" aria-hidden />
        <span className="font-semibold text-fg">{c.myField}:</span>
        <span className="min-w-0 flex-1 truncate">
          {field.type === "low" ? c.low : c.up}
          {" · "}
          {field.sown ? (
            fmt(field.sown)
          ) : (
            <span className="text-rain">{c.notSet}</span>
          )}
        </span>
        <ChevronRight size={17} aria-hidden />
      </button>
      {open && (
        <FieldDialog
          field={field}
          season={season}
          onClose={() => setOpen(false)}
          onSave={(f) => {
            onSave(f);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function FieldDialog({
  field,
  season,
  onSave,
  onClose,
}: {
  field: MyField;
  season: number;
  onSave: (f: MyField) => void;
  onClose: () => void;
}) {
  const { lang } = useLang();
  const c = C[lang];
  const ref = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(field);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: backdrop click to close; Esc closes a modal dialog natively.
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="field-title"
      className="m-0 mt-auto w-full max-w-none rounded-t-[28px] border-0 bg-ink-900 p-0 text-fg backdrop:bg-black/45 backdrop:backdrop-blur-sm sm:m-auto sm:w-[min(28rem,calc(100%-2rem))] sm:rounded-[28px]"
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between">
          <h2 id="field-title" className="font-display font-bold text-[24px]">
            {c.fieldTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-10 place-items-center rounded-full bg-ink-800 text-fg-muted hover:bg-ink-700"
          >
            <X size={20} />
          </button>
        </div>
        <p className="mt-1 text-[15px] text-fg-subtle">{c.fieldWhy}</p>

        <fieldset className="mt-5 grid grid-cols-2 gap-2">
          <legend className="sr-only">{c.myField}</legend>
          {(["low", "up"] as const).map((k) => {
            const on = draft.type === k;
            return (
              <label
                key={k}
                className={`cursor-pointer rounded-2xl border p-3.5 transition-colors ${on ? "border-fg bg-ink-850 shadow-[0_0_0_1px_var(--color-fg)]" : "border-rule bg-ink-850/60 hover:bg-ink-850"}`}
              >
                <input
                  type="radio"
                  name="field-type"
                  className="sr-only"
                  aria-label={k === "low" ? c.low : c.up}
                  checked={on}
                  onChange={() => setDraft({ ...draft, type: k })}
                />
                <span className="block font-semibold text-[17px]">
                  {k === "low" ? c.low : c.up}
                </span>
                <span className="block text-[14px] text-fg-subtle">
                  {k === "low" ? c.lowHint : c.upHint}
                </span>
              </label>
            );
          })}
        </fieldset>

        <label className="mt-5 block">
          <span className="text-[15px] text-fg-muted">{c.sown}</span>
          <input
            type="date"
            value={draft.sown ?? ""}
            min={`${season}-05-01`}
            max={`${season}-07-31`}
            onChange={(e) =>
              setDraft({ ...draft, sown: e.target.value || null })
            }
            className="mt-1 block w-full rounded-2xl border border-rule bg-ink-850 px-4 py-3 text-[18px] outline-none focus:border-rain"
          />
        </label>

        <button
          type="button"
          onClick={() => onSave(draft)}
          className="mt-6 w-full rounded-full bg-fg py-3.5 font-semibold text-[17px] text-white hover:bg-rain"
        >
          {c.save}
        </button>
      </div>
    </dialog>
  );
}

/** Seedling age on the first day of the chosen week, against the 21–45 day window. */
export function seedlingStatus(
  sown: string | null,
  weekStart: Date,
  lang: Lang,
  fmt: (d: Date) => string,
): { text: string; tone: "good" | "wait" | "bad" } | null {
  if (!sown) return null;
  const c = C[lang];
  const s = new Date(`${sown}T00:00:00Z`);
  const age = Math.round((weekStart.getTime() - s.getTime()) / 864e5);
  const plus = (n: number) => new Date(s.getTime() + n * 864e5);
  const n = lang === "bn" ? bnDigits(String(age)) : String(age);
  if (age < 0) return { text: c.notYet, tone: "wait" };
  if (age < SEEDLING_MIN)
    return {
      text: `${c.age(n)}. ${c.young(fmt(plus(SEEDLING_MIN)))}`,
      tone: "wait",
    };
  if (age <= SEEDLING_MAX)
    return {
      text: `${c.age(n)}. ${c.right(fmt(plus(SEEDLING_MAX)))}`,
      tone: "good",
    };
  return { text: `${c.age(n)}. ${c.old}`, tone: "bad" };
}

/** Shows only when the phone has no connection: the page then runs from its saved copy. */
export function OfflineBadge() {
  const { lang } = useLang();
  const [off, setOff] = useState(false);
  useEffect(() => {
    const on = () => setOff(!navigator.onLine);
    on();
    addEventListener("online", on);
    addEventListener("offline", on);
    return () => {
      removeEventListener("online", on);
      removeEventListener("offline", on);
    };
  }, []);
  if (!off) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf3dd] px-2.5 py-0.5 text-[13px] text-sun">
      <WifiOff size={13} aria-hidden />
      {C[lang].offline}
    </span>
  );
}

/** A weekly calendar reminder (.ics) for 12 weeks, 8 am, starting tomorrow. Works offline. */
export function downloadReminder(title: string, url: string) {
  const d = new Date(Date.now() + 864e5);
  const p = (x: number) => String(x).padStart(2, "0");
  const start = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}T080000`;
  const stamp = `${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;
  const esc = (s: string) => s.replace(/([,;\\])/g, "\\$1");
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MonsoonSense//Farmer//EN",
    "BEGIN:VEVENT",
    `UID:${Date.now()}@monsoonsense`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${start}`,
    "DURATION:PT15M",
    "RRULE:FREQ=WEEKLY;COUNT=12",
    `SUMMARY:${esc(title)}`,
    `DESCRIPTION:${esc(url)}`,
    `URL:${url}`,
    "BEGIN:VALARM",
    "TRIGGER:PT0M",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = "monsoonsense-reminder.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** Three quiet rows: reminder, SMS for basic phones, and a person to call. */
export function MoreHelp({ district, sms }: { district: string; sms: string }) {
  const { lang } = useLang();
  const c = C[lang];
  const row =
    "flex w-full items-center gap-3 px-1 py-3 text-left no-underline text-fg hover:bg-ink-800/60 rounded-xl";
  const icon = "grid size-10 shrink-0 place-items-center rounded-full";
  const label = (t: string, s: string) => (
    <span className="min-w-0 flex-1">
      <span className="block font-semibold text-[16px]">{t}</span>
      <span className="block text-[14px] text-fg-subtle">{s}</span>
    </span>
  );
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="px-1 font-display font-bold text-[21px]">{c.help}</h2>
      <ul className="mt-2 divide-y divide-rule">
        <li>
          <button
            type="button"
            className={row}
            onClick={() =>
              downloadReminder(c.remindTitle(district), location.href)
            }
          >
            <span className={`${icon} bg-sea text-rain`}>
              <BellRing size={19} aria-hidden />
            </span>
            {label(c.remind, c.remindSub)}
          </button>
        </li>
        <li>
          <a className={row} href={`sms:?&body=${encodeURIComponent(sms)}`}>
            <span className={`${icon} bg-[#e3f1ed] text-aqua`}>
              <MessageSquareText size={19} aria-hidden />
            </span>
            {label(c.sms, c.smsSub)}
          </a>
        </li>
        <li>
          <a className={row} href={`tel:${HELPLINE}`}>
            <span className={`${icon} bg-[#fbf3dd] text-sun`}>
              <Phone size={19} aria-hidden />
            </span>
            {label(c.call, c.callSub)}
          </a>
        </li>
      </ul>
    </section>
  );
}
