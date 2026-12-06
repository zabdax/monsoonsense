# MONSOONSENSE: two-contributor work plan

Status: **v1 · 5 Dec 2026** · Companion to [`PLAN.md`](PLAN.md) (research claim, architecture, timeline).

Two people, two tracks. Each track owns a set of folders and touches the other only through one
data contract, so both can work in parallel without merge conflicts.

| | **Track S — Science, data and paper** | **Track P — Product, presentation and quality** |
|---|---|---|
| Proposed owner | Zubayer Hasan Shaad (`zabdax`) | Ashfaq Zarif (`Zarif0101`) |
| Owns | `packages/pipeline/`, `packages/engine/`, `data/`, `docs/research/`, `paper/` (new) | `apps/web/`, `.github/`, `docs/presentation/` (new), README |
| Ends in | Backtest results you can defend and a manuscript draft | A dashboard that runs offline, a demo, a poster and slides |

The owners are a proposal. Swap them if your strengths run the other way; the split stays the same.

---

## 1. The contract between the tracks

Track S produces two files, and the web app reads them as they are:

- `data/processed/backtest.json`, typed in `apps/web/src/lib/data.ts` (`Backtest`)
- `data/processed/sites/<id>.json`, typed as `SiteSeries`
- `data/processed/costs.json` (`Costs`): loss of every rule on 54 cost scenarios, plus regret (step A)
- `data/processed/districts.json` (`Districts`): 64-district who-benefits results and the yield validation (steps B, C)

Rules:

1. **Track S may add fields freely.** Renaming or removing a field is a breaking change. It needs a PR that also
   updates `apps/web/src/lib/data.ts`, and Track P must approve it.
2. Bump `backtest.config.schemaVersion` (to be added, task S-0) on every breaking change.
3. Track P never edits `packages/*`. Track S never edits `apps/web/src/app/**`. Both may edit
   `apps/web/src/lib/data.ts` (the types), `docs/PLAN.md` and this file.
4. Bilingual text lives only in `apps/web/src/lib/i18n.tsx`. When Track S changes a method, it opens an issue saying
   which wording is now wrong (as happened with the 31 → 25 July change and the case-selection change).

## 2. Git workflow (local commits, push by the repo owner)

- `main` always passes `npm run lint && npm run typecheck && npm test && npm run build`. CI runs the same steps.
- Work on branches named `s/<task-id>-<slug>` or `p/<task-id>-<slug>`, for example `s/S-2-early-penalty`.
- Use small conventional commits (`feat(engine): …`, `fix(web): …`, `docs(paper): …`).
- Open one PR per task ID. The other track reviews it, aiming for review within 24 h.
- **Do not commit** `data/raw/`, `Monsoon.pdf`, `Shibir re lal salam*.md` or `.env` (already in `.gitignore`).
- After `npm run backtest`, commit `data/processed/backtest.json` **in the same PR** as the code that changed it,
  so the numbers on screen always match the code.

## 3. Where things stand (5 Dec 2026)

Done and working:

- Pipeline: CHIRPS v2.0 through ClimateSERV and ERA5 rain plus FAO-56 ET0 through Open-Meteo. Four sites, 1981–2025, 16,436 days each, with no gaps.
- Engine: Han Dynamic-2 onset, paddy water balance with soaking, analog-ensemble forecast, evolving climatology,
  two-clock field readiness, seven-strategy decision model, RPS/Brier/reliability, year bootstrap. 30 unit tests.
- Backtest: 923 verification cases, run leave-one-year-out throughout, plus a 300-draw cost and parameter sensitivity analysis.
- Dashboard: six pages, EN/বাংলা, static export that runs offline, SVG map.

Headline results (all computed in this repo, see `backtest.json`):

| Result | Value |
|---|---|
| RPSS, analog forecast vs evolving climatology | **+7.4 %** [2.4, 12.5] |
| RPSS, perfect 15-day forecast (upper bound) | +55 % |
| BSS, onset within 14 days vs evolving climatology | +0.3 % (not significant) |
| Seasons with at least one false onset | 72 % |
| Readiness forecast REV (event: nursery fails) | 0.65 at α = 0.05, > 0 up to α ≈ 0.5 |
| Expected-loss sowing rule vs fixed 15 June | Equal or better at all 4 sites, nothing tuned |
| Farmer types worse off: broadcast / own threshold | 73 % / 18 % (with early-transplant cost) |
| p* trigger beats fixed calendar (sensitivity draws) | 11 % with an early-transplant cost (46 % without) |
| CHIRPS-GEFS added to the ensemble, onset RPSS | +0.7 % [−4.5, 5.5]: no gain |

Track S results of 5 Dec (S-0 … S-8): [`research/track-s-results-2026-12.md`](research/track-s-results-2026-12.md).

