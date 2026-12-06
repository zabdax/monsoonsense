---
title: "Who gains from a monsoon-onset forecast? Out-of-sample decision value of probabilistic field-readiness forecasts for transplanted Aman rice in Bangladesh"
authors: "Zubayer Hasan Shaad, Ashfaq Zarif"
status: "First draft, 5 Dec 2026. Every number is taken from data/processed/backtest.json (schemaVersion 2, code d074348) or data/processed/science.json."
---

# Abstract

Agronomic monsoon-onset definitions tell rainfed farmers, after the fact, when planting would have been safe.
Forecasting them, and turning the forecast into a planting decision, is still largely untested.
We build an open, leave-one-year-out hindcast for four Bangladesh sites (1981–2025, CHIRPS). It covers:

- the site-specific onset rule of Han et al. (2024), false-onset check included;
- a bunded-paddy water balance;
- a two-clock nursery/field decision model for transplanted Aman rice.

Weekly onset forecasts from rain-conditioned analogs beat an evolving-expectations climatology
(RPSS +7.4 %, 90 % CI 2.4–12.5). A forecast of the decision-relevant event, "a nursery sown today will be
transplanted and establish", beats static climatology (BSS +1.9 %, CI 0.4–3.3) when the observed field water
state is continued with every past year. Choosing 10 "similar" analog years instead makes the forecast
overconfident (BSS −16 %) and gives negative economic value for users with cost/loss ratio ≥ 0.25.

The readiness forecast has relative economic value 0.65 at α = 0.05, falling to zero near α = 0.5.
Acting on a threshold of the probability is the wrong way to use it. Once early transplanting carries a
cost, a "sow when P ≥ p*" trigger loses 120–200 kg/ha more than a fixed 15 June nursery at three sites.
An expected-loss rule on the same ensemble needs no tuning and never does worse than the calendar.
Across 144 farmer types, one broadcast message leaves 73 % of types worse off than their own calendar,
against 18 % when each type acts on the probability with its own threshold.

Archived CHIRPS-GEFS 10-day forecasts are skilful for rain totals (r = 0.50–0.61), but rescaling the
ensemble to them adds no onset or readiness skill. Han et al.'s parameter recipe, re-applied to CHIRPS,
finds no onset in most seasons, a warning against re-using gauge-calibrated onset definitions on gridded data.

# 1. Introduction

*Draft points; see docs/research/RESEARCH_REPORT.md and science-upgrade-2026-12.md for the sources.*

1. Rainfed transplanted Aman rice depends on the monsoon. Nursery sowing has to anticipate field ponding
   21–45 days later, and false onsets (a wet spell followed by a damaging dry spell) are common: 72 % of seasons here.
2. Han et al. (2024) defined and validated site-specific agronomic onset at Barishal, Jashore, Rajshahi and
   Dinajpur in a perfect-knowledge hindcast. They list forecasting it as future work.
3. In India, AI weather models now forecast onset weekly for tens of millions of farmers (Aitken et al. 2026;
   Masiwal et al. 2026). These efforts work on coarse grids, drop the false-onset criterion, and argue in
   theory that probabilities beat a single message for heterogeneous farmers. No study measures that with a crop decision model.
4. Contributions:
   - (i) an open re-implementation and transferability test of Han's rule on CHIRPS;
   - (ii) out-of-sample skill of onset and field-readiness forecasts against the climatology a farmer already has;
   - (iii) the decision value of those forecasts by farmer type, with REV curves and an expected-loss decision rule;
   - (iv) a test of archived NWP (CHIRPS-GEFS) forecasts in the same system.

# 2. Data

- **Rain:** CHIRPS v2.0 daily, mean over a 0.05° box at each BMD station, 1981–2025, from SERVIR ClimateSERV
  (Funk et al. 2015). Gaps of ≤ 3 days are filled linearly; there are none longer.
- **ET0:** FAO-56 Penman–Monteith from ERA5 (Open-Meteo archive). ERA5 rain is kept only as a cross-check:
  it has 83–91 % wet days, against 53–57 % for CHIRPS.
