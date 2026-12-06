# Steps A–C: farmer-set costs, district yield validation, national map

Status: results, 6 Dec 2026 · Track S · Plan: [`weakness-to-strength-2026-12.md`](weakness-to-strength-2026-12.md)

Data: `data/processed/costs.json` (A), `data/processed/districts.json` and `data/processed/districts/*.json` (B, C).
Types: `Costs` and `Districts` in `apps/web/src/lib/data.ts`. Reproduce:

```
npm run build -w @monsoonsense/engine
npm run costs -w @monsoonsense/pipeline                 # A, ~10 min
npm run fetch:districts -w @monsoonsense/pipeline       # B/C inputs; Open-Meteo's hourly limit makes it ~2 h
node packages/pipeline/src/districts.ts --shard k/4     # k = 0..3 in parallel, ~9 min
node packages/pipeline/src/districts.ts --merge         # needs data/raw/yields/Rice_Yield_2015_2024_Audited.csv
```

## A. Farmer-set costs and regret

Every rule is evaluated, leave-one-year-out (LOYO) over 1981–2025 at the 4 sites, on 54 cost scenarios:

- 2 field types;
- early penalty: 0, 10 or 30 kg/ha per day before 1 July;
- late penalty: 25, 50 or 100 kg/ha per day;
- yield-decline date: 15 July, 25 July or 5 August.

The table lets the app show the best rule for *a farmer's own costs*, offline. A regret table, `regretTable` in the engine, says which rule is safest when the costs are unknown.

Regret on the 4-site mean, in kg/ha:

| Rule | Lowland max regret | Lowland mean regret | Lowland best in | Upland max regret | Upland best in |
|---|---|---|---|---|---|
| 15 June nursery | **21.0** (minimax) | 8.0 | 26 % | **34.3** (minimax, tied) | 67 % |
| Usual date + forecast (LOYO) | 37.0 | **4.7** | **63 %** | 34.3 | 67 % |
| Expected-loss rule | 23.2 | 7.9 | 30 % | 69.5 | 0 % |
| p* trigger (LOYO) | 405 | | | | |
| 50 mm threshold | 319 | | | | |
| 1 July nursery | 697 | | | | |

What this shows:

- **No single rule wins.** For lowland, the safest rule (15 June) and the best rule on average (usual date + forecast) differ. That is the case for letting the farmer set the costs.
- **Threshold-type rules carry large worst-case regret** (300–700 kg/ha), even when they look good under one cost set.
- **By site:** at Jashore and Rajshahi the lowland minimax rule is the expected-loss rule, and the upland minimax is the climatological median. At Barishal and Dinajpur it is 15 June.
- **The expected-loss rule is a lowland tool.** On upland fields it is never the best rule. The same pattern appears nationally (C).

## B. Does the model explain district yields?

Data: Aman yield for 64 districts, 2015-16 to 2023-24 (576 district-years). Source: the audited Mendeley panel h94z4ftts2 (CC BY 4.0, SHA-256 checked). Each predictor comes from the district's own CHIRPS rain and ERA5 ET0. The tests:

- correlations of anomalies, with a 90 % year-block bootstrap;
- out-of-sample skill from leave-one-year-out regression.

Four predictors were pre-specified: model loss, stress loss, JJAS rain and Aug–Oct rain. Three were added *after* the first run showed the JJAS signal, so they are exploratory: the upland-field loss, the largest 5-day rain Jul–Sep, and heavy-rain days (≥ 50 mm) Jul–Sep.

