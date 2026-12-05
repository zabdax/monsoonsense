/**
 * Seamless analog-ensemble onset forecast.
 *
 * Onset is path-dependent (a wet spell AND no damaging dry spell after it), so
 * instead of a parametric onset model we build daily rainfall traces and run
 * the exact onset rule on each one:
 *
 *   trace = observed rain up to the issue date
 *         + (optionally) the true next `perfectLead` days  ← perfect-forecast bound
 *         + the continuation of an analog year from the same calendar day
 *
 * Analog years are ranked by how similar their recent rainfall was (k-nearest
 * neighbours with Lall–Sharma 1/rank weights). With `k` unset every year is
 * used with equal weight, which is the "evolving-expectations" climatology:
 * a climatological continuation conditioned on what has already happened.
 * Each continuation is also shifted by ±`jitter` days to smooth the ensemble.
 *
 * Deterministic: no random sampling, every (year, shift) pair is one weighted member.
 */
import { scanOnset } from "./onset.js";
import type { Season } from "./season.js";
import { seasonIndex } from "./season.js";
import type { OnsetParams } from "./types.js";
import type { PondState, WaterBalanceParams } from "./waterBalance.js";
import { initialPondState, pondingStep } from "./waterBalance.js";

export interface AnalogOptions {
  /** Days of recent rainfall used to rank analog years (default 30). */
  window?: number;
  /** Number of analog years kept; omit to use all years equally. */
  k?: number;
  /** Continuations are shifted by −jitter…+jitter days (default 3). */
  jitter?: number;
  /** Days after the issue date copied from the truth: a perfect-forecast upper bound (default 0). */
  perfectLead?: number;
  /**
   * Optional large-scale predictors known on `day` (e.g. ENSO, IOD, MJO), already
   * standardised. Return null when unknown. With covariates the analog distance
   * becomes  d² = (d_rain / median d_rain)² + w · Σ Δz², so local rainfall and
   * the climate drivers carry comparable weight (w = `covariateWeight`, default 1).
   */
  covariates?: (year: number, day: number) => readonly number[] | null;
  covariateWeight?: number;
  /**
   * Optional archived quantitative precipitation forecast (e.g. CHIRPS-GEFS):
   * `total(year, known)` is the forecast rain total for days [known, known + lead)
   * of the target season `year`, issued on day `known`, or null if none. Each member's first `lead` days are
   * rescaled to that total, keeping the analog's day-to-day pattern
   * (a "forecast-conditioned analog" ensemble).
   */
  qpf?: {
    lead: number;
    total: (year: number, known: number) => number | null;
  };
}

/**
 * Fill `rain`/`et0` from day `known` on with an analog season shifted by `shift`
 * days, then apply the optional QPF rescaling for target season `year`. Days before `known` are left as they are.
 */
export function spliceMember(
  rain: Float64Array,
  et0: Float64Array,
  season: Season,
  known: number,
  shift: number,
  qpf?: AnalogOptions["qpf"],
  year = 0,
): void {
  const n = rain.length;
  for (let i = known; i < n; i++) {
    const j = Math.min(n - 1, Math.max(0, i + shift));
    rain[i] = season.rain[j] as number;
    et0[i] = season.et0[j] as number;
  }
  const total = qpf?.total(year, known);
  if (!qpf || total === null || total === undefined || total < 0) return;
  const end = Math.min(n, known + qpf.lead);
  if (end <= known) return;
  let s = 0;
  for (let i = known; i < end; i++) s += rain[i] as number;
  if (s >= 0.5) {
    const f = total / s;
    for (let i = known; i < end; i++) rain[i] = (rain[i] as number) * f;
  } else {
    // A dry analog cannot carry the forecast pattern: spread the total evenly.
    for (let i = known; i < end; i++) rain[i] = total / (end - known);
  }
}

export interface Member {
  year: number;
  shift: number;
  weight: number;
  /** Season index of agronomic onset in this trace, or null if none by season end. */
  onset: number | null;
  /** First qualifying wet spell on/after the issue date, or null. */
  nextWet: number | null;
  /** True when that wet spell is followed by a damaging dry spell (a false onset). */
  nextWetFalse: boolean;
}

export interface OnsetForecast {
  issue: number;
  members: Member[];
}

const sqrtSum = (r: ArrayLike<number>, from: number, to: number) => {
  let s = 0;
  for (let i = Math.max(0, from); i < to; i++) s += r[i] as number;
  return Math.sqrt(s);
};