- **Forecasts:** CHIRPS-GEFS 10-day totals (Harrison et al. 2022), 2000–2024 without 2020, ClimateSERV datatype 32.
- **Climate indices:** ONI (FMA), DMI (March), ROMI (daily, 1991+) from NOAA CPC/PSL.

# 3. Methods

## 3.1 Onset
Han et al. (2024) Dynamic-2:
- onset is the first wet day from 15 May starting LWS days with ≥ AWS mm;
- it must not be followed within 20 days by LDS days with < ADS mm.

We use the published site parameters (Table 1 of Han et al.).

## 3.2 Field water balance and decision model
- **Water balance:** a bunded-paddy bucket with a soil-soaking deficit (bund 150 mm, percolation 2 mm/d, Kc 1.05).
  Transplanting needs ≥ 30 mm ponding.
- **Two clocks:** seedlings are transplantable 21–45 days after nursery sowing; older seedlings mean a re-sown nursery.
- **Losses** (kg/ha):
  - lateness after 25 July (50/day);
  - early transplanting before 1 July (10/day);
  - re-sowing (150);
  - establishment failure (25 % of potential yield after 7 unponded days within 30 days);
  - season-long water stress, multiplicative by stage (vegetative 25 %, reproductive 50 % maximum),
    for photoperiod-sensitive and insensitive varieties.

All costs are swept (§3.6).

## 3.3 Forecasts
Members splice the observed season up to the issue day onto another year's rain and ET0 (± 3-day shifts).

- **Onset forecast:** the 10 analogs nearest in 30- and 10-day rain, with Lall–Sharma weights. The onset rule is run on each trace.
- **Readiness forecast:** the observed water state today, continued with every other year.
- **Optional extras:**
  - climate-driver distances (ENSO, IOD, MJO);
  - rescaling of the first 10 days to the CHIRPS-GEFS total;
  - a perfect-15-day bound.

## 3.4 Verification
- Weekly onset categories are scored with RPS; field readiness on every sowing day 15 May – 15 July with the Brier score.
- References: static and evolving-expectations climatology (Aitken et al. 2026).
- Everything is leave-one-year-out. 90 % intervals come from a year-block bootstrap (all sites and issues of a year resampled together).
- Relative economic value follows Richardson (2000).

## 3.5 Decision rules
- Fixed dates.
- A 50 mm / 3-day threshold.
- Han onset, confirmed in real time and in hindsight.
- A p* trigger on readiness, with p* tuned leave-one-year-out.
- Usual date plus forecast.
- **Expected-loss rule:** each day, compare the ensemble-mean loss of sowing today with sowing in 3–28 days; sow when today is best.
- **Farmer types:** field (lowland / upland) × variety × usual date (1 Jun, 15 Jun, 1 Jul) × CRRA γ ∈ {0, 1, 2} × site, giving 144 types.
  For each type, the own-threshold option (lead and p* chosen LOYO to maximise the certainty equivalent) is compared with a single broadcast message and the usual date.

## 3.6 Sensitivity
- 300 random draws of 14 farm and economic parameters.
- Morris elementary effects (12 trajectories, 4 levels) on the forecast gain over the fixed date.

# 4. Results

## 4.1 Replication and transferability
- With Han's parameters, CHIRPS onsets come 8–27 days later than Han's station means and are about twice as variable (Fig. 3).
- Re-deriving the parameters with Han's recipe on CHIRPS gives LWS 5–6 days and AWS 130–200 mm, stable across LOYO folds.
- Those parameters find no onset in 28–33 of 45 seasons. The recipe's "mean + 1 SD" spell length does not survive gridded rainfall.
- See docs/research/han-replication.md.

## 4.2 Forecast skill
- Onset RPSS vs evolving climatology: +7.4 % [2.4, 12.5]. A perfect 15-day forecast would reach +55 %.
- Adding ENSO + IOD to the analog distance: +4.2 % [−0.8, 9.0] (Barishal +10.0 % [1.2, 18.0]). Adding the MJO: +2.5 % (n.s.).
- Readiness BSS vs static climatology: +1.9 % [0.4, 3.3] for the all-years ensemble; −16.3 % for 10 analogs.
- Reliability is good above 0.8.

