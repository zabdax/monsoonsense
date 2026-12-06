/**
 * Hindcast backtest over every site and season in data/processed/sites/.
 * Writes data/processed/backtest.json, which the dashboard reads and from
 * which every number quoted in the docs is taken.
 *
 * Usage: npm run build -w @monsoonsense/engine && node packages/pipeline/src/backtest.ts
 */
import { execSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type AnalogOptions,
  bayesSowingDay,
  bootstrapCeGain,
  bootstrapMeanDiff,
  brierScore,
  certaintyEquivalent,
  computeReadiness,
  DEFAULT_CROP,
  DEFAULT_FARM,
  type FarmParams,
  FORECAST_METHODS,
  type ForecastMethod,
  fieldReadinessSeries,
  firstAbove,
  HAN2024_PARAMS,
  longestDrySpell,
  looChooseThreshold,
  looClimMedians,
  mannKendall,
  meanRps,
  mulberry32,
  type OnsetParams,
  o14,
  p14,
  pondingFor,
  rankedProbabilityScore,
  readinessOutcomes,
  reliabilityBins,
  revCurve,
  runDecisions,
  type Season,
  SITES,
  STRATEGIES,
  type StrategyId,
  scanOnset,
  seasonDate,
  seasonIndex,
  simulateSeason,
  summarize,
  THRESHOLD_RULE,
  toSeasons,
  type Variety,
  type VerificationCase,
  verifyOnsetForecasts,
} from "@monsoonsense/engine";

const DATA = join(import.meta.dirname, "../../../data/processed");

/**
 * Version of the backtest.json contract (docs/WORK_SPLIT.md §1). Bump on every
 * breaking change (rename or removal); adding fields does not need a bump.
 */
export const SCHEMA_VERSION = 2;

export const CONFIG = {
  analog: { k: 10, jitter: 3, window: 30 } satisfies AnalogOptions,
  /**
   * Readiness ensemble: the observed field water state today, continued with every
   * other year (no analog selection). Chosen because k-nearest analogs made the
   * readiness probability overconfident (Brier skill −10…−19 % vs climatology,
   * see docs/research/science-upgrade-2026-12.md); the k = 10 version is still
   * verified and reported for comparison.
   */
  readinessEnsemble: { jitter: 3 } satisfies AnalogOptions,
  readinessFrom: seasonIndex("05-15"),
  readinessTo: seasonIndex("07-15"),
  pStar: 0.5,
  issues: ["06-01", "06-08", "06-15", "06-22", "06-29", "07-06", "07-13"].map(
    seasonIndex,
  ),
  bootstrap: 2000,
  sensitivitySamples: 300,
  /** Expected-loss rule: all other years, no jitter (cost), fallback 15 July. */
  bayes: { jitter: 0 } satisfies AnalogOptions,
  /** Cost/loss ratios for the relative-economic-value curve. */
  revAlphas: Array.from({ length: 19 }, (_, i) => (i + 1) / 20),
  /** Upland / terrace field (Barind-type): lower bunds, faster seepage. Assumed, not measured. */
  uplandWater: { bund: 75, percolation: 4 },
  /** Farmer-type grid for the "who benefits" analysis. */
  farmers: {
    gammas: [0, 1, 2],
    defaults: ["06-01", "06-15", "07-01"],
    varieties: ["sensitive", "insensitive"] as Variety[],
    fields: ["lowland", "upland"] as const,
    /** The forecast may move sowing up to `advance` days before the usual date. */
    advance: 14,
    /** The one broadcast message: "sow when P(ready) ≥ 0.5". */
    broadcastP: 0.5,
  },
};

type Field = (typeof CONFIG.farmers.fields)[number];
export const farmFor = (
  field: Field,
  variety: Variety = "sensitive",
): FarmParams => ({
  ...DEFAULT_FARM,
  water:
    field === "upland"
      ? { ...DEFAULT_FARM.water, ...CONFIG.uplandWater }
      : DEFAULT_FARM.water,
  crop: { ...DEFAULT_CROP, variety },
});

interface Indices {
  oni: Record<string, number>;
  dmi: Record<string, number>;
  romi: Record<string, Record<string, number[]>>;
}

/** Standardise a year-keyed index over the study years. */
function zScores(rec: Record<string, number>): Map<number, number> {
  const ys = Object.entries(rec).map(([k, v]) => [Number(k), v] as const);
  const m = ys.reduce((a, [, v]) => a + v, 0) / ys.length;
  const sd = Math.sqrt(
    ys.reduce((a, [, v]) => a + (v - m) ** 2, 0) / ys.length,
  );
  return new Map(ys.map(([y, v]) => [y, (v - m) / sd]));
}

