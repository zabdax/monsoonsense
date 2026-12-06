/**
 * Step A of docs/research/weakness-to-strength-2026-12.md: farmer-set economics.
 *
 * The value of every decision rule depends on transplanting costs nobody has
 * measured (Morris, science.json). Instead of assuming one set, evaluate every
 * rule on a grid of cost scenarios, for both field types, so that
 *   - the dashboard can show the best rule for a farmer's *own* costs (lookup, offline);
 *   - a minimax-regret analysis says which rule is safest when the costs are unknown.
 *
 * Writes data/processed/costs.json. Usage (after `npm run build -w @monsoonsense/engine`):
 *   node packages/pipeline/src/costs.ts
 */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  bayesSowingDay,
  computeReadiness,
  type FarmParams,
  HAN2024_PARAMS,
  looClimMedians,
  type OnsetParams,
  pondingFor,
  regretTable,
  type Season,
  SITES,
  seasonIndex,
  simulateSeason,
  summarize,
  toSeasons,
} from "@monsoonsense/engine";
import {
  CONFIG,
  decisionSummary,
  farmFor,
  looTunedForecast,
  r1,
  r3,
} from "./backtest.ts";

const DATA = join(import.meta.dirname, "../../../data/processed");

export const COST_GRID = {
  fields: ["lowland", "upland"] as const,
  /** kg/ha per day of transplanting before 1 July. */
  earlyPenalty: [0, 10, 30],
  /** kg/ha per day of transplanting after the yield-decline date. */
  latePenalty: [25, 50, 100],
  /** Yield-decline date (BAU/BRRI trials put the optimum at 25 Jul – 4 Aug). */
  optimalBy: ["07-15", "07-25", "08-05"],
};

export const RULES = [
  "fixed0601",
  "fixed0615",
  "fixed0701",
  "climMedian",
  "threshold",
  "forecastLoo",
  "calendarForecastLoo",
  "forecastBayes",
] as const;
type Rule = (typeof RULES)[number];

async function main() {
  const scenarios = COST_GRID.fields.flatMap((field) =>
    COST_GRID.earlyPenalty.flatMap((earlyPenalty) =>
      COST_GRID.latePenalty.flatMap((latePenalty) =>
        COST_GRID.optimalBy.map((optimalBy) => ({
          field,
          earlyPenalty,
          latePenalty,
          optimalBy,
        })),
      ),
    ),
  );
  const sites: Record<string, Record<Rule, number[]>> = {};
  for (const site of SITES) {
    const t0 = performance.now();
    const f = JSON.parse(
      await readFile(join(DATA, "sites", `${site.id}.json`), "utf8"),
    ) as { id: string; start: string; rainChirps: number[]; et0: number[] };
    const seasons: Season[] = toSeasons({
      id: f.id,
      start: f.start,
      rain: f.rainChirps,
      et0: f.et0,
    });
    const onset = HAN2024_PARAMS[site.id] as OnsetParams;
    const med = looClimMedians(seasons, onset);
    const readiness = Object.fromEntries(
      COST_GRID.fields.map((fl) => [
        fl,
        computeReadiness(
          seasons,
          CONFIG.readinessFrom,
          CONFIG.readinessTo,
          farmFor(fl),
          CONFIG.readinessEnsemble,
        ),
      ]),
    );
    const out = Object.fromEntries(
      RULES.map((r) => [r, [] as number[]]),
    ) as Record<Rule, number[]>;
    for (const sc of scenarios) {
      const farm: FarmParams = {
        ...farmFor(sc.field),
        earlyPenalty: sc.earlyPenalty,
        latePenalty: sc.latePenalty,
        optimalBy: seasonIndex(sc.optimalBy),
      };
      const R = readiness[sc.field] as ReturnType<typeof computeReadiness>;
      const ponding = seasons.map((s) => pondingFor(s, farm));
      const mean = (sow: (s: Season, i: number) => number) =>
        seasons.reduce(
          (a, s, i) =>
            a + simulateSeason(sow(s, i), farm, ponding[i] ?? []).loss,
          0,
        ) / seasons.length;
      const ds = decisionSummary(seasons, onset, farm, R, med);
      out.fixed0601.push(r1(mean(() => seasonIndex("06-01"))));
      out.fixed0615.push(r1(summarize(ds.fixed).meanLoss));
      out.fixed0701.push(r1(mean(() => seasonIndex("07-01"))));
      out.climMedian.push(r1(summarize(ds.climMedian).meanLoss));
      out.threshold.push(r1(summarize(ds.threshold).meanLoss));
      out.forecastLoo.push(
        r1(summarize(looTunedForecast(seasons, onset, farm, R, med)).meanLoss),
      );
      out.calendarForecastLoo.push(
        r1(
          summarize(
            looTunedForecast(seasons, onset, farm, R, med, "calendarForecast"),
          ).meanLoss,
        ),
      );
      out.forecastBayes.push(
        r1(
          mean((s) =>
            bayesSowingDay(
              s,
              seasons.filter((x) => x.year !== s.year),
              CONFIG.readinessFrom,
              seasonIndex("07-15"),
              farm,
              CONFIG.bayes,
            ),
          ),
        ),
      );
    }
    sites[site.id] = out;
    process.stdout.write(
      `${site.id}: ${((performance.now() - t0) / 1000).toFixed(0)} s\n`,
    );
  }

  // Regret over the scenarios, per field type, on the 4-site mean loss.
  const regret = Object.fromEntries(
    COST_GRID.fields.map((fl) => {
      const idx = scenarios.flatMap((s, i) => (s.field === fl ? [i] : []));
      const loss = RULES.map((r) =>
        idx.map(
          (i) =>
            SITES.reduce((a, s) => a + (sites[s.id]?.[r][i] as number), 0) /
            SITES.length,
        ),
      );
      const t = regretTable(loss);
      return [
        fl,
        {
          minimax: RULES[t.minimax],
          rules: Object.fromEntries(
            RULES.map((r, k) => [
              r,
              {
                maxRegret: r1(t.maxRegret[k] as number),
                meanRegret: r1(t.meanRegret[k] as number),
                bestShare: r3(t.bestShare[k] as number),
              },
            ]),
          ),
        },
      ];
    }),
  );
  // Per site and field as well (a farmer only faces their own site).
  const regretBySite = Object.fromEntries(
    SITES.map((s) => [
      s.id,
      Object.fromEntries(
        COST_GRID.fields.map((fl) => {
          const idx = scenarios.flatMap((x, i) => (x.field === fl ? [i] : []));
          const t = regretTable(
            RULES.map((r) => idx.map((i) => sites[s.id]?.[r][i] as number)),
          );
          return [
            fl,
            {
              minimax: RULES[t.minimax],
              maxRegret: Object.fromEntries(
                RULES.map((r, k) => [r, r1(t.maxRegret[k] as number)]),
              ),
            },
          ];
        }),
      ),
    ]),
  );
  await writeFile(
    join(DATA, "costs.json"),
    JSON.stringify({
      generated: new Date().toISOString().slice(0, 10),
      grid: COST_GRID,
      rules: RULES,
      scenarios,
      units: "mean loss over 1981–2025, kg/ha; LOYO throughout",
      sites,
      regret,
      regretBySite,
    }),
  );
  process.stdout.write("wrote data/processed/costs.json\n");
}

if (import.meta.main) await main();
