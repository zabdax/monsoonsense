/**
 * One season, told simply: for the globe's side panel. Pure helpers over the engine.
 */

/** Early / normal / late against that site's own record (terciles), or none. */
export type OnsetTiming = "early" | "normal" | "late" | "none";
export function onsetTiming(
  han: number | null,
  allHan: readonly (number | null)[],
): OnsetTiming {
  if (han === null) return "none";
  const xs = allHan
    .filter((x): x is number => x !== null)
    .sort((a, b) => a - b);
  const at = (q: number) => xs[Math.floor(q * (xs.length - 1))] as number;
  if (han <= at(1 / 3)) return "early";
  if (han > at(2 / 3)) return "late";
  return "normal";
}

/**
 * False-onset days come one per failed candidate day; consecutive days are one
 * "rain started, then stopped" episode. Returns each episode's first day.
 */
export function falseStartEpisodes(days: readonly number[]): number[] {
  const out: number[] = [];
  let prev = Number.NEGATIVE_INFINITY;
  for (const d of [...days].sort((a, b) => a - b)) {
    if (d !== prev + 1) out.push(d);
    prev = d;
  }
  return out;
}