type Covariates = NonNullable<AnalogOptions["covariates"]>;
function predictorSets(ix: Indices): Record<string, Covariates> {
  const oni = zScores(ix.oni);
  const dmi = zScores(ix.dmi);
  const enso: Covariates = (y) => {
    const a = oni.get(y);
    const b = dmi.get(y);
    return a === undefined || b === undefined ? null : [a, b];
  };
  const mjo: Covariates = (y, day) =>
    ix.romi[y]?.[seasonDate(2001, day).slice(5)] ?? null;
  const all: Covariates = (y, day) => {
    const a = enso(y, day);
    const b = mjo(y, day);
    return a && b ? [...a, ...b] : null;
  };
  return { enso, mjo, all };
}

interface SiteFile {
  id: string;
  start: string;
  rainChirps: number[];
  rainEra5: number[];
  et0: number[];
}

export const r3 = (x: number) => Math.round(x * 1000) / 1000;
export const r1 = (x: number) => Math.round(x * 10) / 10;

/** Year-block bootstrap of a skill score 1 − ΣS_m / ΣS_ref (all sites/issues of a year move together). */
function skillWithCi(
  cases: readonly VerificationCase[],
  score: (c: VerificationCase, m: ForecastMethod) => number,
  m: ForecastMethod,
  ref: ForecastMethod,
  seed: number,
) {
  const byYear = new Map<number, VerificationCase[]>();
  for (const c of cases) byYear.set(c.year, [...(byYear.get(c.year) ?? []), c]);
  const years = [...byYear.keys()];
  const ss = (cs: readonly VerificationCase[]) => {
    let a = 0;
    let b = 0;
    for (const c of cs) {
      a += score(c, m);
      b += score(c, ref);
    }
    return 1 - a / b;
  };
  const rand = mulberry32(seed);
  const boots: number[] = [];
  for (let k = 0; k < CONFIG.bootstrap; k++) {
    const sample: VerificationCase[] = [];
    for (let i = 0; i < years.length; i++)
      sample.push(
        ...(byYear.get(years[Math.floor(rand() * years.length)] as number) ??
          []),
      );
    boots.push(ss(sample));
  }
  boots.sort((a, b) => a - b);
  return {
    value: r3(ss(cases)),
    lo: r3(boots[Math.floor(0.05 * boots.length)] as number),
    hi: r3(boots[Math.floor(0.95 * boots.length)] as number),
  };
}

/** Skill 1 − Σa/Σb with a year-block bootstrap interval, for arbitrary paired scores. */
export function pairedSkill(
  items: readonly { year: number; a: number; b: number }[],
  seed: number,
) {
  const byYear = new Map<number, [number, number]>();
  for (const it of items) {
    const v = byYear.get(it.year) ?? [0, 0];
    v[0] += it.a;
    v[1] += it.b;
    byYear.set(it.year, v);
  }
  const ys = [...byYear.values()];
  const sk = (xs: readonly [number, number][]) => {
    let a = 0;
    let b = 0;
    for (const [x, y] of xs) {
      a += x;
      b += y;
    }
    return 1 - a / b;
  };
  const rand = mulberry32(seed);
  const boots: number[] = [];
  for (let k = 0; k < CONFIG.bootstrap; k++) {
    const sample: [number, number][] = [];
    for (let i = 0; i < ys.length; i++)
      sample.push(ys[Math.floor(rand() * ys.length)] as [number, number]);
    boots.push(sk(sample));
  }
  boots.sort((a, b) => a - b);
  return {
    value: r3(sk(ys)),
    lo: r3(boots[Math.floor(0.05 * boots.length)] as number),
    hi: r3(boots[Math.floor(0.95 * boots.length)] as number),
    years: ys.length,
  };
}

const rps = (c: VerificationCase, m: ForecastMethod) =>
  rankedProbabilityScore(c.probs[m], c.obs);
const bs = (c: VerificationCase, m: ForecastMethod) =>
  (p14(c.probs[m]) - o14(c)) ** 2;

