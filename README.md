# MONSOONSENSE

**Forecast-informed, false-onset-aware, probabilistic agronomic monsoon onset and planting-decision intelligence for rainfed Aman rice in Bangladesh.**

> *We aren't simply predicting rainfall. We translate atmospheric and hydrological information into a decision about agricultural risk.*

MONSOONSENSE builds on Han et al. (2024, *Climatic Change* 177:77), which defined site-specific agronomic monsoon onset rules for Barishal, Jashore, Rajshahi and Dinajpur from observed weather. We turn that rule into a forecasting and decision system and test it:

1. **Probabilistic onset**: the joint probability that the monsoon has truly arrived *and* no damaging dry spell follows. It comes from ensemble traces that combine calibrated short-range forecasts with climatology.
2. **Paddy water balance**: a daily ponding model (FAO-56 ET0, bunds, percolation) that tells whether the field can actually be transplanted.
3. **Decision intelligence**: compares fixed-calendar, rainfall-threshold, agronomic-onset and forecast-informed strategies. Each is tested on past seasons using the forecasts that were actually issued at the time.
4. **Honest verification**: reliability diagrams, proper scores, leave-one-year-out refitting, and a screen showing where the model fails.

> ⚠️ Research software. Outputs are **not** official agricultural advisories. In Bangladesh, follow BMD / DAE / BAMIS guidance.

## Repository layout

```
apps/web/            Next.js 16 dashboard (static export, runs fully offline)
packages/engine/     Scientific core in TypeScript: onset, ET0, water balance, RNG, verification
packages/pipeline/   (planned) Node data pipeline: CHIRPS v3, ERA5-Land ET0, CHIRPS3-GEFS, climate indices
docs/PLAN.md         Project plan: research claim, architecture, timeline, risks
docs/research/       Research report and source-cited notes
docs/proposal/       Original MONSOONSENSE proposal
```

## Quick start

Requires Node ≥ 22.12 (developed on Node 26).

```powershell
npm install
npm test          # engine unit tests (FAO-56 reference checks, onset rule, water balance, scores)
npm run dev       # dashboard at http://localhost:3000
```

## Tech stack

Next.js 16 · React 19 · Tailwind CSS v4 · TypeScript · Vitest · Biome. Planned: shadcn/ui, Apache ECharts 6, MapLibre GL 6 with bundled PMTiles, Web Worker + Comlink, Playwright, next-intl (English / বাংলা).

## Data sources (planned; credited in-app)

CHIRPS v3 and CHIRPS3-GEFS (UCSB Climate Hazards Center, CC BY 4.0) · ERA5 / ERA5-Land via Open-Meteo (CC BY 4.0) · NASA POWER · NOAA CPC/PSL climate indices · OpenStreetMap (ODbL).

## Key reference

Han E., Montes C., Hussain S.G., Krupnik T.J. (2024). *Agronomic monsoon onset definitions to support planting decisions for rainfed rice in Bangladesh.* Climatic Change 177:77. doi:10.1007/s10584-024-03736-z

## License

Code: MIT ([LICENSE](LICENSE)). Documentation and derived data: CC BY 4.0. If you use this work, please cite it ([CITATION.cff](CITATION.cff)).