## 4.3 Economic value
- REV of the readiness forecast for "the nursery fails": 0.65 at α = 0.05, 0.33 at 0.15, 0.11 at 0.35, ≈ 0 from 0.55 (Fig. 1).
- The 10-analog forecast is negative from α = 0.25.

## 4.4 Decisions
- Fixed 15 June losses: 0, 48, 162 and 9 kg/ha (Barishal, Jashore, Rajshahi, Dinajpur).
- The LOYO-tuned p* trigger loses 201, 167, 173 and 201 kg/ha. It sows too early wherever readiness saturates.
- The expected-loss rule loses 0, 43, 165 and 9 kg/ha. With 15 perfect days, Rajshahi falls to 136.
- Farmer types: broadcast leaves 73 % worse off; own threshold, 18 %.

## 4.5 Archived forecasts
- CHIRPS-GEFS 10-day totals: r = 0.50–0.61, MSE skill +4 to +14 % over climatology.
- In the ensemble they change pooled onset RPSS by +0.7 % [−4.5, 5.5] (Barishal +8.8 %, Jashore −14.6 %), readiness BSS by 0.0 % and expected loss by +0.6 kg/ha.

## 4.6 Sensitivity
- The p* trigger beats the fixed date in 11 % of draws.
- Morris: late-transplant cost, yield-decline date, early-cost date and early-cost size dominate (μ* 150–550 kg/ha). Soil and crop-stress parameters are small (Fig. 2).

# 5. Discussion
1. **Use probabilities through expected loss, not thresholds.** The forecast's information sits in its
   members, not in a single P. Threshold rules inherit any saturation of P.
2. **Who gains.** Value concentrates in users with a low cost/loss ratio and in upland, late-sowing,
   risk-averse types. A single message harms most types. This is an empirical, crop-model check of the
   Blackwell argument in Aitken et al. (2026).
3. **Skill lives in the state, not the analogs.** Continuing today's water state with all years is both
   reliable and valuable. Selecting analogs trades calibration for sharpness, and loses.
4. **NWP needs spread.** A bias-corrected ensemble-mean total does not carry the daily intensity and the
   30-day dry-spell risk that onset depends on.

# 6. Limitations
- CHIRPS is not station truth (8–27 day onset offset).
- The yield model is a stress index, not DSSAT. Against 576 district-years of Aman yield (64 districts, 2015–2023) it explains no anomalies, while wet seasons do (JJAS rain r = −0.30 [−0.47, −0.07], district effects removed). Its losses are timing losses, not yield forecasts (docs/research/steps-a-c-2026-12.md).
- Early and late transplanting costs are assumed and dominate the value (Morris). They must be measured.
- Farmer types are hypothetical.
- Only four sites and 45 seasons. Across 64 districts (nearest-site onset rule) a broadcast leaves 69 % of farmer types worse off, against 10 % with their own threshold.
- CHIRPS-GEFS is ensemble-mean only.

# 7. Data and code availability
All code, data and figures: https://github.com/zabdax/monsoonsense. Reproduce with
`npm run data && npm run backtest && node packages/pipeline/src/fetch-gefs.ts && node packages/pipeline/src/science.ts && node packages/pipeline/src/figures.ts`.

# References (to complete)
- Aitken et al. (2026) arXiv:2603.07893.
- Aitken et al. (2026) arXiv:2610.00782.
- Campolongo, Cariboni & Saltelli (2007) Environ. Model. Softw. 22:1509.
- Funk et al. (2015) Sci. Data 2:150066.
- Han, Montes, Hussain & Krupnik (2024) Climatic Change 177:77.
- Harrison et al. (2022) Sci. Data 9:375.
- Lall & Sharma (1996) Water Resour. Res. 32:679.
- Masiwal et al. (2026) arXiv:2602.03767.
- Montes et al. (2021) Atmos. Sci. Lett. 22:e1069.
- Morris (1991) Technometrics 33:161.
- Richardson (2000) QJRMS 126:649.
- Sen (1968) JASA 63:1379.
