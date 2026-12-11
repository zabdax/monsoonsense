/**
 * Farmer portal data: a weekly "has the real monsoon started?" probability for all
 * 64 districts, replaying the 2025 season (the last season in the record).
 *
 *   p = P(agronomic onset, Han et al. 2024 rule, on or before the end of the issue week)
 *   from the k = 10 analog ensemble (CONFIG.analog), library = 1981–2024.
 *   keep = round(10 · p): "in keep of 10 similar past years the real monsoon had started".
 *
 * Districts without a study site borrow onset rules. Before choosing how, a
 * leave-one-site-out test at the 4 study sites compares (a) the nearest other
 * site's rule with (b) inverse-distance blends of the other sites' rules, each
 * run on the target site's own rain and scored against the target's own rule.
 * Blends mix probabilities, never rule parameters (a 3.4-day window means nothing).
 *
 * Usage: node packages/pipeline/src/portal.ts
 * Writes data/processed/portal.json and prototypes/portal-data.js (for file:// use).
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  analogForecast,
  HAN2024_PARAMS,
  mulberry32,
  type OnsetParams,
  onsetCdf,
  type Season,
  SITES,
  scanOnset,
  seasonIndex,
  toSeasons,
} from "@monsoonsense/engine";
import { CONFIG, r3 } from "./backtest.ts";

const ROOT = join(import.meta.dirname, "../../..");
const REPLAY_YEAR = 2025;
const WEEK = 7;
/** Districts farther than this from every study site get a "less certain" note. */
const FAR_KM = 150;

