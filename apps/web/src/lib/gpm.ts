/** Live position of NASA's GPM Core Observatory, from CelesTrak's public orbit elements. */
import type { SatRec } from "satellite.js";

// satellite.js is loaded on demand (client only), next to three.js.
const lib = () => import("satellite.js");
type Lib = Awaited<ReturnType<typeof lib>>;

const SOURCE =
  "https://celestrak.org/NORAD/elements/gp.php?CATNR=39574&FORMAT=TLE";
const KEY = "ms-gpm-tle";
const MAX_AGE = 2 * 3_600_000;
/** Bundled elements (fetched 2026-12-07) so the satellite still flies if CelesTrak is unreachable. */
const FALLBACK: [string, string] = [
  "1 39574U 14009C   26341.30912695  .00013297  00000+0  28358-3 0  9993",
  "2 39574  64.9707  88.0227 0010767 266.5336  93.4573 15.45119007724559",
];

export interface Gpm {
  sat: SatRec;
  lib: Lib;
}

export async function gpmOrbit(): Promise<Gpm> {
  const L = await lib();
  try {
    const hit = JSON.parse(localStorage.getItem(KEY) ?? "null") as {
      at: number;
      lines: [string, string];
    } | null;
    if (hit && Date.now() - hit.at < MAX_AGE)
      return { sat: L.twoline2satrec(...hit.lines), lib: L };
    const text = await fetch(SOURCE).then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.text();
    });
    const lines = text.split(/\r?\n/).filter((l) => /^[12] /.test(l)) as [
      string,
      string,
    ];
    if (lines.length !== 2) throw new Error("bad TLE");
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), lines }));
    return { sat: L.twoline2satrec(...lines), lib: L };
  } catch {
    return { sat: L.twoline2satrec(...FALLBACK), lib: L };
  }
}

/** Sub-satellite point and altitude (km) at a moment; null if the orbit cannot be propagated. */
export function gpmAt({ sat, lib: L }: Gpm, when: Date) {
  const pv = L.propagate(sat, when);
  if (!pv || typeof pv.position === "boolean") return null;
  const g = L.eciToGeodetic(pv.position, L.gstime(when));
  return {
    lat: L.degreesLat(g.latitude),
    lon: L.degreesLong(g.longitude),
    altKm: g.height,
  };
}
