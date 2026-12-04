# Turn Han's onset rule into decisions

MONSOONSENSE becomes publishable when it stops presenting itself as a new monsoon onset definition and instead claims something narrower and defensible: **the first forecast-informed, false-onset-aware, probabilistic agronomic onset system for transplanted rainfed Aman rice in Bangladesh, judged by hindcast backtesting of planting strategies for decision value rather than by onset-date accuracy alone**. Han et al. (2024) built the observation-based onset rule at the same four stations (Barishal, Jashore, Rajshahi, Dinajpur). They explicitly left S2S forecasting of onset as future work, and searches found no follow-up that does it. The frontier work in India (Masiwal et al. and Aitken et al., 2026) operates on 4° boxes, drops the false-onset criterion, and has no crop or economic-value analysis. That leaves a real gap at station scale, with nursery and seedling-age dynamics and cost-loss evaluation. The honesty constraint shapes everything. The evidence says forecasts show useful skill at 1–15 days but near-climatology skill at 16–30 days, and in Ghana forecasts "could not predict onset in advance" but confirmed it 1–2 weeks sooner. MONSOONSENSE should therefore sell **faster, risk-aware confirmation of a safe onset and quantified false-onset risk**, not month-ahead prediction. Legitimate backtesting is possible with free, archived as-issued forecasts. **CHIRPS3-GEFS covers 2001–2025 (2020 excluded)** and **the GEFSv12 reforecast covers 2000–2019 with ensemble members**. Open-Meteo's forecast archives are too short for skill claims. With 14 days to the Biruni Science Fest on 19 December 2026, the right move is a working offline Next.js dashboard. It should show a replicated Han onset, a probabilistic onset fan chart, a paddy water balance and a small but honest strategy backtest. The full calibrated-ensemble, decision-value and sensitivity study belongs in the 2027 paper track.

## Han et al. left exactly one door open, and nobody has walked through it

