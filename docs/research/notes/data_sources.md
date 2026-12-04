# Data Sources and Programmatic Access for MONSOONSENSE (Bangladesh monsoon onset + Aman rice water balance)

Sites: Barishal (22.70N 90.37E), Jashore (23.17N 89.21E), Rajshahi (24.37N 88.60E), Dinajpur (25.63N 88.64E). Notes current as of 2026-12-04. Pages were fetched on that date unless marked "search snippet". Anything without a cited source is in Inferences or Gaps.

## 1. Observed rainfall (CHIRPS v2/v3, ClimateSERV, IRI DL, IMERG, ERA5/ERA5-Land, MSWEP, BMD) and known Bangladesh biases

### Takeaway
CHIRPS v3.0 is now the main CHIRPS release. It covers 1981 to the present, daily at 0.05°, under CC BY 4.0, with plain HTTP files (GeoTIFF/COG/NetCDF/BIL). CHIRPS v2.0 production ends with December 2026 data, so a new system should build on v3. All four sites can be served by Node.js fetch from three free routes that need neither GEE nor Python: the CHC file server (COG range reads), the ClimateSERV REST API (async JSON jobs), and Open-Meteo's ERA5/ERA5-Land archive (JSON). BMD station data is sold, not open. Free station-like alternatives are the ENACTS-BMD gridded product and an old data.gov.bd dump that ends in 2014.

