// The free, offline helper: no model, no server, no internet. It understands the few
// things farmers most often ask on this page (in Bangla or English): "should I plant?",
// a district name, this/next/previous week, lowland/upland and the seedbed date, a
// reminder, a call; and it turns away pest, disease and fertiliser questions.
// It answers from the page itself, through the same tools the model would use.

import type { Lang } from "@/lib/i18n";
import type { Tools } from "./Assistant";

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const ascii = (s: string) =>
  s.replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d)));

const MONTHS: [string[], number][] = [
  [["apr", "april", "এপ্রিল"], 4],
  [["may", "মে"], 5],
  [["jun", "june", "জুন"], 6],
  [["jul", "july", "জুলাই"], 7],
  [["aug", "august", "আগস্ট"], 8],
];
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Whole word, both ends bounded (Bangla vowel signs count as part of a word). */
const isWord = (s: string, w: string) =>
  new RegExp(`(?:^|[^\\p{L}\\p{M}])${esc(w)}(?![\\p{L}\\p{M}])`, "u").test(s);

/** True if any word starts at a word boundary in `s` (prefixes allowed: "fertil" matches "fertiliser"). */
const has = (s: string, words: string[]) =>
  words.some((w) => new RegExp(`(?:^|[^\\p{L}\\p{M}])${esc(w)}`, "u").test(s));