function verificationSummary(cases: readonly VerificationCase[], seed: number) {
  const skill = (score: typeof rps) =>
    Object.fromEntries(
      (["analog", "perfect15", "evolving"] as const).map((m) => [
        m,
        {
          vsStatic: skillWithCi(cases, score, m, "static", seed),
          vsEvolving:
            m === "evolving"
              ? null
              : skillWithCi(cases, score, m, "evolving", seed + 1),
        },
      ]),
    );
  return {
    cases: cases.length,
    meanRps: Object.fromEntries(
      FORECAST_METHODS.map((m) => [m, r3(meanRps(cases, m))]),
    ),
    rpss: skill(rps),
    brier14: Object.fromEntries(
      FORECAST_METHODS.map((m) => [
        m,
        r3(
          brierScore(
            cases.map((c) => p14(c.probs[m])),
            cases.map(o14),
          ),
        ),
      ]),
    ),
    bss14: skill(bs),
    reliability: Object.fromEntries(
      FORECAST_METHODS.map((m) => [
        m,
        reliabilityBins(
          cases.map((c) => p14(c.probs[m])),
          cases.map(o14),
          5,
        ).map((b) => ({
          meanForecast: Number.isNaN(b.meanForecast)
            ? null
            : r3(b.meanForecast),
          observedFrequency: Number.isNaN(b.observedFrequency)
            ? null
            : r3(b.observedFrequency),
          count: b.count,
        })),
      ]),
    ),
  };
}

export function decisionSummary(
  seasons: Season[],
  onset: OnsetParams,
  farm: FarmParams,
  readiness: ReturnType<typeof computeReadiness>,
  med: number[],
  pStar = CONFIG.pStar,
) {
  return runDecisions(
    seasons,
    onset,
    farm,
    readiness,
    CONFIG.readinessFrom,
    pStar,
    med,
  );
}

const P_GRID = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95];

/**
 * Forecast strategy with p* chosen by leave-one-year-out cross-validation:
 * for each held-out season, p* minimises mean loss over the other seasons.
 */
export function looTunedForecast(
  seasons: Season[],
  onset: OnsetParams,
  farm: FarmParams,
  readiness: ReturnType<typeof computeReadiness>,
  med: number[],
  id: StrategyId = "forecast",
) {
  const byP = P_GRID.map(
    (p) => decisionSummary(seasons, onset, farm, readiness, med, p)[id],
  );
  const outcomes = seasons.map((_, i) => {
    let best = 0;
    let bestLoss = Number.POSITIVE_INFINITY;
    byP.forEach((o, k) => {
      const l = o.reduce((a, x, j) => (j === i ? a : a + x.loss), 0);
      if (l < bestLoss - 1e-9) {
        bestLoss = l;
        best = k;
      }
    });
    return {
      ...(byP[best]?.[i] as (typeof byP)[number][number]),
      pStar: P_GRID[best] as number,
    };
  });
  return outcomes;
}

/** Two-clock readiness forecast verified against what each sowing day would really have produced. */
function readinessVerification(
  seasons: Season[],
  readiness: ReturnType<typeof computeReadiness>,
  analog10: number[][],
  farm: FarmParams,
) {
  const from = CONFIG.readinessFrom;
  const to = CONFIG.readinessTo;
  const obs = seasons.map((s) => readinessOutcomes(s, farm, from, to));
  const items: {
    year: number;
    p: Record<"ensemble" | "analog10" | "static" | "perfect15", number>;
    o: number;
  }[] = [];
  seasons.forEach((s, i) => {
    (obs[i] as number[]).forEach((o, t) => {
      // Static climatology: how often sowing on this calendar day worked in the other years.
      let st = 0;
      obs.forEach((oy, j) => {
        if (j !== i) st += oy[t] as number;
      });
      items.push({
        year: s.year,
        o,
        p: {
          ensemble: readiness[i]?.analog[t] as number,
          perfect15: readiness[i]?.perfect15[t] as number,
          analog10: analog10[i]?.[t] as number,
          static: st / (obs.length - 1),
        },
      });
    });
  });
  const bs = (m: keyof (typeof items)[number]["p"], ref: typeof m) =>
    items.map((x) => ({
      year: x.year,
      a: (x.p[m] - x.o) ** 2,
      b: (x.p[ref] - x.o) ** 2,
    }));
  return {
    cases: items.length,
    baseRate: r3(items.reduce((a, x) => a + x.o, 0) / items.length),
    brier: Object.fromEntries(
      (["ensemble", "analog10", "perfect15", "static"] as const).map((m) => [
        m,
        r3(items.reduce((a, x) => a + (x.p[m] - x.o) ** 2, 0) / items.length),
      ]),
    ),
    bss: {
      ensembleVsStatic: pairedSkill(bs("ensemble", "static"), 21),
      analog10VsStatic: pairedSkill(bs("analog10", "static"), 22),
      perfect15VsStatic: pairedSkill(bs("perfect15", "static"), 24),
    },
    reliability: reliabilityBins(
      items.map((x) => x.p.ensemble),
      items.map((x) => x.o),
      10,
    ).map((b) => ({
      meanForecast: Number.isNaN(b.meanForecast) ? null : r3(b.meanForecast),
      observedFrequency: Number.isNaN(b.observedFrequency)
        ? null
        : r3(b.observedFrequency),
      count: b.count,
    })),
    items,
  };
}