export const km = (lon1: number, lat1: number, lon2: number, lat2: number) => {
  const r = Math.PI / 180;
  const a =
    Math.sin(((lat2 - lat1) * r) / 2) ** 2 +
    Math.cos(lat1 * r) *
      Math.cos(lat2 * r) *
      Math.sin(((lon2 - lon1) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(a));
};

/** P(onset ≤ end of issue week) using `rule` on `target`'s rain, analogs from `library`. */
const pOnset = (
  target: Season,
  library: readonly Season[],
  issue: number,
  site: string,
) => {
  const f = analogForecast(
    target,
    library,
    issue,
    HAN2024_PARAMS[site] as OnsetParams,
    CONFIG.analog,
  );
  return onsetCdf(f, [issue + WEEK - 1])[0] as number;
};

/** Inverse-distance-squared weights over the `n` nearest sites (10 km floor). */
export const idw = (dists: { site: string; d: number }[], n: number) => {
  const near = [...dists].sort((a, b) => a.d - b.d).slice(0, n);
  const w = near.map((x) => 1 / Math.max(10, x.d) ** 2);
  const s = w.reduce((a, b) => a + b, 0);
  return near.map((x, i) => ({ site: x.site, w: (w[i] as number) / s }));
};

const blendP = (
  target: Season,
  library: readonly Season[],
  issue: number,
  weights: { site: string; w: number }[],
) =>
  weights.reduce((a, x) => a + x.w * pOnset(target, library, issue, x.site), 0);

async function loadSites() {
  const out = new Map<string, Season[]>();
  for (const s of SITES) {
    const j = JSON.parse(
      await readFile(join(ROOT, `data/processed/sites/${s.id}.json`), "utf8"),
    );
    out.set(
      s.id,
      toSeasons({ id: s.id, start: j.start, rain: j.rainChirps, et0: j.et0 }),
    );
  }
  return out;
}

/** Leave-one-site-out: which way of borrowing rules best predicts a site's own-rule onset? */
function blendTest(sites: Map<string, Season[]>) {
  const methods = ["nearest", "blend2", "blend3"] as const;
  const perYear = new Map<number, Record<string, number>>();
  let cases = 0;
  for (const s of SITES) {
    const seasons = sites.get(s.id) as Season[];
    const others = SITES.filter((o) => o.id !== s.id).map((o) => ({
      site: o.id,
      d: km(s.lon, s.lat, o.lon, o.lat),
    }));
    const weights = {
      nearest: idw(others, 1),
      blend2: idw(others, 2),
      blend3: idw(others, 3),
    };
    const own = HAN2024_PARAMS[s.id] as OnsetParams;
    for (const target of seasons) {
      const library = seasons.filter((x) => x.year !== target.year);
      const onset = scanOnset(target.rain, seasonIndex("05-15"), own);
      const row = perYear.get(target.year) ?? {
        nearest: 0,
        blend2: 0,
        blend3: 0,
        own: 0,
        n: 0,
      };
      for (const issue of CONFIG.issues) {
        const o = onset !== null && onset <= issue + WEEK - 1 ? 1 : 0;
        for (const m of methods)
          row[m] =
            (row[m] as number) +
            (blendP(target, library, issue, weights[m]) - o) ** 2;
        row.own =
          (row.own as number) + (pOnset(target, library, issue, s.id) - o) ** 2;
        row.n = (row.n as number) + 1;
        cases++;
      }
      perYear.set(target.year, row);
    }
  }
  const years = [...perYear.keys()];
  const brier = (keys: number[], m: string) => {
    let s = 0;
    let n = 0;
    for (const y of keys) {
      const r = perYear.get(y) as Record<string, number>;
      s += r[m] as number;
      n += r.n as number;
    }
    return s / n;
  };
  // Year-block bootstrap of the Brier skill of each blend over "nearest".
  const rand = mulberry32(7);
  const boot = { blend2: [] as number[], blend3: [] as number[] };
  for (let b = 0; b < 2000; b++) {
    const pick = years.map(
      () => years[Math.floor(rand() * years.length)] as number,
    );
    const ref = brier(pick, "nearest");
    for (const m of ["blend2", "blend3"] as const)
      boot[m].push(1 - brier(pick, m) / ref);
  }
  const ci = (xs: number[]) => {
    const s = [...xs].sort((a, b) => a - b);
    return [
      r3(s[Math.floor(0.05 * s.length)] as number),
      r3(s[Math.floor(0.95 * s.length)] as number),
    ];
  };
  const ref = brier(years, "nearest");
  return {
    cases,
    brier: {
      ownRule: r3(brier(years, "own")),
      nearest: r3(ref),
      blend2: r3(brier(years, "blend2")),
      blend3: r3(brier(years, "blend3")),
    },
    skillVsNearest: {
      blend2: {
        value: r3(1 - brier(years, "blend2") / ref),
        ci90: ci(boot.blend2),
      },
      blend3: {
        value: r3(1 - brier(years, "blend3") / ref),
        ci90: ci(boot.blend3),
      },
    },
  };
}

/** The page's own verdict thresholds (keep out of 10). */
const verdictOf = (keep: number) =>
  keep >= 6 ? "plant" : keep >= 4 ? "ready" : "wait";

/**
 * Leave-one-year-out hindcast of the advice exactly as the page shows it, judged
 * against each district's own observed onset (its own rain, its borrowed rule).
 */
function hindcast(
  all: {
    seasons: Season[];
    weights: { site: string; w: number }[];
    rule: OnsetParams;
  }[],
) {
  const c = {
    plant: 0,
    plantHit: 0,
    plantOnFalse: 0,
    wait: 0,
    waitHit: 0,
    ready: 0,
    readyStarted: 0,
  };
  for (const { seasons, weights, rule } of all) {
    for (const target of seasons) {
      const library = seasons.filter((x) => x.year !== target.year);
      const falses: number[] = [];
      const onset = scanOnset(target.rain, seasonIndex("05-15"), rule, (i) => {
        falses.push(i);
      });
      for (const issue of CONFIG.issues) {
        const end = issue + WEEK - 1;
        const started = onset !== null && onset <= end;
        const v = verdictOf(
          Math.round(10 * blendP(target, library, issue, weights)),
        );
        if (v === "plant") {
          c.plant++;
          if (started) c.plantHit++;
          // Said "plant" when the only wet spell so far was one that later failed.
          else if (falses.some((i) => i <= end)) c.plantOnFalse++;
        } else if (v === "wait") {
          c.wait++;
          if (!started) c.waitHit++;
        } else {
          c.ready++;
          if (started) c.readyStarted++;
        }
      }
    }
  }
  return {
    weeks: c.plant + c.wait + c.ready,
    plant: {
      weeks: c.plant,
      onsetHadCome: r3(c.plantHit / c.plant),
      onAFalseOnset: r3(c.plantOnFalse / c.plant),
    },
    wait: { weeks: c.wait, onsetNotYet: r3(c.waitHit / c.wait) },
    ready: { weeks: c.ready, onsetHadCome: r3(c.readyStarted / c.ready) },
  };
}

// Division, Bangla name and modern English spelling for each district id in the data.
const D: Record<string, [string, string, string?]> = {
  barguna: ["barishal", "বরগুনা"],
  barisal: ["barishal", "বরিশাল", "Barishal"],
  bhola: ["barishal", "ভোলা"],
  jhalokati: ["barishal", "ঝালকাঠি"],
  patuakhali: ["barishal", "পটুয়াখালী"],
  pirojpur: ["barishal", "পিরোজপুর"],
  bandarban: ["chattogram", "বান্দরবান"],
  brahamanbaria: ["chattogram", "ব্রাহ্মণবাড়িয়া", "Brahmanbaria"],
  chandpur: ["chattogram", "চাঁদপুর"],
  chittagong: ["chattogram", "চট্টগ্রাম", "Chattogram"],
  comilla: ["chattogram", "কুমিল্লা", "Cumilla"],
  "cox-s-bazar": ["chattogram", "কক্সবাজার"],
  feni: ["chattogram", "ফেনী"],
  khagrachhari: ["chattogram", "খাগড়াছড়ি"],
  lakshmipur: ["chattogram", "লক্ষ্মীপুর"],
  noakhali: ["chattogram", "নোয়াখালী"],
  rangamati: ["chattogram", "রাঙ্গামাটি"],
  dhaka: ["dhaka", "ঢাকা"],
  faridpur: ["dhaka", "ফরিদপুর"],
  gazipur: ["dhaka", "গাজীপুর"],
  gopalganj: ["dhaka", "গোপালগঞ্জ"],
  kishoreganj: ["dhaka", "কিশোরগঞ্জ"],
  madaripur: ["dhaka", "মাদারীপুর"],
  manikganj: ["dhaka", "মানিকগঞ্জ"],
  munshiganj: ["dhaka", "মুন্সীগঞ্জ"],
  narayanganj: ["dhaka", "নারায়ণগঞ্জ"],
  narsingdi: ["dhaka", "নরসিংদী"],
  rajbari: ["dhaka", "রাজবাড়ী"],
  shariatpur: ["dhaka", "শরীয়তপুর"],
  tangail: ["dhaka", "টাঙ্গাইল"],
  bagerhat: ["khulna", "বাগেরহাট"],
  chuadanga: ["khulna", "চুয়াডাঙ্গা"],
  jessore: ["khulna", "যশোর", "Jashore"],
  jhenaidah: ["khulna", "ঝিনাইদহ"],
  khulna: ["khulna", "খুলনা"],
  kushtia: ["khulna", "কুষ্টিয়া"],
  magura: ["khulna", "মাগুরা"],
  meherpur: ["khulna", "মেহেরপুর"],
  narail: ["khulna", "নড়াইল"],
  satkhira: ["khulna", "সাতক্ষীরা"],
  jamalpur: ["mymensingh", "জামালপুর"],
  mymensingh: ["mymensingh", "ময়মনসিংহ"],
  netrakona: ["mymensingh", "নেত্রকোণা"],
  sherpur: ["mymensingh", "শেরপুর"],
  bogra: ["rajshahi", "বগুড়া", "Bogura"],
  joypurhat: ["rajshahi", "জয়পুরহাট"],
  naogaon: ["rajshahi", "নওগাঁ"],
  natore: ["rajshahi", "নাটোর"],
  nawabganj: ["rajshahi", "চাঁপাইনবাবগঞ্জ", "Chapainawabganj"],
  pabna: ["rajshahi", "পাবনা"],
  rajshahi: ["rajshahi", "রাজশাহী"],
  sirajganj: ["rajshahi", "সিরাজগঞ্জ"],
  dinajpur: ["rangpur", "দিনাজপুর"],
  gaibandha: ["rangpur", "গাইবান্ধা"],
  kurigram: ["rangpur", "কুড়িগ্রাম"],
  lalmonirhat: ["rangpur", "লালমনিরহাট"],
  nilphamari: ["rangpur", "নীলফামারী"],
  panchagarh: ["rangpur", "পঞ্চগড়"],
  rangpur: ["rangpur", "রংপুর"],
  thakurgaon: ["rangpur", "ঠাকুরগাঁও"],
  habiganj: ["sylhet", "হবিগঞ্জ"],
  maulvibazar: ["sylhet", "মৌলভীবাজার"],
  sunamganj: ["sylhet", "সুনামগঞ্জ"],
  sylhet: ["sylhet", "সিলেট"],
};
const DIVISIONS: Record<string, [string, string]> = {
  barishal: ["Barishal", "বরিশাল"],
  chattogram: ["Chattogram", "চট্টগ্রাম"],
  dhaka: ["Dhaka", "ঢাকা"],
  khulna: ["Khulna", "খুলনা"],
  mymensingh: ["Mymensingh", "ময়মনসিংহ"],
  rajshahi: ["Rajshahi", "রাজশাহী"],
  rangpur: ["Rangpur", "রংপুর"],
  sylhet: ["Sylhet", "সিলেট"],
};

async function main() {
  const sites = await loadSites();

  // Self-check: the 2025 observed onset from this script's rule use must match backtest.json.
  const backtest = JSON.parse(
    await readFile(join(ROOT, "data/processed/backtest.json"), "utf8"),
  );
  for (const s of SITES) {
    const seasons = sites.get(s.id) as Season[];
    const k = seasons.findIndex((x) => x.year === REPLAY_YEAR);
    const mine = scanOnset(
      (seasons[k] as Season).rain,
      seasonIndex("05-15"),
      HAN2024_PARAMS[s.id] as OnsetParams,
    );
    const theirs = backtest.sites[s.id].onsets.chirps[k].han;
    if (mine !== theirs)
      throw new Error(
        `${s.id} ${REPLAY_YEAR} onset ${mine} ≠ backtest ${theirs}`,
      );
  }

  const test = blendTest(sites);
  process.stdout.write(`blend test: ${JSON.stringify(test)}\n`);
  // Keep the simpler nearest-site rule unless a blend is better with its whole 90 % interval above zero.
  const best = (["blend3", "blend2"] as const).find(
    (m) => (test.skillVsNearest[m].ci90[0] as number) > 0,
  );
  const n = best === "blend3" ? 3 : best === "blend2" ? 2 : 1;

  const dir = join(ROOT, "data/processed/districts");
  const districts = [];
  const forHindcast: Parameters<typeof hindcast>[0] = [];
  for (const f of (await readdir(dir))
    .filter((x) => x.endsWith(".json"))
    .sort()) {
    const d = JSON.parse(await readFile(join(dir, f), "utf8"));
    const meta = D[d.id];
    if (!meta) throw new Error(`no division for ${d.id}`);
    const seasons = toSeasons({
      id: d.id,
      start: d.start,
      rain: d.rainChirps,
      et0: d.et0,
    });
    const target = seasons.find((x) => x.year === REPLAY_YEAR) as Season;
    const library = seasons.filter((x) => x.year !== REPLAY_YEAR);
    const [lon, lat] = d.centroid as [number, number];
    const dists = SITES.map((s) => ({
      site: s.id,
      d: km(lon, lat, s.lon, s.lat),
    }));
    const weights = idw(dists, n);
    const nearestKm = Math.min(...dists.map((x) => x.d));
    const rule = HAN2024_PARAMS[weights[0]?.site as string] as OnsetParams;
    forHindcast.push({ seasons, weights, rule });
    districts.push({
      id: d.id,
      en: meta[2] ?? d.name,
      bn: meta[1],
      division: meta[0],
      rules: weights.map((w) => ({
        site: w.site,
        weight: r3(w.w),
        km: Math.round(dists.find((x) => x.site === w.site)?.d as number),
      })),
      ownRule: nearestKm < 25,
      /** Season day (0 = 1 April) of the 2025 onset in this district's own rain; null = none. */
      observed2025: scanOnset(target.rain, seasonIndex("05-15"), rule),
      far: nearestKm > FAR_KM,
      keep: CONFIG.issues.map((issue) =>
        Math.round(10 * blendP(target, library, issue, weights)),
      ),
    });
    process.stdout.write(`${d.id} `);
  }

  const check = hindcast(forHindcast);
  process.stdout.write(`\nhindcast: ${JSON.stringify(check)}\n`);

  const out = {
    generated: new Date().toISOString().slice(0, 10),
    season: REPLAY_YEAR,
    method: `P(Han 2024 agronomic onset by the end of the issue week), k=10 analog ensemble on the district's CHIRPS rain, library 1981–${REPLAY_YEAR - 1}. Borrowed rules: ${n === 1 ? "nearest study site" : `inverse-distance blend of the ${n} nearest study sites`} (chosen by the leave-one-site-out test). keep = round(10·p).`,
    issues: CONFIG.issues.map((i) => i), // season day index; day 0 = 1 April
    farKm: FAR_KM,
    blendTest: { ...test, chosen: best ?? "nearest" },
    /** LOYO 1981–2025, all 64 districts, the page's thresholds: how often each verdict was right. */
    hindcast: check,
    divisions: DIVISIONS,
    sites: Object.fromEntries(SITES.map((s) => [s.id, [s.name, s.nameBn]])),
    districts,
  };
  await writeFile(
    join(ROOT, "data/processed/portal.json"),
    JSON.stringify(out),
  );
  await writeFile(
    join(ROOT, "prototypes/portal-data.js"),
    `// Generated by packages/pipeline/src/portal.ts. Do not edit.\nwindow.PORTAL = ${JSON.stringify(out)};\n`,
  );
  process.stdout.write(
    `\nwrote ${districts.length} districts, rules: ${best ?? "nearest"}\n`,
  );
}

if (import.meta.main) await main();
