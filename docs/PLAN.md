# MONSOONSENSE — Project Plan

> Forecast-informed, false-onset-aware, probabilistic agronomic monsoon onset and
> planting-decision intelligence for rainfed Aman rice in Bangladesh.

Status: **plan v1 · 4 Dec 2026** · Evidence base: [`research/RESEARCH_REPORT.md`](research/RESEARCH_REPORT.md)

---

## 1. The research claim (what we will and will not say)

**Research question.** Can forecast-informed, false-onset-aware probabilistic onset
estimates, combined with a daily paddy water balance and the nursery/seedling-age
"two-clock" decision, give rainfed Aman farmers safer establishment decisions than
fixed-calendar, rainfall-threshold and climatology strategies — measured by
backtested decision outcomes, not onset-date accuracy alone?

**Our contribution (defensible):**

| # | Contribution | Why it is new |
|---|---|---|
| C1 | **Joint probability** P(onset AND no damaging dry spell) from seamless forecast + climatology ensemble traces, keeping Han et al.'s false-onset rule intact | India 2026 AI work drops the criterion; Ghana S2S only confirms onset after the fact |
| C2 | **Two-clock decision model** for *transplanted* rice: nursery sowing → seedling age → field ponding (30 mm) → transplant | Han uses a fixed ≥21-day seedling rule; Sahel work is for direct-sown crops |
| C3 | **Backtested decision value** on archived as-issued forecasts (CHIRPS3-GEFS 2001–2025, GEFSv12 reforecast 2000–2019): relative economic value curves, establishment-failure rate, CVaR, regret | No onset study found reports cost-loss / REV results |
| C4 | **Station-scale verification** in the Bengal delta with leave-one-year-out refitting and year-block bootstrap | Indian skill results are on 4° boxes and exclude Bangladesh |
| C5 | **Open re-implementation** of Han et al. (2024) with documented inconsistencies + global sensitivity (Morris → Sobol) of onset and water-balance parameters | Han's data/code are "on request"; no Sobol/Morris study of onset definitions found |

**We do NOT claim:** a new onset definition; that forecasts predict onset a month ahead;
yield predictions; "+7–9% yield" without Han's caveats; that Bangladesh lacks advisories
(BAMIS exists). Outputs are research, not official advisories.

**Honest framing:** forecasts are skilful at ~1–15 days and near climatology beyond.
Our value is *faster, risk-aware confirmation of a safe onset and quantified false-onset
risk.* A modest or null result framed this way is still publishable.

## 2. System architecture

```
                    ┌──────────────── packages/pipeline (Node) ────────────────┐
 CHIRPS v3 (obs) ──▶│ fetch → validate (Zod) → per-site daily series + provenance│
 ERA5-Land ET0   ──▶│                                                            │──▶ data/processed/*.json|bin
 CHIRPS3-GEFS    ──▶│ archived forecasts for issue dates mid-May…July 2001–2025  │
 ONI / DMI / RMM ──▶└────────────────────────────────────────────────────────────┘
                                              │
                    ┌──────────── packages/engine (pure TypeScript) ───────────┐
                    │ M1 Onset: Han Dynamic-2, threshold rule, fixed dates       │
                    │ M2 Probabilistic: calibration (pooled logistic on accum.), │
                    │    seamless traces (forecast d1–15 + k-NN/WGEN climatology)│
                    │    evolving-expectations KDE benchmark                     │
                    │ M3 Paddy water balance (FAO-56 ET0, bund, percolation,     │
                    │    soaking, overflow, optional irrigation)                 │
                    │ M4 Decision: strategies × two-clock model → outcomes,      │
                    │    REV, CVaR, regret                                       │
                    │ V  Verification: RPSS, Brier+decomp, CRPS, reliability,    │
                    │    ROC, LOYO / rolling-origin, year bootstrap              │
                    └────────────────────────────────────────────────────────────┘
                                              │ (runs in Node for backtests, in a Web Worker in the browser)
                    ┌──────────── apps/web (Next.js 16 static export) ──────────┐
                    │ 01 Monsoon Observatory · 02 Onset Intelligence ·          │
                    │ 03 Decision Lab (what-if sliders) · 04 Model Validation   │
                    │ EN / বাংলা · fully offline · MapLibre + bundled PMTiles   │
                    └────────────────────────────────────────────────────────────┘
 research/ (optional Python notebooks for CSG-EMOS, Sobol, hierarchical models → JSON coefficients)
```