/** Annual climate indicators and their Mann–Kendall / Theil–Sen trends. */
function trendAnalysis(
  seasons: Season[],
  onset: OnsetParams,
  falseCounts: number[],
  onsets: (number | null)[],
) {
  const years = seasons.map((s) => s.year);
  const [jun, oct, nov] = ["06-01", "10-01", "11-01"].map(seasonIndex) as [
    number,
    number,
    number,
  ];
  const sum = (r: number[], a: number, b: number) =>
    r.slice(a, b).reduce((x, y) => x + y, 0);
  const series: Record<string, (number | null)[]> = {
    onset: onsets,
    falseOnsets: falseCounts,
    longestDrySpellJJAS: seasons.map((s) => longestDrySpell(s.rain, jun, oct)),
    rainJJAS: seasons.map((s) => r1(sum(s.rain, jun, oct))),
    rainOct: seasons.map((s) => r1(sum(s.rain, oct, nov))),
    preOnsetRainMay: seasons.map((s) =>
      r1(
        sum(s.rain, seasonIndex("05-01"), seasonIndex(onset.searchStart) + 17),
      ),
    ),
  };
  return {
    years,
    series,
    tests: Object.fromEntries(
      Object.entries(series).map(([k, v]) => {
        const t = mannKendall(years, v);
        return [
          k,
          {
            n: t.n,
            z: r3(t.z),
            p: r3(t.p),
            slopePerDecade: r3(t.perDecade),
          },
        ];
      }),
    ),
  };
}

/**
 * Who benefits? For each farmer type (field, variety, risk attitude, usual
 * sowing date) compare, on held-out seasons:
 *   probabilistic — the farmer's own threshold p* and lead (0 or `advance` days
 *                   before the usual date), chosen leave-one-year-out;
 *   broadcast     — one message for everyone: sow from (usual − advance) once P ≥ 0.5;
 *   calendar      — the usual date.
 * Gains are certainty-equivalent net yield (kg/ha) with year-bootstrap intervals.
 */
export function whoBenefits(
  seasons: Season[],
  readinessByField: Record<Field, ReturnType<typeof computeReadiness>>,
) {
  const F = CONFIG.farmers;
  const from = CONFIG.readinessFrom;
  const fallback = seasonIndex("07-15");
  const out: Record<string, unknown>[] = [];
  for (const field of F.fields)
    for (const variety of F.varieties) {
      const farm = farmFor(field, variety);
      const ponding = seasons.map((s) => pondingFor(s, farm));
      const R = readinessByField[field];
      const net = (sow: number, i: number) =>
        farm.potentialYield -
        simulateSeason(Math.min(sow, fallback), farm, ponding[i] ?? []).loss;
      for (const d of F.defaults) {
        const d0 = seasonIndex(d);
        const calendar = seasons.map((_, i) => net(d0, i));
        // Options: for each lead (0 or advance) and each p*, sow on the first day ≥ d0 − lead with P ≥ p*.
        const options: number[][] = [];
        for (const lead of [0, F.advance])
          for (const p of [0, ...P_GRID])
            options.push(
              seasons.map((_, i) =>
                net(
                  firstAbove(R[i]?.analog, from, p, d0 - lead) ?? fallback,
                  i,
                ),
              ),
            );
        const broadcast = seasons.map((_, i) =>
          net(
            firstAbove(R[i]?.analog, from, F.broadcastP, d0 - F.advance) ??
              fallback,
            i,
          ),
        );
        for (const gamma of F.gammas) {
          const prob = looChooseThreshold(options, gamma).netYield;
          const g = (a: number[], seed: number) => {
            const x = bootstrapCeGain(a, calendar, gamma, 1000, seed);
            return { value: r1(x.value), lo: r1(x.lo), hi: r1(x.hi) };
          };
          out.push({
            field,
            variety,
            usual: d,
            gamma,
            calendarCe: r1(certaintyEquivalent(calendar, gamma)),
            probabilistic: g(prob, 31),
            broadcast: g(broadcast, 32),
          });
        }
      }
    }
  return out;
}