The anchor study is Han, Montes, Hussain and Krupnik, "Agronomic monsoon onset definitions to support planting decisions for rainfed rice in Bangladesh", *Climatic Change* 177:77 (2024). It is a USDA-ARS/CIMMYT paper using **BMD station data for 1981–2017 at exactly the four MONSOONSENSE sites** ([Europe PMC full text](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [CGSpace](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1)). Their "Dynamic 2" rule searches from 15 May. Onset is the first wet day that starts a wet spell of at least LWS days with at least AWS mm, and **is not followed within 20 days by a dry spell of LDS days with less than ADS mm**. The parameters are site-specific (for example, Barishal LWS 4 d / AWS 55 mm; Rajshahi LDS 6 d / ADS 11 mm). They evaluated the rule against a 50 mm/3-day rule and two fixed dates using DSSAT CERES-Rice with cultivar BR11. The field setup was 15 cm bunds and 2 mm/day percolation, and transplanting required at least 30 mm ponding plus seedlings at least 21 days old ([Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)).

Three features of this paper matter for positioning. First, it is a **perfect-knowledge hindcast**: the onset date is only knowable after the 20-day dry-spell look-ahead has elapsed, so the real-time decision value of the rule was never tested. Second, the headline result is weaker than it sounds. The abstract reports yield gains "up to 7–9%" at the two drier sites ([CGSpace](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1)). However, significance appeared only at lower percentiles (Jashore 10th percentile p = 0.038; Rajshahi 25th percentile p = 0.028). At Rajshahi the simple 50 mm rule beat the agronomic rule, which the authors call "too strict" ([Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)). Recomputed from their Table 2, Dynamic 2 at Rajshahi was roughly 0.7% *below* the Static 2 baseline. **The team should never quote "agronomic onset gives +7–9%" without this caveat.** Third, the paper contains internal inconsistencies that a careful re-implementation can document openly:

- ADS is defined as LDS × ET0, but the tabulated values do not match that formula.
- The transplanting cutoff is stated as both "7 September (DOY 207)" and 15 August.
- The onset is extremely sensitive to the search start date: moving the start from 15 May to 15 June shifts mean onset by about 18 days ([Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)).

Han et al.'s data are available only "on reasonable request", which makes an **open, reproducible re-implementation** a legitimate contribution in itself.

The authors' own future-work list is effectively MONSOONSENSE's charter. It includes bias-corrected GCM output, post-processing S2S ensembles into probability-of-exceedance onset products, weather generators to turn probabilistic forecasts into daily scenarios, irrigation scenarios with cost-benefit analysis, and forecasting withdrawal as well as onset ([Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)).

### The frontier is India and Africa, and it stops short of decisions

The closest comparators are new and will be the first thing a reviewer checks. Masiwal et al. (arXiv, February 2026) benchmarked AI weather models (GraphCast, GenCast, NeuralGCM, AIFS and others) for local Indian monsoon onset on **about 10 grid cells at 4°×4°**:

- At 1–15 days, onset MAE was 2.3–2.5 days against 6 days for climatology.
- At 16–30 days, skill collapsed toward climatology (BSS 4.7%, RPSS −1.3%).
- They **dropped the 30-day dry-spell (false-onset) criterion** because it cannot be verified within the forecast lead.
- They did no crop or economic analysis ([arXiv 2602.03767](https://arxiv.org/html/2602.03767)).

Aitken et al. (arXiv, March 2026) blended AIFS and NeuralGCM with an "evolving expectations" climatology. This is a kernel-density onset prior conditioned on "no onset yet". The blend used multinomial logistic regression and gave roughly 20–25% better RPS than static climatology to four weeks. The forecasts were delivered weekly to **38 million farmers** in 2025, and the code is archived on Zenodo ([arXiv 2603.07893](https://arxiv.org/html/2603.07893); [Google blog](https://blog.google/technology/research/indian-farmers-monsoon-prediction/)).

In Ghana, Thompson et al. (2024) quantile-mapped 51-member ECMWF S2S forecasts against TAMSAT. They found the forecasts **"could not predict onset in advance"** but could confirm onset about 1–2 weeks after the trigger, instead of the 30 days needed from observations alone. There was no yield or decision-value analysis ([Frontiers in Climate](https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full)). TAMSAT-ALERT in Kenya linked optimal-window planting to +7–10% yields, but only observationally and without formal economic analysis ([Black et al. 2023](https://www.frontiersin.org/articles/10.3389/fclim.2022.993511)).

For Bangladesh itself, ENSO and IOD modulate onset: it comes earlier in negative phases ([Montes et al. 2021](https://norceresearch.brage.unit.no/norceresearch-xmlui/handle/11250/2979527)). Seasonal totals have only low-to-modest skill, while wet/dry-spell counts are more predictable ([Kelley et al. 2020](https://link.springer.com/10.1007/s00704-020-03202-7)). BMD issues only a qualitative national onset statement, for example declaring onset on 11 June 2026 after forecasting it "a week late" ([Daily Star](https://www.thedailystar.net/news/environment/weather/news/monsoon-may-arrive-week-late-met-office-4188086)).

### What MONSOONSENSE may claim, and what it must not

| Claim | Status | Why |
|---|---|---|
| A new agronomic or false-onset-aware onset definition for Bangladesh | **Not novel** | Han et al. 2024; Stiller-Reeve et al. 2015 ([handle](https://hdl.handle.net/1956/10188)); Sahel lineage ([Marteau et al. 2011](https://www.documentation.ird.fr/hor/fdi:010053889)) |
| Dynamic vs fixed planting dates for Aman at these four sites | **Not novel** | Han et al. 2024 did it in DSSAT |
| "Using S2S/AI forecasts for monsoon onset" | **Not novel** | Ghana, Greater Horn of Africa ([Clim Dyn 2024](https://link.springer.com/article/10.1007/s00382-023-07085-y)), India 2025–26 |
| ENSO/IOD influence on Bangladesh onset | **Not novel** | Montes et al. 2021 |
| Planting-date decision tools in general | **Not novel** | TAMSAT-ALERT; WeRise ([NARO](https://www.naro.go.jp/english/laboratory/niaes/files/fftc-marco_book2019_329.pdf)) |
| Forecasting the **joint** probability P(onset AND no damaging dry spell within N days) from ensemble traces, keeping Han's false-onset check intact | **Defensibly novel** | India drops the criterion; Ghana only confirms after the fact |
| **Backtested decision value** (relative economic value, establishment failure, regret, CVaR) of forecast-informed transplanting vs fixed date, BMD-style date, climatology and perfect-knowledge Han onset | **Defensibly novel** | No onset study found reports cost-loss/REV curves |
| Explicit **nursery + seedling-age + ponding** two-clock decision model for *transplanted* rice | **Defensibly novel** | Han uses a fixed ≥21-day rule with no age penalty; Sahel work concerns direct-sown millet/maize |
| Station-scale verification in the Bengal delta | **Novel extension** | Indian AI skill is at 4° and excludes Bangladesh |
| Open re-implementation and re-tuning of Han's parameters beyond 2017, with global sensitivity | **Useful extension, not headline** | Han's data/code are "on request"; no Sobol/Morris study of onset definitions was found |

All of the "defensibly novel" rows rest on search-based absence of evidence. Before any submission, the team must run a Google Scholar/Scopus "cited by" check on Han et al. 2024 and look for unpublished CIMMYT/ACToday/BAMIS products. One plausible one-line positioning, adapted from the notes, is: *"A forecast-informed, false-onset-aware probabilistic agronomic onset system for transplanted rainfed rice in Bangladesh, evaluated by multi-decade hindcast backtesting of planting strategies with a daily paddy water balance and decision-value metrics."*

## Archived as-issued forecasts make or break legitimacy

The single most important methodological rule is that **skill claims must come from forecasts as they were actually issued (or reforecast with a frozen model), never from observations dressed up as forecasts**. Only two free sources give multi-year archived forecasts at the four sites without Google Earth Engine or Python.

The first is **CHIRPS3-GEFS**. It provides daily and 5/10/15-day totals at 0.05°, built from the bias-corrected GEFS 00 UTC **ensemble mean**. The archive runs from January 2001, with **2020 excluded** because of a 9-month gap between the GEFSv12 reforecast and operational GEFS. CHIRPS2-GEFS ended on 1 July 2026 ([CHC CHIRPS-GEFS](https://www.chc.ucsb.edu/data/chirps-gefs)). The second is the **NOAA GEFSv12 reforecast** on AWS (`s3://noaa-gefs-retrospective`, no sign-in). It covers 2000–2019, with 5 members daily and 11 members weekly out to +35 days, in GRIB2 ([AWS registry](https://registry.opendata.aws/noaa-gefs-reforecast/)). ECMWF made its whole real-time catalogue CC BY 4.0 from October 2025, and lists S2S reforecasts among its free data ([ECMWF](https://www.ecmwf.int/node/29328)). That is the gold-standard paper route, though the practical access path was not verified.

Open-Meteo is excellent for live demos but cannot support skill claims:

- Its Historical Forecast API stitches only the first hours of each run, starting from 2017 for IFS HRES and 2021–2024 for most models ([Open-Meteo](https://open-meteo.com/en/docs/historical-forecast-api)).
- Previous Runs gives 1–7 day leads, mostly from 2024 ([Open-Meteo](https://open-meteo.com/en/docs/previous-runs-api)).
- The Ensemble API keeps only 3 past days of members ([Open-Meteo](https://open-meteo.com/en/docs/ensemble-api)).
- Seasonal SEAS5/EC46 members are kept for one month ([Open-Meteo](https://open-meteo.com/en/docs/seasonal-forecast-api)).

**Any claim built on Open-Meteo forecast archives must be labelled as a 2024–2026 single-season illustration.**

| Need | Recommended source | Access route | Caveat |
|---|---|---|---|
| Observed daily rain 1981–present | **CHIRPS v3.0** (0.05°, CC BY 4.0) | HTTP/COG range reads at `data.chc.ucsb.edu/products/CHIRPS/v3.0/` ([CHC](https://www.chc.ucsb.edu/data/chirps3)) | Daily values are disaggregated pentads (ERA5 or IMERG); **v2 production ends with December 2026 data** |
| Same, simple JSON | ClimateSERV CHIRPS (datatype 0), IMERG V07 (226/227) | Async REST jobs, ≤20 years per request ([ClimateSERV API](https://climateserv.servirglobal.net/develop-api)) | CHIRPS v3 availability unknown; jobs can be slow |
| Station truth | BMD (sold, e.g. Tk 500/item daily) or ENACTS-BMD (CC BY 4.0) | Email request ([BMD portal](https://dataportal.bmd.gov.bd/)); IRI Data Library ([preprint](https://www.preprints.org/manuscript/202012.0468)) | BMD has only 42 rain stations; ENACTS status unverified |
| ET0 and weather | Open-Meteo ERA5/ERA5-Land `et0_fao_evapotranspiration`; NASA POWER AG daily | JSON, no key ([Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api); [POWER](https://power.larc.nasa.gov/docs/services/api/temporal/daily/)) | Open-Meteo free tier is non-commercial, <10,000 calls/day ([terms](https://open-meteo.com/en/terms)) |
| Archived forecasts | **CHIRPS3-GEFS** 2001–2025; **GEFSv12 reforecast** 2000–2019 | GeoTIFF over HTTP; GRIB2 on S3 | CHIRPS3-GEFS is mean-only; GRIB2 is awkward in Node |
| Climate indices | ONI (CPC/PSL), DMI (PSL), MJO RMM (BoM) | Plain text ([PSL DMI](https://psl.noaa.gov/gcos_wgsp/Timeseries/DMI); [IRI DL RMM](https://iridl.ldeo.columbia.edu/SOURCES/.BoM/.MJO/.RMM/)) | PSL DMI listing lagged to April 2025; pre-cache |
| Soil | SoilGrids v2 REST (beta) | Point JSON ([ISRIC](https://rest.isric.org/)) | Does not capture puddled-paddy percolation; use literature ranges |
| Crop calendar / yields | RiceAtlas (CC BY 4.0); BBS yearbooks | Dataverse ([Laborte et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC5448352)); BBS PDFs | Manual PDF extraction |

Two data cautions deserve a slide in the presentation because judges and reviewers respect them. First, because CHIRPS daily values are disaggregated pentads, **daily onset dates inherit disaggregation artefacts**. Criteria should be cross-checked against IMERG Final or ENACTS-BMD, or expressed in pentads. Second, CHIRPS v2 performed well monthly in Bangladesh, but its daily performance was "not satisfactory" ([UWE repository](https://uwe-repository.worktribe.com/OutputFile/11391687)). Point-to-grid mismatch is likely the dominant bias. The paper-grade version should therefore validate against purchased BMD or ENACTS-BMD station series for the four sites.

## A seamless ensemble keeps Han's false-onset rule intact

The most defensible core method is **simulation, not a parametric onset model**. Onset is a path-dependent functional: a wet spell *and* no subsequent damaging dry spell. Simulation preserves Han's 20-day look-ahead exactly, while survival models can only approximate it. For each site and issue date, the procedure has four steps:

1. Take observed rainfall up to the issue date.
2. Append days 1–15 from calibrated forecast rainfall.
3. Extend to the end of the season with climatological continuations. These can be leave-one-year-out block or k-NN resampling of historical sequences from the same calendar window, or a first-order Markov-chain/gamma weather generator in the Richardson WGEN tradition ([Richardson 1981](https://doi.org/10.1029/WR017i001p00182)).
4. Apply the exact Dynamic 2 algorithm and the paddy water balance to each of 500–1,000 traces.

The result is an empirical onset distribution, weekly-bin probabilities, P(false onset) and the distribution of transplant dates, all from one pass. When calibrated marginals replace a raw ensemble, temporal dependence is restored with ensemble copula coupling ([Schefzik et al. 2013](https://doi.org/10.1214/13-STS443)) or the Schaake shuffle ([Clark et al. 2004](https://doi.org/10.1175/1525-7541(2004)005%3C0243:TSSAMF%3E2.0.CO;2)). This design mirrors both Han et al.'s proposed future work and the Aitken et al. insight that **verifying the full definition needs rainfall 30 days beyond the lead, so climatology must carry the dry-spell tail** ([arXiv 2603.07893](https://arxiv.org/html/2603.07893)).

Two benchmarks are mandatory. The first is **static climatology**. The second is the **evolving-expectations climatology**: a KDE onset prior conditioned on "no onset yet". Near 18°N in India, this conditioning alone lifts next-week onset probability from 9% to 42%. Aitken et al. argue it is the meaningful bar to beat ([arXiv 2603.07893](https://arxiv.org/html/2603.07893)). A discrete-time hazard model makes a cheap, transparent statistical comparator: logistic regression on season-days with a spline baseline and three or four covariates such as forecast 5-day rain minus AWS, soil water and ENSO ([Singer & Willett 1993](https://doi.org/10.3102/10769986018002155)). A Bayesian hierarchical layer pooling the four sites is a robustness add-on, not the core. With J = 4 sites, the between-site variance is weakly identified, so prior sensitivity must be reported ([Gelman 2006](https://doi.org/10.1214/06-BA117A)). AI weather models belong only as *inputs* to a low-dimensional cross-validated blend, never as end-to-end learners on roughly 160 site-seasons.

### Calibrate accumulations, not daily rain, with pooled regressions

Raw ensemble precipitation is biased and under-dispersive. The onset rule only needs wet-day occurrence and multi-day totals compared with AWS and ADS. The most robust small-sample design is therefore to post-process **3/5/6-day accumulations** with logistic or extended logistic regression on the cube-root ensemble mean. Extended logistic regression gives coherent probabilities for every threshold from one fit ([Wilks 2009](https://doi.org/10.1002/met.134)). Pool all four sites with site intercepts and fit per lead-week. Censored shifted gamma EMOS is the stronger parametric option ([Scheuerer & Hamill 2015](https://doi.org/10.1175/MWR-D-15-0061.1)), but even parametric post-processing "crucially relies on" large training sets ([arXiv 1512.04068](https://arxiv.org/abs/1512.04068v1)). Quantile mapping is the baseline, but it corrects marginals rather than skill and can inflate variance ([Maraun 2013](https://doi.org/10.1175/JCLI-D-12-00821.1)).

One inference matters for the MVP. Because CHIRPS3-GEFS is mean-only, regression trained on the 2001–2025 hindcast is precisely the tool that turns a deterministic mean into a calibrated probability. That makes a probabilistic backtest legitimate even without members. GEFSv12 members then allow a proper ensemble-versus-regression comparison for the paper.

### Verify with proper scores and respect a sample of about 160 site-years

Each forecast is one (site, year, issue date) triple, so 4 sites × ~25–40 years × ~8 issue dates yields roughly 800–1,300 forecasts. However, the **effective sample is closer to 160 site-years or fewer**, because all four sites share one monsoon. The verification protocol should use:

- **RPSS over weekly onset bins** against the evolving-expectations climatology as the pre-declared primary metric;
- the Brier score with Murphy decomposition for "onset within 7/14 days" ([Murphy 1973](https://doi.org/10.1175/1520-0450(1973)012%3C0595:ANVPOT%3E2.0.CO;2));
- CRPS on the onset-date CDF ([Gneiting & Raftery 2007](https://doi.org/10.1198/016214506000001437));
- reliability diagrams with consistency bars, pooled across sites and leads ([Bröcker & Smith 2007](https://doi.org/10.1175/WAF993.1));
- ROC AUC ([Mason & Graham 2002](https://doi.org/10.1256/003590002320603584));
- rank histograms for the rainfall ensembles;
- fair scores for small ensembles ([Ferro 2014](https://doi.org/10.1002/qj.2270)).

Every fitted quantity must be refit inside **leave-one-year-out** folds, including AWS, LWS, generator parameters, calibration coefficients and k in k-NN. A **rolling-origin** variant should also be run, training only on earlier years to mimic operations. Confidence intervals come from bootstrapping *whole years* (all sites and issue dates together) ([Politis & Romano 1994](https://doi.org/10.1080/01621459.1994.10476870)). Score differences are tested with the small-sample modified Diebold–Mariano test ([Harvey et al. 1997](https://doi.org/10.1016/S0169-2070(96)00719-4)), and secondary comparisons are controlled for false discovery rate ([Wilks 2016](https://doi.org/10.1175/BAMS-D-15-00267.1)). Han et al.'s own significance appeared only in lower yield percentiles. The team should therefore **pre-commit to tail-risk metrics**, such as P(yield or establishment below a threshold) and CVaR, rather than hoping for significant mean differences.

### Decision value is the contribution, so define the decision explicitly

The farmer faces two clocks: the nursery and seedling ageing, and field ponding. At each issue date the action is "sow nursery now / wait". Later it becomes "transplant now / wait / irrigate-to-transplant". The paddy bucket model follows Han's DSSAT settings: storage H_t = min(bund, max(0, H_{t−1} + P − ETc − percolation)), FAO-56 Penman–Monteith ET0 ([FAO-56](https://www.fao.org/4/x0490e/x0490e00.htm)), rice Kc of about 1.05–1.20, 15 cm bunds, 2 mm/day percolation and a 30 mm ponding trigger. Two additions are needed: a pre-puddling "soil soaking" requirement, without which ponding is predicted too early, and an overflow term. The bucket is defensible for the transplanting-trigger question if its 30 mm trigger dates are checked against DSSAT or AquaCrop on a subset of years. AquaCrop is documented in [Steduto et al. 2009](https://doi.org/10.2134/agronj2008.0139s).

Yield consequences come from a late-transplanting penalty function. Its only Bangladesh numbers are a preprint reporting **24–30 to 107–109 kg/ha/day** losses depending on genotype ([Research Square](https://www.researchsquare.com/article/rs-10966292)). Water-balance work in Rajshahi points to unavoidable yield risk after about 25 July, and supplemental irrigation gave up to 26% more yield in drought years ([Bangladesh Rice Journal](https://banglajol.info/index.php/BRJ/article/view/55178/38812)). Seedling-age evidence favours about 30-day seedlings for short-duration HYVs ([AGRIS](https://agris.fao.org/search/es/records/66e856e7999b0488b1ee8926)). **No peer-reviewed Bangladesh figures were found for nursery re-sowing cost, irrigation cost per mm, or the penalty for over-aged seedlings.** These must be swept as uncertain ranges, not asserted.

The outputs follow Richardson (2000). **Relative economic value curves** V(α) are computed for the binary false-onset decision across cost-loss ratios α ([Richardson 2000](https://doi.org/10.1002/qj.49712656313)). Alongside them come expected net return, CVaR at 10%, regret against perfect hindsight, and value of information against the best climatology-only strategy, all with year-bootstrap intervals. The strategies compared are:

- a fixed 15 June nursery (Han's Static 1);
- site-specific fixed dates;
- the 50 mm/3-day rule;
- evolving-expectations climatology;
- the forecast-informed system;
- perfect-knowledge Han Dynamic 2 as the upper bound.

Aitken et al. make a point the presentation should use: risk-averse farmers can gain expected utility even when observed income falls, so a single season proves little either way ([arXiv 2603.07893](https://arxiv.org/html/2603.07893)).

### Sensitivity analysis turns fragility into a publishable robustness claim

Han's 18-day shift from moving the search start shows that definition parameters dominate. Morris elementary-effects screening ([Morris 1991](https://doi.org/10.1080/00401706.1991.10484804)) should be applied to about 15 parameters:

- onset definition: search start 1 May–15 June, wet-day threshold 0.5–2.5 mm, LWS 2–5 d, AWS percentile, LDS 5–10 d, ADS multiplier, look-ahead 15–30 d;
- water balance: percolation 0.5–6 mm/day, bund 10–20 cm, ponding 20–50 mm;
- economics: penalty 20–110 kg/ha/day, α.

Sobol first- and total-order indices ([Saltelli et al. 2010](https://doi.org/10.1016/j.cpc.2009.09.018)) via SALib ([JOSS](https://doi.org/10.21105/joss.00097)) then follow on the top 5–8 parameters. The headline robustness statement would be: **"the forecast-informed strategy beats the fixed calendar in X% of the sampled parameter space."** No published Sobol or Morris analysis of agronomic onset definitions was found.

## Biruni judges reward an honest demo; reviewers reward verification and openness

The fest's weights (innovation 25, technical knowledge 25, usefulness 20, working demo 20, presentation 10) map cleanly onto the research structure. **Innovation** is the novelty table above, stated with discipline. Naming the Indian 2026 work and showing what MONSOONSENSE adds earns more credibility than claiming a world first. **Technical knowledge** comes from the replicated Han onset (with its documented inconsistencies), the seamless-ensemble idea, and a reliability diagram. **Usefulness** comes from the two-clock farmer decision, a Bangla interface, and a disclaimer that outputs are research rather than official advisories. This matters because BMD, DAE and BAMIS form the real dissemination chain, and BAMIS has had more than 6.8M views since 2019 ([WMO](https://wmo.int/media/magazine-article/agrometeorological-information-climate-resilient-agriculture-bangladesh)). The **working demo** must run with Wi-Fi off. The research notes did not cover the Biruni Science Fest's own rules, so its format and judging rubric details remain unverified beyond the weights the team supplied.

For 2027, the professional paper has three realistic homes:

- **Climate Services** (Elsevier) is the closest topical fit for forecast-to-decision work. It is fully OA with an APC of up to USD 2,350 and a waiver policy ([DOAJ](https://doaj.org/toc/2405-8807)).
- **NHESS or HESS** (Copernicus/EGU) offer a **fully automated 100% APC waiver** for corresponding authors at institutions in Research4Life-eligible countries ([Copernicus 2024](https://www.copernicus.org/news_and_press/2024-12-19_new-apc-model-more-inclusive-apc-discount-options-and-institutional-agreements-at-researchgate.html)). Bangladesh appears in Group A ([WIPO ARDI](https://www.wipo.int/en/web/ardi/eligibility)), but its LDC graduation could change this, so check the live list.
- **Frontiers in Climate** has a Climate Services section ([Frontiers](https://frontiersin.org/journals/climate/sections/climate-services)).

No professional journal has student-specific rules. An adult mentor co-author with an institutional affiliation (CIMMYT Bangladesh, BRRI, BUET IWFM or a university) materially improves both review and APC handling.

For a student venue, the **Journal of Emerging Investigators** is the credible first target. It is open to grades 6–12, costs about USD 45, and is reviewed by professional scientists. It demands a hypothesis-driven question and student-derived data, which a backtest provides ([JEI eligibility](https://emerginginvestigators.org/submissions/author-eligibility); [JEI checklist](https://emerginginvestigators.org/submissions/checklist)).

The software can go to **JOSS**, which charges no fees, but its rules now require a public repository with **more than 6 months of active history**, evidence of research use, CI/tests/docs and an AI-use disclosure. JOSS desk-rejects repositories made public just before submission ([JOSS submitting](https://joss.readthedocs.io/en/latest/submitting.html)). **The repository should go public now** so a late-2027 JOSS submission is eligible.

Competition routes for 2027 include:

- **Stockholm Junior Water Prize Bangladesh** (ages 15–20; the 2026 ceremony was 5 May, so expect a spring deadline). It fits a paddy water-balance project well ([TBS](https://www.tbsnews.net/bangladesh/hov-bangladesh-holds-bangladesh-stockholm-junior-water-prize-ceremony-2024-847726); [TBS Graduates](https://tbsgraduates.net/?p=31824)). Class 9 members under 15 should check the age rule.
- **Conrad Challenge** has a Water category; its Innovation Stage deadline is 7 Jan 2027, but only for teams that cleared Activation by 29 Oct 2026 ([Student Guide](https://conrad.spacecenter.org/wp-content/uploads/2026/08/2026-2027-Conrad-Challenge-Student-Guide-Official.pdf)).
- **Genius Olympiad** has a likely 1 March 2027 deadline ([disciplines](https://geniusolympiad.org/disciplines.html)).
- **NASA Space Apps** (October/November, run by BASIS in Bangladesh) suits the dashboard side ([Space Apps](https://www.spaceappschallenge.org/2026/)).
- **Regeneron ISEF** requires winning at an affiliated fair, and none was found for Bangladesh ([Society for Science](https://www.societyforscience.org/isef/affiliated-fair-network/)).

Reviewers in climate services expect co-production. IRI's Bangladesh work stresses that the agricultural community drove service design ([IRI](https://iri.columbia.edu/news/we-need-climate-information-bangladeshs-agriculture-community-drives-creation-of-new-climate-services)). Even a small structured feedback session with DAE/BAMIS extension officers, run with consent, strengthens the 2027 paper considerably.

## A static Next.js export runs the whole model offline in the browser

The recommended product is a **fully client-side research dashboard**. The weather generator, onset algorithm, water balance and verification metrics are written as pure TypeScript in a Web Worker and fed by pre-processed per-site data. It needs no server at runtime and is identical on a fair laptop with Wi-Fi off and on Vercel.

**Next.js 16.5 with `output: 'export'`** writes plain HTML/CSS/JS to `out/`. The dashboard needs none of the features static export disables (Server Actions, ISR, cookies, middleware/proxy), and GET route handlers marked `force-static` can emit JSON at build time ([Next.js static exports](https://nextjs.org/docs/app/guides/static-exports)). Four sites and two locales mean every route can be generated statically. Vite 8 (Rolldown, stable since March 2026) with vite-plugin-pwa 2.0 is the fallback if PWA tooling fights Turbopack ([Vite 8](https://vite.dev/blog/announcing-vite8)). Serwist 9.6 supports Next 16 through a Turbopack route-handler approach ([Serwist docs](https://serwist.pages.dev/docs/next/turbo)), but its interaction with static export is undocumented. **The fair-day primary path should not depend on a service worker**: serve `out/` from a pre-installed local static server on localhost, and treat the PWA as a second layer.

| Layer | Choice (npm latest, 4 Dec 2026) | Rationale |
|---|---|---|
| Framework | Next.js 16.5.0 static export, React 19.3.1 | Offline `out/` plus a Vercel path; fallback Vite 8.4.1 |
| Styling/UI | Tailwind 4.3.5, shadcn CLI 4.24 (Base UI default since July 2026), Motion 14 | Current mainstream ([shadcn changelog](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)) |
| i18n/fonts | next-intl 4.16 with `/en` and `/bn` static routes; Geist + Noto Sans Bengali self-hosted | Bangla UI; `Intl.NumberFormat('bn-BD')` for ০–৯ digits |
| Charts | Apache ECharts 6.1 (tree-shaken), optional Observable Plot for paper figures | Fan charts as stacked quantile bands, heatmaps, zoom ([ECharts 6](https://echarts.apache.org/handbook/en/basics/release-note/v6-feature)) |
| Maps | MapLibre GL JS 6.20 + react-map-gl 8.1 + bundled Bangladesh PMTiles (Protomaps dark) | v6 is ESM-only and **requires WebGL2** ([migration guide](https://maplibre.org/maplibre-gl-js/docs/guides/v5-to-v6-migration-guide/)); bundle glyphs and sprites locally |
| Engine | Web Worker + Comlink 4.4, seeded pure-rand, d3-array/simple-statistics | Deterministic runs; never `Math.random` |
| Data | Float32 binary + JSON manifest, or Parquet via hyparquet | About 2 MB raw for 4 sites; skip DuckDB-WASM (~36 MB wasm) |
| Tooling | pnpm 12, Biome 2.6, Vitest 5.1, Playwright 1.65, TypeScript 7.0, Zod 4.6 | TS 7 has no programmatic API until 7.1 ([TS 7.0](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/)), so run `tsc --noEmit` separately if `next build` complains |
| Pipeline | Node 26 scripts: Open-Meteo, NASA POWER, ClimateSERV, geotiff.js 3.0 COG reads | Provenance manifest with URL, version and access date |
| Hygiene | GitHub Actions CI, CITATION.cff, Zenodo DOI per release, Apache-2.0/MIT code, CC BY 4.0 data | ODbL attribution for OpenStreetMap-derived tiles |

The repository should be a pnpm workspace with three packages and the app:

- `packages/engine`: framework-free TypeScript for the RNG, generator, onset, water balance and scores, which runs in Node for Vitest and batch backtests as well as in the browser;
- `packages/pipeline`: Node fetch → Zod validation → processed data;
- `packages/data-schema`: shared types;
- `apps/web`.

Statistical fitting that is awkward in TypeScript, such as CSG-EMOS, Sobol and hierarchical models, can live in Python notebooks that export coefficients as JSON. This keeps the product Node-only while the paper uses the standard scientific stack. Several risks must be spiked before committing: Serwist with static export, Next 16.5 with TS 7 type-checking, and WebGL2 on the actual fair laptop. Keep a static PNG map and a screen recording as backups.

## A 14-day MVP, then a 2027 paper built on the same engine

The schedule has to separate what can be done honestly by 18 December from what needs months. The MVP's research claim should be modest and true: *"We reproduce Han et al.'s agronomic onset openly, convert it into a probabilistic, false-onset-aware forecast, and show in a 2001–2025 backtest how forecast-informed transplanting compares with fixed-date and climatology strategies."*

| Phase and dates | Deliverables | Done when |
|---|---|---|
| **Days 1–2 (5–6 Dec)** Spike and data | Scaffold monorepo; spike Next export + Worker + ECharts + MapLibre offline; pipeline pulls CHIRPS v3 (or ClimateSERV CHIRPS) and Open-Meteo ERA5-Land ET0 for 4 sites, 1981–2025; **test CHIRPS3-GEFS file layout and size for May–July issue dates** | Cached per-site binaries; GEFS route chosen (COG range reads, or ClimateSERV 10-day mean as fallback) |
| **Days 3–5 (7–9 Dec)** Science core | Engine: Han Dynamic 2 with LOYO-recomputed parameters, 50 mm rule, fixed dates; paddy bucket (15 cm bund, 2 mm/day, 30 mm trigger, soaking term); evolving-expectations KDE; k-NN climatological continuation; Vitest golden tests | Replicated onset table compared with Han's published means and SDs; discrepancies documented |
| **Days 6–8 (10–12 Dec)** Forecast and backtest | Pull CHIRPS3-GEFS 10/15-day totals for issue dates in mid-May to July 2001–2025 (excluding 2020); pooled logistic calibration on accumulations; seamless traces → P(onset in week k), P(false onset); strategy backtest with RPSS vs both climatologies, a reliability diagram, establishment-failure rate and a simple REV curve with swept costs | Year-bootstrap CIs computed; results stated even if skill is near climatology at longer leads |
| **Days 9–11 (13–15 Dec)** Product polish | Dashboard: Bangladesh map with 4 sites, onset fan chart, false-onset gauge, water-balance animation, strategy comparison, "what-if" sliders (search start, percolation, penalty), Bangla/English toggle, research-not-advisory disclaimer | Playwright offline smoke test passes with network disabled |
| **Days 12–13 (16–17 Dec)** Story and rehearsal | Poster/slides structured around the judging weights; novelty slide naming Han 2024 and India 2026; "what we can and cannot predict" slide; make the GitHub repository public with CITATION.cff and a Zenodo release | Two timed rehearsals; backup video and PNGs on USB |
| **18 Dec** Freeze | Build `out/`, install on the fair laptop, verify WebGL2, test Wi-Fi off | Demo runs cold from localhost |
| **Jan–Mar 2027** Paper-grade data | Purchase BMD station series or obtain ENACTS-BMD; GEFSv12 reforecast members 2000–2019 (wgrib2/eccodes preprocessing); ECMWF S2S reforecasts if accessible; forward-citation check on Han 2024; recruit a mentor co-author | Station-validated observed onset; ensemble archive assembled |
| **Mar–May 2027** Full method | CSG-EMOS vs logistic vs QM; ECC/Schaake; discrete-hazard and hierarchical comparators; optional AI-model inputs; DSSAT or AquaCrop cross-check of bucket trigger dates; Morris → Sobol sensitivity; pre-registered primary metric | Complete verification and decision-value tables with FDR control |
| **Apr–Jun 2027** Users and competitions | Structured feedback with DAE/BAMIS extension officers (consent, ethics); SJWP Bangladesh and Genius Olympiad entries; JEI manuscript | Feedback summarised; student-venue paper submitted |
| **Jul–Oct 2027** Professional submission | Climate Services or NHESS/HESS manuscript with code/data availability and Zenodo DOIs; withdrawal and irrigation-option extension as a second paper; JOSS once the repository passes 6 months public | Submitted; live 2027-season forecasts archived as an out-of-sample test |

Two parts of this plan carry the most schedule risk. The first is the CHIRPS3-GEFS download. If daily files are global GeoTIFFs rather than COGs, a one-time bulk download plus clipping is required, so it is front-loaded into days 1–2 with a ClimateSERV fallback. The second is the temptation to overclaim. If the backtest shows little skill beyond about two weeks, that **is** the finding, and it matches the Indian and Ghanaian evidence. The defensible value then lies in faster confirmation and lower false-onset exposure.

## Conclusion

The literature changes what "novel" should mean for this project. Onset definitions, S2S onset forecasts and even AI forecasts delivered to millions of farmers now exist. What does not exist is a system that keeps the false-onset criterion inside the forecast, models the nursery-and-ponding decision specific to transplanted rice, and proves its worth by backtesting decision outcomes against honest baselines at station scale. MONSOONSENSE's competitive edge is therefore methodological discipline rather than predictive ambition: as-issued archived forecasts, leave-one-year-out refitting of every threshold, the evolving-expectations benchmark, tail-risk metrics and swept economic assumptions. These are what turn a student dashboard into evidence.

The most likely publishable result is not "we predict the monsoon a month ahead". It is a quantified statement of the form **"for cost-loss ratios between A and B, forecast-informed transplanting reduces establishment failure by X relative to a fixed 15 June nursery, robust across Y% of plausible soil and onset parameters"**, together with an open re-implementation that corrects and documents the baseline it builds on. A null or modest result framed that way is still publishable. An inflated skill claim, by contrast, is the fastest route to desk rejection. The team's December demo and its 2027 paper should share one engine and one honest message, so that every improvement after the fest goes straight into the paper.
