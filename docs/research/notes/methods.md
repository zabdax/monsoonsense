# Statistical and Modelling Methods to Elevate MONSOONSENSE (probabilistic agronomic onset, paddy water balance, planting-strategy backtesting)

Scope note: notes compiled December 2026. Sources marked "(standard reference)" are canonical papers cited by DOI from the researcher's knowledge and were not re-fetched in this session; all project-specific and recent (2021-2026) findings below were checked against fetched pages or search abstracts. Where only an abstract/snippet was seen, that is stated.

---

## 0. Anchor study: Han et al. (2024) agronomic onset for Bangladesh (what MONSOONSENSE must reproduce and extend)

### Takeaway
Han, Montes, Hussain & Krupnik (2024, Climatic Change 177, DOI 10.1007/s10584-024-03736-z) is the direct baseline: 4 BMD stations, 1981-2017, a station-specific "Dynamic 2" agronomic onset, DSSAT-CERES-Rice with 15 cm bunds, 2 mm/day percolation and a 30 mm ponding trigger. They explicitly name S2S post-processing, weather generators and statistical models with GCM predictors as future work, which is exactly MONSOONSENSE's niche.

### Cited Findings
- Paper identity: Han E, Montes C, Hussain SG, Krupnik TJ (2024) "Agronomic monsoon onset definitions to support planting decisions for rainfed rice in Bangladesh", Climatic Change 177(5), open access, CC-BY — [CGSpace](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1); [IDEAS/RePEc](https://ideas.repec.org/a/spr/climat/v177y2024i5d10.1007_s10584-024-03736-z.html); [Springer DOI](https://link.springer.com/10.1007/s10584-024-03736-z)
- Stations: Barishal, Jashore, Rajshahi, Dinajpur (north-south gradient in major aman areas); daily BMD data 1981-2017; solar radiation from sunshine hours (Angstrom-type); annual rainfall 1,425-2,086 mm — [Europe PMC full text PMC11090806](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- "Dynamic 2" agronomic onset: search from 15 May; wet day >= 1 mm; onset = first wet day starting a wet spell of >= LWS days with >= AWS mm, NOT followed within the next 20 days by a dry spell of LDS days with < ADS mm. LWS = mean wet-spell length + 1 SD (4 d Barishal, 3 d others); AWS = 55, 27, 31, 34 mm (Barishal, Jashore, Rajshahi, Dinajpur); LDS = 5, 5, 6, 6 d; ADS = 19, 17, 11, 12 mm; ET0 3-4 mm/d. ADS is described as ET0 x LDS though the reported numbers don't match exactly (e.g. Barishal 15 vs 19 mm) — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Comparators: "Dynamic 1" = 3-day cumulative rain >= 50 mm (15 May-15 Aug, no false-start check); "Static 1" nursery 15 June everywhere; "Static 2" site-specific nursery dates (31 May Barishal, 5 June Jashore, 10 June Rajshahi) — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Crop model: DSSAT-CERES-Rice, cultivar BR 11, fully rainfed, bund height 15 cm, percolation 2 mm/day, puddling 1 day before transplanting, transplant when ponding reaches 30 mm and seedlings >= 21 days old; 25 plants/m2 — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Results: mean Dynamic 2 onset 30 May (Dinajpur) to 6 June (Rajshahi); interannual SD 10-15 days; 67% of Dynamic 1 onsets at Barishal fell in May (false starts); moving the search start from 15 May to 15 June shifts mean onset ~18 days. Simulated yield gains 7-9% and fewer low-yield years at the two drier sites (e.g., Jashore Dynamic 2 3,011 kg/ha vs Static 1 2,816 kg/ha), none at wetter sites; significance only at lower percentiles (Jashore 10th pct p = 0.038) — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [CGIAR summary](https://www.cgiar.org/research/publication/agronomic-monsoon-onset-definitions-to-support-planting-decisions-for-rainfed-rice-in-bangladesh)
- With irrigation available at transplanting, simulated yields did not differ distinctly between onset methods (abstract of related version) — [CGSpace](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1)
- Future work they propose: apply thresholds to bias-corrected GCM daily output; post-process ensemble S2S forecasts into probabilities; weather generators to translate S2S forecasts to daily weather; statistical models with GCM predictors; ENSO/Indian Ocean as predictability sources; supplementary irrigation; farmer practice data — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

### Inferences
- MONSOONSENSE's sample (~40 seasons x 4 sites) matches Han et al. (37 seasons x same 4 stations). Using the same stations and definition gives a clean replication-then-extension story: (1) replicate Dynamic 2 onset dates, (2) add probabilistic forecasting, (3) add decision-value analysis, (4) add uncertainty/sensitivity on thresholds — each is a contribution they did not make.
- Their significance only at lower yield percentiles signals that with n ~ 37 the mean-yield differences are hard to detect; MONSOONSENSE should pre-commit to tail/risk metrics (e.g., P(yield < X), CVaR) and paired tests.

### Gaps
- Han et al. do not report cost of false onset or a decision-value analysis; I did not read the final 47k characters of the full text (possible additional tables).

---

## 1. Probabilistic onset: weather generators vs survival models vs Bayesian hierarchical — which is most defensible?

### Takeaway
The most defensible primary approach is a **simulation-based "seamless" ensemble**: calibrated forecast rainfall for days 1-15 (or S2S to ~day 30-46), extended by climatology (k-NN/analog or Markov-chain weather generator conditioned on observed state), applying the exact onset algorithm to each trace and reading off the empirical onset-date distribution. This keeps the agronomic definition (including the 20-day false-start check) exactly intact. A **discrete-time hazard (logistic) model** is the best low-parameter complement/benchmark, and the climatology-conditioned-on-no-onset-yet ("evolving expectations") is the mandatory baseline. Full Bayesian hierarchical pooling is a worthwhile robustness layer, not the core.

### Cited Findings
**Closest published analogue (2026):**
- Aitken et al. (2026, arXiv:2603.07893, preprint, not peer-reviewed) produced probabilistic LOCAL monsoon onset forecasts for India, disseminated weekly to 38 million farmers in 13 states in 2025 via the Ministry of Agriculture — [arXiv](https://arxiv.org/html/2603.07893); companion benchmarking paper Masiwal et al. [arXiv:2602.03767](https://arxiv.org/pdf/2602.03767)
- Their onset: modified Moron-Robertson: first wet day (>= 1 mm) of first 5-day wet sequence after 1 April whose total >= local climatological 5-day wet-spell amount, not followed by a 10-day dry spell (< 5 mm) within 30 days; restricted to after Kerala onset — [arXiv](https://arxiv.org/html/2603.07893)
- "Evolving expectations" baseline: Gaussian KDE prior on historical onset dates f(x) = (1/n) sum_i N_sigma(x - d_i), Sheather-Jones bandwidth; on each forecast date, condition on "no onset yet": P(onset in week k | no onset by t) = F-mass in week k / (1 - F(t)). Example ~18N: static climatology 9% for next week vs 42% conditioned — [arXiv](https://arxiv.org/html/2603.07893)
- Blend: multinomial logistic regression over outcome bins (onset in week 1, 2, 3, 4, later) with predictors = logit of evolving-expectations probability, max predicted 5-day rain minus local threshold (AIFS and NeuralGCM), min predicted 10-day rain, plus interactions; lead-specific coefficients; leave-one-year-out CV over 2000-2024, hold-out 1965-1978 — [arXiv](https://arxiv.org/html/2603.07893)
- Skill: blend vs static climatology pooled to 4 weeks: Brier 5-10% better, RPS 20-25% better, AUC +3-5 points; week-1 BSS ~30%; evolving-expectations alone ~10 pts better than static at week 1; in 2025 ~20% Brier/RPS improvement. Notably "the evolving-expectations model loses skill with fewer training years, but the blend is largely unaffected" — [arXiv](https://arxiv.org/html/2603.07893)
- Code and forecasts archived on Zenodo DOI 10.5281/zenodo.18894299 — [arXiv](https://arxiv.org/html/2603.07893)
- Verifying the full onset definition requires rainfall 30 days beyond the lead time; AI models lack that skill, so climatological weighting handles the dry-spell tail — [arXiv](https://arxiv.org/html/2603.07893)

**Onset definitions and predictability background:**
- Moron & Robertson (2014) "Interannual variability of Indian summer monsoon rainfall onset date at local scale", Int J Climatol 34:1050-1061 (standard reference) — [DOI 10.1002/joc.3745](https://doi.org/10.1002/joc.3745)
- Moron, Robertson & Ward (2007) spatial coherence / local vs regional predictability of tropical rainfall characteristics (standard reference) — [DOI 10.1175/JCLI4291.1](https://doi.org/10.1175/JCLI4291.1)
- Sahel/West Africa agronomic onset lineage: Stern, Dennett & Garbutt (1981) "The start of the rains in West Africa", J Climatol 1:59 (standard reference) — [DOI 10.1002/joc.3370010107](https://doi.org/10.1002/joc.3370010107); Sivakumar (1988) onset predicting growing-season length, Agric For Meteorol 42:295 (standard reference) — [DOI 10.1016/0168-1923(88)90039-1](https://doi.org/10.1016/0168-1923(88)90039-1); Marteau et al. (2009) spatial coherence of monsoon onset over Sahel, J Climate 22:1313 (standard reference) — [DOI 10.1175/2008JCLI2383.1](https://doi.org/10.1175/2008JCLI2383.1)

**Weather generators / seamless blending:**
- Richardson (1981) WGEN: first-order two-state Markov chain occurrence + skewed amount distribution (standard reference) — [DOI 10.1029/WR017i001p00182](https://doi.org/10.1029/WR017i001p00182). Formulas: p01 = P(wet_t | dry_{t-1}), p11 = P(wet_t | wet_{t-1}), estimated by monthly/seasonally smoothed counts (Fourier harmonics on day-of-year); amounts ~ Gamma(k, theta) or mixed exponential f(x) = a/b1 e^{-x/b1} + (1-a)/b2 e^{-x/b2}.
- Wilks (1998) multisite Markov-chain + mixed-exponential generator (spatial correlation via correlated Gaussian deviates) (standard reference) — [DOI 10.1016/S0022-1694(98)00186-3](https://doi.org/10.1016/S0022-1694(98)00186-3)
- A first-order Markov chain with mixed exponential amounts performed well simulating rainy-day characteristics in West Africa — [search snippet, dspace.uac.bj](https://dspace.uac.bj/bitstreams/b05a5a09-af36-4464-8430-7c326da5a743/download)
- Forecast-conditioned generators ("stochastic disaggregation"): Hansen & Indeje (2004), Ines & Hansen (2006) shift generator parameters (rain frequency, mean intensity) to match forecasts, outputs feeding crop models; Han & Ines (2017, Climate Risk Management) found that conditioning on BOTH frequency and intensity distorted the distribution of seasonal totals; analog-year resampling is an alternative — [IRI course notes](https://iri.columbia.edu/~acurtis/SeasonPredictionCourseNW/course_html/module_153_lesson_333.html); [Han & Ines 2017 (DOAJ)](https://doaj.org/article/a6b6ceb7192e4c8eb59587d0211c6ab1); [Clim Res 33 (int-res)](https://int-res.com/articles/cr2007/33/c033p027.pdf) (snippet-level)
- Schaake shuffle: reorder calibrated marginal samples at each lead/site to follow the rank structure of historical observed trajectories, restoring temporal/spatial dependence (standard reference: Clark et al. 2004, J Hydrometeorol 5:243) — [DOI 10.1175/1525-7541(2004)005<0243:TSSAMF>2.0.CO;2](https://doi.org/10.1175/1525-7541(2004)005%3C0243:TSSAMF%3E2.0.CO;2)
- Ensemble copula coupling (ECC): reorder calibrated quantiles by the rank order of the raw ensemble members (standard reference: Schefzik, Thorarinsdottir & Gneiting 2013, Stat Sci 28:616) — [DOI 10.1214/13-STS443](https://doi.org/10.1214/13-STS443)
- Analog/k-NN on reforecasts (standard reference: Hamill & Whitaker 2006, MWR 134:3209) — [DOI 10.1175/MWR3237.1](https://doi.org/10.1175/MWR3237.1)

**Survival / time-to-event:**
- Discrete-time hazard: h_t = P(T = t | T >= t, x_t) with logit(h_t) = alpha_t + beta' x_t; fit as a logistic regression on person-period ("season-day") data; S(t) = prod_{s<=t}(1 - h_s), P(T = t) = h_t S(t-1). Time-varying covariates (forecast rain, soil water) enter naturally (standard references: Singer & Willett 1993 — [DOI 10.3102/10769986018002155](https://doi.org/10.3102/10769986018002155); Tutz & Schmid 2016 Springer — [DOI 10.1007/978-3-319-28158-2](https://doi.org/10.1007/978-3-319-28158-2))
- Cox PH (standard reference: Cox 1972 JRSSB) — [DOI 10.1111/j.2517-6161.1972.tb00899.x](https://doi.org/10.1111/j.2517-6161.1972.tb00899.x)
- The "evolving expectations" conditioning in Aitken et al. is exactly the survival-model conditional distribution under a covariate-free hazard — [arXiv](https://arxiv.org/html/2603.07893)

**Bayesian hierarchical pooling:**
- Weakly-informative priors for hierarchical variance parameters with few groups (half-Cauchy/half-t; important when J = 4 sites) (standard reference: Gelman 2006, Bayesian Analysis 1:515) — [DOI 10.1214/06-BA117A](https://doi.org/10.1214/06-BA117A)

### Inferences
- Recommended algorithm (implementable in Python/TS):
  1. For issue date t0 at site s: take observed rain up to t0.
  2. Days 1-15: M members from calibrated ensemble precipitation (Section 2), dependence restored by ECC (if raw ensemble) or Schaake shuffle (if calibrated marginals).
  3. Days 16 to t0+90: append climatological continuations — either (a) block/k-NN resampling of historical daily sequences from the same calendar window in other years (preserves real spell structure, zero parameters, leave-one-year-out by excluding the target year), or (b) a Markov-chain/gamma generator fitted per site with harmonics, initialized from the day-15 wet/dry state. Optionally weight resampled years by ENSO/IOD similarity (analog weighting) — test, don't assume.
  4. Apply the exact Dynamic-2 onset algorithm to each of N (e.g., 500-1000) traces -> empirical onset CDF, weekly-bin probabilities, P(false start), and directly the paddy water-balance transplant date distribution.
- Why this is most defensible: onset is a path-dependent functional (wet spell AND no subsequent dry spell); parametric survival models cannot encode the 20-day look-ahead without approximation, whereas simulation preserves it exactly and propagates into the water balance. It also mirrors Han et al.'s own proposed future work.
- Discrete-time hazard: use as a calibrated statistical benchmark with few parameters (smooth baseline alpha_t via splines, covariates: forecast max 5-day rain minus AWS, soil water, ENSO). With ~40 events per site, keep <= 3-4 covariates per site or pool sites with site intercepts.
- Bayesian hierarchical: a partial-pooling model for site-specific generator parameters (e.g., p01, p11, gamma shape) or hazard intercepts across the 4 sites is defensible as a robustness/uncertainty layer (posterior parameter uncertainty propagated into onset distribution); implement in PyMC/NumPyro; with 4 sites the between-site variance is weakly identified, so report prior sensitivity.
- Always report skill relative to BOTH static climatology and evolving-expectations climatology (the conditioned KDE), as Aitken et al. argue the meaningful bar is the latter.

### Gaps
- No published Bangladesh-specific probabilistic agronomic-onset forecast system was found; Aitken et al. is India and preprint-only.
- I did not find a head-to-head comparison of Schaake shuffle vs k-NN vs Markov-generator continuation for onset forecasting specifically.

---

## 2. Forecast calibration / post-processing of 1-15 day precipitation (South Asia)

### Takeaway
Raw ensemble precipitation is biased and under-dispersive; for a small student team the best value is (i) a **censored shifted gamma (CSG) EMOS** or (ii) **(extended) logistic regression** for threshold exceedances, trained on reforecasts with leave-one-year-out, plus simple **quantile mapping** as a baseline. South-Asian evidence is thin: one QJRMS 2024 comparison of QM vs EMOS over India.

### Cited Findings
- EMOS (non-homogeneous regression): predictive distribution parameters as linear functions of ensemble mean/spread, fitted by minimum CRPS (standard reference: Gneiting et al. 2005 MWR 133:1098) — [DOI 10.1175/MWR2904.1](https://doi.org/10.1175/MWR2904.1)
- CSG EMOS: Scheuerer & Hamill (2015) MWR 143:4578 — censored, shifted gamma distribution; mean and variance link to ensemble statistics; closed-form CRPS available (standard reference) — [DOI 10.1175/MWR-D-15-0061.1](https://doi.org/10.1175/MWR-D-15-0061.1); NOAA repository copy [noaa/14608](https://repository.library.noaa.gov/view/noaa/14608)
- Baran & Nemoda CSG EMOS significantly outperformed raw ensemble and BMA for 24 h precipitation; Scheuerer's work notes even parametric postprocessing "crucially relies on" sufficiently large training data (12 years of reforecasts) — [arXiv:1512.04068](https://arxiv.org/abs/1512.04068v1)
- BMA for precipitation: mixture of point mass at zero (logistic) + gamma on cube-root amount (standard reference: Sloughter et al. 2007 MWR 135:3209) — [DOI 10.1175/MWR3441.1](https://doi.org/10.1175/MWR3441.1); general BMA Raftery et al. 2005 — [DOI 10.1175/MWR2906.1](https://doi.org/10.1175/MWR2906.1)
- Extended logistic regression: P(y <= q | x) = Lambda(a + b*g(q) + c*x) gives coherent probabilities for all thresholds with one fit (standard reference: Wilks 2009 Meteorol Appl 16:361) — [DOI 10.1002/met.134](https://doi.org/10.1002/met.134)
- Reforecasts essential for training rare events (standard reference: Hamill, Whitaker & Wei 2004 MWR) — [DOI 10.1175/1520-0493(2004)132<1434:ERIMFS>2.0.CO;2](https://doi.org/10.1175/1520-0493(2004)132%3C1434:ERIMFS%3E2.0.CO;2)
- Quantile mapping caveats: corrects marginal distributions but is not a downscaling/calibration of forecast skill and can inflate variance (standard references: Gudmundsson et al. 2012 HESS — [DOI 10.5194/hess-16-3383-2012](https://doi.org/10.5194/hess-16-3383-2012); Maraun 2013 J Climate — [DOI 10.1175/JCLI-D-12-00821.1](https://doi.org/10.1175/JCLI-D-12-00821.1))
- South Asia: Angus et al. (QJRMS 2024) compare Quantile Mapping and EMOS for heavy monsoon precipitation over India using day-1, 12-km, 23-member NCMRWF ensemble forecasts — [NORA/NERC repository PDF](https://nora.nerc.ac.uk/537032/1/Quart%20J%20Royal%20Meteoro%20Soc%20-%202024%20-%20Angus%20-%20A%20comparison%20of%20two%20statistical%20postprocessing%20methods%20for%20heavy%E2%80%90precipitation.pdf) (search snippet only; full PDF too large to fetch, results not verified)
- Aitken et al. implicitly bias-correct by entering forecast rainfall as continuous predictors in a lead-specific multinomial logistic blend; they also Platt-scale NeuralGCM bin probabilities as a comparison — [arXiv](https://arxiv.org/html/2603.07893)
- Bangladesh: ECMWF ensemble precipitation has been operationally used for Brahmaputra/Ganges flood forecasts at 1-10 day lead (Hopson & Webster) — [ECMWF eLibrary](https://www.ecmwf.int/en/elibrary/77789-operational-short-term-flood-forecasting-bangladesh-applications-ecmwf-ensemble); BAMIS issues experimental district sub-seasonal bulletins (BMD/DAE) — [BAMIS bulletin Jul 2025](https://www.bamis.gov.bd/res/public/pages/2025/07/13/27882.pdf); SEAS5 verified for the Lower Ganges Delta including rainy-season onset/offset — [Atmosphere 2020, MDPI](https://mdpi.com/2073-4433/11/10/1041)
- Postprocessing review (standard reference: Vannitsem et al. 2021 BAMS) — [DOI 10.1175/BAMS-D-19-0308.1](https://doi.org/10.1175/BAMS-D-19-0308.1)

### Inferences
- Because the onset rule only needs (a) wet-day occurrence and (b) multi-day accumulations, the most robust small-sample option is to post-process **accumulations** (e.g., 3/5-day totals vs AWS; 5/6-day totals vs ADS) with logistic regression on ensemble-mean (cube-root transformed) per lead-week, pooled across the 4 sites with site offsets, rather than daily CSG per site. Then sample daily traces by ECC/Schaake.
- Training data: ECMWF reforecasts (11 members, 20 years, twice weekly in the S2S database) give ~20 yrs x ~8 dates in May-June per site; this is the real constraint — pool by lead-week and across sites, window ±30 days around target date.
- Point-to-grid mismatch (station vs ~0.25-1.5 deg grid) is the dominant bias in Bangladesh; QM or CSG with a site intercept handles it.

### Gaps
- No published CSG/BMA evaluation for ECMWF ensemble precipitation over Bangladesh was found.
- Angus et al. (2024) result details (which method won) not verified.

---

## 3. Verification design for small samples

### Takeaway
Use proper scores (Brier with Murphy decomposition, RPS over weekly onset bins, CRPS on the onset-date CDF), reliability diagrams with consistency bars (pooled across sites/leads because n is small), ROC AUC, rank histograms for the precipitation ensembles, leave-one-year-out (or leave-block-of-years-out) CV for every fitted step, and paired block-bootstrap/Diebold-Mariano tests on score differences — with explicit multiplicity control.

### Cited Findings
- Proper scoring rules; CRPS(F, y) = integral (F(x) - 1{y <= x})^2 dx = E|X - y| - 0.5 E|X - X'| (standard reference: Gneiting & Raftery 2007 JASA 102:359) — [DOI 10.1198/016214506000001437](https://doi.org/10.1198/016214506000001437)
- CRPS decomposition for ensembles (standard reference: Hersbach 2000 WAF 15:559) — [DOI 10.1175/1520-0434(2000)015<0559:DOTCRP>2.0.CO;2](https://doi.org/10.1175/1520-0434(2000)015%3C0559:DOTCRP%3E2.0.CO;2). For discrete onset days, CRPS reduces to the RPS over daily categories: RPS = sum_k (F_k - O_k)^2.
- Brier decomposition BS = REL - RES + UNC (standard reference: Murphy 1973 JAM 12:595) — [DOI 10.1175/1520-0450(1973)012<0595:ANVPOT>2.0.CO;2](https://doi.org/10.1175/1520-0450(1973)012%3C0595:ANVPOT%3E2.0.CO;2)
- Reliability diagram consistency bars via resampling under perfect reliability (standard reference: Bröcker & Smith 2007 WAF 22:651) — [DOI 10.1175/WAF993.1](https://doi.org/10.1175/WAF993.1)
- ROC for probabilistic forecasts (standard reference: Mason & Graham 2002 QJRMS 128:2145) — [DOI 10.1256/003590002320603584](https://doi.org/10.1256/003590002320603584)
- Rank histogram interpretation pitfalls (standard reference: Hamill 2001 MWR 129:550) — [DOI 10.1175/1520-0493(2001)129<0550:IORHFV>2.0.CO;2](https://doi.org/10.1175/1520-0493(2001)129%3C0550:IORHFV%3E2.0.CO;2)
- Small-ensemble bias in RPSS / fair scores (standard references: Weigel et al. 2007 MWR — [DOI 10.1175/MWR3280.1](https://doi.org/10.1175/MWR3280.1); Ferro 2014 QJRMS — [DOI 10.1002/qj.2270](https://doi.org/10.1002/qj.2270))
- Hypothesis tests for ensemble forecasts, resampling with temporal correlation (standard reference: Hamill 1999 WAF 14:155) — [DOI 10.1175/1520-0434(1999)014<0155:HTFEPF>2.0.CO;2](https://doi.org/10.1175/1520-0434(1999)014%3C0155:HTFEPF%3E2.0.CO;2)
- Diebold-Mariano test on loss differentials d_t = L1_t - L2_t, DM = mean(d)/sqrt(LRV/n) (standard reference: Diebold & Mariano 1995 JBES) — [DOI 10.1080/07350015.1995.10524599](https://doi.org/10.1080/07350015.1995.10524599); small-sample modified DM (standard reference: Harvey, Leybourne & Newbold 1997 IJF) — [DOI 10.1016/S0169-2070(96)00719-4](https://doi.org/10.1016/S0169-2070(96)00719-4)
- Stationary/block bootstrap for dependent data (standard reference: Politis & Romano 1994 JASA) — [DOI 10.1080/01621459.1994.10476870](https://doi.org/10.1080/01621459.1994.10476870)
- Block cross-validation for structured data (standard reference: Roberts et al. 2017 Ecography) — [DOI 10.1111/ecog.02881](https://doi.org/10.1111/ecog.02881)
- Multiple testing: Benjamini-Hochberg FDR (standard reference) — [DOI 10.1111/j.2517-6161.1995.tb02031.x](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x); field-significance/FDR in atmospheric science (standard reference: Wilks 2016 BAMS) — [DOI 10.1175/BAMS-D-15-00267.1](https://doi.org/10.1175/BAMS-D-15-00267.1)
- "Forecaster's dilemma": evaluating only on extreme events with proper scores is misleading (standard reference: Lerch et al. 2017 Stat Sci) — [DOI 10.1214/16-STS588](https://doi.org/10.1214/16-STS588)
- Aitken et al. use LOYO CV over 2000-2024 plus an out-of-period hold-out (1965-1978) and live 2025 forecasts; metrics Brier, RPS, AUC, reliability by decile; skill = 1 - score/score_clim — [arXiv](https://arxiv.org/html/2603.07893)
- Textbook coverage of all of the above: Wilks, Statistical Methods in the Atmospheric Sciences, 4th ed. (2019) (standard reference) — [DOI 10.1016/C2017-0-03921-6](https://doi.org/10.1016/C2017-0-03921-6)

### Inferences
- Verification unit: one forecast per (site, year, issue date). With 4 sites x ~40 yrs x ~8 issue dates = ~1,280 forecasts, but effective sample ~ 160 site-years and less given inter-site correlation (all 4 sites see the same monsoon). Bootstrap by **resampling years** (all sites and issue dates of a year together) to respect spatial and within-season dependence.
- CV hierarchy: leave-one-year-out for everything fitted (thresholds AWS/LWS, generator parameters, calibration coefficients, hazard model). Add a rolling-origin (train on years < y, test y) variant to show no look-ahead and to mimic operations; report both.
- Keep the number of compared strategies x metrics x sites small and declare a primary metric (e.g., RPSS of weekly onset bins vs evolving-expectations; mean relative economic value) in advance; treat others as secondary with FDR control.

### Gaps
- No Bangladesh-specific verification of S2S onset forecasts found.

---

## 4. Decision value: cost-loss, relative economic value, expected utility, regret; Bangladesh costs

### Takeaway
Use Richardson (2000) relative economic value (REV) curves for the binary "transplant now vs wait" decision, plus a simulation-based expected-utility/regret analysis where the water balance + yield penalty function produce per-season payoffs for each strategy. Bangladesh-specific cost numbers are sparse: late-transplanting penalties of ~24-109 kg/ha/day (genotype dependent, preprint) and simulation-based 7-9% yield gains at drier sites; reseeding/nursery cost figures were not found.

### Cited Findings
- Cost-loss / REV: for user with cost C of protecting and loss L, alpha = C/L; V = (E_clim - E_fcst)/(E_clim - E_perfect), with E_clim = min(alpha, s_bar) (in units of L), E_perfect = s_bar*alpha, and E_fcst = F(1-s_bar)alpha - H s_bar(1-alpha) + s_bar (s_bar = base rate, H hit rate, F false-alarm rate); for probabilistic forecasts take max V over probability thresholds (standard reference: Richardson 2000 QJRMS 126:649) — [DOI 10.1002/qj.49712656313](https://doi.org/10.1002/qj.49712656313); ensemble economic value (standard reference: Zhu et al. 2002 BAMS) — [DOI 10.1175/1520-0477(2002)083<0073:TEVOEB>2.3.CO;2](https://doi.org/10.1175/1520-0477(2002)083%3C0073:TEVOEB%3E2.3.CO;2)
- Aitken et al. decision-theory propositions: under calibration, probabilistic forecasts weakly dominate deterministic messages; calibrated forecasts incorporating shared information weakly benefit all farmers; single-season RCTs on yields generally do not estimate expected benefits; risk-averse farmers can gain expected utility even when observed income falls; number of farmers changing decisions lower-bounds number who strictly benefit — [arXiv](https://arxiv.org/html/2603.07893)
- Late transplanting penalties (Bangladesh): BRRI Rajshahi two-year trial: yield -11% at 2nd and -28% at 3rd transplanting date; genotype-specific losses 24-30 kg/ha/day (IRRI123) to 107-109 kg/ha/day (Binadhan-7) (Research Square preprint, not peer reviewed) — [Research Square rs-10966292](https://www.researchsquare.com/article/rs-10966292); Kushtia study: yield-reduction risk unavoidable when transplanted after 25 July (search snippet) — [AgEcon Search](https://ageconsearch.umn.edu/record/350223/files/admin%2C%2B33523-120419-1-CE.pdf); "late transplanting always reduces yields irrespective of cultivars" — [AgEcon Search](https://ageconsearch.umn.edu/record/276327/files/bangladesh-ag-uni-0029.pdf)
- Han et al.: dynamic onset gives +7-9% mean simulated yield and lower low-yield probability at drier sites (Jashore, Rajshahi); transplanting requires 30 mm ponding and seedlings >= 21 d; no transplanting after a cutoff (7 Sept stated; Barishal section mentions 15 Aug) — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

### Inferences
- Define the decision explicitly: at each issue date, action a in {sow nursery now, wait}; later {transplant now, wait, irrigate-to-transplant}. Payoff per season = price x Yield(transplant date, water stress) - costs (nursery reseeding if seedlings die/overage, irrigation pumping mm x cost/mm, labour). Yield(transplant date) can be a piecewise-linear penalty (e.g., 0 before an optimal window end, then b kg/ha/day with b ~ 25-110 kg/ha/day sensitivity range from the preprint) or taken from DSSAT/ORYZA runs.
- Report: (1) REV curve V(alpha) for alpha in (0,1) for the "false onset" event; (2) expected net return and CVaR_10% per strategy; (3) regret = payoff(perfect-hindsight best date) - payoff(strategy); (4) value of information = E[payoff | forecast strategy] - E[payoff | best climatology-only strategy] with bootstrap CI over years.
- Costs must be treated as uncertain inputs and swept (Section 5) given absent Bangladesh numbers.

### Gaps
- No peer-reviewed Bangladesh figures found for: cost of re-sowing an aman nursery, seedling age penalty beyond 21-30 days, irrigation cost per mm (shallow tubewell diesel/electric) at transplanting. Recommend sourcing from BRRI/BBS cost-of-production reports or farmer surveys; state as assumption ranges.

---

## 5. Sensitivity / uncertainty analysis without leakage

### Takeaway
Use Morris elementary effects for screening (cheap, ~10-20 trajectories x (k+1) runs) and Sobol first/total-order indices (Saltelli/Jansen estimators) for the 5-8 most influential parameters, all via SALib; calibrate any thresholds strictly inside the LOYO training folds.

### Cited Findings
- Morris (1991) one-at-a-time elementary effects EE_i = [f(x + Delta e_i) - f(x)]/Delta; mu* (mean |EE|) and sigma (standard reference) — [DOI 10.1080/00401706.1991.10484804](https://doi.org/10.1080/00401706.1991.10484804); improved mu* (standard reference: Campolongo et al. 2007) — [DOI 10.1016/j.envsoft.2006.10.004](https://doi.org/10.1016/j.envsoft.2006.10.004)
- Sobol indices: S_i = V[E(Y|X_i)]/V(Y), S_Ti = E[V(Y|X_~i)]/V(Y); Saltelli/Jansen estimators with N(k+2) runs (standard reference: Saltelli et al. 2010 CPC 181:259) — [DOI 10.1016/j.cpc.2009.09.018](https://doi.org/10.1016/j.cpc.2009.09.018)
- SALib Python library (standard references) — [JOSS DOI 10.21105/joss.00097](https://doi.org/10.21105/joss.00097); SALib 2.0 — [DOI 10.18174/sesmo.18155](https://doi.org/10.18174/sesmo.18155)
- Han et al.: changing search start date 15 May -> 15 June shifted mean onset ~18 days — demonstrates strong sensitivity to definition parameters — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

### Inferences
- Parameter set for GSA (with ranges): onset — search start (1 May-15 June), wet-day threshold (0.5-2.5 mm), LWS (2-5 d), AWS (percentile of wet spell totals 50-80th), LDS (5-10 d), ADS (ET0 x LDS x 0.5-1.5), look-ahead window (15-30 d); water balance — percolation (0.5-6 mm/d), bund height (10-20 cm), ponding threshold (20-50 mm), Kc (1.05-1.2), initial storage; economics — late penalty (20-110 kg/ha/day), alpha. Outputs: mean onset, P(false start), strategy ranking, REV.
- Report whether the strategy ranking is robust (e.g., fraction of Sobol samples where forecast-informed beats fixed-calendar) — this is a strong publishable robustness statement.
- Leakage rules: thresholds derived from climatology (AWS, LWS) must be recomputed excluding the test year; calibration coefficients fit only on training years; any hyperparameter tuning (k in k-NN, bandwidth) nested inside the training fold.

### Gaps
- No published Sobol/Morris analysis of agronomic onset definitions was found.

---

## 6. Rice field water balance: ET0, Kc, percolation, model choice

### Takeaway
A daily bucket model H_t = min(bund, max(0, H_{t-1} + P_t - ETc_t - SP_t)) (overflow above bund height as runoff) with FAO-56 Penman-Monteith ET0 (or Hargreaves fallback), Kc for rice, and seepage+percolation 1-3 mm/d for puddled clay/loam (sensitivity to ~5 mm/d) is defensible because Han et al. themselves parameterize DSSAT with 2 mm/d percolation, 15 cm bunds and a 30 mm ponding trigger; validate it against DSSAT/AquaCrop on a subset.

### Cited Findings
- FAO-56 Penman-Monteith: ET0 = [0.408 Delta (Rn - G) + gamma (900/(T+273)) u2 (es - ea)] / [Delta + gamma (1 + 0.34 u2)]; Hargreaves fallback when only temperature available; crop coefficients for rice Kc_ini 1.05, Kc_mid 1.20, Kc_end 0.90-0.60 (standard reference: Allen et al. 1998, FAO Irrigation & Drainage Paper 56) — [FAO-56](https://www.fao.org/4/x0490e/x0490e00.htm)
- Han et al. DSSAT settings: bund 15 cm, percolation 2 mm/d, 30 mm ponding + seedling >= 21 d, ET0 3-4 mm/d during the season — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Percolation ranges: review figures of 0.2-2.1 mm/d in puddled soils vs 0.6-2.5 mm/d non-puddled; field-scale rainfed lowland 0-3 mm/d; Indian conventionally puddled fields up to ~15-37 mm/d (outlier, light soils); puddling cut percolation >70% in one soil but negligibly in another — [search summary, AGRIS "Puddling Influence on Soil, Rice Development, and Yield"](https://agris.fao.org/search/en/records/65de40667c7033e84bea4bf2); [serialsjournals](https://serialsjournals.com/abstract/52745_36.pdf); [ICRISAT, Agric Water Manag 96 (2009)](https://oar.icrisat.org:443/339/1/AgriWatMang96_12_1705-1714_2009.pdf) (abstract/snippet level)
- NE Thailand rainfed lowland: downward flow 0-3 mm/d from clayey to sandy soils when connected to groundwater, up to 5 mm/d on low-clay soils when disconnected; lateral flow higher on sandier soils (Tsubo et al. 2007, Plant Prod Sci) — [DOAJ](https://doaj.org/article/bd253528c5e2458fa1dc686fd8c5981f)
- Bangladesh: BAU 2023 study — plow pan in rice-rice rotation had bulk density 1.53 g/cm3 and lowest hydraulic conductivity 17.56 cm/day (snippet; no mm/d percolation reported) — [J-STAGE / search summary](https://www.jstage.jst.go.jp/article/jssoilphysics/66/0/66_47/_article/-char/en)
- Alternatives: AquaCrop (FAO; water-driven, canopy cover, supports paddy/bund) (standard reference: Steduto et al. 2009 Agron J) — [DOI 10.2134/agronj2008.0139s](https://doi.org/10.2134/agronj2008.0139s); DSSAT CERES-Rice (standard reference: Jones et al. 2003 Eur J Agron) — [DOI 10.1016/S1161-0301(02)00107-7](https://doi.org/10.1016/S1161-0301(02)00107-7); ORYZA (IRRI) lowland rice model with explicit puddled-field water balance (standard reference, IRRI) — [IRRI ORYZA](https://www.irri.org/oryza)
- Rice water-loss framework (standard reference: Bouman et al. 2007, "Rice and water", Adv Agron 92:187) — [DOI 10.1016/S0065-2113(04)92004-4](https://doi.org/10.1016/S0065-2113(04)92004-4)

### Inferences
- Bucket is defensible for the transplanting-trigger question (a threshold on ponded depth over a few weeks) because yield-response is not required; justify by (a) matching Han's DSSAT parameters, (b) showing the 30 mm trigger date from the bucket vs DSSAT agrees on a subset of years, (c) Sobol on percolation/bund showing which conclusions are robust.
- Include pre-puddling soil-saturation phase (soil must wet up — e.g., 100-200 mm "land soaking" requirement before ponding) as a parameter; ignoring it biases ponding too early.
- Add runoff overflow when H > bund height, and optional evaporation-only (Kc ~1.05) pre-transplant.
- For yield consequences, either couple to AquaCrop (Python port "AquaCrop-OSPy") or use a date-penalty function; state clearly which.

### Gaps
- Bangladesh soil-specific measured percolation values (mm/d) for Barishal/Gangni/Ishurdi/Ruhea series not found; the "1-5 mm/d clay to 25-30 mm/d sandy" rule-of-thumb sometimes attributed to Bouman/Tuong could not be verified in this session.
- AquaCrop-OSPy citation not verified.

---

## 7. Large-scale predictors: ENSO, IOD, MJO/BSISO and Bangladesh onset

### Takeaway
There is modest, region-specific evidence that ENSO and IOD phases shift Bangladesh onset (earlier in negative phases, later in positive), and BSISO is the main sub-seasonal predictability source (skill ~3 weeks in good models), but no Bangladesh-specific quantified onset-skill study was found. Treat ENSO/IOD as optional covariates/analog weights, tested via cross-validation, not as assumed predictors.

### Cited Findings
- Montes et al. (2021, Atmospheric Science Letters): Bangladesh monsoon onset/withdrawal 1981-2018; onset earlier during negative ENSO and IOD phases, later in positive; withdrawal earlier in El Nino phase; both ENSO and IOD "can be potentially used as sources of predictability" over specific regions — [DOAJ](https://doaj.org/article/be6bf0c95f7e4a9fb5a2c8112d3301ea); [NORCE repository](https://norceresearch.brage.unit.no/norceresearch-xmlui/handle/11250/2979527) (abstract-level)
- Earlier precipitation study: Bangladesh annual/monsoon rainfall showed no significant ENSO correlation; IOD correlated only with western-region monsoon rainfall — [search summary of 2017 study; agris](https://agris.fao.org/search/en/records/690c7b77e36ca628435fd319) (snippet; attribution uncertain)
- BSISO: primary source of S2S predictability in boreal summer; GFDL S2S BSISO skill to ~22 days (correlation 0.5) — [NOAA repository](https://repository.library.noaa.gov/view/noaa/57985/noaa_57985_DS1.pdf); APCC operational BSISO products using ECMWF data since 2013 — [ECMWF Newsletter 173](https://www.ecmwf.int/node/20491); dynamical models poorly predict MISOs — [Springer Clim Dyn s00382-016-3264-7](https://link.springer.com/article/10.1007/s00382-016-3264-7)
- BSISO indices (standard reference: Lee et al. 2013 Clim Dyn 40:493) — [DOI 10.1007/s00382-012-1544-4](https://doi.org/10.1007/s00382-012-1544-4); RMM MJO index (standard reference: Wheeler & Hendon 2004) — [DOI 10.1175/1520-0493(2004)132<1917:AARMMI>2.0.CO;2](https://doi.org/10.1175/1520-0493(2004)132%3C1917:AARMMI%3E2.0.CO;2)
- S2S project database (standard reference: Vitart et al. 2017 BAMS) — [DOI 10.1175/BAMS-D-16-0017.1](https://doi.org/10.1175/BAMS-D-16-0017.1)
- IMD's Kerala onset forecast has little correlation with local onset elsewhere in India — [arXiv Aitken et al.](https://arxiv.org/html/2603.07893)

### Inferences
- With ~40 years, an ENSO effect explaining e.g. 10% of onset variance would yield r ~ 0.3, barely significant at n = 40 (critical r ~ 0.31 at 5%); so likely underpowered per site — pool sites in a hierarchical model, or use ENSO/IOD only via analog-year weighting in the climatological tail and show its CV skill.
- BSISO state at issue date (Lee et al. index from reanalysis OLR/U850) is a plausible hazard-model covariate for weeks 2-4; the dynamical forecast likely already contains this information for weeks 1-2.

### Gaps
- No quantitative ENSO/IOD/BSISO onset-skill numbers for the 4 MONSOONSENSE stations; Montes et al. effect sizes not verified (abstract only).
- No Bangladesh-specific ECMWF S2S precipitation/onset verification found.

---

## 8. Recent ML / AI weather models (2020-2026): useful with small samples?

### Takeaway
Use AI weather models only as **inputs** (forecast rainfall features) to a low-dimensional, cross-validated statistical blend — the Aitken et al. design — not as end-to-end learners. Gradient boosting/deep learning trained directly on ~160 site-seasons of onset outcomes is not advisable.

### Cited Findings
- Aitken et al. (2026) blend AIFS (deterministic, ECMWF) and NeuralGCM (30-member ensemble) rainfall with the evolving-expectations prior via multinomial logistic regression; blend beat all fixed-weight multimodel ensembles in CV; blend skill robust to fewer training years — [arXiv](https://arxiv.org/html/2603.07893)
- AI weather models: GraphCast (standard reference: Lam et al. 2023 Science) — [DOI 10.1126/science.adi2336](https://doi.org/10.1126/science.adi2336); GenCast probabilistic ensemble (standard reference: Price et al. 2025 Nature 637:84) — [DOI 10.1038/s41586-024-08252-9](https://doi.org/10.1038/s41586-024-08252-9); NeuralGCM (standard reference: Kochkov et al. 2024 Nature) — [DOI 10.1038/s41586-024-07744-y](https://doi.org/10.1038/s41586-024-07744-y); ECMWF AIFS (standard reference: Lang et al. 2024) — [arXiv:2406.01465](https://arxiv.org/abs/2406.01465); AIFS-CRPS ensemble — [arXiv:2412.15832](https://arxiv.org/abs/2412.15832)
- FuXi-S2S reported to extend skillful MJO prediction from 30 to 36 days vs ECMWF S2S — [arXiv 2312.09926](https://arxiv.org/html/2312.09926v2)
- Neural-network postprocessing works when training data are large (standard reference: Rasp & Lerch 2018 MWR) — [DOI 10.1175/MWR-D-18-0187.1](https://doi.org/10.1175/MWR-D-18-0187.1); Scheuerer's CSG notes need for large training sets even for parametric methods — [arXiv:1512.04068](https://arxiv.org/abs/1512.04068v1)

### Inferences
- Practical: AIFS ENS and AIFS single forecasts are published as open data by ECMWF; historical re-runs initialized from ERA5 are needed for training (Aitken et al. did this). For a student team, the S2S database (ECMWF reforecasts) is lower effort than running AI models; optionally add one AI model run from ERA5 for 2000-2024 May-July if GPU is available.
- If ML is used, restrict to gradient boosting on the precipitation post-processing step (many site-day samples), with monotonic constraints and LOYO CV, never on the 160 onset outcomes directly.

### Gaps
- No evaluation of AI weather models' precipitation skill specifically over Bangladesh found; Masiwal et al. (2026) benchmarking details not read.

---

## 9. Recommended methodology stack (synthesis for ~40 seasons x 4 sites)

### Takeaway
Replicate Han et al. Dynamic-2 onset -> build evolving-expectations climatology (KDE + survival conditioning) as the baseline -> post-process ECMWF S2S reforecast precipitation with logistic/CSG regression pooled across sites -> generate seamless traces (calibrated days 1-15/46 + leave-year-out k-NN climatological continuation, ECC/Schaake for dependence) -> apply onset algorithm + bucket water balance per trace -> verify with RPSS/BSS/CRPS/reliability/AUC vs both climatologies under LOYO + rolling-origin -> decision value via REV curves, expected return, CVaR and regret -> Morris/Sobol robustness on onset, water-balance and cost parameters.

### Cited Findings
- Each component's source is cited in Sections 0-8: Han et al. 2024 — [Springer DOI](https://link.springer.com/10.1007/s10584-024-03736-z); Aitken et al. 2026 — [arXiv](https://arxiv.org/html/2603.07893); Scheuerer & Hamill 2015 — [DOI](https://doi.org/10.1175/MWR-D-15-0061.1); Clark et al. 2004 — [DOI](https://doi.org/10.1175/1525-7541(2004)005%3C0243:TSSAMF%3E2.0.CO;2); Richardson 2000 — [DOI](https://doi.org/10.1002/qj.49712656313); Gneiting & Raftery 2007 — [DOI](https://doi.org/10.1198/016214506000001437); Saltelli et al. 2010 — [DOI](https://doi.org/10.1016/j.cpc.2009.09.018); FAO-56 — [FAO](https://www.fao.org/4/x0490e/x0490e00.htm)

### Inferences
- Tooling (Python): numpy/scipy (gamma/CSG fits, minimize CRPS), statsmodels (logistic, discrete hazard), scikit-learn (k-NN), properscoring or scoringrules (CRPS), xskillscore (Brier/RPS/rank hist), SALib (Morris/Sobol), PyMC/NumPyro (hierarchical), pyet or custom FAO-56 PM. TypeScript can host the operational forecast/simulation loop; do the statistical fitting in Python and export coefficients as JSON.
- Publishable contributions (ordered): (1) first probabilistic agronomic-onset forecast for Bangladesh with honest skill vs evolving-expectations baseline; (2) decision-value of forecast-informed transplanting under explicit cost-loss/regret with uncertainty; (3) global sensitivity showing robustness of strategy ranking to onset-definition and soil parameters.
- Small-sample discipline: pool across sites for all regressions (site intercepts), cap predictors, nested LOYO, year-block bootstrap CIs, pre-registered primary metric, FDR across secondary comparisons.

### Gaps
- Bangladesh economic parameters (reseeding cost, irrigation cost/mm, rice price) and soil-specific percolation remain the largest unresolved inputs; plan to source from BRRI/BBS/DAE or treat as swept ranges.