**What the paper says now:** onset information is worth more for *quantifying risk* than for *planting earlier*.

### Known issues and discrepancies (found 5 Dec)

| ID | Issue | Owner |
|---|---|---|
| K-1 | **(Addressed 5 Dec by S-2: early-transplant cost + expected-loss rule.)** **(Earlier, partly addressed 5 Dec: season-long water stress, variety types and the "usual date + forecast" strategy were added. Forecast value now shows up for upland, late-sowing and risk-averse farmers.)** Originally: **the decision model had no early-transplant cost.** At Barishal, Jashore and Dinajpur the readiness probability is about 1 from 15 May, so every forecast trigger sows on day one. The forecast, the LOYO-tuned forecast and the perfect-15-day bound then give *identical* losses. Losses only count lateness after 25 July. | S-2 |
| K-2 | Han's parameters applied to CHIRPS give **no onset in 6 of 45 Barishal seasons**. **S-4 done:** Han's recipe re-applied to CHIRPS is worse (no onset in 28–33 of 45). Han parameters kept; see `research/han-replication.md`. | S-4 ✓ |
| K-3 | ERA5 rain is 83–91 % wet days vs 53–57 % for CHIRPS (drizzle bias). ERA5 rain is only a cross-check and must not be used for onset. | documented |
| K-4 | The forecast is analog-only. **S-3 done:** CHIRPS-GEFS 10-day totals (2000–2024) were added and gave no onset/readiness gain. Next: GEFSv12 members or ECMWF S2S. | S-3 ✓ |
| K-5 | The tuned p* lands on the edge of its grid (0.1 or 0.9) at every site. **S-2 finding:** it still does, because thresholds on a saturated P cannot work; the expected-loss rule replaces the threshold. | S-2 ✓ |
| K-6 | Field and farmer types (upland bund 75 mm, 4 mm/d seepage; CRRA γ) are assumptions. They need survey or BRRI data before any targeting claim. | S-9 (new) |
| K-8 | CHIRPS onsets are 8–27 days later than Han's BMD station onsets (S-1). Results are CHIRPS-consistent; never quote them as station dates. | Phase B station data |
| K-7 | Climate-driver weights are fixed at 1. The analog-onset gain from ENSO + IOD is not significant at n = 45. Test kernel weighting and more sites before claiming it. | S-10 (new) |

Fixed on 5 Dec: Methods page and i18n text (25 July, "not yet confirmable" case selection, two-clock readiness),
Jashore/Barishal map-label crowding. Nav uses full-page `<a>` links, so the static export has no 404s for client-router segment files.

---

## 4. Track S — Science, data and paper

| ID | Task | Done when | Est. |
|---|---|---|---|
| **S-0 ✓** | Add `schemaVersion` and the git commit SHA next to the existing `generated` timestamp in `backtest.json` | The web footer shows the data version | 0.5 d |
| **S-1 ✓** | **Replicate Han et al. Table 3 onset means/SDs** with our CHIRPS onsets, side by side. Write up the differences. | `docs/research/han-replication.md` with a table and explanations | 1 d |
| **S-2 ✓** | **Fix K-1:** add an early-transplant cost, calibrated from the literature (Aman flood exposure, low tillering of over-early transplanting, lost Aus/fallow opportunity) or swept as a range. Re-run the backtest and check that the forecast and perfect-15 strategies now differ. | Tuned p* is interior at ≥ 3 sites, and the result is documented either way | 2 d |
| **S-3 ✓** | **Archived forecasts.** Spike CHIRPS3-GEFS (2001–2025) or GEFSv12 reforecast 10/15-day totals for the 4 sites, then plug them into `analogForecast` as the first 15 days of each trace. | One extra strategy, `forecastGefs`, with RPSS and CIs | 3–4 d |
| **S-4 ✓** | **Parameter transferability:** recalibrate LWS/AWS/LDS/ADS on CHIRPS (inside LOYO), compare against Han's parameters | A table plus one figure for the paper | 2 d |
| **S-5 ✓** | Relative economic value (REV) curve over cost–loss ratios, and CVaR in the decision summary | Fields present in `backtest.json` and in the contract | 1.5 d |
| **S-6** (Morris ✓, Sobol open) | Sensitivity: move from random draws to Morris screening, then Sobol on the top 4 parameters | Sobol indices with CIs | 2 d |
| **S-7** (first draft ✓) | **Manuscript draft** (`paper/`, Markdown → Pandoc or LaTeX): Intro, Data, Methods, Results, Limitations, using the RPSS, BSS, decision and sensitivity figures exported by the pipeline as SVG | Complete first draft, every number traced to `backtest.json` | ongoing |
| S-9 | Ground-truth the farmer types: field bund heights and seepage, varieties, usual nursery dates (BBS / BRRI / farmer survey) | Types replaced by observed shares | 3 d |
| S-10 | Climate-driver analogs: kernel weights instead of k-NN, add BSISO, test on gridded CHIRPS across 64 districts | RPSS with CIs per district | 3 d |
| P-10 | Findings page polish: mobile layout of the farmer table, an explainer animation of "one message vs own threshold" | Reviewed on 375 px | 1 d |
| S-8 ✓ | Extra engine tests: water-balance overflow, `scanOnset` edge cases, the `climatologyProbs` conditioning | Coverage of `packages/engine` ≥ 85 % | 1 d |

