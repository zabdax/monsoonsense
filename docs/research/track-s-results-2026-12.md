# Track S results, December 2026

Status: 5 Dec 2026 · Code: commit `d074348` (stamped in `backtest.json` → `code`).
Data: `data/processed/backtest.json` (schemaVersion 2) and `data/processed/science.json`.
Follows on from [`science-upgrade-2026-12.md`](science-upgrade-2026-12.md); task IDs from [`../WORK_SPLIT.md`](../WORK_SPLIT.md).

All results: 4 sites (Barishal, Jashore, Rajshahi, Dinajpur), CHIRPS v2.0, leave-one-year-out,
90 % year-block bootstrap intervals.

## Summary

| Task | What was done | Headline |
|---|---|---|
| S-0 | `schemaVersion`, code SHA and dirty flag in `backtest.json` | Every number traces to a commit |
| S-1 | Han et al. Table 4 vs our CHIRPS onsets | CHIRPS onsets 8–27 days later than station onsets ([han-replication.md](han-replication.md)) |
| S-2 | Early-transplant cost; expected-loss ("Bayes") sowing rule | The p* trigger was the wrong decision rule; the expected-loss rule matches or beats the calendar at all 4 sites with nothing to tune |
| S-3 | Archived CHIRPS-GEFS 10-day forecasts, 2000–2024 (no 2020), in the ensemble | The forecast totals have skill (r 0.50–0.61); rescaling the analogs to them adds **no** onset, readiness or decision skill |
| S-4 | Han's parameter recipe on CHIRPS and ERA5, LOYO | Recipe is stable but does not transfer: no onset in 28–33 of 45 seasons |
| S-5 | Relative economic value curve for the readiness forecast; CVaR already in decisions | Value 0.65 at α = 0.05, positive up to α ≈ 0.5; 10-analog version has negative value for α ≥ 0.25 |
| S-6 | Morris screening, 14 factors × 12 trajectories | Value of forecasting is set by the *economics* (late/early costs, yield-decline date), not the soil or crop parameters |
| S-7 | Manuscript draft and 3 SVG figures | `paper/` |
| S-8 | 15 new engine tests (60 total) | Early cost, recipe, QPF splice, Bayes rule, REV, edge cases |

## S-2. Early-transplant cost and the expected-loss rule

**Change.** Transplanting before 1 July now costs 10 kg/ha per day (field still under Aus rice, jute or a
fallow crop; a photoperiod-sensitive crop gains nothing from a longer vegetative stage). Swept 0–30 kg/ha/day
and 15 Jun – 15 Jul.

**Effect on the p* trigger (issue K-1).** At Barishal, Jashore and Dinajpur the readiness probability is
close to 1 from 15 May, so a "sow when P ≥ p*" trigger sows on day 1 whatever p* is. With an early cost
that is now visibly bad: mean loss 201–258 kg/ha against 0–48 for the fixed 15 June nursery. The tuned
p* still sits on the edge of the grid (K-5). The problem is the rule, not the forecast: *P(field ready)
says nothing about whether it is worth sowing yet.*

**New rule.** On each day, run the full farm model on every ensemble member for "sow today" and for
"sow in 3, 7, 14, 21 or 28 days", and sow today if today has the lowest expected loss. It needs no
threshold, and it uses every cost.

| Mean loss, kg/ha | Fixed 15 Jun | p* trigger, LOYO-tuned | Usual date + forecast, LOYO | **Expected-loss rule** | Expected-loss, 15 perfect days |
|---|---|---|---|---|---|
| Barishal | 0 | 200.7 | 0 | **0** | 0 |
| Jashore | 47.9 | 166.8 | 47.9 | **42.9** [−15.2, 0] | 42.9 |
| Rajshahi | 162.3 | 172.5 | 171.8 | **164.6** [0, 6.7] | 135.7 [−84.4, 4.5] |
| Dinajpur | 8.6 | 201.0 | 8.6 | **8.6** | 8.6 |

Brackets: 90 % interval of the difference from the fixed date.

**Reading.** Without being told the calendar, the expected-loss rule rediscovers a good one
(it mostly sows between 10 and 18 June) and moves off it only when the forecast says so. It is never
meaningfully worse than the best fixed date. At Rajshahi, the only site with real between-year
risk, 15 days of perfect rainfall knowledge would cut the loss by 16 % (162 → 136). That is the
headroom a skilful 2-week forecast could capture.

**Sensitivity (300 draws).** The LOYO-tuned p* trigger now beats the fixed date in 11 % of draws (was 46 %
without an early cost). This shows how strongly "forecast value" claims depend on an early-transplant cost
nobody had modelled. We report both.