## 3. Phase A — Competition MVP (5–18 Dec 2026, display 19 Dec)

| Dates | Deliverables | Done when |
|---|---|---|
| **5–6 Dec** Data spike | Pipeline pulls CHIRPS v3 (or ClimateSERV CHIRPS fallback) + Open-Meteo ERA5-Land ET0, 4 sites, 1981–2025. Test CHIRPS3-GEFS file layout/size. Spike: Next static export + Web Worker + ECharts + MapLibre offline | Cached per-site data with provenance manifest; GEFS route chosen |
| **7–9 Dec** Science core | Engine: Han Dynamic-2 (done ✅), threshold rule (done ✅), fixed dates, water balance + soaking term, evolving-expectations KDE, k-NN climatological continuation, golden tests | Replicated onset climatology compared with Han's published means/SDs; discrepancies documented |
| **10–12 Dec** Forecast + backtest | CHIRPS3-GEFS 10/15-day totals for issue dates 2001–2025 (−2020); pooled logistic calibration; seamless traces → P(onset in week k), P(false onset); strategy backtest: RPSS vs both climatologies, reliability diagram, establishment-failure rate, REV curve with swept costs | Year-bootstrap CIs computed; results stated honestly even if near climatology |
| **13–15 Dec** Product | Dashboard: Bangladesh map, onset fan chart, false-onset gauge, water-balance animation, strategy comparison, what-if sliders, EN/বাংলা, disclaimer | Playwright offline smoke test passes with network disabled |
| **16–17 Dec** Story | Slides/poster by judging weights (Innovation 25 · Technical 25 · Usefulness 20 · Demo 20 · Presentation 10); novelty slide naming Han 2024 + India 2026; "what we can and cannot predict" slide; 200-word description + image; Zenodo release | Two timed rehearsals; backup video + PNGs on USB |
| **18 Dec** Freeze | Build `out/`, install on fair laptop, verify WebGL2, Wi-Fi-off test | Demo runs cold from localhost |

**Hard rules for Phase A**
1. Skill claims only from archived as-issued forecasts. Open-Meteo forecast archives = "2024–26 illustration" only.
2. Every fitted parameter is refit inside leave-one-year-out folds. No leakage.
3. Never quote an accuracy number we have not computed in this repo.
4. Credit every dataset (CHIRPS/CHC, ERA5/Copernicus via Open-Meteo, NASA POWER, OSM) on screen.

## 4. Phase B — Paper-grade research (Jan–Oct 2027)

| Window | Work |
|---|---|
| Jan–Mar | BMD station series (purchase) or ENACTS-BMD; GEFSv12 reforecast members 2000–2019; ECMWF S2S reforecasts; forward-citation check on Han 2024; recruit mentor co-author (CIMMYT-BD / BRRI / BUET IWFM) |
| Mar–May | CSG-EMOS vs logistic vs quantile mapping; ECC / Schaake shuffle; discrete-hazard + Bayesian hierarchical comparators; DSSAT/AquaCrop cross-check of bucket trigger dates; Morris → Sobol; pre-registered primary metric (RPSS vs evolving-expectations) |
| Apr–Jun | Structured, consented feedback from DAE/BAMIS extension officers; Stockholm Junior Water Prize BD, Genius Olympiad; JEI manuscript |
| Jul–Oct | Climate Services or NHESS/HESS submission (Copernicus APC waiver if Bangladesh still Research4Life-eligible); live 2027-season forecasts archived as out-of-sample test; JOSS once repo has 6+ months public history |

## 5. Risks

| Risk | Mitigation |
|---|---|
| CHIRPS3-GEFS files are large global GeoTIFFs | Front-loaded spike; COG range reads or ClimateSERV 10-day mean fallback |
| CHIRPS daily = disaggregated pentads | Cross-check with IMERG/ENACTS; report pentad-robustness |
| Little skill beyond ~2 weeks | That *is* the finding; value = faster confirmation + lower false-onset exposure |
| Fair laptop lacks WebGL2 / internet | Local static server; static PNG map + screen recording backups |
| No BD cost data (re-sowing, irrigation, over-aged seedlings) | Sweep as ranges; show REV across cost-loss ratios |

## 6. Open decisions for the team

- Who presents the science (onset physics, ET0, water balance, verification)?
- Repo visibility: public now (needed for JOSS 6-month clock) vs private until the fest.
- Names/affiliations for `CITATION.cff` and the paper author list; mentor co-author.