Priority: **S-2 → S-1 → S-5 → S-3 → S-4 → S-6**, with S-7 running alongside from day one.

## 5. Track P — Product, presentation and quality

| ID | Task | Done when | Est. |
|---|---|---|---|
| **P-1** | **Offline smoke test:** Playwright opens every page from `apps/web/out` with the network blocked and fails on console errors or 404s. Add it to CI. | `npm run e2e` passes locally and in CI | 1 d |
| **P-2** | **Decision Lab honesty:** show the LOYO-tuned forecast (`forecastLoo`, with the chosen p*) next to the fixed-p* forecast. Add a callout explaining identical bars when readiness saturates (K-1) until S-2 lands. | Both are visible, with EN and BN text | 1 d |
| **P-3** | Data-version badge in the footer (reads `schemaVersion`/`generated` from S-0) | Shows the date and SHA | 0.5 d |
| **P-4** | Accessibility pass: keyboard reachability of the map and charts, chart `aria` descriptions, contrast check on `fg-subtle`, `prefers-reduced-motion` | WCAG 2.1 AA checklist in `docs/presentation/a11y.md` | 1 d |
| **P-5** | Bangla review: a native speaker reads every `bn` string, especially the technical terms (RPSS, CVaR, false onset) | `i18n.tsx` reviewed, glossary added | 1 d |
| **P-6** | Mobile layout check at 375 px for all six pages (charts readable, no horizontal scroll) | Screenshots in a PR | 0.5 d |
| **P-7** | **Demo and story:** a 3-minute demo script, slides weighted to the judging criteria, a poster, a backup screen recording and PNGs | `docs/presentation/` holds the script, slide deck and poster PDF | 2–3 d |
| **P-8** | README and `apps/web/README.md`: screenshots, how to regenerate data, how to deploy the static `out/` | A new contributor can go from clone to running in ≤ 10 min | 0.5 d |
| P-9 | Performance: lazy-load ECharts per page, check that the bundle has no unused ECharts components | Lighthouse performance ≥ 90 on `/` | 0.5 d |

Priority: **P-1 → P-2 → P-7 → P-5 → P-4 → P-6 → P-8 → P-3 → P-9**.

## 6. Shared work and hand-offs

| When | What | Who |
|---|---|---|
| After S-2 lands | Re-check every number quoted on screen and in slides against the new `backtest.json` | P checks, S confirms |
| After S-3 lands | New strategy in the Decision Lab and Validation pages | S adds data, P adds UI |
| After A–C (6 Dec) | Decision Lab "my costs" sliders from `costs.json`; 64-district map from `districts.json`; stop calling model losses "yield loss" (see `docs/research/steps-a-c-2026-12.md`) | S added data, P adds UI |
| Weekly (Sat) | 30-min sync: what changed in the contract, which numbers moved, blockers | both |
| Before the demo | Freeze: tag `v0.2.0`, build `out/`, rehearse twice, Wi-Fi-off test | both |

## 7. Timeline to the fair (display 19 Dec)

| Dates | Track S | Track P |
|---|---|---|
| 5–7 Dec | S-0, S-2 (early-transplant cost) | P-1 (offline e2e), P-2 |
| 8–10 Dec | S-1 (Han replication), S-5 (REV, CVaR) | P-5 (Bangla), P-4 (a11y) |
| 11–14 Dec | S-3 (archived forecasts; if blocked, drop it and keep the analog result) | P-7 (demo, slides, poster) |
| 15–16 Dec | Paper figures and number check | P-6, P-8, P-3 |
| 17–18 Dec | **Freeze**: both rehearse; the science lead presents the method, the product lead drives the demo | |

After the fair, work moves to Phase B in `PLAN.md` (S-4, S-6, station data, manuscript submission).

## 8. Definition of done (every task)

- Lint, typecheck, test and build all pass. The engine change has a unit test.
- Every number on screen or in the paper comes from `backtest.json` for the same commit.
- EN and BN text are both updated.
- No new claim goes beyond what the validation supports (see `PLAN.md` §1, "We do NOT claim").