**Who benefits (144 farmer types).** With the early cost, one broadcast message ("sow from 2 weeks before
your usual date once P ≥ 0.5") leaves **73 %** of farmer types worse off than their own calendar.
Letting each type pick its own threshold and lead cuts that to **18 %**, and the own-threshold option beats
the broadcast for 59 % of types. The 5 Dec figures (44 % vs 19 %) had no early cost. The direction holds;
the size depends on that cost.

## S-5. Relative economic value

Event: "a nursery sown today fails" (base rate 4.7 % of 11,160 sowing-day cases). Protective action: wait.
Value of the readiness forecast (threshold = α; upper envelope in brackets):

| α = C/L | 0.05 | 0.15 | 0.25 | 0.35 | 0.45 | ≥ 0.55 |
|---|---|---|---|---|---|---|
| Ensemble | **0.65** | 0.33 | 0.18 (0.19) | 0.11 (0.12) | 0.03 (0.06) | ≈ 0 |
| 10 nearest analogs | 0.51 | 0.14 | −0.05 | −0.11 | −0.10 | < 0 |
| Perfect 15 days | 0.68 | 0.34 | 0.15 (0.19) | 0.12 | 0.05 | ≈ 0 |

Users for whom a failed nursery is expensive relative to waiting (α ≤ 0.3: smallholders who cannot
afford a re-sow) get most of the value. The ensemble is close to the perfect-15-day curve. The
overconfident 10-analog version *destroys* value for anyone with α ≥ 0.25 (Fig. 1).

## S-3. Archived CHIRPS-GEFS forecasts

ClimateSERV datatype 32 is the GEFS 10-day total from the issue date, bias-corrected to CHIRPS
(checked: r ≈ 0.8 with the next 10 days of CHIRPS, mean ratio ≈ 1). Coverage 2000–2024, 2020 missing;
23 seasons per site have ≥ 90 % of days from 15 May to 31 July.

| | Barishal | Jashore | Rajshahi | Dinajpur |
|---|---|---|---|---|
| r(GEFS 10-day total, observed), 15 May – 31 Jul | 0.56 | 0.50 | 0.61 | 0.55 |
| r(climatology, observed) | 0.18 | 0.08 | 0.39 | 0.20 |
| MSE skill vs climatology | +14 % | +4 % | +6 % | +9 % |
| Onset RPSS, analog + GEFS vs analog | **+8.8 %** [2.3, 16.3] | **−14.6 %** [−26.1, −4.6] | +3.7 % | +7.2 % |

Pooled over 474 onset cases: **+0.7 % [−4.5, 5.5]**. Readiness Brier skill vs the ensemble: 0.0 %
[−2.2, 1.8] (5,704 cases). Expected-loss sowing: 35.4 vs 34.8 kg/ha without GEFS (92 seasons).

**Reading.** The 10-day totals are skilful, but rescaling analog days to an *ensemble-mean* total adds
nothing to onset or readiness skill. There are two likely reasons:
- An ensemble mean has no spread, and onset depends on daily intensity and on a dry spell up to 30 days
  ahead, beyond the 10-day lead.
- The field's water state already carries most of the short-range information for readiness.

This is an honest null and it sets the next step: use GEFSv12 **members** (2000–2019) or ECMWF S2S
reforecasts to bring spread and lead time, not a single total.

## S-6. Morris screening

Output: loss reduction of the LOYO-tuned p* trigger versus the fixed date, mean over 4 sites. μ* is in
kg/ha per full parameter range (Campolongo et al. 2007), 12 trajectories, 4 levels.

| Factor | μ* | σ | Factor | μ* | σ |
|---|---|---|---|---|---|
| latePenalty | 546 | 707 | soak | 73 | 122 |
| optimalBy (yield-decline date) | 491 | 791 | percolation | 69 | 93 |
| earlyBefore | 239 | 336 | bund | 22 | 33 |
| earlyPenalty | 154 | 147 | dryStressDays | 14 | 24 |
| transplantThreshold | 133 | 269 | stressDeficit, resowCost, veg/repLossMax | < 7 | — |
| failureLoss | 76 | 215 | | | |

**Reading.** The four timing-economics parameters dominate. The water-balance and crop-stress parameters
matter far less, and σ > μ* everywhere shows strong interactions. So the next measurement priority is
*farmers' real cost of transplanting early and late* (S-9), not better soil data. For the
usual-date-plus-forecast strategy every μ* is ≤ 54 kg/ha: that strategy is robust. A Sobol
decomposition on the top 4 factors remains to do.

## What this changes in the claims

- **Keep:** readiness forecast skill (+1.9 %), onset RPSS +7.4 %, REV curve, who-benefits direction.
- **New headline:** *a threshold on P(ready) is the wrong way to use the forecast; expected-loss
  decisions on the same ensemble never lose to the calendar and capture value where risk exists.*
- **Drop or qualify:** "forecast trigger beats fixed in 46 % of draws" (11 % with an early cost);
  any claim that GEFS forecasts improve onset prediction (they do not, as used here).
- **Open:** station truth (S-1 gap of 8–27 days), farmer economics (S-9), GEFS members, Sobol.
