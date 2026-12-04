# MONSOONSENSE

**Forecast-informed, false-onset-aware, probabilistic agronomic monsoon onset and planting-decision intelligence for rainfed Aman rice in Bangladesh.**

> *We aren't simply predicting rainfall. We translate atmospheric and hydrological information into a decision about agricultural risk.*

MONSOONSENSE builds on Han et al. (2024, *Climatic Change* 177:77), which defined site-specific agronomic monsoon onset rules for Barishal, Jashore, Rajshahi and Dinajpur from observed weather. We turn that rule into a forecasting and decision system and test it on 45 years of satellite rainfall:

1. **Probabilistic onset**: a seamless analog ensemble. Each trace is observed rain up to the issue date, then the continuation of similar past years. Han's false-onset rule is applied to every trace.
2. **Paddy water balance**: a daily ponding model (FAO-56 ET0, soil soaking, bunds, percolation) that tells whether the field can actually be transplanted.
3. **Decision intelligence**: a two-clock model (nursery age × field ponding) compares fixed-calendar, rainfall-threshold, agronomic-onset and forecast-triggered strategies.
4. **Honest verification**: proper scores against an evolving climatology, reliability diagrams, leave-one-year-out refitting and year-block bootstrap intervals.

### Results so far (CHIRPS v2.0, 4 sites, 1981–2025)

| | |
|---|---|
| Weekly-onset skill (RPSS) vs evolving climatology | **+7.4 %** [2.4, 12.5] |
| Same, with a perfect 15-day forecast (headroom) | +55 % |
| Seasons with at least one false onset | 72 % |
| Field-readiness forecast vs climatology (Brier skill) | **+1.9 %** [0.4, 3.3]: reliable; 10-analog version −16 % |
| ENSO + IOD added to analog selection | +4.2 % [−0.8, 9.0]: suggestive |
| Farmer types made worse off: one broadcast message → own probability threshold | **44 % → 19 %** (144 types) |
| Forecast trigger beats a fixed 15 June nursery | 46 % of cost/parameter draws |
| Significant 45-year trends in onset, false onsets, dry spells, rain | 1 of 24 (≈ chance) |

**Who benefits** is the headline: a single go/no-go advisory harms many farmers, while a calibrated probability, used with each farmer's own threshold, rarely does. The gains sit with upland, late-sowing and risk-averse farmers. Details: [`docs/research/science-upgrade-2026-12.md`](docs/research/science-upgrade-2026-12.md). Open issues and next steps are in [`docs/WORK_SPLIT.md`](docs/WORK_SPLIT.md).

> ⚠️ Research software. Outputs are **not** official agricultural advisories. In Bangladesh, follow BMD / DAE / BAMIS guidance.

## Repository layout

```
apps/web/            Next.js 16 dashboard (static export, runs fully offline, EN / বাংলা)
packages/engine/     Scientific core in TypeScript: onset, ET0, water balance, analog forecast,
                     climatology, decision model, verification
packages/pipeline/   Node data pipeline (fetch CHIRPS + ERA5/ET0) and the backtest
data/processed/      Per-site daily series and backtest.json (what the dashboard reads)
docs/PLAN.md         Project plan: research claim, architecture, timeline, risks
docs/WORK_SPLIT.md   Two-contributor task split, data contract, known issues
docs/research/       Research report and source-cited notes
docs/proposal/       Original MONSOONSENSE proposal
```

## Quick start

Requires Node ≥ 24 (the pipeline runs TypeScript directly with Node's type stripping).

```powershell
npm install
npm test            # engine unit tests
npm run dev         # dashboard at http://localhost:3000
npm run build       # static site in apps/web/out
```

To regenerate the data (needs internet):

```powershell
npm run data        # fetch → validate → data/processed/sites/*.json
npm run backtest    # → data/processed/backtest.json
```

## Tech stack

Next.js 16 (static export) · React 19 · Tailwind CSS v4 · Apache ECharts 6 · d3-geo · TypeScript · Vitest · Biome.

## Data sources (credited in-app)

CHIRPS v2.0 daily (UCSB Climate Hazards Center, CC BY 4.0) via SERVIR ClimateSERV · ERA5 rainfall and FAO-56 ET0 (Copernicus, CC BY 4.0) via Open-Meteo · Natural Earth boundaries (public domain). Planned: CHIRPS3-GEFS / GEFSv12 archived forecasts.

## Contributors

Zubayer Hasan Shaad ([@zabdax](https://github.com/zabdax)) · Ashfaq Zarif ([@Zarif0101](https://github.com/Zarif0101)). See [`docs/WORK_SPLIT.md`](docs/WORK_SPLIT.md) for who owns what.

## Key reference

Han E., Montes C., Hussain S.G., Krupnik T.J. (2024). *Agronomic monsoon onset definitions to support planting decisions for rainfed rice in Bangladesh.* Climatic Change 177:77. doi:10.1007/s10584-024-03736-z

## License

Code: MIT ([LICENSE](LICENSE)). Documentation and derived data: CC BY 4.0. If you use this work, please cite it ([CITATION.cff](CITATION.cff)).