### Cited Findings
**CHIRPS v3.0**
- Coverage 1981–near present, 60°N–60°S, 0.05° land-only rainfall. Daily data come in two variants: "rnl" uses ERA5 to split pentads into days, and "sat" uses IMERG Late V07. The date label is a disaggregation convention, not a uniform observation window — [CHC CHIRPS3](https://www.chc.ucsb.edu/data/chirps3)
- Latency: Preliminary data arrive 2 days after each pentad ends (2nd, 7th, 12th, 17th, 22nd, 27th of the month). Final data are produced monthly, usually in the third week of the following month — [CHC CHIRPS3](https://www.chc.ucsb.edu/data/chirps3)
- v3.0 replaces v2.0, and v2.0 production continues through 2026 — [CHC CHIRPS3](https://www.chc.ucsb.edu/data/chirps3). The CHIRPS-GEFS page adds that December 2026 is the final month of CHIRPS2 data — [CHC CHIRPS-GEFS](https://www.chc.ucsb.edu/data/chirps-gefs)
- Changes from v2:
  - A new CHIRP3 satellite algorithm captures a wider range of rainfall values; v2 tended to underestimate temporal variance.
  - The CHPclim2 climatology (1991–2020) uses IMERG Final, gauge-undercatch-corrected normals.
  - The Legates-Willmott gauge correction is applied.
  - It uses about 4x more gauge sources.
  - Source: [CHC CHIRPS3](https://www.chc.ucsb.edu/data/chirps3)
- Files: `https://data.chc.ucsb.edu/products/CHIRPS/v3.0/`, with `daily/`, `pentads/`, `dekads/`, `monthly/` and other subfolders, in GeoTIFF, NetCDF, BIL and COG formats. Licence CC BY 4.0 — [CHC CHIRPS3](https://www.chc.ucsb.edu/data/chirps3)

**ClimateSERV API (SERVIR)**
- Base URL `https://climateserv.servirglobal.net/api/`. Endpoints: `getParameterTypes`, `getFeatureLayers`, `getClimateScenarioInfo`, `submitDataRequest` (GET/POST, returns a job UUID), `getDataRequestProgress` (0–100, or [-1] on error), `getDataFromRequest` — [ClimateSERV develop-api](https://climateserv.servirglobal.net/develop-api)
- `submitDataRequest` parameters: `datatype`, `begintime`/`endtime` as MM/DD/YYYY, `intervaltype`, `operationtype` (0 Max, 1 Min, 2 Median, 3 Range, 4 Sum, 5 Average), and an optional GeoJSON `geometry` in EPSG:4326. A request can cover at most 20 years. Responses are JSON with `data[]` entries holding `date` (d/m/y), `epochTime` and `value{op: x}` — [ClimateSERV develop-api](https://climateserv.servirglobal.net/develop-api)
- Datatype codes:
  - 0 = CHIRPS daily, 1981–near present; 90 = CHIRP.
  - IMERG: 26 = V06 Late, 91 = V06 Early, 226 = V07 Late, 227 = V07 Early, all from 2000.
  - 31/32 = CHIRPS-GEFS 10-day anomaly/mean.
  - NMME CCSM4 ensembles = 6–25; CFSv2 ensembles = 42–89.
  - The page does not mention CHIRPS v3.
  - Source: [ClimateSERV develop-api](https://climateserv.servirglobal.net/develop-api)
- An older doc page gives a different base URL, `https://climateserv.servirglobal.net/chirps/` — [ClimateSERV readthedocs](https://climateserv.readthedocs.io/en/latest/api.html) (search snippet). The R `chirps` package recommends ClimateSERV for small numbers of points (about 10) — [rOpenSci chirps](https://ropensci.github.io/chirps/reference/chirps.html) (search snippet)

**IMERG V07**
- Late run latency is about 14 h. Final run latency is about 4 months after the observation month. NASA recommends Final for research. V07 retrospective processing of Early, Late and Final was complete as of August 2024 — [Earthdata GPM_3IMERGHHL](https://www.earthdata.nasa.gov/es/data/catalog/ges-disc-gpm-3imerghhl-07) (search snippet); [GPM IMERG Final](https://gpm.nasa.gov/taxonomy/term/1417)
- The daily Late 0.1° product (GPM_3IMERGDL) is on the AWS Open Data registry under CC BY 4.0, but needs credentials — [AWS registry](https://registry.opendata.aws/nasa-gpm3imergdl/). GES DISC offers OPeNDAP — [data.nasa.gov](https://data.nasa.gov/dataset/gpm-imerg-late-precipitation-l3-1-day-0-1-degree-x-0-1-degree-v07-gpm-3imergdl-at-ges-disc-dc951)
- Daily IMERG V07 Late and Early are also served as JSON through ClimateSERV (datatypes 226/227), which avoids Earthdata login — [ClimateSERV develop-api](https://climateserv.servirglobal.net/develop-api)

**ERA5 / ERA5-Land via Open-Meteo**
- Endpoint `https://archive-api.open-meteo.com/v1/archive` — [Open-Meteo Historical Weather](https://open-meteo.com/en/docs/historical-weather-api)
- Available datasets:
  - ERA5: 0.25°, 1940–present, 5-day delay.
  - ERA5-Land: 0.1°, 1950–present, 5-day delay.
  - ECMWF IFS: 9 km, 2017–present.
  - ERA5-Ensemble: 0.5°.
  - Source: [Open-Meteo Historical Weather](https://open-meteo.com/en/docs/historical-weather-api)

**BMD and other station data**
- BMD sells data through `https://dataportal.bmd.gov.bd/` at a government rate schedule, for example Tk 500 per item for daily data. Requests go by email, under Ministry of Defence rules — [BMD data portal](https://dataportal.bmd.gov.bd/) (search snippet)
- data.gov.bd lists "Daily Rainfall Data" (licence unspecified) and a "Bangladesh climate database" for 1948–2014 (Tmax, Tmin, humidity, rain, sunshine) — [data.gov.bd daily rainfall](https://data.gov.bd/dataset/daily-rainfall-data); [data.gov.bd climate database](https://data.gov.bd/dataset/bangladesh-climate-database) (search snippets)
- ENACTS-BMD is a daily 0.05° gridded rainfall/Tmax/Tmin product for Bangladesh that blends BMD stations, under CC BY 4.0, served via the IRI Data Library. The description comes from a preprint — [Preprints.org 202012.0468](https://www.preprints.org/manuscript/202012.0468) (search snippet)
- BMD has 42 rainfall stations, unevenly distributed. BWDB runs a much denser rain-gauge network — [Nature Sci Data s41597-022-01568-z](https://www.nature.com/articles/s41597-022-01568-z) (search snippet)
- The BAMIS (DAE) rain-gauge-by-division page returned "Data not found" when checked — [BAMIS raingauge](https://bamis.gov.bd/raingauge/division) (search snippet)
- No source confirmed a "BARC climate information portal" — [search result summary](https://data.gov.bd/dataset/bangladesh-climate-database)

**Known CHIRPS / satellite biases in Bangladesh**
- CHIRPS v2.0 ranked third after GPCC and MSWEP V2.0 at monthly scale, but its daily performance was "not satisfactory" — [UWE repository](https://uwe-repository.worktribe.com/OutputFile/11391687) (search snippet)
- In the Meghna basin, gauge-adjusted products, CHIRPS included, kept systematic biases that a modified linear correction partly removed. Sparse validation gauges limit what the evaluation can show — [MDPI Remote Sens. 10(6):828](https://www.mdpi.com/2072-4292/10/6/828) (search snippet)
- A comparison of CHIRPS, TRMM, PERSIANN and CMORPH for monsoon extremes used 30 BMD stations (1998–2019) — [Preprints 202104.0585](https://www.preprints.org/manuscript/202104.0585/v1/download) (bias numbers not retrieved)
- A GSMaP evaluation used 35 BMD stations (2015–2022) — [IPWG 2024](https://www.eorc.jaxa.jp/IPWG/meetings/tokyo-2024/pdf/Session10/flash_talk/10.18_Assessment%20of%20Global%20Satellite%20Mapping%20of%20Precipitation%20Data%20for%20Rainfall%20Measurement%20in%20Bangladesh_Rafiuddin,%20M.%20M.%20Rafiuddin.pdf)

### Inferences
- **Node route for CHIRPS v3.** Node can read CHIRPS v3 COGs with HTTP range requests, for example with `geotiff.js` `fromUrl`, and read one pixel per site without downloading global files. Four sites times about 45 years of daily data is small enough to pre-cache as CSV or JSON for offline use.
- **Daily onset timing.** Because CHIRPS daily values are disaggregated pentads (by ERA5 or IMERG), daily onset dates carry disaggregation artefacts. Onset criteria should be pentad-based, or checked against IMERG Final or ENACTS-BMD.
- **IRI Data Library route (not verified this session).** The IRI DL `SOURCES/.UCSB/.CHIRPS/...` route can return point time series as CSV or JSON through its expert-mode URLs. This route should be tested.
- **MSWEP (not verified this session).** MSWEP (GloH2O) is generally distributed free for non-commercial use on request via a Google Drive link, at 0.1° and 3-hourly. Treat this as unconfirmed.

### Gaps
- Exact CHIRPS v3 daily file naming, and which subfolder holds "rnl" vs "sat", were not shown on the page. List `https://data.chc.ucsb.edu/products/CHIRPS/v3.0/daily/` directly to check.
- No quantitative CHIRPS-vs-BMD daily bias figures were retrieved for the four districts.
- MSWEP licence and access were not retrieved.
- It is unknown whether ClimateSERV has added CHIRPS v3.
- Current ENACTS-BMD period and update status are unknown.

## 2. Forecasts with historical archives (critical for honest backtesting)

### Takeaway
Two free products support a fully archived, as-issued forecast backtest over 2001–2025:
- **CHIRPS3-GEFS.** Daily 0.05° bias-corrected GEFS ensemble mean at 5/10/15-day totals, archived from January 2001 with 2020 excluded. It is mean-only.
- **GEFSv12 reforecast** (2000–2019, members on S3), joined to operational GEFS.

Open-Meteo's archives are short and do not cover full lead times:
- Historical Forecast API: stitched first hours of each run, from about 2021–2022 for most models, and 2017 for ECMWF IFS HRES.
- Previous Runs API: fixed 1–7-day leads, mostly from January 2024.
- Ensemble API: only 3 past days of members.
- Seasonal API: SEAS5/EC46 members kept only 1 month.

These suit demos, not multi-year skill claims.

### Cited Findings
**CHIRPS3-GEFS**
- Products: daily, 5-, 10- and 15-day totals; pentads at leads 0/1/2; dekad at lead 0. Built from the 16-day GEFS forecast, bias-corrected, using the GEFS 00 UTC ensemble mean for total precipitation. 0.05° GeoTIFF — [CHC CHIRPS-GEFS](https://www.chc.ucsb.edu/data/chirps-gefs)
- The archive starts January 2001, one year later than CHIRPS2-GEFS. 2020 is excluded because of a 9-month gap between the GEFSv12 reforecast and the operational forecasts. Historical inputs are the GEFSv12 Phase II reforecasts from NCEP/EMC. CHIRPS3-GEFS is now the only CHC forecast product; CHIRPS2-GEFS production ended 1 July 2026 — [CHC CHIRPS-GEFS](https://www.chc.ucsb.edu/data/chirps-gefs)
- URLs:
  - `https://data.chc.ucsb.edu/products/CHIRPS-GEFS/v3/daily/global/`
  - `.../v3/05_day/global/data/` (and `10_day`, `15_day`)
  - `.../v3/pentad_lead_N/global/data/`
  - `.../v3/dekad_lead_0/global/data/`
  - Old v2: `https://data.chc.ucsb.edu/products/CHIRPS-GEFS_precip_v12/`
  - Source: [CHC CHIRPS-GEFS](https://www.chc.ucsb.edu/data/chirps-gefs)
- ClimateSERV serves CHIRPS-GEFS 10-day mean and anomaly (datatypes 32/31), listed there as "1985–near present" — [ClimateSERV develop-api](https://climateserv.servirglobal.net/develop-api). This date conflicts with CHC's 2000/2001 start; the source of the 1985 date is unclear.

**NOAA GEFSv12 reforecast**
- Bucket `s3://noaa-gefs-retrospective` (us-east-1), no-sign-request, covering 2000–2019. Runs: 5 members daily from 00 UTC, plus 11 members once a week out to +35 days. Format GRIB2. Open use with attribution. Documentation PDF at `https://noaa-gefs-retrospective.s3.amazonaws.com/Description_of_reforecast_data.pdf` — [AWS registry](https://registry.opendata.aws/noaa-gefs-reforecast/)

**ECMWF**
- Since 1 October 2025 the whole Real-time Catalogue is CC BY 4.0. A free 25 km subset is published openly, with 9 km planned "later in 2026". The listed free datasets include Open IFS, Open AIFS, S2S, TIGGE, ERA5 and seasonal forecasts via the CDS. Bulk delivery may carry service charges — [ECMWF open data](https://www.ecmwf.int/node/29328); [ECMWF roadmap](https://www.ecmwf.int/node/29013) (search snippets)
- Suggested attribution: "...ECMWF IFS 15-day Forecast Data by ECMWF, CC BY 4.0, https://data.ecmwf.int/forecasts/" — [ECMWF](https://www.ecmwf.int/node/29497) (search snippet)

**Open-Meteo Historical Forecast API**
- Endpoint `https://historical-forecast-api.open-meteo.com/v1/forecast`. "Each run's first few hours are stitched into a continuous hourly timeseries." Full horizons require the Single Runs API — [Open-Meteo Historical Forecast](https://open-meteo.com/en/docs/historical-forecast-api)
- Start dates:
  - ECMWF IFS HRES 9 km: 2017-01-01
  - IFS 0.4°: 2022-11-07
  - IFS 0.25°: 2024-02-03
  - AIFS: 2025-02-20
  - GFS 0.11°: 2021-03-23
  - ICON: 2022-11-24
  - UKMO Global: 2022-03-01
  - JMA GSM: 2016-01-01
  - CMA GRAPES: 2023-12-31
  - BOM ACCESS-G: 2024-01-01, discontinued 2025-06-26
  - Source: [Open-Meteo Historical Forecast](https://open-meteo.com/en/docs/historical-forecast-api)

**Open-Meteo Previous Runs API**
- Endpoint `https://previous-runs-api.open-meteo.com/v1/forecast`, with variables `<var>_previous_dayN` for N = 1..7 (24–168 h before valid time). Most models are archived from January 2024; GFS 2 m temperature from March 2021; JMA from 2018 — [Open-Meteo Previous Runs](https://open-meteo.com/en/docs/previous-runs-api)

**Open-Meteo Ensemble API**
- Endpoint `/v1/ensemble` (ensemble-api.open-meteo.com), `forecast_days` up to 35. Models:
  - GFS Ensemble 0.25°: 31 members, 10 days
  - GFS Ensemble 0.5°: 31 members, 35 days
  - ECMWF IFS 0.25°: 51 members, 15 days
  - ECMWF AIFS: 51 members, 15 days
  - ICON-EPS: 40 members, 7.5 days
  - GEM: 21 members, 16 days (39 on Mondays and Thursdays)
  - MOGREPS-G: 18 members
  - Google WeatherNext 2: 64 members, 15 days
- History: "up to three days of historical data" via `past_days`. Means and spreads are kept longer in a separate Ensemble Mean API.
- Source: [Open-Meteo Ensemble](https://open-meteo.com/en/docs/ensemble-api)

**Open-Meteo Seasonal API**
- Endpoint `https://seasonal-api.open-meteo.com/v1/seasonal`. Models: ECMWF SEAS5 (up to 7 months) and EC46 (46 days); the default is seamless EC46 then SEAS5. 51 members, 36 km. "Forecasts for all 51 individual members are only kept for one month". Mean and spread are kept longer, with no stated duration — [Open-Meteo Seasonal](https://open-meteo.com/en/docs/seasonal-forecast-api)

**Open-Meteo licence and limits**
- Data are CC BY 4.0. The free tier is non-commercial only, with limits of <10,000 calls/day, 5,000/hour, 600/minute and 300,000/month, applied per IP and per application. Public research at public institutions counts as non-commercial — [Open-Meteo terms](https://open-meteo.com/en/terms)

### Inferences
- **Honest backtest design.**
  - Onset forecasts (days 1–15): use CHIRPS3-GEFS daily files for 2001–2019 and 2021–2025.
  - Probabilistic skill: use GEFSv12 reforecast members (5 daily members, 2000–2019).
  - Operational GEFS after 2020: NOAA operational GEFS on AWS (`noaa-gefs-pds`). This bucket name was not verified this session.
  - Open-Meteo Previous Runs and Historical Forecast data are only valid for 2024–2026 single-season demos.
- **Reading GEFS GRIB2 without Python.** Node can't easily decode GEFS GRIB2 without native tooling. Options are wgrib2/eccodes CLI binaries, or the `.idx` sidecar files with byte-range fetches. The 0.05° CHIRPS3-GEFS GeoTIFFs are far easier to use from Node.
- **S2S and SubX.** The ECMWF S2S database (reforecasts) is listed as free/open. Access in practice is through the ECMWF data portal or IRI DL (`SOURCES/.ECMWF/.S2S/`), which offers CSV/netCDF via URL. SubX is also on IRI DL (`SOURCES/.Models/.SubX/`). Neither path was verified this session.

### Gaps
- Whether CHIRPS3-GEFS hindcasts include individual members: the page states only the ensemble mean, so no members can be assumed.
- Daily-reforecast lead length for the 5-member GEFSv12 runs; the registry gives +35 d only for the weekly 11-member runs. The documentation PDF should be checked (the reforecast generally runs to 16 days daily).
- Open-Meteo Single Runs API archive depth was not retrieved.
- The ECMWF S2S open access URL and archive years were not confirmed.

## 3. ET0 inputs for FAO-56 Penman–Monteith (NASA POWER, Open-Meteo ERA5-Land ET0, AgERA5)

### Takeaway
NASA POWER daily point API: free JSON/CSV, no key, from 1981, AG community. Open-Meteo archive: `et0_fao_evapotranspiration` daily already computed from ERA5/ERA5-Land, from 1940/1950 with a 5-day delay. Either one alone is enough for a Node-only demo. AgERA5 needs the Copernicus CDS (account plus API) and was not verified.

### Cited Findings
- **NASA POWER request pattern:** `https://power.larc.nasa.gov/api/temporal/daily/point?parameters=...&community=AG&longitude=..&latitude=..&start=YYYYMMDD&end=YYYYMMDD&format=JSON|CSV|ASCII|NETCDF` — [POWER daily API](https://power.larc.nasa.gov/docs/services/api/temporal/daily/)
- **NASA POWER limits and coverage:** at most 20 parameters per request. Daily data run from 1981-01-01 to near real time. Time standard is LST by default, with `time-standard=UTC` available. ICASA format is AG-only. No rate limit is published, but applications repeatedly requesting the same cell may be blocked — [POWER daily API](https://power.larc.nasa.gov/docs/services/api/temporal/daily/)
- **Open-Meteo ET0:** the daily variable `et0_fao_evapotranspiration` exists (daily ET0 sum for well-watered grass) in the archive API. ERA5-Seamless combines ERA5-Land temperature and humidity with ERA5 wind and radiation — [Open-Meteo Historical Weather](https://open-meteo.com/en/docs/historical-weather-api)
- The Historical Forecast API offers reference ET0 as hourly and daily variables — [Open-Meteo Historical Forecast](https://open-meteo.com/en/docs/historical-forecast-api)

### Inferences
- **NASA POWER parameters** for the user's list: T2M_MAX, T2M_MIN, RH2M, WS2M, ALLSKY_SFC_SW_DWN, plus PRECTOTCORR. The solar parameters were historically from 1984, not 1981, but the docs page only states 1981; verify by testing a 1981 request.
- **Cross-check ET0.** Compute FAO-56 ET0 in JS from the POWER inputs, then compare with Open-Meteo `et0_fao_evapotranspiration`. Expect about 0.5° (POWER) vs 0.1° (ERA5-Land) differences in the coastal Barishal cell.
- **Open-Meteo model selection.** Open-Meteo normally selects the model with `&models=era5_land` (or `era5`, `era5_seamless`). The page parameter table did not document this, so test it.
- **AgERA5.** AgERA5 (CDS dataset `sis-agrometeorological-indicators`, 0.1°, daily, from 1979) is the gold-standard agrometeorological input for a paper. It needs CDS API access. Not verified this session.

### Gaps
- POWER latency and solar start year were not stated.
- AgERA5 coverage, licence and access were not retrieved.

## 4. Climate indices (ONI/Niño3.4, IOD/DMI, MJO RMM)

### Takeaway
All three indices are available as plain text over HTTP from NOAA CPC/PSL and BoM, and are mirrored in the IRI Data Library.

### Cited Findings
- **ONI:** CPC's ERSST v6-based ONI table is now at `https://www.cpc.ncep.noaa.gov/products/analysis_monitoring/enso/oni/v6/` — [CPC ONI change note](https://cpc.ncep.noaa.gov/products/analysis_monitoring/ensostuff/ONI_change.shtml) (search snippet). PSL also hosts ONI V2 at `https://psl.noaa.gov/data/timeseries/month/ONI/` — [PSL ONI](https://psl.noaa.gov/data/timeseries/month/ONI/)
- **ONI definition:** 3-month running mean of Niño-3.4 SST anomalies (5N–5S, 120–170W) on shifting base periods — [CPC ONI change note](https://cpc.ncep.noaa.gov/products/analysis_monitoring/ensostuff/ONI_change.shtml). A detrended Niño-3.4 text file `http://www.cpc.ncep.noaa.gov/products/analysis_monitoring/ensostuff/detrend.nino34.ascii.txt` is used by the R `rsoi` package (third-party reference) — [rsoi download-oni.R](https://rdrr.io/cran/rsoi/src/R/download-oni.R)
- **DMI:**
  - PSL page `https://psl.noaa.gov/gcos_wgsp/Timeseries/DMI/`: HadISST1.1-based, 1870–present, 1981–2010 climatology, with west, east and combined files — [PSL DMI](https://psl.noaa.gov/gcos_wgsp/Timeseries/DMI)
  - East-pole file example: `https://psl.noaa.gov/gcos_wgsp/Timeseries/Data/dmieast.had.long.data` — [IRI DL PSL DMI](https://iridl.ldeo.columbia.edu/SOURCES/.NOAA/.PSL/.DMI/.DMI-EAST)
  - PSL's monthly listing showed an end date of Apr 2025 — [PSL monthly DMI](https://psl.noaa.gov/data/timeseries/month/DMI)
- **MJO RMM:** BoM source file `http://www.bom.gov.au/climate/mjo/graphics/rmm.74toRealtime.txt` (Wheeler–Hendon RMM1/RMM2, phase, amplitude; from June 1974), mirrored at IRI DL `https://iridl.ldeo.columbia.edu/SOURCES/.BoM/.MJO/.RMM/` — [IRI DL BoM RMM](https://iridl.ldeo.columbia.edu/SOURCES/.BoM/.MJO/.RMM/) (search snippet)

### Inferences
- PSL's DMI may lag several months, which matters for a real-time IOD predictor. BoM's weekly IOD values (from its climate driver pages) may be needed for nowcasting. Not verified.
- The BoM RMM text file has been the long-standing source. It was not opened this session, and BoM website restructures have broken old URLs before, so pre-cache a copy.

### Gaps
- Live status of the BoM RMM URL and the exact CPC ONI ASCII filename were not confirmed.
- The IRI metadata for "DMI-EAST" lists a 50–70E region, which is actually the western pole. This looks like a metadata inconsistency.

## 5. Soils (SoilGrids/HWSD, SRDI)

### Takeaway
SoilGrids v2.0 has a free REST point-query endpoint, but ISRIC labels it beta and it has had pauses. Pre-fetch and cache values for the four sites. No Bangladesh SRDI open data API was found.

### Cited Findings
- Endpoint `https://rest.isric.org/soilgrids/v2.0/properties/query?lon=..&lat=..&property=clay&property=sand&depth=0-5cm&value=mean`, with OpenAPI docs at `https://rest.isric.org/soilgrids/v2.0/docs` — [ISRIC REST](https://rest.isric.org/); [soilDB fetchSoilGrids](https://ncss-tech.github.io/soilDB/reference/fetchSoilGrids.html) (search snippets)
- The API is in beta with occasional downtime. An older FAQ says the service was temporarily paused — [ISRIC FAQ](https://docs.isric.org/globaldata/soilgrids/SoilGrids_faqs_02.html) (search snippet)
- Values are scaled integers that must be converted to conventional units — [soilDB docs](https://search.r-project.org/CRAN/refmans/soilDB/html/fetchSoilGrids.html) (search snippet)

### Inferences
- SoilGrids texture and bulk density give a water holding capacity estimate through pedotransfer functions. They do not represent puddled paddy percolation, which depends on the plough pan. For the water balance, use literature percolation rates for puddled rice (about 1–5 mm/day by soil texture) as parameters, not SoilGrids-derived values.
- HWSD v2 (FAO/IIASA) is a downloadable raster plus database, with no REST API. Not verified this session.

### Gaps
- Bangladesh SRDI (Upazila Nirdeshika / land and soil resource guides) digital availability was not researched due to tool budget.
- Current SoilGrids REST uptime was not confirmed.

## 6. Rice statistics and crop calendars (BBS, BRRI, BAMIS, RiceAtlas)

### Takeaway
District Aman yields have to be scraped from BBS PDFs: the Yearbook of Agricultural Statistics plus Aman crop reports. There is no API. RiceAtlas (Harvard Dataverse, CC BY 4.0) gives sub-national planting and harvest windows for Aman.

### Cited Findings
- BBS Yearbook of Agricultural Statistics page: `https://bbs.gov.bd/site/page/3e838eb6-30a2-4709-be85-40484b0c16c6/Yearbook-of-Agricultural-Statistics` — [search result summary](https://bbs.portal.gov.bd/pages/static-pages/6922e0f6933eb65569e29564)
- The BBS portal has Aman crop tables by year from 2009-10 to 2024-25 — [BBS portal](https://bbs.portal.gov.bd/pages/static-pages/6922e0f6933eb65569e29564) (search snippet)
- A 2023 yearbook (covering 2021–2023, published June 2024) is mirrored at [opendata.mrdibd.org](https://opendata.mrdibd.org/?p=2785) (search snippet)
- News citing BBS reports Aman production of 17.36 Mt in FY26 vs 16.51 Mt in FY25. This is secondary — [UNB](https://unb.com.bd/category/Bangladesh/aman-rice-onion-and-soybean-increased-in-2025-25-bbs/199294) (search snippet)
- RiceAtlas: Laborte et al. 2017, Sci Data 4:170074, doi:10.1038/sdata.2017.74. Data on Harvard Dataverse doi:10.7910/DVN/JE6R2R, under CC BY 4.0. It gives start, peak and end of planting and harvest per season, and its paper notes Bangladesh's three seasons — [PMC5448352](https://pmc.ncbi.nlm.nih.gov/articles/PMC5448352); [ITC news](https://www.itc.nl/about-itc/scientific-departments/natural-resources/nrs-news/2017/6/218397/spatial-database-of-the-worlds-rice-production-developed-to-address-research-and-policy-questions-on-food-security); [CGSpace](https://cgspace.cgiar.org/items/55e3a976-dd81-4c91-b4e7-1dbd49f13ee4)
- BAMIS (DAE / WMO-supported agromet portal) exists at bamis.gov.bd — [WMO](https://wmo.int/node/24818); [BAMIS](https://bamis.gov.bd/raingauge/division) (search snippets)

### Inferences
- BBS district boundaries changed in the 1980s when 64 districts were created, so a yield series for Barishal, Jashore, Rajshahi and Dinajpur needs harmonisation for pre-1984 data. Not verified.
- Expect manual PDF table extraction. Budget 1–2 days for 4 districts over about 20 years.

### Gaps
- BRRI/BAMIS crop-weather calendar download formats were not retrieved.
- District-level Aman transplanting date statistics were not found.
- Exact current BBS yearbook PDF URLs were not confirmed.

## 7. Recommended stacks

### Takeaway
**15-day offline-capable demo (Node.js only, no GEE or Python):**
- CHIRPS v3 daily via COG range reads, or ClimateSERV CHIRPS datatype 0.
- Open-Meteo archive (ERA5-Land) with `et0_fao_evapotranspiration`, cross-checked against NASA POWER AG daily JSON.
- CHIRPS3-GEFS daily/5/10/15-day GeoTIFFs (2001–2025, excluding 2020) as the archived forecast for an honest onset backtest.
- ONI, DMI and RMM text files.
- SoilGrids point JSON, cached.
- RiceAtlas calendar plus hand-transcribed BBS district Aman yields.
- Cache all of it as JSON/CSV per site.

**Gold-standard paper stack:** everything in the demo stack, plus:
- BMD station data (purchased) or ENACTS-BMD.
- IMERG V07 Final.
- AgERA5.
- GEFSv12 reforecast members (2000–2019) plus operational GEFS for probabilistic verification.
- ECMWF S2S reforecasts (CC BY 4.0) for sub-seasonal onset skill.
- SEAS5 via CDS for seasonal outlooks.
- BBS yearbook series.

### Cited Findings
- CHIRPS3-GEFS archive from 2001, 2020 excluded; ensemble mean only — [CHC CHIRPS-GEFS](https://www.chc.ucsb.edu/data/chirps-gefs)
- Open-Meteo archives are short and stitched; the Previous Runs API mostly starts in 2024 — [Open-Meteo Historical Forecast](https://open-meteo.com/en/docs/historical-forecast-api); [Open-Meteo Previous Runs](https://open-meteo.com/en/docs/previous-runs-api)
- Seasonal members are kept only 1 month — [Open-Meteo Seasonal](https://open-meteo.com/en/docs/seasonal-forecast-api)
- GEFSv12 reforecast 2000–2019 on S3 — [AWS registry](https://registry.opendata.aws/noaa-gefs-reforecast/)
- ECMWF catalogue is CC BY 4.0 since October 2025 — [ECMWF](https://www.ecmwf.int/node/29328)

### Inferences
- The forecasts available as issued for 2001–2025 at all four sites without GEE or Python are CHIRPS3-GEFS GeoTIFFs and, through ClimateSERV, CHIRPS-GEFS 10-day means. Any claimed skill from Open-Meteo's archives must be limited to 2024–2026. Seasonal (SEAS5) skill claims need CDS hindcasts (1993–2016), not Open-Meteo.
- Risks for the demo:
  - ClimateSERV's async jobs can be slow.
  - SoilGrids REST may be down.
  - BoM URLs may move.
  - Pre-cache everything before the demo.

### Gaps
- Node GRIB2 decoding options were not evaluated.
- CHIRPS3-GEFS file sizes and download volume for 25 years of daily global files were not quantified. If daily files are global GeoTIFFs and not COGs, a one-time bulk download plus local clipping may be needed.