/** Distance between two seasons' recent rainfall ending (exclusive) at `end`. */
function recentDistance(
  a: ArrayLike<number>,
  b: ArrayLike<number>,
  end: number,
  window: number,
): number {
  const d1 = sqrtSum(a, end - window, end) - sqrtSum(b, end - window, end);
  const d2 = sqrtSum(a, end - 10, end) - sqrtSum(b, end - 10, end);
  return Math.hypot(d1, d2);
}

/** Lall & Sharma (1996) weights 1/j normalised over j = 1..k. */
function rankWeights(k: number): number[] {
  const w = Array.from({ length: k }, (_, j) => 1 / (j + 1));
  const s = w.reduce((x, y) => x + y, 0);
  return w.map((x) => x / s);
}

/** Analog years with weights, ranked on rainfall up to (not including) day `known`. */
export function chooseAnalogs(
  target: Season,
  library: readonly Season[],
  known: number,
  opts: AnalogOptions,
): { season: Season; weight: number }[] {
  if (opts.k === undefined || opts.k >= library.length)
    return library.map((season) => ({ season, weight: 1 / library.length }));
  const window = opts.window ?? 30;
  let scored = library.map((season) => ({
    season,
    d: recentDistance(target.rain, season.rain, known, window),
  }));
  const cov = opts.covariates;
  const zt = cov?.(target.year, known - 1) ?? null;
  if (cov && zt) {
    const ds = scored.map((x) => x.d).sort((a, b) => a - b);
    const scale = ds[ds.length >> 1] || 1;
    const w = opts.covariateWeight ?? 1;
    scored = scored.map(({ season, d }) => {
      const za = cov(season.year, known - 1);
      let c = 0;
      if (za)
        zt.forEach((z, i) => {
          c += (z - (za[i] ?? z)) ** 2;
        });
      // An analog with unknown predictors is pushed to the back of the queue.
      return {
        season,
        d: Math.sqrt((d / scale) ** 2 + w * (za ? c : 4 * zt.length)),
      };
    });
  }
  const ranked = scored.sort((x, y) => x.d - y.d).slice(0, Math.max(1, opts.k));
  const w = rankWeights(ranked.length);
  return ranked.map((r, j) => ({ season: r.season, weight: w[j] as number }));
}

export function analogForecast(
  target: Season,
  library: readonly Season[],
  issue: number,
  params: OnsetParams,
  opts: AnalogOptions = {},
): OnsetForecast {
  const jitter = opts.jitter ?? 3;
  const known = Math.min(target.rain.length, issue + (opts.perfectLead ?? 0));
  const n = target.rain.length;

  const chosen = chooseAnalogs(target, library, known, opts);

  const searchStart = seasonIndex(params.searchStart);
  const trace = new Float64Array(n);
  const et0 = new Float64Array(n);
  for (let i = 0; i < known; i++) trace[i] = target.rain[i] as number;
  const members: Member[] = [];
  const shifts = 2 * jitter + 1;
  for (const { season, weight } of chosen) {
    for (let shift = -jitter; shift <= jitter; shift++) {
      spliceMember(trace, et0, season, known, shift, opts.qpf, target.year);
      const onset = scanOnset(trace, searchStart, params);
      let firstFalse: number | null = null;
      const fromIssue = scanOnset(
        trace,
        Math.max(searchStart, issue),
        params,
        (i) => {
          if (firstFalse === null) firstFalse = i;
        },
      );
      const nextWet = firstFalse ?? fromIssue;
      members.push({
        year: season.year,
        shift,
        weight: weight / shifts,
        onset,
        nextWet,
        nextWetFalse: firstFalse !== null,
      });
    }
  }
  return { issue, members };
}

/** P(onset ≤ day) for each requested season day. "No onset" never counts. */
export function onsetCdf(f: OnsetForecast, days: readonly number[]): number[] {
  return days.map((d) =>
    f.members.reduce(
      (s, m) => (m.onset !== null && m.onset <= d ? s + m.weight : s),
      0,
    ),
  );
}

/** P(lo ≤ onset < hi). */
export function probOnsetBetween(
  f: OnsetForecast,
  lo: number,
  hi: number,
): number {
  return f.members.reduce(
    (s, m) =>
      m.onset !== null && m.onset >= lo && m.onset < hi ? s + m.weight : s,
    0,
  );
}

/**
 * Category probabilities for onset relative to the issue date:
 * [before issue, week 1, …, week `weeks`, later or never]. Sums to 1.
 */
export function weeklyOnsetProbs(f: OnsetForecast, weeks = 4): number[] {
  const out = new Array<number>(weeks + 2).fill(0);
  for (const m of f.members) {
    let c: number;
    if (m.onset === null) c = weeks + 1;
    else if (m.onset < f.issue) c = 0;
    else c = Math.min(weeks + 1, 1 + Math.floor((m.onset - f.issue) / 7));
    out[c] = (out[c] as number) + m.weight;
  }
  return out;
}

