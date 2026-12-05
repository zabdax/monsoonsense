# Science upgrade, December 2026: from "when is onset?" to "who benefits?"

Status: implemented 5 Dec 2026. Results: `data/processed/backtest.json` (see §4).
Owner: Track S (see `docs/WORK_SPLIT.md`).

> **Update, same day:** the Track S work in [`track-s-results-2026-12.md`](track-s-results-2026-12.md) added an
> early-transplant cost. R3 (who benefits) is now 73 % / 18 % and R4 is 11 %. R1, R2 and R5 are unchanged.

## 1. What the closest work does, and where we differ

| Work | What it does | Gap we fill |
|---|---|---|
| Aitken, Kremer et al. 2026, *Designing probabilistic AI monsoon forecasts to inform agricultural decision-making* ([arXiv:2603.07893](https://arxiv.org/abs/2603.07893)) | Blends AI weather models (NeuralGCM, AIFS) with an evolving-expectations climatology through a multinomial logit, issuing weekly onset probabilities on 2°×2° cells. Sent to ~38 million Indian farmers in 2025. Argues in theory (Blackwell) that calibrated probabilities weakly beat any deterministic message when farmers have different action thresholds. | **Measures that claim** for a real crop decision. Farmer types differ in field, variety, risk aversion and usual sowing date, and we score both probabilistic advice and a single broadcast message against each type's own calendar with a crop/water model. India and the 2° grid miss Bangladesh, transplanted rice and the nursery/field timing. |
| Masiwal, Aitken, Hassanzadeh, Boos et al. 2026, *Decision-oriented benchmarking …* ([arXiv:2602.03767](https://arxiv.org/abs/2602.03767)) | Benchmarks six AI weather models (GraphCast, GenCast, FuXi, FuXi-S2S, NeuralGCM, AIFS) on a local onset index. Skill at 1–15 days; near climatology at 16–30 days. | We score the **decision-relevant event** (field ready *and* crop establishes), not onset alone. |
| Aitken et al. 2026, *Can we create a "race to the top" for weather forecasts …* ([arXiv:2610.00782](https://arxiv.org/abs/2610.00782)) | Four principles: transparency, relevant evaluation against climatology, out-of-sample skill, decision relevance. | We follow all four and show the checklist in the dashboard (Findings page). |
| Han, Montes, Hussain & Krupnik 2024, *Climatic Change* 177:77 | Site-specific agronomic onset for Barishal, Jashore, Rajshahi, Dinajpur, fitted to station data. | We forecast it, verify it, and attach a decision to it. |
| Montes et al. 2021, *Atmos. Sci. Lett.* 22:e1069 ([doi:10.1002/asl.1069](https://doi.org/10.1002/asl.1069)) | Onset in Bangladesh is earlier in negative ENSO / IOD phases and later in positive phases. | We test whether ENSO / IOD and the MJO add **forecast skill** out of sample, rather than only showing a correlation. |
| Telangana forecast RCT (NBER w32173) | Farmers update onset beliefs toward a forecast. | Motivates the farmer-type value analysis. |

## 2. Upgrades

### U1. Season-long crop water stress (decision.ts)
The old loss model only counted late transplanting, re-sowing and establishment failure, so nothing after
establishment mattered. Now a *stress day* is one with no ponded water and a soil deficit ≥ 20 mm (swept 10–50).
Yield falls multiplicatively with the stress fraction in each stage:

    Y = Yp · (1 − 0.25·f_veg) · (1 − 0.50·f_rep)

The maximum losses follow Bangladesh rainfed-Aman reviews: 20–25 % for vegetative stress and 28–50 % for reproductive stress
(swept 0.15–0.30 and 0.30–0.60). Two variety types:
- **photoperiod-sensitive** (BR11-type): reproductive stage fixed in the calendar (PI 20 Sep → 25 Oct);
- **short-duration, insensitive** (e.g. BRRI dhan71-type): PI 35 days after transplanting, 30-day reproductive stage.
  Here earlier establishment lets the crop flower before the October terminal drought.

The season now runs to 30 November. Rajshahi water-balance work finds drought risk unavoidable for transplanting
after about 25 July, which supports the late-penalty date.

### U2. Verifying the decision-relevant forecast
The two-clock readiness probability, P(field ponds while seedlings are 21–45 days old *and* the crop establishes),
is what the farmer acts on. We verify it on every sowing day from 15 May to 15 July against what that sowing day
would really have produced. Brier skill is computed against
- *static climatology*: the frequency with which sowing on that calendar day worked in the other years;
- *evolving climatology*: the observed water state today, continued with every other year equally (no analog
  selection).

Year-block bootstrap gives 90 % intervals.

### U3. "Usual date + forecast" strategy and farmer heterogeneity (value.ts)
A forecast trigger that replaces the calendar cannot beat a good calendar when early sowing brings no benefit.
So we test the forecast as a *modifier*: sow on the first day ≥ (usual − lead) with P ≥ p*, with lead ∈ {0, 14} days.

Farmer types: field (lowland 150 mm bunds and 2 mm/d percolation, or upland 75 mm and 4 mm/d) × variety (2) ×
usual nursery date (1 Jun, 15 Jun, 1 Jul) × risk aversion γ ∈ {0, 1, 2} (CRRA). That gives 36 types per site and 144 in all.
For each type we compare, on held-out seasons:
- **probabilistic**: the farmer's own (lead, p*) chosen leave-one-year-out to maximise its certainty equivalent;
- **broadcast**: one message for all ("sow from 2 weeks before your usual date once P ≥ 0.5");
- **calendar**: the usual date.

### U4. Predictability sources (probabilistic.ts, indices.ts)
The analog distance can include standardised climate drivers known at issue time:
- ENSO: ONI for FMA, published in early May;
- IOD: DMI for March;
- MJO: real-time ROMI PC1/PC2 on the day before issue (from 1991; the BoM RMM series stopped in 2024).

With drivers, d² = (d_rain / median d_rain)² + Σ Δz². The weights are equal and fixed in advance, not tuned. The test is RPSS of weekly
onset categories against the rain-only analog on the same cases, with leave-one-year-out throughout. Driver values are
z-scored over 1981–2025, a negligible look-ahead in the scaling only.

### U5. Is the monsoon changing? (trends.ts)
Mann–Kendall (tie-corrected) and Theil–Sen slopes, 1981–2025, per site, for:
- onset date;
- number of false onsets;
- longest June–September dry spell;
- JJAS and October rain;
- May pre-onset rain.

With 4 sites × 6 series, about 1 of 24 tests is expected to be significant at p < 0.05 by chance. Results are reported with that caveat.

## 3. What we still cannot claim
- These are not real archived NWP or AI forecasts. The analog ensemble is a conditional-climatology forecast, and the
  perfect-15-day bound shows the headroom (task S-3: CHIRPS3-GEFS / GEFSv12).
- The yield model is a transparent stress index, not DSSAT/AquaCrop, and its parameters are swept.
- The field types and farmer types are assumed. They need survey data before any targeting claim.

## 4. Results (backtest of 5 Dec 2026; 4 sites, 1981–2025, all out of sample, 90 % year-bootstrap intervals)

| # | Finding | Number |
|---|---|---|
| R1 | Field-readiness forecast (observed water state + every other year) vs static climatology, Brier skill, 11,160 sowing-day cases | **+1.9 % [0.4, 3.3]** |
| R1b | Same forecast with the 10 nearest analog years chosen by recent rain | **−16.3 % [−23.5, −11.7]**: overconfident |
| R1c | Reliability of the readiness forecast | 0.77 → 0.86 observed, 0.85 → 0.82, 0.99 → 0.985 |
| R2 | Weekly onset RPSS, rain-only analogs vs evolving climatology (unchanged) | +7.4 % [2.4, 12.5] |
| R2b | Adding ENSO + IOD to the analogs, vs rain-only on identical cases | +4.2 % [−0.8, 9.0]: suggestive (Barishal alone +10.0 % [1.2, 18.0]) |
| R2c | Adding the real-time MJO (1991–2025) | +2.5 % [−1.1, 5.8]: not significant |
| R3 | Farmer types (of 144) made **worse off** by one broadcast message vs by their own threshold | **44 % → 19 %** |
| R3b | Types clearly better off (90 % interval > 0): own threshold / broadcast | 21 % / 22 % |
| R3c | Largest gains | Upland fields with a late usual date (1 July) at Jashore, Rajshahi and Dinajpur; risk-averse farmers gain most |
| R4 | Tuned forecast trigger beats the fixed 15 June nursery, share of 300 sensitivity draws | 46 % (was 28 % before U1 and U2) |
| R5 | Significant 45-year trends (p < 0.05) out of 24 tests | 1: October rain at Barishal, +31 mm/decade. About 1 is expected by chance |

### How to read these
1. **The skill is in the field's water state, not in picking analog years.** For the planting question, knowing
   how wet the field is today and continuing it with all past years is reliable and beats climatology. Choosing
   a few "similar" years makes the probability overconfident in exactly the rare bad years that matter.
2. **Climate drivers help a little, and honestly so.** ENSO and IOD conditioning adds about 4 % to onset skill on top of 7 % from
   local rain, but 45 seasons cannot yet separate it from chance (except at Barishal). This agrees with Montes et al.
   (2021) on the sign of the effect and gives the first out-of-sample skill estimate for it.
3. **"Who benefits" is the headline.** One go / no-go message, the way advisories are usually sent, makes 44 % of
   farmer types worse off than their own calendar. Letting each type act on the probability with its own threshold
   cuts that to 19 %. This is an empirical, crop-model test of the Blackwell argument in Aitken et al. (2026).
   The value sits with upland, late-sowing and risk-averse farmers. For lowland delta farmers with a mid-June habit,
   a forecast adds little because their calendar already works.
4. **No robust climate-change signal in onset or false onsets over 1981–2025** at these four sites.