/** Commit the code was run from, and whether the working tree had uncommitted changes. */
function gitVersion() {
  try {
    const sha = execSync("git rev-parse --short HEAD", {
      encoding: "utf8",
    }).trim();
    const dirty =
      execSync("git status --porcelain -- packages", {
        encoding: "utf8",
      }).trim() !== "";
    return { sha, dirty };
  } catch {
    return { sha: null, dirty: null };
  }
}

async function main() {
  const indices = JSON.parse(
    await readFile(join(DATA, "indices.json"), "utf8"),
  ) as Indices;
  const predictors = predictorSets(indices);
  const pooledReadiness: ReturnType<typeof readinessVerification>["items"] = [];
  const pooledPredictor: Record<
    string,
    { year: number; a: number; b: number; c: number }[]
  > = {};
  const pooledWho: Record<string, unknown>[] = [];
  const sites: Record<string, unknown> = {};
  const pooledCases: VerificationCase[] = [];
  const perSite: {
    id: string;
    seasons: Season[];
    onset: OnsetParams;
    readiness: ReturnType<typeof computeReadiness>;
    med: number[];
  }[] = [];

  for (const site of SITES) {
    const t0 = performance.now();
    const f = JSON.parse(
      await readFile(join(DATA, "sites", `${site.id}.json`), "utf8"),
    ) as SiteFile;
    const onset = HAN2024_PARAMS[site.id] as OnsetParams;
    const seasons = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainChirps,
      et0: f.et0,
    });
    const seasonsEra5 = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainEra5,
      et0: f.et0,
    });
    const start = seasonIndex(onset.searchStart);

    const onsets = (ss: Season[]) =>
      ss.map((s) => {
        const falses: number[] = [];
        const han = scanOnset(s.rain, start, onset, (i) => falses.push(i));
        return {
          han,
          threshold: scanOnset(s.rain, start, THRESHOLD_RULE),
          falseOnsets: falses,
        };
      });
    // Wet-day frequency (≥ 1 mm) in June–September: a quick check of reanalysis drizzle bias.
    const jjas = [seasonIndex("06-01"), seasonIndex("10-01")] as const;
    const wetFrac = (ss: Season[]) =>
      r3(
        ss.reduce(
          (a, s) => a + s.rain.slice(...jjas).filter((x) => x >= 1).length,
          0,
        ) /
          (ss.length * (jjas[1] - jjas[0])),
      );

    // The forecaster's model uses the default field; sensitivity runs below vary the
    // *real* field, so they also test robustness to a misspecified soil model.
    const readiness = computeReadiness(
      seasons,
      CONFIG.readinessFrom,
      CONFIG.readinessTo,
      DEFAULT_FARM,
      CONFIG.readinessEnsemble,
    );
    const med = looClimMedians(seasons, onset);
    const cases = verifyOnsetForecasts(
      seasons,
      onset,
      CONFIG.issues,
      CONFIG.analog,
    );
    pooledCases.push(...cases);

    // Readiness verification against climatology, and against k = 10 analog selection.
    const analog10Readiness = seasons.map((target) =>
      fieldReadinessSeries(
        target,
        seasons.filter((x) => x.year !== target.year),
        CONFIG.readinessFrom,
        CONFIG.readinessTo,
        DEFAULT_FARM,
        CONFIG.analog,
      ),
    );
    const rv = readinessVerification(
      seasons,
      readiness,
      analog10Readiness,
      DEFAULT_FARM,
    );
    pooledReadiness.push(...rv.items);

    // Predictability sources: analog selection conditioned on climate drivers.
    const predictorSkill: Record<string, unknown> = {};
    for (const [name, cov] of Object.entries(predictors)) {
      const minYear = name === "enso" ? 0 : 1991;
      const sub = seasons.filter((x) => x.year >= minYear);
      const withCov = verifyOnsetForecasts(sub, onset, CONFIG.issues, {
        ...CONFIG.analog,
        covariates: cov,
      });
      const base =
        minYear === 0
          ? cases
          : verifyOnsetForecasts(sub, onset, CONFIG.issues, CONFIG.analog);
      const items = withCov.map((c, k) => {
        const b = base[k] as VerificationCase;
        return {
          year: c.year,
          a: rps(c, "analog"),
          b: rps(b, "analog"),
          c: rps(b, "evolving"),
        };
      });
      if (!pooledPredictor[name]) pooledPredictor[name] = [];
      pooledPredictor[name].push(...items);
      predictorSkill[name] = {
        fromYear: minYear || seasons[0]?.year,
        vsRainOnly: pairedSkill(items, 41),
        vsEvolving: pairedSkill(
          items.map((x) => ({ year: x.year, a: x.a, b: x.c })),
          42,
        ),
        rainOnlyVsEvolving: pairedSkill(
          items.map((x) => ({ year: x.year, a: x.b, b: x.c })),
          43,
        ),
      };
    }

    // Readiness for an upland field (for the farmer-type analysis).
    const readinessUpland = computeReadiness(
      seasons,
      CONFIG.readinessFrom,
      CONFIG.readinessTo,
      farmFor("upland"),
      CONFIG.readinessEnsemble,
    );
    const who = whoBenefits(seasons, {
      lowland: readiness,
      upland: readinessUpland,
    });
    pooledWho.push(...who.map((w) => ({ site: site.id, ...w })));

    const out = decisionSummary(seasons, onset, DEFAULT_FARM, readiness, med);
    const fixedLoss = out.fixed.map((x) => x.loss);
    const decisions: Record<string, unknown> = Object.fromEntries(
      STRATEGIES.map((id) => {
        const s = summarize(out[id]);
        const d = bootstrapMeanDiff(
          out[id].map((x) => x.loss),
          fixedLoss,
          CONFIG.bootstrap,
        );
        return [
          id,
          {
            meanLoss: r1(s.meanLoss),
            cvar10: r1(s.cvar10),
            failureRate: r3(s.failureRate),
            resowRate: r3(s.resowRate),
            meanTransplant:
              s.meanTransplant === null ? null : r1(s.meanTransplant),
            meanSow: r1(s.meanSow),
            vsFixed: { mean: r1(d.mean), lo: r1(d.lo), hi: r1(d.hi) },
          },
        ];
      }),
    );
    for (const id of ["forecast", "calendarForecast"] as const) {
      const loo = looTunedForecast(
        seasons,
        onset,
        DEFAULT_FARM,
        readiness,
        med,
        id,
      );
      const s = summarize(loo);
      const d = bootstrapMeanDiff(
        loo.map((x) => x.loss),
        fixedLoss,
        CONFIG.bootstrap,
      );
      decisions[`${id}Loo`] = {
        meanLoss: r1(s.meanLoss),
        cvar10: r1(s.cvar10),
        failureRate: r3(s.failureRate),
        resowRate: r3(s.resowRate),
        meanTransplant: s.meanTransplant === null ? null : r1(s.meanTransplant),
        meanSow: r1(s.meanSow),
        vsFixed: { mean: r1(d.mean), lo: r1(d.lo), hi: r1(d.hi) },
        pStarChosen: loo.map((x) => x.pStar),
      };
    }
    // Expected-loss rule (no threshold to tune), with and without 15 perfect days.
    for (const [key, lead] of [
      ["forecastBayes", 0],
      ["forecastBayesPerfect15", 15],
    ] as const) {
      const xs = seasons.map((target) => {
        const lib = seasons.filter((x) => x.year !== target.year);
        const sow = bayesSowingDay(
          target,
          lib,
          CONFIG.readinessFrom,
          seasonIndex("07-15"),
          DEFAULT_FARM,
          { ...CONFIG.bayes, perfectLead: lead },
        );
        return simulateSeason(
          sow,
          DEFAULT_FARM,
          pondingFor(target, DEFAULT_FARM),
        );
      });
      const s = summarize(xs);
      const d = bootstrapMeanDiff(
        xs.map((x) => x.loss),
        fixedLoss,
        CONFIG.bootstrap,
      );
      decisions[key] = {
        meanLoss: r1(s.meanLoss),
        cvar10: r1(s.cvar10),
        failureRate: r3(s.failureRate),
        resowRate: r3(s.resowRate),
        meanTransplant: s.meanTransplant === null ? null : r1(s.meanTransplant),
        meanSow: r1(s.meanSow),
        vsFixed: { mean: r1(d.mean), lo: r1(d.lo), hi: r1(d.hi) },
        sow: xs.map((x) => x.sow),
      };
    }
    const pStarSweep = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map(
      (p) => {
        const o = decisionSummary(
          seasons,
          onset,
          DEFAULT_FARM,
          readiness,
          med,
          p,
        );
        return {
          pStar: p,
          forecast: r1(summarize(o.forecast).meanLoss),
          forecastPerfect15: r1(summarize(o.forecastPerfect15).meanLoss),
        };
      },
    );

    const chirpsOnsets = onsets(seasons);
    const trends = trendAnalysis(
      seasons,
      onset,
      chirpsOnsets.map((o) => o.falseOnsets.length),
      chirpsOnsets.map((o) => o.han),
    );
    sites[site.id] = {
      years: seasons.map((s) => s.year),
      onsets: { chirps: chirpsOnsets, era5: onsets(seasonsEra5) },
      wetDayFraction: { chirps: wetFrac(seasons), era5: wetFrac(seasonsEra5) },
      readiness: readiness.map((r) => ({
        year: r.year,
        analog: r.analog.map(r3),
        perfect15: r.perfect15.map(r3),
      })),
      climMedianLoo: med,
      verification: verificationSummary(cases, 7),
      readinessSkill: { ...rv, items: undefined },
      predictors: predictorSkill,
      trends,
      whoBenefits: who,
      decisions,
      pStarSweep,
    };
    perSite.push({ id: site.id, seasons, onset, readiness, med });
    process.stdout.write(
      `${site.id}: ${((performance.now() - t0) / 1000).toFixed(1)} s\n`,
    );
  }

  // Global sensitivity screen: random farm/economic parameters, pooled over sites.
  const rand = mulberry32(2026);
  const u = (a: number, b: number) => a + (b - a) * rand();
  const baselines = [
    "fixed",
    "threshold",
    "climMedian",
    "hanConfirmed",
  ] as const;
  const wins = Object.fromEntries(baselines.map((b) => [b, 0])) as Record<
    (typeof baselines)[number],
    number
  >;
  const winsLoo = { ...wins };
  const gaps: number[] = [];
  const samples: { optimalBy: number; gapLoo: number }[] = [];
  for (let k = 0; k < CONFIG.sensitivitySamples; k++) {
    const farm: FarmParams = {
      ...DEFAULT_FARM,
      water: {
        ...DEFAULT_FARM.water,
        percolation: u(0.5, 6),
        bund: u(100, 200),
        soak: u(50, 200),
        transplantThreshold: u(20, 50),
      },
      latePenalty: u(20, 110),
      earlyBefore: Math.round(u(seasonIndex("06-15"), seasonIndex("07-15"))),
      earlyPenalty: u(0, 30),
      optimalBy: Math.round(u(seasonIndex("07-01"), seasonIndex("08-15"))),
      resowCost: u(50, 400),
      dryStressDays: Math.round(u(5, 10)),
      failureLoss: u(0.1, 0.5),
      crop: {
        ...DEFAULT_CROP,
        variety: rand() < 0.5 ? "sensitive" : "insensitive",
        stressDeficit: u(10, 50),
        vegLossMax: u(0.15, 0.3),
        repLossMax: u(0.3, 0.6),
      },
    };
    const mean: Record<string, number> = {};
    for (const s of perSite) {
      const o = decisionSummary(s.seasons, s.onset, farm, s.readiness, s.med);
      for (const id of STRATEGIES)
        mean[id] = (mean[id] ?? 0) + summarize(o[id]).meanLoss / perSite.length;
      const loo = looTunedForecast(
        s.seasons,
        s.onset,
        farm,
        s.readiness,
        s.med,
      );
      mean.forecastLoo =
        (mean.forecastLoo ?? 0) + summarize(loo).meanLoss / perSite.length;
    }
    for (const b of baselines) {
      if ((mean.forecast as number) < (mean[b] as number)) wins[b]++;
      if ((mean.forecastLoo as number) < (mean[b] as number)) winsLoo[b]++;
    }
    gaps.push((mean.fixed as number) - (mean.forecast as number));
    samples.push({
      optimalBy: farm.optimalBy,
      gapLoo: (mean.fixed as number) - (mean.forecastLoo as number),
    });
  }
  gaps.sort((a, b) => a - b);
  // Decision value depends on when yield starts to fall with transplanting date.
  const bands = [
    ["07-01", "07-15"],
    ["07-15", "08-01"],
    ["08-01", "08-16"],
  ].map(([a, b]) => {
    const lo = seasonIndex(a as string);
    const hi = seasonIndex(b as string);
    const xs = samples
      .filter((x) => x.optimalBy >= lo && x.optimalBy < hi)
      .map((x) => x.gapLoo);
    xs.sort((p, q) => p - q);
    return {
      from: a,
      to: b,
      n: xs.length,
      forecastLooBeatsFixed: r3(
        xs.filter((x) => x > 0).length / Math.max(1, xs.length),
      ),
      medianLossReduction: r1(xs[Math.floor(xs.length / 2)] ?? Number.NaN),
    };
  });

  const fail = (x: (typeof pooledReadiness)[number]) => 1 - x.o;
  const rev = (m: "ensemble" | "static" | "perfect15" | "analog10") =>
    revCurve(
      pooledReadiness.map((x) => 1 - x.p[m]),
      pooledReadiness.map(fail),
      CONFIG.revAlphas,
    ).map((r) => ({
      alpha: r3(r.alpha),
      value: r3(r.value),
      envelope: r3(r.envelope),
    }));
  const result = {
    schemaVersion: SCHEMA_VERSION,
    generated: new Date().toISOString().slice(0, 10),
    code: gitVersion(),
    config: { ...CONFIG, farm: DEFAULT_FARM },
    sites,
    pooled: {
      verification: verificationSummary(pooledCases, 11),
      readinessSkill: {
        cases: pooledReadiness.length,
        ensembleVsStatic: pairedSkill(
          pooledReadiness.map((x) => ({
            year: x.year,
            a: (x.p.ensemble - x.o) ** 2,
            b: (x.p.static - x.o) ** 2,
          })),
          51,
        ),
        analog10VsStatic: pairedSkill(
          pooledReadiness.map((x) => ({
            year: x.year,
            a: (x.p.analog10 - x.o) ** 2,
            b: (x.p.static - x.o) ** 2,
          })),
          52,
        ),
        perfect15VsStatic: pairedSkill(
          pooledReadiness.map((x) => ({
            year: x.year,
            a: (x.p.perfect15 - x.o) ** 2,
            b: (x.p.static - x.o) ** 2,
          })),
          53,
        ),
        /**
         * Relative economic value (Richardson 2000) of the readiness forecast for
         * the event "a nursery sown today fails"; protective action = wait.
         */
        rev: {
          event: "sowing fails",
          baseRate: r3(
            pooledReadiness.reduce((a, x) => a + fail(x), 0) /
              pooledReadiness.length,
          ),
          ensemble: rev("ensemble"),
          analog10: rev("analog10"),
          perfect15: rev("perfect15"),
          static: rev("static"),
        },
        reliability: reliabilityBins(
          pooledReadiness.map((x) => x.p.ensemble),
          pooledReadiness.map((x) => x.o),
          10,
        ).map((b) => ({
          meanForecast: Number.isNaN(b.meanForecast)
            ? null
            : r3(b.meanForecast),
          observedFrequency: Number.isNaN(b.observedFrequency)
            ? null
            : r3(b.observedFrequency),
          count: b.count,
        })),
      },
      predictors: Object.fromEntries(
        Object.entries(pooledPredictor).map(([k, items]) => [
          k,
          {
            fromYear: k === "enso" ? 1981 : 1991,
            vsRainOnly: pairedSkill(items, 61),
            vsEvolving: pairedSkill(
              items.map((x) => ({ year: x.year, a: x.a, b: x.c })),
              62,
            ),
            rainOnlyVsEvolving: pairedSkill(
              items.map((x) => ({ year: x.year, a: x.b, b: x.c })),
              63,
            ),
          },
        ]),
      ),
      whoBenefits: (() => {
        type W = {
          probabilistic: { value: number; lo: number; hi: number };
          broadcast: { value: number; lo: number; hi: number };
        };
        const ws = pooledWho as unknown as W[];
        const share = (f: (w: W) => boolean) =>
          r3(ws.filter(f).length / ws.length);
        return {
          types: ws.length,
          probabilisticGain: share((w) => w.probabilistic.value > 0),
          probabilisticSignificant: share((w) => w.probabilistic.lo > 0),
          probabilisticLoss: share((w) => w.probabilistic.value < 0),
          broadcastGain: share((w) => w.broadcast.value > 0),
          broadcastSignificant: share((w) => w.broadcast.lo > 0),
          broadcastLoss: share((w) => w.broadcast.value < 0),
          probabilisticBeatsBroadcast: share(
            (w) => w.probabilistic.value > w.broadcast.value,
          ),
        };
      })(),
    },
    sensitivity: {
      samples: CONFIG.sensitivitySamples,
      forecastWinRate: Object.fromEntries(
        baselines.map((b) => [b, r3(wins[b] / CONFIG.sensitivitySamples)]),
      ),
      forecastLooWinRate: Object.fromEntries(
        baselines.map((b) => [b, r3(winsLoo[b] / CONFIG.sensitivitySamples)]),
      ),
      byYieldDeclineDate: bands,
      lossReductionVsFixed: {
        p10: r1(gaps[Math.floor(0.1 * gaps.length)] as number),
        median: r1(gaps[Math.floor(0.5 * gaps.length)] as number),
        p90: r1(gaps[Math.floor(0.9 * gaps.length)] as number),
      },
    },
  };
  await writeFile(join(DATA, "backtest.json"), JSON.stringify(result));
  process.stdout.write("wrote data/processed/backtest.json\n");
}

if (import.meta.main) await main();