/** P(the next qualifying wet spell is a false onset | a wet spell occurs before season end). */
export function probFalseOnset(f: OnsetForecast): number {
  let wet = 0;
  let bad = 0;
  for (const m of f.members) {
    if (m.nextWet === null) continue;
    wet += m.weight;
    if (m.nextWetFalse) bad += m.weight;
  }
  return wet === 0 ? Number.NaN : bad / wet;
}

/** Weighted quantile of onset day among members that have an onset (null if none do). */
export function onsetQuantile(f: OnsetForecast, q: number): number | null {
  const xs = f.members
    .filter((m) => m.onset !== null)
    .map((m) => ({ x: m.onset as number, w: m.weight }))
    .sort((a, b) => a.x - b.x);
  const total = xs.reduce((s, v) => s + v.w, 0);
  if (total === 0) return null;
  let acc = 0;
  for (const v of xs) {
    acc += v.w;
    if (acc >= q * total) return v.x;
  }
  return (xs[xs.length - 1] as { x: number }).x;
}

/** The nursery/field window that defines "ready to transplant". */
export interface TwoClock {
  water: WaterBalanceParams;
  minSeedlingAge: number;
  maxSeedlingAge: number;
  /** Consecutive unponded days after transplanting that mean establishment failure. */
  dryStressDays: number;
  /** Days after transplanting checked for that failure. */
  establishmentWindow: number;
}

/**
 * Two-clock readiness: for each nursery-sowing day t in [from, to], the
 * forecast probability that the seedlings will be transplanted successfully —
 * the paddy first holds ≥ the transplanting threshold on a day within
 * [t + minSeedlingAge, t + maxSeedlingAge], AND no damaging dry spell
 * (`dryStressDays` without ponding) follows inside the establishment window.
 * It is the field-scale version of "onset AND no false onset".
 *
 * Each analog member continues the observed water state at t with the analog
 * year's rain and ET0, so soil soaking, percolation and dry spells are all
 * carried through. This is the joint probability the sowing decision needs —
 * not just "has the monsoon started".
 */
export function fieldReadinessSeries(
  target: Season,
  library: readonly Season[],
  from: number,
  to: number,
  clock: TwoClock,
  opts: AnalogOptions = {},
): number[] {
  const n = target.rain.length;
  const jitter = opts.jitter ?? 3;
  const lead = opts.perfectLead ?? 0;
  const thr = clock.water.transplantThreshold;
  // Observed water state at the start of every day.
  const states: PondState[] = [];
  const s0 = initialPondState(clock.water);
  for (let d = 0; d < n; d++) {
    states.push({ ...s0 });
    pondingStep(
      s0,
      target.rain[d] as number,
      target.et0[d] as number,
      clock.water,
    );
  }
  const out: number[] = [];
  const rain = new Float64Array(n);
  const et0 = new Float64Array(n);
  for (let t = from; t <= to; t++) {
    const known = Math.min(n, t + lead);
    const chosen = chooseAnalogs(target, library, known, opts);
    const lastTransplant = t + clock.maxSeedlingAge;
    let p = 0;
    for (let d = t; d < known; d++) {
      rain[d] = target.rain[d] as number;
      et0[d] = target.et0[d] as number;
    }
    for (const { season, weight } of chosen) {
      for (let shift = -jitter; shift <= jitter; shift++) {
        spliceMember(rain, et0, season, known, shift, opts.qpf, target.year);
        const st = { ...(states[t] as PondState) };
        let transplant = -1;
        let dryRun = 0;
        let ok = false;
        for (let d = t; d < n; d++) {
          const step = pondingStep(
            st,
            rain[d] as number,
            et0[d] as number,
            clock.water,
          );
          if (transplant < 0) {
            if (d > lastTransplant) break;
            if (d >= t + clock.minSeedlingAge && step.depth >= thr)
              transplant = d;
            continue;
          }
          dryRun = step.depth > 0 ? 0 : dryRun + 1;
          if (dryRun >= clock.dryStressDays) break;
          if (d >= transplant + clock.establishmentWindow - 1) {
            ok = true;
            break;
          }
        }
        // A transplant near season end with no failure observed also counts as success.
        if (
          ok ||
          (transplant >= 0 &&
            dryRun < clock.dryStressDays &&
            transplant + clock.establishmentWindow > n)
        )
          p += weight / (2 * jitter + 1);
      }
    }
    out.push(p);
  }
  return out;
}
