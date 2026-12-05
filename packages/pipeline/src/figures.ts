/**
 * Manuscript figures (task S-7), drawn as plain SVG straight from
 * data/processed/backtest.json and science.json so that every plotted number
 * traces to the same files the dashboard reads.
 *
 * Usage: node packages/pipeline/src/figures.ts   → paper/figures/*.svg
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const ROOT = join(import.meta.dirname, "../../..");
const OUT = join(ROOT, "paper/figures");
const INK = "#1f2933";
const MUTED = "#7b8794";
const GRID = "#e4e7eb";
const SERIES = ["#1f6f8b", "#d1495b", "#edae49", "#66a182", "#8d6a9f"];

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

interface Frame {
  w: number;
  h: number;
  l: number;
  r: number;
  t: number;
  b: number;
}
const frame = (w = 640, h = 400): Frame => ({
  w,
  h,
  l: 64,
  r: 20,
  t: 36,
  b: 52,
});
const sx = (f: Frame, lo: number, hi: number) => (x: number) =>
  f.l + ((x - lo) / (hi - lo)) * (f.w - f.l - f.r);
const sy = (f: Frame, lo: number, hi: number) => (y: number) =>
  f.h - f.b - ((y - lo) / (hi - lo)) * (f.h - f.t - f.b);

function svg(f: Frame, title: string, body: string[]) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f.w} ${f.h}" font-family="Helvetica, Arial, sans-serif" font-size="12" fill="${INK}">`,
    `<rect width="${f.w}" height="${f.h}" fill="#fff"/>`,
    `<text x="${f.l}" y="20" font-size="14" font-weight="600">${esc(title)}</text>`,
    ...body,
    "</svg>",
  ].join("\n");
}

function axes(
  f: Frame,
  x: {
    lo: number;
    hi: number;
    ticks: number[];
    label: string;
    fmt?: (v: number) => string;
  },
  y: {
    lo: number;
    hi: number;
    ticks: number[];
    label: string;
    fmt?: (v: number) => string;
  },
) {
  const X = sx(f, x.lo, x.hi);
  const Y = sy(f, y.lo, y.hi);
  const out: string[] = [];
  for (const t of y.ticks)
    out.push(
      `<line x1="${f.l}" x2="${f.w - f.r}" y1="${Y(t)}" y2="${Y(t)}" stroke="${GRID}"/>`,
      `<text x="${f.l - 6}" y="${Y(t) + 4}" text-anchor="end" fill="${MUTED}">${(y.fmt ?? String)(t)}</text>`,
    );
  for (const t of x.ticks)
    out.push(
      `<text x="${X(t)}" y="${f.h - f.b + 16}" text-anchor="middle" fill="${MUTED}">${(x.fmt ?? String)(t)}</text>`,
    );
  out.push(
    `<line x1="${f.l}" x2="${f.w - f.r}" y1="${f.h - f.b}" y2="${f.h - f.b}" stroke="${MUTED}"/>`,
    `<text x="${(f.l + f.w - f.r) / 2}" y="${f.h - 12}" text-anchor="middle">${esc(x.label)}</text>`,
    `<text transform="translate(16 ${(f.t + f.h - f.b) / 2}) rotate(-90)" text-anchor="middle">${esc(y.label)}</text>`,
  );
  return out;
}

function legend(f: Frame, names: string[], x = f.w - f.r - 170, y = f.t + 6) {
  return names.flatMap((n, i) => [
    `<line x1="${x}" x2="${x + 18}" y1="${y + i * 16}" y2="${y + i * 16}" stroke="${SERIES[i % SERIES.length]}" stroke-width="2.5"/>`,
    `<text x="${x + 24}" y="${y + i * 16 + 4}">${esc(n)}</text>`,
  ]);
}

type Rev = { alpha: number; value: number; envelope: number }[];
type MeanSd = { mean: number; sd: number };
type Transfer = {
  replication: { hanTable4: MeanSd; chirps1981to2017: MeanSd };
  onsets: { recalibratedLoo: MeanSd };
};

async function main() {
  await mkdir(OUT, { recursive: true });
  const bt = JSON.parse(
    await readFile(join(ROOT, "data/processed/backtest.json"), "utf8"),
  );
  const sci = JSON.parse(
    await readFile(join(ROOT, "data/processed/science.json"), "utf8"),
  );

  // Fig. 1 — REV of the readiness forecast.
  {
    const f = frame();
    const rev = bt.pooled.readinessSkill.rev as Record<string, Rev>;
    const X = sx(f, 0, 1);
    const Y = sy(f, -0.2, 1);
    const names = [
      ["ensemble", "Ensemble (water state + all years)"],
      ["analog10", "10 nearest analogs"],
      ["perfect15", "Perfect 15-day forecast"],
    ] as const;
    const body = axes(
      f,
      {
        lo: 0,
        hi: 1,
        ticks: [0, 0.2, 0.4, 0.6, 0.8, 1],
        label:
          "Cost / loss ratio α = C/L (cost of waiting ÷ loss from a failed nursery)",
      },
      {
        lo: -0.2,
        hi: 1,
        ticks: [-0.2, 0, 0.2, 0.4, 0.6, 0.8, 1],
        label: "Relative economic value",
      },
    );
    body.push(
      `<line x1="${f.l}" x2="${f.w - f.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="${MUTED}" stroke-dasharray="3 3"/>`,
    );
    names.forEach(([k], i) => {
      const pts = rev[k]
        ?.filter((p) => Number.isFinite(p.envelope))
        .map(
          (p) =>
            `${X(p.alpha).toFixed(1)},${Y(Math.max(-0.2, p.envelope)).toFixed(1)}`,
        )
        .join(" ");
      body.push(
        `<polyline points="${pts}" fill="none" stroke="${SERIES[i]}" stroke-width="2.5"/>`,
      );
    });
    body.push(
      ...legend(
        f,
        names.map(([, n]) => n),
        f.w - f.r - 230,
      ),
    );
    await writeFile(
      join(OUT, "fig1-rev.svg"),
      svg(
        f,
        "Fig. 1  Value of the field-readiness forecast (4 sites, 1981–2025, out of sample)",
        body,
      ),
    );
  }

  // Fig. 2 — Morris μ* for the decision value.
  {
    const factors = sci.morris.factors as {
      name: string;
      forecastGain: { muStar: number; sigma: number };
      fixedLoss: { muStar: number };
    }[];
    const rows = [...factors].sort(
      (a, b) => b.forecastGain.muStar - a.forecastGain.muStar,
    );
    const f = { ...frame(640, 60 + rows.length * 24), l: 150 };
    const max =
      Math.max(
        ...rows.map((r) =>
          Math.max(r.forecastGain.muStar, r.forecastGain.sigma),
        ),
      ) * 1.1;
    const X = sx(f, 0, max);
    const body: string[] = [];
    rows.forEach((r, i) => {
      const y = f.t + 8 + i * 24;
      body.push(
        `<text x="${f.l - 8}" y="${y + 12}" text-anchor="end">${esc(r.name)}</text>`,
        `<rect x="${f.l}" y="${y}" width="${X(r.forecastGain.muStar) - f.l}" height="9" fill="${SERIES[0]}"/>`,
        `<rect x="${f.l}" y="${y + 10}" width="${X(r.forecastGain.sigma) - f.l}" height="6" fill="${SERIES[2]}"/>`,
      );
    });
    body.push(
      `<text x="${f.l}" y="${f.h - 10}" fill="${MUTED}">μ* (blue) and σ (amber) of the elementary effect on forecast gain vs fixed date, kg/ha</text>`,
    );
    await writeFile(
      join(OUT, "fig2-morris.svg"),
      svg(
        f,
        "Fig. 2  Morris screening: what drives the value of the forecast trigger",
        body,
      ),
    );
  }

  // Fig. 3 — onset day of year: Han Table 4 vs CHIRPS with Han's and recalibrated parameters.
  {
    const sites = Object.keys(sci.transferability);
    const f = { ...frame(640, 420), b: 120 };
    const all: number[] = [];
    for (const s of sites) {
      const t = sci.transferability[s] as Transfer;
      all.push(
        t.replication.hanTable4.mean,
        t.replication.chirps1981to2017.mean,
        t.onsets.recalibratedLoo.mean,
      );
    }
    const lo = Math.floor((Math.min(...all) - 30) / 10) * 10;
    const hi = Math.ceil((Math.max(...all) + 30) / 10) * 10;
    const X = sx(f, lo, hi);
    const band = (f.h - f.t - f.b) / sites.length;
    const body = axes(
      f,
      {
        lo,
        hi,
        ticks: Array.from(
          { length: (hi - lo) / 10 + 1 },
          (_, i) => lo + 10 * i,
        ),
        label: "Onset, day of year (mean ± 1 SD)",
      },
      { lo: 0, hi: 1, ticks: [], label: "" },
    );
    const kinds = [
      [
        "Han et al. 2024, BMD stations 1981–2017",
        (t: Transfer) => t.replication.hanTable4,
      ],
      [
        "CHIRPS 1981–2017, Han's parameters",
        (t: Transfer) => t.replication.chirps1981to2017,
      ],
      [
        "CHIRPS 1981–2025, recalibrated (LOYO)",
        (t: Transfer) => t.onsets.recalibratedLoo,
      ],
    ] as const;
    sites.forEach((s, i) => {
      const t = sci.transferability[s] as Transfer;
      const y0 = f.t + i * band + 14;
      body.push(
        `<text x="${f.l + 4}" y="${y0 - 2}" font-weight="600">${esc(s[0]?.toUpperCase() + s.slice(1))}</text>`,
      );
      kinds.forEach(([, get], k) => {
        const v = get(t);
        const y = y0 + 8 + k * 9;
        body.push(
          `<line x1="${X(v.mean - v.sd)}" x2="${X(v.mean + v.sd)}" y1="${y}" y2="${y}" stroke="${SERIES[k]}" stroke-width="2"/>`,
          `<circle cx="${X(v.mean)}" cy="${y}" r="3.5" fill="${SERIES[k]}"/>`,
        );
      });
    });
    body.push(
      ...legend(
        f,
        kinds.map(([n]) => n),
        f.l,
        f.h - 72,
      ),
    );
    await writeFile(
      join(OUT, "fig3-onset-replication.svg"),
      svg(f, "Fig. 3  Agronomic onset: published stations vs CHIRPS", body),
    );
  }
  process.stdout.write("wrote paper/figures/*.svg\n");
}

if (import.meta.main) await main();
