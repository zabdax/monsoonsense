# Agronomic monsoon onset, false onset and forecast-informed planting decisions for rainfed rice: literature and gaps for positioning MONSOONSENSE

Compiled 4 December 2026. Every claim has a URL. "Verified" means read in full text or the publisher/repository record during this session. "Snippet" means taken from a search-engine summary only, not checked against full text. Anything inferred is in the Inferences subsections.

---

## Q1. Han et al. (2024): verified details

### Takeaway
Han, Montes, Hussain and Krupnik (Climatic Change 177:77, 2024) are a USDA-ARS and CIMMYT team. Their funders include Columbia's ACToday project, but no author is at IRI or IRRI. They used 1981–2017 BMD station data at the same four sites MONSOONSENSE uses: Barishal, Jashore, Rajshahi and Dinajpur. They built a rule-based agronomic onset with site-specific wet-spell and dry-spell parameters, then evaluated it with DSSAT CERES-Rice for BR11 under fully rainfed conditions. The yield gains were small and only partly significant. They list S2S forecasting of onset as future work. I found no peer-reviewed follow-up that does this as of December 2026.

### Cited findings
**Bibliographic details (verified)**
- Citation: Han E, Montes C, Hussain SG, Krupnik TJ (2024). "Agronomic monsoon onset definitions to support planting decisions for rainfed rice in Bangladesh". *Climatic Change* 177(5): 77. doi:10.1007/s10584-024-03736-z. Received 10 Oct 2023, accepted 25 Apr 2024, published online 13 May 2024. — [Europe PMC full text](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [CGSpace record](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1); [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11090806/)
- Affiliations:
  - Eunjin Han (corresponding author): USDA-ARS Adaptive Cropping Systems Laboratory, Beltsville MD. She was earlier at IRI Columbia; that is my background knowledge, not verified here.
  - Carlo Montes: CIMMYT, Texcoco.
  - Sk. Ghulam Hussain: CIMMYT, Dhaka.
  - Timothy J. Krupnik: CIMMYT, Dhaka.
  - No author is affiliated with IRRI or IRI. — [Europe PMC full text](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Funding:
  - USAID Climate Services for Resilient Development (CSRD) South Asia.
  - BMGF/USAID CSISA.
  - CGIAR CCAFS "Big Data for Climate Smart Agriculture".
  - CGIAR initiatives on Resilient Aquatic Food Systems (RAqFS), Asian Mega-Deltas (AMD) and TAFSSA.
  - Columbia World Projects ACToday. — [Europe PMC full text](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [CGSpace](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1)
- Data availability: "on reasonable request" from E. Han, so the code and data are not public. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Precursor: CCAFS Working Paper (2019), "On the Utility of Agronomic Monsoon Onset Definitions for Rainfed Aman Rice in Bangladesh". Its snippet reports mean onsets of 2–10 June with SDs of about two weeks. — [CGSpace 10568/106020](https://cgspace.cgiar.org/handle/10568/106020); [WP PDF](https://cgspace.cgiar.org/server/api/core/bitstreams/ab446361-a1ea-4e11-b72d-9bd96e9d0658/content)

**Data (verified)**
- Source: BMD station data, 1981–2017. Fig. 3 is labelled 1981–2016, a minor internal inconsistency.
- Variables: daily rainfall, Tmax/Tmin, sunshine hours, relative humidity and wind.
- Solar radiation: estimated from sunshine hours with the Angström model.
- Stations:
  - Barishal: 22.70N, 90.37E
  - Jashore: 23.18N, 89.16E
  - Rajshahi: 24.36N, 88.65E
  - Dinajpur: 25.65N, 88.67E
- Annual rainfall across the four stations is 1,425–2,086 mm. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

**ET0 (verified)**
- Method: FAO-56 Penman–Monteith (Allen et al. 1998).
- The text gives two different averaging windows: 1 Mar–31 May in one place and 15 May–31 Oct in another. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

**Onset parameters (Table 1, verified; computed over 15 May–31 Oct)**

| Site | ET0 (mm/d) | LWS (d) | AWS (mm) | LDS (d) | ADS (mm) |
|---|---|---|---|---|---|
| Barishal | 3 | 4 | 55 | 5 | 19 |
| Jashore | 3 | 3 | 27 | 5 | 17 |
| Rajshahi | 4 | 3 | 31 | 6 | 11 |
| Dinajpur | 4 | 3 | 34 | 6 | 12 |

- How the parameters were set:
  - LWS: mean wet-spell length (days ≥1 mm) plus 1 SD.
  - AWS: mean rainfall in qualifying wet spells.
  - LDS: mean dry-spell length plus 1 SD.
- Onset rule: the first wet day on or after 15 May that starts a wet spell of at least LWS days with at least AWS mm, and is not followed within 20 days by a dry spell of LDS days with less than ADS mm. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- The paper defines ADS as LDS × mean ET0, but the table values do not match that formula (Rajshahi would be 6×4 = 24 mm, not 11 mm). The derivation of AWS for Barishal (55 mm) is also unclear. Re-check the original before reusing these numbers. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Four definitions were compared:
  - "Dynamic 1": 3-day cumulative rainfall ≥50 mm between 15 May and 15 Aug, following Balwinder-Singh et al. 2019. It has no dry-spell check.
  - "Dynamic 2": the agronomic rule above.
  - "Static 1": a fixed 15 June nursery date (1 Ashar).
  - "Static 2": normal onset dates from Stiller-Reeve et al. (2015): Barishal 31 May (proxied from Chandpur), Jashore 5 Jun, Rajshahi 10 Jun. A figure caption gives 5 Jun for Rajshahi. Dinajpur has no Static 2 date. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Sensitivity to search start date (mean DOY, SD in brackets):

| Search start | Barishal | Dinajpur | Jashore | Rajshahi |
|---|---|---|---|---|
| 15 May | 156 (14) | 150 (14) | 152 (14) | 157 (13) |
| 1 Jun | 164 (9) | 163 (8) | 164 (10) | 169 (10) |
| 15 Jun | 172 (7) | 172 (7) | 172 (6) | 174 (8) |

  The onset definition is highly sensitive to the start of the search window. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

**DSSAT setup (verified)**
- Model: CERES-Rice; the version is not stated.
- Cultivar: BR11, with coefficients from Hussain et al. 2014.
- Soil series: Barishal, Gangni, Ishurdi and Ruhea.
- Crop management: 25 plants/m², 20 cm row spacing, 3 cm transplant depth.
- Water: bund height 15 cm, percolation 2 mm/day, puddling one day before transplanting.
- Transplanting trigger: seedlings at least 21 days old and at least 30 mm ponded water from rain.
- Nutrients: urea N 28 kg/ha × 3 splits; P 20 kg/ha and K 35 kg/ha.
- Fully rainfed, 36 seasons per site.
- The transplanting cutoff is stated inconsistently: "September 7 (DOY 207)" in Methods versus 15 Aug (DOY 227) in the results. DOY 207 is actually 26 July.
- Validation against BIHS 2015 survey data was weak: simulated transplanting was earlier than surveyed, and Dinajpur yields fell outside the survey range. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

**Results (verified)**
- Mean simulated yields (kg/ha), Dynamic 1 / Dynamic 2 / Static 1 / Static 2:
  - Barishal: 2909 / 2840 / 2773 / 2793
  - Jashore: 2820 / 3011 / 2816 / 2803
  - Rajshahi: 2764 / 2523 / 2459 / 2542
  - Dinajpur: 3998 / 4054 / 3941 / –
  — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- The abstract says yields increase "up to 7–9%" and the probability of low yields falls at the two drier sites. There was no gain at the two wetter sites. Gains came mainly from earlier transplanting, which avoided drought when the monsoon ended early. — [CGSpace abstract](https://cgspace.cgiar.org/items/130c0e22-09ae-4d0e-882b-82bd906c68a1)
- Statistical significance was patchy:
  - Barishal and Dinajpur: no significant differences.
  - Jashore: Dynamic 2 beat Static 1 at the 10th percentile (p = 0.038).
  - Rajshahi: Dynamic 1 beat Static 1 at the 25th percentile (p = 0.028). The mean difference had p = 0.061.
  — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Site findings:
  - In Rajshahi, the agronomic Dynamic 2 did worse than the simple 50 mm rule. The authors say the 6-day dry-spell rule is "too strict".
  - In Dinajpur, half of Dynamic 2 onsets came before 20 May, which they call too early.
  - Rajshahi had no transplanting at all in 1982, 1991 and 2006. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- Farmer practice: nurseries are made in mid-to-late June, and farmers wait for the first significant rain before transplanting 25–30-day-old seedlings. — [CGIAR summary](https://www.cgiar.org/research/publication/agronomic-monsoon-onset-definitions-to-support-planting-decisions-for-rainfed-rice-in-bangladesh)

**Stated limitations and future work (verified)**
- Limitations:
  - Only four stations.
  - Fixed soil and fertilizer inputs.
  - No irrigation scenarios.
  - Sensitivity tested only for the search start date.
  - Parameters are poorly tuned for Rajshahi and Dinajpur.
  - Farmer constraints are not modelled: labour, tidal flooding at Barishal, and preference for local varieties.
- Future work:
  - Apply bias-corrected daily GCM output to compute onset directly.
  - Post-process S2S ensembles into probability-of-exceedance onset products.
  - Use weather generators to turn probabilistic S2S forecasts into daily scenarios.
  - Build statistical onset models using GCM predictors.
  - Add irrigation scenarios and cost-benefit analysis.
  - Forecast monsoon withdrawal as well as onset.
  - Cited predictability sources: Kelley et al. 2020 on wet/dry spells and Montes et al. 2021 on ENSO and the Indian Ocean.
  — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

### Inferences
- The "7–9%" headline appears to compare a dynamic definition with Static 2. From Table 2:
  - Jashore: Dynamic 2 vs Static 2 = +7.4%; Dynamic 2 vs Static 1 = +6.9%.
  - Rajshahi: Dynamic 1 vs Static 2 = +8.7%; Dynamic 1 vs Static 1 = +12.4%.
  - Rajshahi: Dynamic 2 vs Static 2 = −0.7%. So at Rajshahi the agronomic definition itself did not beat the static baseline.
  - This means the "drier sites" are Jashore and Rajshahi. MONSOONSENSE should not repeat the 7–9% figure as "agronomic onset gives +7–9%" without this caveat.
- Han et al. is an observation-based (perfect-knowledge) hindcast. The onset date is known only after the 20-day dry-spell look-ahead has passed, so it is not forecast-informed. Real-time decision value is therefore untested.
- The "30 mm ponding" in the brief is the transplanting trigger. Bund height is 15 cm. MONSOONSENSE should describe its water balance in these terms.

### Gaps
- I could not confirm the DSSAT version or the exact ADS derivation. A figure-level check of false-onset frequency is also still needed.
- Follow-ups 2024–2026: two searches ([search 1](https://ideas.repec.org/a/spr/climat/v177y2024i5d10.1007_s10584-024-03736-z.html)) found no peer-reviewed paper by Han, Montes or Krupnik that implements S2S-based agronomic onset forecasts for Bangladesh. This is absence of evidence from search only. Check Google Scholar "cited by" before submission.

---

## Q2. Forecasting monsoon onset for Bangladesh and South Asia at S2S timescales

### Takeaway
Bangladesh-specific evidence on onset predictability is thin. ENSO and IOD modulate onset and withdrawal (Montes et al. 2021). Seasonal totals show low-to-modest skill, while wet- and dry-spell counts are more predictable (Kelley et al. 2020). BMD issues only a qualitative national onset statement. The state of the art for South Asia is now the 2025–2026 University of Chicago and Berkeley AI-weather-model work for India. It gives skilful probabilistic local onset forecasts at 1–15 days, but near-climatology skill at 16–30 days, and it has no crop or economic-value evaluation.

### Cited findings
- **Montes et al. (2021).** "Interannual variability of monsoon onset and withdrawal in Bangladesh", *Atmospheric Science Letters* 22(11).
  - Authors: Montes, Acharya, Stiller-Reeve, Kelley and Hassan (BMD).
  - Data: gridded rainfall, 1981–2018.
  - Onset is earlier in negative ENSO and negative IOD phases. Withdrawal has a clearer ENSO link.
  - ENSO and IOD are proposed as "potential" predictability sources for parts of Bangladesh. — [NORCE repository](https://norceresearch.brage.unit.no/norceresearch-xmlui/handle/11250/2979527); [DOAJ](https://doaj.org/article/be6bf0c95f7e4a9fb5a2c8112d3301ea)
- **Kelley et al. (2020).** *Theoretical and Applied Climatology*.
  - Authors include Acharya, Montes, Krupnik, Mannan and Hassan.
  - JJAS total-rainfall hindcasts have only low-to-modest skill. Dry- and wet-spell counts are predicted more robustly (snippet). — [Springer](https://link.springer.com/10.1007/s00704-020-03202-7)
  - The weak ENSO teleconnection limits seasonal skill in Bangladesh (snippet). — [NOAA repository](https://repository.library.noaa.gov/view/noaa/57985/noaa_57985_DS1.pdf)
- **BMD practice.** BMD declares a national onset date: 11 Jun in 2026 and around 25–26 May in 2025. Its long-range bulletins give qualitative delay outlooks, for example "a week late" in 2026, attributed to El Niño. June 2026 rainfall was 29.4% below normal (news reports). — [Daily Star 2026 onset/June](https://www.thedailystar.net/news/environment/weather/news/hotter-weather-below-normal-rainfall-likely-bangladesh-june-4188891); [Daily Star "monsoon may arrive a week late"](https://www.thedailystar.net/news/environment/weather/news/monsoon-may-arrive-week-late-met-office-4188086); [Daily Star 2025](https://www.thedailystar.net/environment/weather/news/monsoon-sets-light-moderate-rain-likely-across-parts-country-3907766)
- **ENACTS Bangladesh.** BMD was the first ENACTS implementation outside Africa, with maprooms in the IRI Data Library. — [Columbia State of the Planet](https://news.climate.columbia.edu/?p=77282); [PreventionWeb](https://www.preventionweb.net/news/view/66571)
  - IRI's generic historical "Onset" maproom computes onset on the fly from a user-defined definition, gives a probability-of-exceedance plot, and returns missing when the criteria are not met. Instances exist for Vietnam (ACToday) and ICPAC. — [IRI Vietnam Onset maproom](https://iridls3.iri.columbia.edu/maproom/ACToday/Vietnam/Agriculture/Historical/Onset.html); [ICPAC onset maproom](https://iridls3.iri.columbia.edu/maproom/Agriculture/Historical_Onset/ICPAC_Eq_Onset.html)
  - These maprooms are historical and climatological, not forecasts.
- **Stolbova et al. (2016), "tipping elements".** *GRL* 43: 3982–3990. Stolbova, Surovyatkina, Bookhagen and Kurths.
  - Predicts onset over the Eastern Ghats about 2 weeks ahead and withdrawal about 6 weeks ahead, using critical transitions in near-surface temperature and humidity. — [PIK PDF](https://www.pik-potsdam.de/members/kurths/recent-selected-publications/Stolbovaetal.2016.pdf); [EurekAlert](https://www.eurekalert.org/news-releases/500580)
  - Self-reported success rates are 84% for onset and 74% for withdrawal (2018 slides). I found no independent peer-reviewed verification. The method is for central India, not Bangladesh. — [ICTS slides](https://www.icts.res.in/sites/default/files/dcs2018-2018-06-26-Elena-Surovyatkina.pdf)
- **India seasonal onset prediction.** A season-ahead ISM onset prediction paper exists ([PMC5660256](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5660256/)).
  - ISM onset has an interannual SD of about 10 days. Some models show skill (Prodhomme et al. 2015, snippet). — [HAL](https://hal.sorbonne-universite.fr/hal-01118146/file/Prodhomme_2014_Oceanic_factors.pdf)
  - Moron and Robertson (2014) define local onset from 1° IMD gridded rainfall for 1901–2004. Many indices give similar dates but differ in their relation to circulation (snippet via citing paper). — [Springer citing paper](https://link.springer.com/10.1007/s00382-018-4536-1)
  - The journal details for Moron & Robertson 2014 (*Int. J. Climatol.* 34: 1050–1061) are from memory and were not verified here.
- **Masiwal et al. (2026).** arXiv:2602.03767, 3 Feb 2026. University of Chicago and UC Berkeley, including Kremer, Boos and Hassanzadeh. "Decision-oriented benchmarking… Indian monsoon".
  - Onset definition: a modified Moron–Robertson local onset. Onset is the first wet day of the first 5-day spell exceeding the local climatological 5-day threshold. The standard "no 10-day dry spell (<5 mm) in the next 30 days" criterion is dropped because it cannot be verified within the forecast lead. Instead the search starts after the median Kerala onset (2 June), which the authors say cuts false onsets by about 74% but cannot detect onsets before 2 June.
  - Spatial scale: about 10 grid cells at 4°×4° over the core monsoon zone.
  - Models: IFS, AIFS, FuXi, GraphCast, GenCast, FuXi-S2S and NeuralGCM.
  - 2025 results:
    - At 1–15 days, onset MAE was 2.3–2.5 days versus 6 for climatology.
    - At 1–15 days, the NeuralGCM ensemble had BSS 18%, RPSS 19% and AUC 0.96 (climatology 0.94).
    - At 16–30 days, skill is close to climatology: BSS 4.7% and RPSS −1.3%. AIFS MAE was 6.8 days, worse than climatology's 6.
  - The models are overconfident.
  - There is no crop model, economic-value analysis or farmer survey. — [arXiv HTML](https://arxiv.org/html/2602.03767); [abs](https://arxiv.org/abs/2602.03767)
- **Aitken et al. (2026).** arXiv:2603.07893, 9–10 Mar 2026. "Designing probabilistic AI monsoon forecasts to inform agricultural decision-making".
  - Blends AI weather models with an "evolving farmer expectations" Bayesian climatology for first-occurrence events.
  - Proposes a decision-theory framework for heterogeneous farmers.
  - No quantified economic value appears in the abstract. — [arXiv](https://arxiv.org/abs/2603.07893)
- **India 2025 deployment.** The Ministry of Agriculture and University of Chicago sent weekly AI onset forecasts, up to 4 weeks ahead, to 38 million farmers in 13 states. The forecasts blended NeuralGCM, ECMWF AIFS and IMD rainfall history. The project says the forecasts anticipated the 20-day stall in 2025; this claim is self-reported. — [Google blog](https://blog.google/technology/research/indian-farmers-monsoon-prediction/); [UChicago](https://climate.uchicago.edu/news/artificial-intelligence-is-helping-indian-farmers-adapt-to-climate-change-forecast-accurately-predicting-an-unusual-monsoon-season-reached-38-million/); [Berkeley](https://news.berkeley.edu/2025/09/16/ai-revolutionizes-weather-prediction-to-help-farmers-in-india/)
- **Extended-range forecasts to crop yield (India).**
  - Kharagpur, West Bengal: CERES-Rice was driven by disaggregated IMD/IITM extended-range (ERFS) forecasts. Hindcast mode covered 1985–2008 and real-time mode 2009–2015. Yield variability was predicted "efficiently", with skill improving as the season advanced.
  - That study forecasts yield, not planting-date decisions. — [Springer TAC 2017](https://link.springer.com/article/10.1007/s00704-017-2232-4); [UCAR record](https://impacts.ucar.edu/en/publications/prediction-of-kharif-rice-yield-at-kharagpur-using-disaggregated-/)

### Inferences
- No published, verified skill assessment exists for S2S forecasts of a field-scale agronomic onset (Han-type definition) in Bangladesh. The Indian AI work is the methodological frontier, but:
  - it is at 4° resolution;
  - it drops the false-onset criterion;
  - it covers India's core monsoon zone, not the Bengal delta;
  - it has no crop or decision-value evaluation.
- A realistic skill expectation for MONSOONSENSE, by analogy to India: useful probabilistic skill at 1–15 days, marginal skill at 16–30 days. Station-scale skill will likely be lower than 4° box skill. This is an inference.

### Gaps
- BAMIS (Bangladesh Agro-Meteorological Information System, DAE/BMD) products: not verified. My search returned no BAMIS pages, so whether BAMIS issues any onset or transplanting advisory is unconfirmed.
- RIMES, CCAFS and IMD ERF onset products for Bangladesh: not verified.
- Moron & Robertson (2014): only verified through citing papers.

---

## Q3. Probabilistic onset forecasts and false-onset risk elsewhere, and whether anyone has combined S2S forecasts with agronomic onset and evaluated decision value

### Takeaway
The false-onset and onset-definition literature for the Sahel and East Africa is mature: Marteau, Laux, Mugalavai, Lodoun and Waongo. Probabilistic S2S and seasonal onset forecasting is established for the Greater Horn of Africa and West Africa. Operational planting-date decision tools exist (TAMSAT-ALERT and One Acre Fund). However, none of the sources found combines all of these: S2S or medium-range ensembles, an agronomic onset with a false-onset criterion, a crop or water-balance model, and backtested decision value (economic value curves, establishment failure, yield) for transplanted rainfed rice.

### Cited findings
**Sahel and West Africa**
- **Marteau et al. (2011).** *Agricultural and Forest Meteorology* 151(10): 1356–1369. Southwest Niger, pearl millet.
  - Field survey 2004–2009, 10 villages.
  - 73% of 1551 sowings were made during or just after a 2-day wet spell of at least 10 mm.
  - Onset and sowing dates were strongly correlated (r = 0.82–0.95).
  - About 22% of sowings failed, mostly because of post-onset dry spells. The dry-spell threshold differs between versions: ≥7 days, >9 days or >10 days.
  - SARRA-H simulations put the yield-maximising sowing date about 6 days after the observed mean. — [IRD record](https://www.documentation.ird.fr/hor/fdi:010053889); [HAL](https://hal.archives-ouvertes.fr/hal-00584850); [EGU2011](https://meetingorganizer.copernicus.org/EGU2011/EGU2011-3289-1.pdf)
- **Lodoun et al. (2013/2014), Burkina Faso.** Linear discriminant analysis of May–July rainfall variables separates real from false onsets. It predicts the onset type correctly in at least 3 of 5 cases. — [IRI PDF](https://iri.columbia.edu/~alesall/pubslist/lodoun_tac2013_online.pdf)
- **Laux, Kunstmann and Bárdossy (2008).** *International Journal of Climatology* 28: 329–342. Fuzzy-logic onset definitions with plant-physiological criteria for the Volta basin. — [KIT](https://publikationen.bibliothek.kit.edu/220073675/3815342)
- **Waongo (2015).** PhD thesis. Fuzzy rule-based planting date definitions and genetic-algorithm planting-date optimisation with the GLAM crop model, Burkina Faso. — [Augsburg PDF](https://opus.bibliothek.uni-augsburg.de/opus4/files/3280/PhD_MWaongo.pdf)
- **Agoungbome et al. (2023).** *Agronomy* 13(1): 167. AquaCrop shows that sowing right after the first rains raises water-stress risk; optimal sowing falls in mid-June to July depending on zone. A 2025 TU Delft thesis covers "false start" and "safe sowing windows". — [MDPI](https://mdpi.com/2073-4395/13/1/167); [TU Delft](https://repository.tudelft.nl/file/File_f047a2fd-c2ea-4fe7-b660-eaed15836502)
- **Regional onset prediction for West Africa.** Augsburg/KIT work exists. Some S2S models beat climatology for onset more than 3 weeks ahead (snippet). Real-time 2020–21 S2S skill was higher over the Sahel, with skill out to 3–4 weeks. — [Augsburg](https://opus.bibliothek.uni-augsburg.de/opus4/frontdoor/index/index/year/2019/docId/52293); [Atmosphere 2025, doi:10.3390/atmos16091072](https://doi.org/10.3390/atmos16091072)
- **Thompson, Wainwright, Hirons and Woolnough (2024).** *Frontiers in Climate* 6: 1441647. Ghana, GCRF African SWIFT testbed.
  - Forecasts: ECMWF S2S (CY45R1), 51 members, quantile-mapped against TAMSAT, tested in real time in 2020.
  - Three onset definitions, including the Ghana Meteorological Agency's operational "3DAY": >20 mm in 3 days and no 10-day dry spell within 30 days.
  - Key finding: forecasts "could not predict onset in advance". They could confirm onset about 1–2 weeks after the trigger, instead of the 30 days needed from observations alone.
  - There was no quantitative decision-value or yield analysis, and uptake was not studied. — [Frontiers](https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full)
  - This is directly relevant to MONSOONSENSE. S2S value may lie in confirming or rejecting a false onset faster, not in predicting the onset date.
- **Farmer response.** In northern Ghana, higher forecast probabilities do not necessarily lead farmers to act. — [WUR](https://edepot.wur.nl/537622)

**East Africa**
- **Mugalavai et al. (2008).** *Agricultural and Forest Meteorology* 148(6): 1123–1135. Onset, cessation and length of growing season for western Kenya, using a soil-water-balance onset. — [IRI PDF](https://iri.columbia.edu/~ousmane/print/Onset/Mugalavaietal08_AgForestMet.pdf)
- **Greater Horn of Africa probabilistic onset from multi-model long-range ensembles.** *Climate Dynamics* (2024). OND onset is skilful; MAM and JJAS forecasts are late-biased with minimal skill. Improvement over climatological onset is up to 10% in BSS (snippet). — [Springer](https://link.springer.com/article/10.1007/s00382-023-07085-y)
- **Black et al. (2023).** *Frontiers in Climate* 4. TAMSAT-ALERT planting-date decision support tool.
  - Advisory criteria: a probability above 0.8 that top-10 cm soil moisture exceeds a threshold over 15 days, plus a climatological WRSI criterion.
  - Calibrated with more than 30,000 farm observations from One Acre Fund.
  - Optimal-time planting was associated with +7–10% yield, and up to +20% for late planters. This is observational, not randomised.
  - An SMS trial with over 300,000 farmers made farmers 20% more likely to plant in the window.
  - There was no formal economic analysis, and the paper does not use the term "false start". — [Frontiers](https://www.frontiersin.org/articles/10.3389/fclim.2022.993511)
- **Southeast Africa.** A machine-learning onset preprint benchmarks against SEAS5 (not peer-reviewed). — [Preprints.org](https://www.preprints.org/manuscript/202609.2732)

**India and Southeast Asia**
- **India false starts.** False onsets followed by dry spells of a week or more force resowing (ICAR *Indian Farming*). — [ICAR epubs](https://epubs.icar.org.in/index.php/IndFarm/article/download/131366/48713/344598)
- **Indonesia.** Moron, Robertson and Boer (2008), *Journal of Climate*.
  - Seasonal predictability lies mostly in onset date, not in rainfall within the season.
  - False starts in eastern Indonesia can cause up to four replantings. — [IRI PDF](https://iri.columbia.edu/~awr/TP/Indonesia/Papers/MoronRobertsonBoer_JCL08.pdf)
- **Philippines and Indonesia.** ENSO gives seasonal skill for onset and duration. — [APN](https://www.apn-gcr.org/wp-content/uploads/2022/03/10.30852_sb.2015.8.pdf)
- **SEAS5 + WOFOST rice yield forecasts, mainland Southeast Asia.** Several planting dates were tested; the system is seasonal, not S2S. — [ResearchGate](https://www.researchgate.net/publication/380255471_Skill_of_rice_yields_forecasting_over_Mainland_Southeast_Asia_using_the_ECMWF_SEAS5_ensemble_prediction_system_and_the_WOFOST_crop_model)
- **WeRise (IRRI/Japan).** A web tool that combines seasonal prediction with a crop model to recommend sowing dates for rainfed rice in Indonesia. — [NARO/FFTC PDF](https://www.naro.go.jp/english/laboratory/niaes/files/fftc-marco_book2019_329.pdf)
- **Seasonal forecasts with a weather generator and AquaCrop** for transplanting decisions in a nutrient-deficient paddy. — [ScienceDirect](https://www.sciencedirect.com/science/article/abs/pii/S0378377421003383)

### Inferences
- What is NOT novel:
  - agronomic or false-onset-aware onset definitions;
  - probabilistic onset forecasts from S2S ensembles;
  - crop-model evaluation of fixed versus dynamic planting rules;
  - planting-date decision tools in general.
- What appears open:
  - Wrapping an ensemble onset forecast in an explicit decision rule.
  - Backtesting that rule over hindcasts with a crop or water-balance model.
  - Reporting forecast value (relative economic value or cost-loss curves, establishment-failure rate, yield distribution) against climatology, a fixed date, the BMD date and a perfect-onset benchmark.
  - Doing this for transplanted rice, where the relevant failures are nursery and seedling age plus ponding, not seed germination failure.
- The Ghana finding (S2S confirms onset 1–2 weeks after it occurs but does not predict it) and the Indian 16–30 day result are a strong prior. MONSOONSENSE's realistic contribution is "faster, risk-aware confirmation plus false-onset risk", not "month-ahead onset prediction".

### Gaps
- I found no paper reporting relative economic value or cost-loss curves for onset-based planting advisories in any region during this session. That is search-based absence and needs a targeted check. Candidates: MacLeod/ECMWF work on Ethiopia and Kenya; Vellinga et al. 2013 on West African onset.
- Sultan's work on optimal sowing and seasonal forecasts in the Sahel (for example Sultan et al. 2005/2010), Laux's onset forecast verification, and Gbangou's Ghana participatory onset forecasts were not retrieved.

---

## Q4. Aman transplanting window risks in Bangladesh

### Takeaway
There is plenty of agronomic evidence that late transplanting reduces Aman yields and that seedling age matters, with roughly 25–35-day seedlings optimal for modern HYVs. In Rajshahi and the Barind tract, establishment-period rainfall deficits create a need for supplemental irrigation, and one water-balance study puts unavoidable yield risk after 25 July. Quantified per-day penalties for modern varieties (BRRI dhan49, dhan87 and others) were not found in this session. Most evidence is local field trials in Bangladeshi journals.

### Cited findings
- **Seedling age.** BAU Mymensingh trial with BRRI dhan49 and other short-duration Aman varieties at 20, 25, 30 and 35-day seedlings. 30-day seedlings gave the highest grain yield and harvest index. — [AGRIS](https://agris.fao.org/search/es/records/66e856e7999b0488b1ee8926)
- **Photoperiod-sensitive varieties.** BR11, BR22, BR23 and Nizersail showed the greatest per-day yield reduction in BR11 when transplanted after 30 September. These varieties tolerate 45–60-day seedlings. — [AGRIS](https://agris.fao.org/search/zh/records/6471f3f577fd37171a71a250)
- **General statement.** Late transplanting always reduces yields regardless of cultivar (snippet, older Bangladesh study). — [AgEcon](https://ageconsearch.umn.edu/record/276327/files/bangladesh-ag-uni-0029.pdf)
- **CROPWAT analysis of T. Aman.** Transplanting on 30 July needed one supplemental irrigation in Jashore and Rajshahi. Early transplanting needs less irrigation than late. — [Springer/BMC, doi:10.1186/s40068-021-00239-z](https://dx.doi.org/10.1186/s40068-021-00239-z)
- **Rajshahi water-balance study.** Yield risk is "totally unavoidable" for transplanting after 25 July; the window is about 5–25 July (snippet). Supplemental irrigation gave up to 26% more yield in drought years. Farmers hesitate to install pumps because of cost. — [Bangladesh Rice Journal](https://banglajol.info/index.php/BRJ/article/view/55178/38812); [AGRIS](https://agris.fao.org/search/en/records/64745b2a542a3f9f03b49f47)
- **Barind practice.**
  - About 25% of Aman water requirement now comes from groundwater (snippet).
  - BMDA provides supplementary irrigation on demand. — [BSS 2018](https://wp.bssnews.net/?p=70661)
  - Direct-seeded rice is promoted for Aman in drought-prone areas. — [BSS 2025](https://www.bssnews.net/agriculture-news/331441)
- **Han et al. (2024) failure cases.**
  - Late Static-1 transplanting failed at Jashore in 1994 and caused water stress at Dinajpur in 1993.
  - Rajshahi had seasons with no transplanting at all.
  - Barishal 2012 failed under every definition. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)

### Inferences
- The decision problem for transplanted Aman has two clocks: nursery sowing and seedling ageing on one hand, and field ponding on the other. False onset therefore costs ageing seedlings and possibly a re-sown nursery, not lost seed in the field. This structure is underrepresented in the Sahel literature and only partly represented in Han et al. (fixed ≥21-day rule, with no seedling-age penalty).

### Gaps
- I found no meta-analysis or per-day yield-penalty function for modern Aman varieties after mid-July or August. BRRI annual reports likely contain one but were not retrieved.
- I found no quantified farmer-level false-onset loss data (nursery re-sowing frequency) for Bangladesh.

---

## Q5. Candidate research gaps for MONSOONSENSE, with evidence, and claims that would NOT be novel

### Takeaway
The defensible novelty is in combining forecast skill with decision value at farm scale. The approach would use ensemble S2S or medium-range onset forecasts (including AI weather models), with a false-onset-aware agronomic definition at the Han et al. sites, a daily field water balance, and seedling-age dynamics. It would be backtested over hindcasts as a strategy comparison with economic and establishment-risk metrics. Inventing a new onset definition or "using S2S for onset" would not be novel on its own.

### Cited findings and gap claims (evidence for each)
1. **No forecast-informed, real-time evaluation of agronomic onset in Bangladesh.** Han et al. use observed rainfall with a 20-day look-ahead and list S2S onset probabilities as future work. Searches found no follow-up. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
2. **No study keeps the false-onset (post-onset dry spell) criterion inside the forecast.** The Indian AI benchmark drops the 30-day dry-spell criterion because of lead-time limits. Ghana work shows S2S can only confirm onset after the fact. MONSOONSENSE could forecast the joint probability P(onset AND no damaging dry spell within N days) from ensemble members. — [arXiv 2602.03767](https://arxiv.org/html/2602.03767); [Thompson et al. 2024](https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full)
3. **No backtested decision value (cost-loss, relative economic value, establishment failure) for onset-based planting advisories.**
   - The Indian work has no crop or economic analysis.
   - TAMSAT-ALERT reports only observational yield differences.
   - Ghana work gives only a qualitative decision tree. — [arXiv 2602.03767](https://arxiv.org/html/2602.03767); [Black et al.](https://www.frontiersin.org/articles/10.3389/fclim.2022.993511); [Thompson et al.](https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full)
4. **No strategy comparison for transplanted rice with nursery and seedling-age dynamics.** Han et al. use a fixed ≥21-day seedling rule and 30 mm ponding, with no seedling-age penalty. They also report that their agronomic definition underperformed at Rajshahi. The Sahel literature concerns direct-sown millet and maize. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [Marteau et al.](https://www.documentation.ird.fr/hor/fdi:010053889)
5. **Station-scale validation in the Bengal delta.** The Indian AI onset skill is at 4° boxes and excludes Bangladesh. Ghana work flags 1.5° as too coarse. — [arXiv 2602.03767](https://arxiv.org/html/2602.03767); [Thompson et al.](https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full)
6. **Re-tuning the definitions.** This means recomputing the Han et al. parameters with updated BMD or ENACTS data beyond 2017 and testing robustness to the search start date and to the inconsistent ADS formula. It extends existing work rather than being new; frame it as a "reproducible, open re-implementation", since Han et al.'s data is "on request". — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
7. **Withdrawal and late-season drought jointly with onset.** Han et al. attribute gains to avoiding drought when the monsoon ends early and list withdrawal forecasting as future work. Montes et al. 2021 show withdrawal has a clearer ENSO link. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [NORCE](https://norceresearch.brage.unit.no/norceresearch-xmlui/handle/11250/2979527)
8. **Irrigation-option value as a strategy.** This means comparing "wait for onset" with "transplant early plus supplemental irrigation" using forecasts. Han et al. did not model irrigation; Barind studies show supplemental irrigation gives up to 26% gains but farmers hesitate over cost. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [AGRIS](https://agris.fao.org/search/en/records/64745b2a542a3f9f03b49f47)

### Claims that would NOT be novel (avoid or cite)
- Agronomic, farmer-relevant onset definitions for Bangladesh: Han et al. 2024; Stiller-Reeve et al. 2015, BAMS, a survey of about 1,200 rural respondents. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML); [Stiller-Reeve handle](https://hdl.handle.net/1956/10188)
- Dynamic versus static planting dates in DSSAT for Aman at these four sites. — [Europe PMC](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC11090806/fullTextXML)
- ENSO and IOD influence on Bangladesh onset and withdrawal. — [NORCE](https://norceresearch.brage.unit.no/norceresearch-xmlui/handle/11250/2979527)
- Probabilistic S2S onset forecasts in general, in Ghana, the Greater Horn of Africa and India. — [Thompson et al.](https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full); [Clim Dyn GHA](https://link.springer.com/article/10.1007/s00382-023-07085-y); [arXiv](https://arxiv.org/html/2602.03767)
- AI weather models for monsoon onset delivered to farmers (India 2025). — [Google blog](https://blog.google/technology/research/indian-farmers-monsoon-prediction/)
- False-onset concept and dry-spell criteria (Sahel, India, Indonesia). — [Marteau](https://www.documentation.ird.fr/hor/fdi:010053889); [Moron et al. 2008](https://iri.columbia.edu/~awr/TP/Indonesia/Papers/MoronRobertsonBoer_JCL08.pdf)
- Planting-date decision support tools using soil-moisture forecasts (TAMSAT-ALERT). — [Black et al.](https://www.frontiersin.org/articles/10.3389/fclim.2022.993511)
- Extended-range forecasts driving CERES-Rice in eastern India (Kharagpur). — [Springer](https://link.springer.com/article/10.1007/s00704-017-2232-4)

### Inferences
- Suggested one-line positioning: "The first forecast-informed, false-onset-aware probabilistic agronomic onset system for transplanted rainfed rice in Bangladesh, evaluated by multi-decade hindcast backtesting of planting strategies with a daily field water balance and decision-value metrics, against fixed-date, BMD, and perfect-knowledge (Han et al.-style) benchmarks."
- Reviewers will likely compare MONSOONSENSE with Masiwal/Aitken et al. 2026. Pre-empt this by stressing:
  - station scale;
  - the joint false-onset probability;
  - nursery and seedling-age state;
  - crop or water-balance decision value.

### Gaps
- I did not confirm whether CIMMYT, ACToday or BMD have unpublished or operational S2S onset products for Bangladesh (2024–2026). Contact the authors or check BAMIS directly.
- Scopus and Google Scholar "cited by" for Han et al. 2024 were not checked; a forward citation check is still needed.