| Predictor | r, district + year effects removed | r, district effects only | LOYO skill (district only) |
|---|---|---|---|
| Model loss (lowland) | +0.04 [−0.01, 0.07] | +0.18 [0.01, 0.23] | −0.10 |
| Stress loss | −0.01 [−0.07, 0.04] | +0.11 [−0.07, 0.18] | −0.15 |
| JJAS rain | −0.05 [−0.13, 0.04] | **−0.30 [−0.47, −0.07]** | −0.06 |
| Aug–Oct rain | −0.05 [−0.12, 0.04] | +0.08 [−0.17, 0.36] | −0.26 |
| *Upland-field loss* | *−0.08 [−0.14, −0.03]* | +0.15 [−0.17, 0.33] | −0.15 |
| *Max 5-day rain Jul–Sep* | −0.04 [−0.11, 0.04] | *−0.23 [−0.39, −0.03]* | −0.08 |
| *Heavy-rain days Jul–Sep* | −0.04 [−0.12, 0.05] | *−0.26 [−0.39, −0.07]* | −0.07 |

What it means:

- **The drought-stress index is not validated as a yield model.** Within a year it explains no cross-district differences. Across years its sign is wrong: modelled losses are higher in years with *better* yields.
- **Recent Aman yield anomalies follow wet seasons, not dry ones.** Wetter monsoons, more heavy-rain days and bigger 5-day totals go with lower yields. This is consistent with submergence and flood damage, which the model does not represent.
- **Nothing predicts out of sample** (all LOYO skills ≤ 0). Nine seasons are too few, and the year signal rests on a handful of years.
- **Consequence for the paper and the pitch:**
  - The decision model's losses are *timing* losses (when to sow and transplant). They should not be presented as yield forecasts.
  - Phase B's yield component needs a flood/submergence term. ORYZA or a submergence-tolerance index are candidates.
  - It is a negative result found and reported in the open, which a reviewer will respect.

## C. Who benefits, nationally (64 districts)

Each district uses its own CHIRPS rain (polygon mean) and ERA5 ET0 (centroid), plus the onset parameters of the nearest of the 4 study sites. Those sites cover 31 (Barishal), 12 (Rajshahi), 11 (Dinajpur) and 10 (Jashore) districts; 4 districts contain their station.

| Measure | 64 districts |
|---|---|
| Farmer types worse off with one broadcast message | **68.9 %** (district median 67 %, p90 83 %) |
| Farmer types worse off acting on the probability with their own threshold | **10.3 %** (district median 0 %) |
| Expected-loss rule not worse than a 15 June nursery (≤ 1 kg/ha), lowland | 96.9 % of districts |
| Same, upland | 73.4 % of districts |
| Readiness BSS vs static climatology, median | +2.4 % (36 districts where climatology ever misses; 4 negative) |
| Median onset (nearest-site rule) | day 153 ≈ 2 June (p10 21 May, p90 17 June) |

- **The broadcast vs own-threshold result holds nationally.** The 4 sites gave 73 % vs 18 %, and 64 districts give 69 % vs 10 %. This is the project's most robust finding.
- **The expected-loss rule is safe for lowland fields almost everywhere.** For upland fields in the dry west it can lose badly: Kushtia 149, Natore 111, Meherpur 95, Bogra 89 and Nawabganj 70 kg/ha, against gains of 45–58 kg/ha around Gazipur, Dinajpur, Rangpur and Rajbari. The app should recommend it only for lowland fields, or show the upland risk.
- **Caveat:** the onset rule is borrowed from the nearest site, up to a few hundred km away. Districts far from a station inherit that site's parameters.

## What changes in the story

| Before | After A–C |
|---|---|
| "Assumed costs drive the result" | The farmer sets the costs. A regret check shows which rules are safe when the costs are unknown. |
| 4 sites | 64 districts, and the headline result survives |
| "A yield model" | A *timing* model, honestly tested against 576 district-years of yield. Drought stress does not explain recent Aman yields; wet seasons do. |

## Hand-offs to Track P

1. **Decision Lab, "my costs":** the early penalty, late penalty and decline date select a scenario in `costs.json` → best rule and regret per site and field. Default: show the minimax rule.
2. **National map:** colour districts by `whoBenefits.broadcastLoss − whoBenefits.probabilisticLoss`, or by the upland gain from the expected-loss rule, with the nearest-site rule shown on hover. Note that `readinessBss` can be null.
3. **Wording:** never call model losses "yield loss" without the caveat from B.