/** A date like "1 June", "১ জুন", "June 1" or "2025-06-01" in `year`, as YYYY-MM-DD. */
function findDate(s: string, year: number): string | null {
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(s);
  if (iso) return iso[0];
  const m = MONTHS.find(([ws]) => ws.some((w) => isWord(s, w)));
  const d = /\b(\d{1,2})\b/.exec(s.replace(/\d{4}/g, ""));
  if (!m || !d) return null;
  const day = Number(d[1]);
  if (day < 1 || day > 31) return null;
  return `${year}-${String(m[1]).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

const T = {
  en: {
    refuse:
      "I can only help with when to plant. For pests, disease or fertiliser, please call the Krishi Call Centre on 16123 or ask your local agriculture officer.",
    remind: "I've opened a weekly reminder for your calendar.",
    call: "Calling the Krishi Call Centre, 16123.",
    field: (f: string) => `Saved: ${f}.`,
    up: "upland",
    low: "lowland",
    seedbed: "seedbed sown",
    months: ["", "", "", "", "April", "May", "June", "July", "August"],
    noWeek: "That week has no advice yet.",
    replay: " This is the 2025 season replayed, not live advice.",
  },
  bn: {
    refuse:
      "আমি শুধু কখন রোপণ করবেন সে বিষয়ে সাহায্য করতে পারি। পোকা, রোগ বা সারের জন্য কৃষি কল সেন্টারে ১৬১২৩ নম্বরে ফোন করুন বা স্থানীয় কৃষি কর্মকর্তার সাথে কথা বলুন।",
    remind: "সাপ্তাহিক রিমাইন্ডার ক্যালেন্ডারের জন্য খোলা হয়েছে।",
    call: "কৃষি কল সেন্টারে ১৬১২৩-এ ফোন করা হচ্ছে।",
    field: (f: string) => `রাখা হলো: ${f}।`,
    up: "উঁচু জমি",
    low: "নিচু জমি",
    seedbed: "বীজতলা",
    months: ["", "", "", "", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট"],
    noWeek: "ওই সপ্তাহের পরামর্শ এখনো আসেনি।",
    replay: " এটি ২০২৫ মৌসুমের পুনরাবৃত্তি, লাইভ পরামর্শ নয়।",
  },
};

type Advice = {
  district: string;
  week: string;
  advice: string;
  why: string;
  checklist: string[];
  seedlings: string;
  page: string;
  season: number;
  verdict: "plant" | "ready" | "wait";
};

/** Answer `text` using the page's tools. Returns what to show and the actions taken. */
export async function localReply(
  text: string,
  tools: { readonly current: Tools | null },
  lang: Lang,
): Promise<{ reply: string; did: string[] }> {
  const c = T[lang];
  const s = ascii(text.toLowerCase());
  const did: string[] = [];
  const run = async (name: string, input: Record<string, unknown> = {}) => {
    // Look the tool up on every call: the page rebuilds its tools after each change.
    const fn = tools.current?.[name];
    if (!fn) throw new Error(name);
    const out = await fn(input);
    if (name !== "read_advice" && name !== "list_districts") did.push(name);
    await new Promise((r) => setTimeout(r, 60)); // let the page re-render
    return out;
  };

  if (
    has(s, [
      "pest",
      "insect",
      "disease",
      "fertil",
      "urea",
      "spray",
      "pesticide",
      "medicine",
      "পোকা",
      "রোগ",
      "সার",
      "ইউরিয়া",
      "কীটনাশক",
      "ওষুধ",
      "স্প্রে",
    ])
  )
    return { reply: c.refuse, did };
  if (
    has(s, ["call", "phone", "officer", "16123", "ফোন", "কর্মকর্তা", "কল সেন্টার"])
  ) {
    await run("call_helpline");
    return { reply: c.call, did };
  }
  if (has(s, ["remind", "reminder", "রিমাইন্ডার", "মনে করিয়ে", "মনে করাবেন"])) {
    await run("set_reminder");
    return { reply: c.remind, did };
  }

  const before = (await run("read_advice")) as Advice;
  const notes: string[] = [];

  // District: any district name (English or Bangla) mentioned.
  const names = (await run("list_districts")) as { en: string; bn: string }[];
  const named = names.find(
    (n) => s.includes(n.en.toLowerCase()) || text.includes(n.bn),
  );
  if (named && named.en !== before.district && named.bn !== before.district)
    await run("set_district", { name: named.en });

  // Field type and seedbed date.
  const up = has(s, ["upland", "high land", "উঁচু"]);
  const low = has(s, ["lowland", "low land", "নিচু"]);
  const date = has(s, ["sow", "sown", "seedbed", "nursery", "বীজতলা", "বীজ"])
    ? findDate(s, before.season)
    : null;
  if (up || low || date) {
    await run("set_field", {
      field_type: up ? "upland" : low ? "lowland" : "",
      seedbed_sown: date ?? "",
    });
    const day = (iso: string) => {
      const n = String(Number(iso.slice(8, 10)));
      const shown =
        lang === "bn"
          ? n.replace(/\d/g, (x) => BN_DIGITS[Number(x)] as string)
          : n;
      return `${shown} ${c.months[Number(iso.slice(5, 7))] ?? ""}`;
    };
    notes.push(
      c.field(
        [up ? c.up : low ? c.low : "", date ? `${c.seedbed} ${day(date)}` : ""]
          .filter(Boolean)
          .join(", "),
      ),
    );
  }

  // Week.
  const which = has(s, ["next week", "পরের সপ্তাহ", "আগামী সপ্তাহ"])
    ? "next"
    : has(s, ["last week", "previous", "আগের সপ্তাহ", "গত সপ্তাহ"])
      ? "previous"
      : has(s, ["this week", "এই সপ্তাহ"])
        ? "this"
        : null;
  if (which)
    try {
      await run("set_week", { which });
    } catch {
      notes.push(c.noWeek);
    }

  const a = (await run("read_advice")) as Advice;
  const tip = a.checklist[a.verdict === "plant" ? 1 : 0];
  const reply = [
    ...notes,
    `${a.district}, ${a.week}: ${a.advice}.`,
    a.why,
    // "Plant" already says to transplant in its why; the next tip adds something new.
    tip ? `${tip}.` : "",
    a.seedlings && !/not given|দেওয়া হয়নি/.test(a.seedlings) ? a.seedlings : "",
    a.page.startsWith("replay") ? c.replay.trim() : "",
  ]
    .filter(Boolean)
    .join(" ");
  return { reply, did };
}
