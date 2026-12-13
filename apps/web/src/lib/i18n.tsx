"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const en = {
  brand: "MonsoonSense",
  tagline: "Monsoon onset & planting-decision intelligence",
  navOverview: "Overview",
  navObservatory: "Observatory",
  navForecast: "Onset Forecast",
  navDecision: "Decision Lab",
  navValidation: "Validation",
  navMethods: "Methods",
  navFindings: "Findings",
  navFarmer: "Farmer Portal",
  landFarmer: "Farmer? This week's planting advice",
  findTitle: "What 45 years of hindcasts say",
  findBody:
    "Six results from re-running every season from 1981 to 2025 as if it were happening live. Every number is out of sample and comes with a 90% interval from resampling whole years.",
  kReadiness: "skill of the field-readiness forecast over climatology (Brier)",
  kReadinessHint: "all sites, every sowing day 15 May – 15 Jul",
  kEnso: "extra onset skill from adding ENSO + IOD to the analogs (RPSS)",
  kWorseOff:
    "farmer types made worse off: one broadcast message → their own probability",
  kWorseOffHint: "144 types: field × variety × usual date × risk attitude",
  kTrends: "significant 45-year trends (p < 0.05)",
  kTrendsHint: "about 1 expected by chance",
  pooled: "All sites",
  mEnsemble: "Water-state ensemble",
  mAnalog10: "10 nearest analogs",
  f1Title: "1 · The decision-relevant forecast: will the field be ready?",
  f1Body:
    "We verify P(the field ponds while seedlings are 21–45 days old and the crop then establishes), on every sowing day, against what that sowing day really produced. Reference: how often that calendar day worked in other years.",
  f1Note:
    "Knowing how wet the field is today carries the skill. Choosing analog years by recent rainfall made the probability overconfident and scored worse than climatology, so the operational forecast continues today's water state with every past year.",
  relReadiness: "Reliability of the readiness forecast",
  relReadinessBody:
    "Points on the dashed line mean a stated 80% really happened 8 times in 10. Point size = number of cases.",
  predEnso: "ENSO + IOD",
  predMjo: "MJO (real-time)",
  predAll: "ENSO + IOD + MJO",
  f2Title: "2 · Which climate drivers add onset skill?",
  f2Body:
    "Change in RPSS of weekly onset forecasts when analog years are also matched on climate drivers known on the issue date, compared with rainfall-only analogs on identical cases.",
  f2Note:
    "Intervals that cross 0 mean the gain is not distinguishable from chance with 45 seasons. The MJO index starts in 1991, so its test uses 35 seasons.",
  fieldLow: "Lowland",
  fieldUp: "Upland",
  f3Title: "3 · Who benefits from a probabilistic forecast?",
  f3Body:
    "Certainty-equivalent yield gain (kg/ha) over each farmer's own usual nursery date, on held-out seasons. * = 90% interval excludes 0.",
  f3Mode: "Advice",
  modeProb: "Own threshold",
  modeBroadcast: "One message",
  usualDate: "Usual nursery date",
  riskAversion: "Risk aversion",
  shareGain: "types better off (own threshold / one message)",
  shareLoss: "types worse off (own threshold / one message)",
  shareSig: "types clearly better off (90% interval > 0)",
  f3Note:
    "'Own threshold': each farmer type picks its own probability threshold and how early it may move (0 or 14 days) from past seasons. 'One message': everyone is told to sow from two weeks before their usual date once P ≥ 0.5. Field and farmer types are illustrative assumptions, not survey data.",
  trOnset: "Onset date",
  trFalse: "False onsets",
  trDry: "Longest Jun–Sep dry spell",
  trJjas: "Jun–Sep rain",
  trOct: "October rain",
  trMay: "May pre-monsoon rain",
  indicator: "Change per decade",
  natTitle: "4 · Does it hold across all 64 districts?",
  natBody:
    "Every district re-run for 1981–2025 with its own satellite rain (CHIRPS) and evaporation (ERA5), using the onset rule of the nearest study site.",
  natMapLabel:
    "Map of Bangladesh's 64 districts, coloured by the share of farmer types made worse off by one broadcast message",
  natLegend: "farmer types worse off with one broadcast message",
  natAll: "All 64 districts",
  natHint:
    "Point at or tab to a district to see its numbers. Darker = more farmer types harmed by one message for everyone.",
  natBroadcast: "worse off with one broadcast message",
  natOwn: "worse off using their own threshold",
  natRule: "Onset rule borrowed from {site}, {km} km away",
  natStation: "Has its own study station",
  natBayes: "Expected-loss rule vs a 15 June nursery",
  natSafe:
    "The expected-loss rule is no worse than a 15 June nursery for lowland fields in {low} of districts, but for upland fields in only {up}.",
  natGainNote: "(+ saves, − costs; these are sowing-timing losses)",
  natYield:
    "Checked against {n} district-years of Aman yield (2015–2023): the model's drought-stress loss does not explain yields, but wet seasons do (June–September rain, r = {r}). Read these numbers as timing losses, not yield forecasts.",
  natBorrow:
    "Districts without a station borrow the nearest site's onset rule, up to {km} km away.",
  f4Title: "5 · Is the monsoon changing?",
  f4Body:
    "Annual indicators at each site, 1981–2025, with Mann–Kendall trend tests and Theil–Sen slopes (per decade).",
  f4Note:
    "* = p < 0.05. With 24 tests about one is expected to pass by chance, so an isolated star is not evidence of change.",
  f5Title: "6 · Holding ourselves to an open standard",
  f5Body:
    "The four principles proposed for trustworthy farmer forecasts (Aitken et al. 2026, arXiv:2610.00782), and how this project meets them.",
  chk1: "Open code, data and methods: every number regenerates from the repository.",
  chk2: "Compared with climatology, and with the harder evolving-expectations baseline.",
  chk3: "Out of sample: everything fitted is refitted leave-one-year-out.",
  chk4: "Proper scores (RPS, Brier) with reliability diagrams and year-bootstrap intervals.",
  chk5: "Decision relevance: the forecast is scored on the farmer's actual question, and its value per farmer type.",
  chk6: "Negative results are reported, including where forecasts make farmers worse off.",
  langToggle: "বাংলা",
  disclaimer:
    "Research software. Not an official agricultural advisory: in Bangladesh, follow BMD, DAE and BAMIS guidance.",
  loading: "Loading data…",
  loadError:
    "Could not load data. Run the pipeline (npm run data) and rebuild.",
  site: "Site",
  year: "Season",
  issueDate: "Issue date",
  observedOnset: "Observed onset",
  noOnset: "No onset",
  days: "days",
  kgha: "kg/ha",

  landCta: "Open MonsoonSense",
  landNav: "Open the tool",
  landPhotos: "Photos",
  landResized: "Photos resized; Bangladesh only.",
  landPause: "Pause background video",
  landPlay: "Play background video",
  heroEyebrow: "Research software · Bangladesh · Rainfed Aman rice",
  heroTitle1: "When is it",
  heroTitle2: "safe to plant?",
  heroBody:
    "MonsoonSense turns 45 years of satellite rainfall into probabilistic, false-onset-aware planting decisions for rainfed Aman rice, and tests every decision against what a farmer could actually have known at the time.",
  heroCta: "Open the onset forecast",
  heroCta2: "How we validate",
  statSeasons: "site-seasons analysed",
  statFalse: "of seasons had at least one false onset",
  statSkill:
    "skill of the analog forecast over evolving climatology (weekly onset, RPSS)",
  statLoss:
    "skill a perfect 15-day forecast would reach: the headroom for real forecasts",
  pWithin14: "P(onset within 14 days)",
  assumptions: "Assumptions",
  modelNote:
    "The forecast model assumes the default field; the sliders change the real field, so this also tests a misspecified soil model.",
  findingTitle: "Key finding",
  findingBody:
    "A fixed mid-June nursery is hard to beat. Every onset-triggered strategy, even perfect hindsight of the Han onset, acts earlier than it needs to and pays for early-season dry spells. A rule that weighs the cost of sowing today against waiting finds a mid-June date on its own and matches or beats it at all four sites. The forecast earns its keep where rain varies most between years, as at Rajshahi.",
  decisionValueTitle: "Decision value depends on the yield calendar",
  decisionValueBody:
    "Share of sensitivity draws in which the forecast strategy (p* chosen by leave-one-year-out cross-validation) has lower mean loss than a fixed 15 June nursery, grouped by the date after which late transplanting starts to cost yield.",
  yieldDecline: "Yield declines after",
  beatsFixed: "beats fixed date",
  looForecast: "Forecast, p* by cross-validation",
  problemTitle: "The first rains can lie",
  problemBody:
    "A burst of pre-monsoon rain looks like the start of the season. Farmers sow nurseries and prepare fields, then a dry spell arrives and seedlings age or die. That is a false onset. It costs seed, labour and weeks of growing season.",
  modulesTitle: "Four connected modules",
  m1Title: "Agronomic onset",
  m1Body:
    "Open re-implementation of Han et al. (2024): a wet spell that is not followed by a damaging dry spell, with site-specific parameters.",
  m2Title: "Probabilistic forecast",
  m2Body:
    "Seamless analog ensemble: observed rain to date + analog-year continuations, run through the exact onset rule. P(onset by date), P(false onset).",
  m3Title: "Paddy water balance",
  m3Body:
    "Daily bunded-paddy bucket with FAO-56 ET0, soil soaking, percolation and overflow — when can the field actually be transplanted?",
  m4Title: "Two-clock decisions",
  m4Body:
    "Nursery age × field ponding. Eight strategies backtested over 45 seasons with losses, tail risk (CVaR) and year-bootstrap intervals.",
  claimsTitle: "What we claim — and what we don't",
  claimsYes: "We claim",
  claimsNo: "We do not claim",
  claimYes1:
    "A false-onset-aware probabilistic onset forecast at station scale for Bangladesh",
  claimYes2:
    "A transplanted-rice two-clock decision model evaluated by backtested decision value",
  claimYes3:
    "An open, reproducible re-implementation of Han et al. (2024) with documented choices",
  claimNo1: "A new onset definition (Han et al. 2024 defined it)",
  claimNo2: "Skilful month-ahead onset prediction",
  claimNo3: "Yield forecasts or official advisories",
  sitesTitle: "Four stations across the rainfall gradient",
  meanOnset: "Median onset",
  metaRain: "Rain",
  metaRainV: "CHIRPS v2.0, 0.05°",
  metaSeasons: "Seasons",
  metaSeasonsV: "1981–2025",
  metaRule: "Onset rule",
  metaRuleV: "Han et al. 2024",
  towerTitle: "45 monsoons, stacked",
  read1: "Each tower is one rain site.",
  read2: "Each slice is one season: 1981 at the bottom, 2025 at the top.",
  read3:
    "Darker blue: the real monsoon came earlier. Sand: it came late. White: the onset rule found no real start that season.",
  keyEarly: "Early",
  keyLate: "Late",
  keyNone: "No onset",
  hint3d:
    "Drag to turn (two fingers on a phone) · Ctrl + scroll or pinch to zoom · point at a slice to read its season",
  noWebgl:
    "The 3D map needs WebGL, which this browser has turned off. The table shows the same numbers.",
  mapAria:
    "3D map of Bangladesh. Each of the four sites has a tower of 45 slices, one per season from 1981 at the bottom to 2025 at the top, coloured by onset date. The table gives the same numbers.",
  colRange: "Middle 8 of 10 onset dates (seasons with no onset left out)",
  colFalse: "Seasons with a false onset",
  sumText:
    "{n} of {total} seasons had a real onset. Their median is {med}, and 8 in 10 of them fell between {p10} and {p90}. {none} seasons had no real onset. {false}% of all seasons had at least one false start.",
  yrOnset: "Real onset on {date}.",
  yrNone: "No real onset by the rule this season.",
  yrFalse:
    "{n} days when rain met the onset test, then a damaging dry spell followed.",
  yrFalse1:
    "1 day when rain met the onset test, then a damaging dry spell followed.",
  yrNoFalse: "No false-start days.",
  bay: "Bay of Bengal",
  resultsTitle: "What the 45 years show",
  navAtlas: "Onset Atlas",
  viewLabel: "Map view",
  viewDivisions: "8 divisions, by date",
  viewStations: "4 stations, 45 seasons",
  atTitle: "Has the real monsoon started? Division by division",
  atBody:
    "Each of Bangladesh's eight divisions rises by the share of the last 45 seasons (1981–2025) in which its real monsoon had started by the chosen date. Rain is CHIRPS satellite data at 5 places in each division, each read exactly like a study station.",
  atDate: "Date",
  atPlay: "Play the season",
  atPause: "Pause",
  atRead1:
    "Each block is one division. Dots are its 5 sample places; triangles are study stations.",
  atRead2:
    "Taller and darker: in more of the 45 seasons, the real monsoon had started by this date.",
  atRead3:
    "Striped top: the onset rule is borrowed from the nearest study site, so read it with more caution.",
  atShare:
    "By {date}, the real monsoon had started in {p}% of past seasons at {pts} places in this division ({k} of {n} place-seasons).",
  atStats:
    "Median onset {med}; 8 in 10 onsets fell between {p10} and {p90}. {false}% of place-seasons had at least one false start; {none} had no real onset.",
  atCalibrated:
    "Onset rule: the {site} study site, inside this division (calibrated).",
  atBorrowed:
    "Onset rule borrowed from the {site} study site, {km} km away. Less certain.",
  atRank: "Divisions on {date}",
  atOwn: "own site",
  atBor: "borrowed",
  atCheckTitle: "How much do places inside one division differ?",
  atCheckBody:
    "In the four divisions with a study station, the station is one of the five places, and its numbers equal the station's own results exactly. The other four places show how much the onset varies inside one division.",
  atColMed: "Median onset at the station",
  atColWithin: "Median at the other 4 places",
  atColBy20: "Onset by 20 Jun: station / other places",
  atAria:
    "3D map of Bangladesh's eight divisions. Each rises by the share of 45 seasons with a real monsoon onset by the chosen date. The table gives the same numbers.",
  atNote: "Past frequencies, not a forecast.",
  atHint:
    "Drag to turn (two fingers on a phone) · Ctrl + scroll or pinch to zoom · point at a division to read it",
  division: "Division",

  obsTitle: "Monsoon Observatory",
  obsBody:
    "Every season since 1981 at the four study sites. Daily rainfall, the agronomic onset, false onsets and the paddy water balance.",
  dailyRain: "Daily rainfall",
  ponding: "Ponded water in a bunded paddy",
  onsetClimTitle: "Onset date, every season",
  onsetClimBody:
    "Agronomic onset (Han rule) vs the simple 50 mm / 3-day rule. Hollow marks are seasons with a false onset first.",
  hanRule: "Agronomic onset (Han rule)",
  thresholdRule: "50 mm / 3-day rule",
  falseOnset: "False onset",
  transplantLine: "Transplant threshold (30 mm)",
  sourceCheck: "Data-source check",
  wetDays: "Wet days (≥1 mm), Jun–Sep",
  sourceNote:
    "ERA5 reanalysis drizzles: it has far more wet days than CHIRPS. Onset rules that need dry spells are sensitive to this, so CHIRPS is the primary rainfall source.",
  medianOnset: "Median onset",
  falseSeasons: "Seasons with a false onset",
  thresholdEarlier: "50 mm rule earlier by",

  fcTitle: "Onset Forecast",
  fcBody:
    "Pick a past season and an issue date. The model only sees rainfall up to that date, then continues it with the 10 most similar past years (never the season itself) and applies the exact onset rule to each trace.",
  method: "Method",
  mAnalog: "Analog ensemble",
  mPerfect: "Perfect 15-day forecast",
  mEvolving: "Evolving climatology",
  cdfTitle: "Probability that onset has happened by each date",
  weeklyTitle: "Onset week",
  falseGauge: "Next wet spell is a false onset",
  window50: "Most likely onset window (50%)",
  cumTitle: "Cumulative rainfall from the issue date",
  observed: "Observed",
  analogMedian: "Analog median",
  bandInner: "25–75%",
  bandOuter: "10–90%",
  before: "Before issue",
  later: "Later / none",
  week: "Week",
  hindcastNote:
    "Hindcast: the observed onset is shown only for comparison. Analog years exclude the season being forecast.",
  perfectNote:
    "“Perfect 15-day forecast” copies the true next 15 days. It is an upper bound on what a real weather forecast could add, not a real forecast.",

  dlTitle: "Decision Lab",
  dlBody:
    "When should the nursery be sown? Change the assumptions and watch all eight strategies re-run over every season in your browser.",
  pStar: "Forecast sowing confidence p*",
  percolation: "Percolation (mm/day)",
  soak: "Soil soaking need (mm)",
  latePenalty: "Late-transplant loss (kg/ha/day)",
  resowCost: "Nursery re-sowing cost (kg/ha)",
  threshold: "Ponding needed to transplant (mm)",
  meanLoss: "Mean loss",
  cvar: "Worst 10% of seasons (CVaR)",
  failure: "Establishment failure",
  resow: "Re-sowing",
  transplantDate: "Mean transplant",
  strategy: "Strategy",
  lossChart: "Expected loss by strategy (lower is better)",
  seasonGrid: "Loss in each season",
  sFixed: "Fixed 15 June",
  sThreshold: "50 mm / 3-day rule",
  sClim: "Climatological median",
  sHanConfirmed: "Han rule, confirmed in real time",
  sForecast: "Analog-ensemble forecast",
  sCalForecast: "Usual date + forecast wait",
  variety: "Rice variety",
  varSensitive: "Photoperiod-sensitive (BR11-type)",
  varInsensitive: "Short-duration",
  sPerfect: "Perfect 15-day forecast (bound)",
  sHindsight: "Han rule, hindsight (bound)",
  boundNote: "Bounds use information no farmer has; they show the headroom.",
  readinessTitle: "Forecast readiness in the selected season",
  readinessBody:
    "Probability that a nursery sown today will find a ponded field once seedlings are 21–45 days old, and that the crop then establishes. The nursery is sown the first day it crosses p*.",
  tunedTitle: "Threshold rules versus the expected-loss rule",
  tunedBody:
    "Backtest at the default assumptions; the sliders do not change this card. The tuned forecast picks p* each year using only the other 44 years. The expected-loss rule has no p*: each day it compares sowing today with sowing in 3 to 28 days, across every forecast member, and sows when today costs least.",
  sBayes: "Expected-loss rule (no p*)",
  sBayesPerfect: "Expected-loss rule, perfect 15 days (bound)",
  sForecastTuned: "Forecast, p* tuned (leave-one-year-out)",
  tunedChosen: "Most chosen p*",
  tunedYears: "years",
  tunedSameTitle: "Why do some forecast bars match?",
  tunedSameBody:
    "From about 15 May the chance of a ponded field is close to 1, so a rule that sows once P ≥ p* sows on the first day, whatever the forecast says. A perfect forecast makes the same choice. Transplanting before 1 July costs yield, because the field is still under another crop, so both lose heavily. The fault is in the rule, not the forecast: the chance that the field is ready does not say whether it is worth sowing yet. The expected-loss rule asks that question directly.",
  tunedEdgeTitle: "The tuned p* is not really tuned",
  tunedEdgeBody:
    "The chosen p* sits at the edge of the search range (0.1 or 0.95) in nearly every year. No threshold can work on a probability that is almost always near 1, so the search runs to the extreme. The expected-loss rule replaces the threshold.",
  resetDefaults: "Reset",
  assumptionsNote:
    "No peer-reviewed Bangladesh values exist for several of these costs. They are swept, not asserted.",

  valTitle: "Validation",
  valBody:
    "Leave-one-year-out hindcasts issued weekly from 1 June to 13 July at all four sites, kept while the onset is not yet confirmable. Scores are proper; intervals come from resampling whole years.",
  rpssTitle: "Ranked probability skill of weekly onset forecasts",
  rpssBody:
    "Above 0 means better than the reference. Bars are 90% year-bootstrap intervals.",
  vsStatic: "vs static climatology",
  vsEvolving: "vs evolving climatology",
  reliabilityTitle: "Reliability: onset within 14 days",
  reliabilityBody:
    "Forecast probability vs how often it happened. On the diagonal = trustworthy probabilities.",
  forecastProb: "Forecast probability",
  observedFreq: "Observed frequency",
  sensTitle: "Is the result robust?",
  sensBody:
    "300 random draws of percolation, bund, soaking, ponding trigger, late penalty, re-sowing cost, dry-stress length and failure loss.",
  winRate: "Forecast strategy beats",
  canTitle: "What we can and cannot predict",
  can1: "Whether recent rains are likely a true or false onset",
  can2: "Faster, risk-aware confirmation than waiting 20+ days",
  can3: "A calibrated range of onset dates for the next 2–4 weeks",
  cannot1: "The exact onset day a month ahead",
  cannot2: "Yield, pests, floods or prices",
  cannot3: "Skill beyond climatology without real weather forecasts",
  cases: "cases",
  perSite: "Per site",

  mtTitle: "Methods & data",
  mtBody: "Everything needed to reproduce, critique or extend this work.",

  // Satellite globe (Observatory + landing)
  gTitle: "The monsoon, seen from space",
  gBody:
    "NASA's GPM satellite measures rain from orbit. Pick a year, press play to watch the monsoon reach Bangladesh, then click a site to see how that season went.",
  gYear: "Year",
  gDay: "Day",
  gPlay: "Play",
  gPause: "Pause",
  gLive: "Live now",
  gLiveOn: "Live: NASA's newest rain image",
  gLoadingRain: "Loading NASA rain images",
  gNoImage: "NASA has no rain image for this day.",
  gNoImageYear:
    "NASA's daily rain images start in 2001. For this year the panel uses our CHIRPS record only.",
  gDivisions: "Show divisions (not validated)",
  gBorrowed: "rule borrowed from a nearby site",
  gSatNow: "White line: the GPM satellite's orbit, live.",
  gCredit:
    "Rain: NASA GIBS, IMERG daily rain rate. Earth: NASA Blue Marble. Satellite: NASA GPM model, orbit from CelesTrak. Our forecasts are trained on CHIRPS (1981-2025), a different satellite rain record.",
  gOnset: "Monsoon onset",
  gEarly: "Early",
  gNormal: "Normal",
  gLate: "Late",
  gNone: "No onset this year",
  gVsRecord: "for this site, against its 45 seasons",
  gFalseStarts: "False starts",
  gFalseNone: "None. Once the rain started, it stayed.",
  gFalseBody: "Rain started, then stopped, on:",
  gTypes: "Farmer types at {site}, all 45 seasons",
  gTypesNote:
    "Each type is a field (low or high land), a rice variety, a usual sowing date and a risk attitude. Worse off means a lower certainty-equivalent yield than sowing on their usual date.",
  gBroadcast: "One message for everyone (sow at 50% sure)",
  gOwn: "Each type's own threshold",
  gOfTypes: "of {n} types worse off",
  gAllSites:
    "All four sites together: one message leaves {a}% of farmer types worse off, their own threshold {b}%.",
  gOpenForecast: "Open the full forecast for {site}",
  gAria: "3D globe with NASA rain over Bangladesh and the GPM satellite",
  gNoWebgl: "This browser cannot draw the 3D globe, so here is the flat map.",

  // Landing page (2026-12 renovation)
  heroClaim:
    "One planting date for everyone leaves most farmers worse off. MonsoonSense gives each farmer their own.",
  satS1: "A NASA satellite measures rain from space.",
  satS1Sub:
    "GPM carries a rain radar that sees inside storms and a microwave imager that maps rain across the tropics.",
  satS2: "45 years of rain, at four places in Bangladesh.",
  satS2Sub:
    "Barishal, Jashore, Rajshahi and Dinajpur, every day from 1981 to 2025, from CHIRPS: satellite rain checked against rain gauges.",
  satS3: "Turned into one decision: when to sow the Aman nursery.",
  satS3Sub:
    "Not one date for everyone, but a probability each farmer can weigh against their own risk.",
  satDpr: "DPR · rain radar",
  satGmi: "GMI · microwave imager",
  satCaption:
    "NASA GPM Core Observatory 3D model (NASA, public domain). Position shown for illustration. Earth: NASA Blue Marble.",
  satAria: "3D model of NASA's GPM satellite above Bangladesh",
  satNoWebgl: "This browser cannot draw the 3D satellite.",
  probShort:
    "Pre-monsoon rain looks like the season has started. Farmers sow, then a dry spell comes and the seedlings age or die.",
  findHead: "One date for everyone fails most farmers",
  findIntro:
    "We tested 144 farmer types at four sites over all 45 seasons. Each dot is one type. Red: worse off than sowing on their usual date.",
  findOne: "One message for everyone",
  findOwn: "Each farmer's own threshold",
  findWorse: "worse off",
  trustTitle: "Why you can check every number",
  trust1: "seasons re-run as if live",
  trust1Note:
    "4 sites × 45 years, 1981 to 2025. The forecast only sees rain up to its issue date.",
  trust2: "forecast skill over climatology",
  trust2Note:
    "weekly onset, RPSS, with its 90% range from resampling whole years",
  trust3Title: "What it is not",
  trust3:
    "Research software, not official advice. It has not been piloted with farmers yet. Where the forecast makes a farmer type worse off, we say so.",
  trustLink: "See how we validate",
  toolTitle: "What is inside the tool",
  install: "Install app",
  satSitesNote: "Dates: each site's median monsoon onset, 1981-2025.",
  close: "Close",
  installTitle: "Install MonsoonSense",
  installWhy:
    "Add it to your home screen. It opens like an app and works without internet once opened.",
  installIos1: "Tap the Share button in Safari's toolbar",
  installIos2: "Scroll down and tap \u201cAdd to Home Screen\u201d",
  installIos3: "Tap \u201cAdd\u201d. MonsoonSense appears on your home screen.",
  installAnd1: "Open the browser menu (⋮ at the top right)",
  installAnd2: "Tap \u201cInstall app\u201d or \u201cAdd to Home screen\u201d",
  installAnd3: "Tap \u201cInstall\u201d to confirm",
  installDesk1:
    "Click the install icon at the right end of the address bar (Chrome or Edge)",
  installDesk2:
    "Or open the browser menu and choose \u201cInstall MonsoonSense\u201d",
  installNo:
    "This browser cannot install web apps. Open this page in Chrome, Edge or Safari, then tap Install again.",
  installOk: "Got it",
  liveNow: "Live: this week's planting advice for 64 districts, updated",
  tool1Title: "Observatory",
  tool1Body:
    "Every season since 1981 at four sites: daily rain, when the monsoon really started, and its false starts.",
  tool2Title: "Onset forecast",
  tool2Body:
    "The chance the monsoon has started by each date, updated as the rain comes in.",
  tool3Title: "Decision lab",
  tool3Body:
    "Try a sowing rule on 45 real seasons and see what it costs in lost rice.",
  tool4Title: "Validation",
  tool4Body:
    "How good the forecast is, scored against what really happened, including where it fails.",
};

type Dict = Record<keyof typeof en, string>;

const bn: Dict = {
  brand: "মনসুনসেন্স",
  tagline: "বর্ষা শুরু ও রোপণ-সিদ্ধান্ত বিশ্লেষণ",
  navOverview: "সারসংক্ষেপ",
  navObservatory: "পর্যবেক্ষণাগার",
  navForecast: "বর্ষা শুরুর পূর্বাভাস",
  navDecision: "সিদ্ধান্ত ল্যাব",
  navValidation: "যাচাই",
  navMethods: "পদ্ধতি",
  navFindings: "ফলাফল",
  navFarmer: "কৃষক পোর্টাল",
  landFarmer: "কৃষক? এই সপ্তাহের রোপণ পরামর্শ",
  findTitle: "৪৫ বছরের অতীত-পরীক্ষা যা বলে",
  findBody:
    "১৯৮১ থেকে ২০২৫ পর্যন্ত প্রতিটি মৌসুম এমনভাবে আবার চালানো হয়েছে যেন তা এখনই ঘটছে। সব সংখ্যা নমুনার বাইরের, এবং পুরো বছর পুনঃনমুনায়ন করে ৯০% ব্যবধানসহ।",
  kReadiness: "জমি প্রস্তুতির পূর্বাভাসের দক্ষতা, জলবায়ু-গড়ের তুলনায় (ব্রায়ার)",
  kReadinessHint: "সব স্থান, ১৫ মে – ১৫ জুলাইয়ের প্রতিটি বীজতলার দিন",
  kEnso: "অ্যানালগে ENSO + IOD যোগ করে বাড়তি দক্ষতা (RPSS)",
  kWorseOff: "ক্ষতিগ্রস্ত কৃষক-ধরন: একক বার্তা → নিজস্ব সম্ভাবনা-সীমা",
  kWorseOffHint: "১৪৪ ধরন: জমি × জাত × স্বাভাবিক তারিখ × ঝুঁকি-মনোভাব",
  kTrends: "৪৫ বছরের তাৎপর্যপূর্ণ প্রবণতা (p < 0.05)",
  kTrendsHint: "কাকতালীয়ভাবে প্রায় ১টি প্রত্যাশিত",
  pooled: "সব স্থান",
  mEnsemble: "পানি-অবস্থা এনসেম্বল",
  mAnalog10: "১০টি নিকটতম অ্যানালগ",
  f1Title: "১ · সিদ্ধান্তের আসল প্রশ্ন: জমি কি প্রস্তুত হবে?",
  f1Body:
    "আমরা যাচাই করি: চারার বয়স ২১–৪৫ দিনের মধ্যে জমিতে পানি জমবে এবং ফসল টিকে যাবে, এর সম্ভাবনা, প্রতিটি বীজতলার দিনে, বাস্তবে যা হয়েছিল তার সাথে। তুলনা: অন্য বছরগুলোতে ওই তারিখে কতবার সফল হয়েছে।",
  f1Note:
    "দক্ষতা আসে আজ জমি কতটা ভেজা তা জানা থেকে। সাম্প্রতিক বৃষ্টি দিয়ে অ্যানালগ বছর বাছাই করলে সম্ভাবনা অতি-আত্মবিশ্বাসী হয়ে জলবায়ু-গড়ের চেয়েও খারাপ করে, তাই ব্যবহৃত পূর্বাভাস আজকের পানি-অবস্থাকে অতীতের প্রতিটি বছর দিয়ে এগিয়ে নেয়।",
  relReadiness: "প্রস্তুতি-পূর্বাভাসের নির্ভরযোগ্যতা",
  relReadinessBody:
    "দাগকাটা রেখায় থাকলে ৮০% বলা ঘটনা সত্যিই ১০ বারে ৮ বার ঘটেছে। বিন্দুর আকার = ঘটনার সংখ্যা।",
  predEnso: "ENSO + IOD",
  predMjo: "MJO (বাস্তব-সময়)",
  predAll: "ENSO + IOD + MJO",
  f2Title: "২ · কোন জলবায়ু-চালক বর্ষা শুরুর দক্ষতা বাড়ায়?",
  f2Body:
    "অ্যানালগ বছর বাছাইয়ে পূর্বাভাসের দিনে জানা জলবায়ু-চালকও মেলালে সাপ্তাহিক পূর্বাভাসের RPSS কতটা বদলায়, একই ঘটনাগুলোতে শুধু-বৃষ্টি অ্যানালগের তুলনায়।",
  f2Note:
    "ব্যবধান ০ পার হলে ৪৫ মৌসুমে লাভটি কাকতালীয় থেকে আলাদা করা যায় না। MJO সূচক ১৯৯১ থেকে, তাই সেখানে ৩৫ মৌসুম।",
  fieldLow: "নিচু জমি",
  fieldUp: "উঁচু জমি",
  f3Title: "৩ · সম্ভাব্যতা-ভিত্তিক পূর্বাভাসে কারা লাভবান?",
  f3Body:
    "প্রতিটি কৃষকের নিজের স্বাভাবিক বীজতলার তারিখের তুলনায় নিশ্চিত-সমতুল্য ফলন লাভ (কেজি/হেক্টর), বাদ রাখা মৌসুমে। * = ৯০% ব্যবধান ০ বাদ দেয়।",
  f3Mode: "পরামর্শ",
  modeProb: "নিজস্ব সীমা",
  modeBroadcast: "একক বার্তা",
  usualDate: "স্বাভাবিক বীজতলার তারিখ",
  riskAversion: "ঝুঁকি-বিমুখতা",
  shareGain: "লাভবান ধরন (নিজস্ব সীমা / একক বার্তা)",
  shareLoss: "ক্ষতিগ্রস্ত ধরন (নিজস্ব সীমা / একক বার্তা)",
  shareSig: "স্পষ্টভাবে লাভবান ধরন (৯০% ব্যবধান > ০)",
  f3Note:
    "'নিজস্ব সীমা': প্রতিটি কৃষক-ধরন অতীত মৌসুম থেকে নিজের সম্ভাবনা-সীমা এবং কতটা আগে যেতে পারে (০ বা ১৪ দিন) বাছাই করে। 'একক বার্তা': সবাইকে বলা হয় স্বাভাবিক তারিখের দুই সপ্তাহ আগে থেকে P ≥ 0.5 হলে বীজতলা করুন। জমি ও কৃষক-ধরন উদাহরণমূলক অনুমান, জরিপের তথ্য নয়।",
  trOnset: "বর্ষা শুরুর তারিখ",
  trFalse: "মিথ্যা শুরু",
  trDry: "জুন–সেপ্টেম্বরের দীর্ঘতম খরা",
  trJjas: "জুন–সেপ্টেম্বরের বৃষ্টি",
  trOct: "অক্টোবরের বৃষ্টি",
  trMay: "মে মাসের প্রাক-বর্ষা বৃষ্টি",
  indicator: "প্রতি দশকে পরিবর্তন",
  natTitle: "৪ · ৬৪টি জেলাতেও কি একই ফল?",
  natBody:
    "প্রতিটি জেলায় ১৯৮১–২০২৫ আবার চালানো হয়েছে তার নিজস্ব স্যাটেলাইট বৃষ্টি (CHIRPS) ও বাষ্পীভবন (ERA5) দিয়ে, নিকটতম গবেষণা-স্থানের বর্ষা-শুরুর নিয়মে।",
  natMapLabel:
    "বাংলাদেশের ৬৪টি জেলার মানচিত্র, রং দেখায় একক বার্তায় কত শতাংশ কৃষক-ধরন ক্ষতিগ্রস্ত",
  natLegend: "একক বার্তায় ক্ষতিগ্রস্ত কৃষক-ধরন",
  natAll: "৬৪টি জেলা মিলিয়ে",
  natHint:
    "কোনো জেলার উপর মাউস রাখুন বা ট্যাব চাপুন। যত গাঢ়, সবার জন্য এক বার্তায় তত বেশি কৃষক-ধরন ক্ষতিগ্রস্ত।",
  natBroadcast: "একক বার্তায় ক্ষতিগ্রস্ত",
  natOwn: "নিজস্ব সীমায় ক্ষতিগ্রস্ত",
  natRule: "বর্ষা-শুরুর নিয়ম {site} থেকে নেওয়া, {km} কিমি দূরে",
  natStation: "নিজস্ব গবেষণা-স্টেশন আছে",
  natBayes: "প্রত্যাশিত-ক্ষতি নিয়ম বনাম ১৫ জুনের বীজতলা",
  natSafe:
    "প্রত্যাশিত-ক্ষতি নিয়ম নিচু জমিতে {low} জেলায় ১৫ জুনের বীজতলার চেয়ে খারাপ নয়, কিন্তু উঁচু জমিতে মাত্র {up} জেলায়।",
  natGainNote: "(+ সাশ্রয়, − ক্ষতি; এগুলো রোপণ-সময়ের ক্ষতি)",
  natYield:
    "{n}টি জেলা-বছরের আমন ফলনের সাথে যাচাই (২০১৫–২০২৩): মডেলের খরা-চাপের ক্ষতি ফলন ব্যাখ্যা করে না, ভেজা মৌসুম করে (জুন–সেপ্টেম্বর বৃষ্টি, r = {r})। তাই এগুলো রোপণ-সময়ের ক্ষতি, ফলনের পূর্বাভাস নয়।",
  natBorrow:
    "স্টেশন ছাড়া জেলাগুলো নিকটতম স্থানের নিয়ম ধার করে, সর্বোচ্চ {km} কিমি দূর থেকে।",
  f4Title: "৫ · বর্ষা কি বদলাচ্ছে?",
  f4Body:
    "প্রতিটি স্থানের বার্ষিক সূচক, ১৯৮১–২০২৫, ম্যান–কেন্ডাল প্রবণতা পরীক্ষা ও থেইল–সেন ঢাল (প্রতি দশকে)।",
  f4Note:
    "* = p < 0.05। ২৪টি পরীক্ষায় কাকতালীয়ভাবে প্রায় একটি পাস করার কথা, তাই একক তারকা পরিবর্তনের প্রমাণ নয়।",
  f5Title: "৬ · উন্মুক্ত মানদণ্ডে নিজেদের যাচাই",
  f5Body:
    "কৃষকের জন্য বিশ্বাসযোগ্য পূর্বাভাসের চারটি প্রস্তাবিত নীতি (Aitken et al. 2026, arXiv:2610.00782), এবং এই প্রকল্প কীভাবে তা মানে।",
  chk1: "উন্মুক্ত কোড, তথ্য ও পদ্ধতি: প্রতিটি সংখ্যা রিপোজিটরি থেকে আবার তৈরি করা যায়।",
  chk2: "জলবায়ু-গড়ের সাথে, এবং আরও কঠিন পরিবর্তনশীল-প্রত্যাশা মানদণ্ডের সাথে তুলনা।",
  chk3: "নমুনার বাইরে: যা কিছু ফিট করা হয়, তা এক-বছর-বাদ পদ্ধতিতে আবার ফিট করা হয়।",
  chk4: "যথাযথ স্কোর (RPS, ব্রায়ার), নির্ভরযোগ্যতা চিত্র এবং বছর-বুটস্ট্র্যাপ ব্যবধান।",
  chk5: "সিদ্ধান্ত-প্রাসঙ্গিকতা: কৃষকের আসল প্রশ্নে পূর্বাভাস যাচাই, এবং প্রতিটি কৃষক-ধরনের জন্য এর মূল্য।",
  chk6: "নেতিবাচক ফলও জানানো হয়, যেখানে পূর্বাভাস কৃষকের ক্ষতি করে সেটিসহ।",
  langToggle: "English",
  disclaimer:
    "এটি গবেষণা সফটওয়্যার, সরকারি কৃষি পরামর্শ নয়। বাংলাদেশে BMD, DAE ও BAMIS-এর নির্দেশনা অনুসরণ করুন।",
  loading: "ডেটা লোড হচ্ছে…",
  loadError: "ডেটা লোড করা যায়নি। পাইপলাইন (npm run data) চালিয়ে আবার বিল্ড করুন।",
  site: "স্থান",
  year: "মৌসুম",
  issueDate: "পূর্বাভাসের তারিখ",
  observedOnset: "প্রকৃত বর্ষা শুরু",
  noOnset: "বর্ষা শুরু হয়নি",
  days: "দিন",
  kgha: "কেজি/হেক্টর",

  landCta: "মনসুনসেন্স খুলুন",
  landNav: "টুল খুলুন",
  landPhotos: "ছবি",
  landResized: "ছবির আকার ছোট করা হয়েছে; সব ছবি বাংলাদেশের।",
  landPause: "পেছনের ভিডিও থামান",
  landPlay: "পেছনের ভিডিও চালান",
  heroEyebrow: "গবেষণা সফটওয়্যার · বাংলাদেশ · বৃষ্টিনির্ভর আমন ধান",
  heroTitle1: "কখন রোপণ করা",
  heroTitle2: "নিরাপদ?",
  heroBody:
    "মনসুনসেন্স ৪৫ বছরের স্যাটেলাইট বৃষ্টিপাতের তথ্য থেকে বৃষ্টিনির্ভর আমন ধানের জন্য সম্ভাবনাভিত্তিক, ভুয়া-বর্ষা-সচেতন রোপণ সিদ্ধান্ত তৈরি করে, এবং প্রতিটি সিদ্ধান্ত যাচাই করে কৃষক তখন আসলে যা জানতে পারতেন শুধু তা দিয়ে।",
  heroCta: "বর্ষা শুরুর পূর্বাভাস দেখুন",
  heroCta2: "আমরা কীভাবে যাচাই করি",
  statSeasons: "স্থান-মৌসুম বিশ্লেষণ",
  statFalse: "মৌসুমে অন্তত একবার ভুয়া বর্ষা শুরু",
  statSkill: "পরিবর্তনশীল জলবায়ু-গড়ের তুলনায় অ্যানালগ পূর্বাভাসের দক্ষতা (সাপ্তাহিক, RPSS)",
  statLoss: "নিখুঁত ১৫ দিনের পূর্বাভাসে যে দক্ষতা সম্ভব: বাস্তব পূর্বাভাসের সুযোগ",
  pWithin14: "১৪ দিনের মধ্যে বর্ষা শুরুর সম্ভাবনা",
  assumptions: "অনুমান",
  modelNote:
    "পূর্বাভাস মডেল ডিফল্ট জমি ধরে নেয়; স্লাইডার আসল জমি বদলায়, তাই এটি ভুল মাটি-মডেলের বিরুদ্ধেও পরীক্ষা।",
  findingTitle: "মূল ফলাফল",
  findingBody:
    "জুনের মাঝামাঝি নির্দিষ্ট বীজতলাকে হারানো কঠিন। বর্ষা-শুরু দেখে নেওয়া প্রতিটি কৌশল, এমনকি পরে জেনে নেওয়া Han তারিখও, প্রয়োজনের আগে কাজ শুরু করে এবং মৌসুমের শুরুর খরার মূল্য দেয়। যে নিয়ম আজ বীজতলা করার খরচকে অপেক্ষার খরচের সাথে তুলনা করে, সেটি নিজে থেকেই জুনের মাঝামাঝি তারিখ খুঁজে পায় এবং চারটি স্থানেই তার সমান বা ভালো করে। যেখানে বছরে বছরে বৃষ্টির তারতম্য সবচেয়ে বেশি, যেমন রাজশাহী, সেখানে পূর্বাভাস সবচেয়ে কাজে লাগে।",
  decisionValueTitle: "সিদ্ধান্তের মূল্য নির্ভর করে ফলনের পঞ্জিকার উপর",
  decisionValueBody:
    "সংবেদনশীলতা নমুনার কত অংশে পূর্বাভাস কৌশল (p* ক্রস-ভ্যালিডেশনে বাছাই) ১৫ জুনের নির্দিষ্ট বীজতলার চেয়ে কম গড় ক্ষতি দেয় — কোন তারিখের পর দেরিতে রোপণে ফলন কমে, সেই অনুযায়ী ভাগ করা।",
  yieldDecline: "ফলন কমে এর পরে",
  beatsFixed: "নির্দিষ্ট তারিখকে হারায়",
  looForecast: "পূর্বাভাস, p* ক্রস-ভ্যালিডেশনে",
  problemTitle: "প্রথম বৃষ্টি ধোঁকা দিতে পারে",
  problemBody:
    "বর্ষার আগের এক পশলা বৃষ্টিকে মৌসুমের শুরু মনে হয়। কৃষক বীজতলা করেন, জমি তৈরি করেন — তারপর খরা আসে, চারা বুড়িয়ে যায় বা মারা যায়। এটাই ভুয়া বর্ষা শুরু; এতে বীজ, শ্রম আর মৌসুমের কয়েক সপ্তাহ নষ্ট হয়।",
  modulesTitle: "চারটি সংযুক্ত মডিউল",
  m1Title: "কৃষিভিত্তিক বর্ষা শুরু",
  m1Body:
    "Han et al. (2024)-এর উন্মুক্ত পুনর্বাস্তবায়ন: এমন বৃষ্টির ধারা, যার পরে ক্ষতিকর খরা আসে না; প্রতিটি স্থানের নিজস্ব মান।",
  m2Title: "সম্ভাবনাভিত্তিক পূর্বাভাস",
  m2Body:
    "অ্যানালগ এনসেম্বল: আজ পর্যন্ত প্রকৃত বৃষ্টি + অনুরূপ বছরের পরবর্তী বৃষ্টি, প্রতিটিতে একই নিয়ম প্রয়োগ। নির্দিষ্ট তারিখের মধ্যে বর্ষা শুরুর সম্ভাবনা, ভুয়া শুরুর সম্ভাবনা।",
  m3Title: "ধানক্ষেতের পানির হিসাব",
  m3Body:
    "FAO-56 বাষ্পীভবন, মাটি ভেজানো, চুইয়ে যাওয়া ও উপচে পড়া সহ দৈনিক আইলঘেরা ক্ষেতের মডেল — কবে জমিতে আসলে চারা রোপণ সম্ভব?",
  m4Title: "দুই-ঘড়ির সিদ্ধান্ত",
  m4Body:
    "চারার বয়স × জমিতে জমা পানি। আটটি কৌশল ৪৫ মৌসুমে পরীক্ষিত — ক্ষতি, চরম ঝুঁকি (CVaR) ও বছর-বুটস্ট্র্যাপ ব্যবধানসহ।",
  claimsTitle: "আমরা যা দাবি করি — আর যা করি না",
  claimsYes: "আমাদের দাবি",
  claimsNo: "আমরা দাবি করি না",
  claimYes1: "বাংলাদেশে স্টেশন-পর্যায়ে ভুয়া-বর্ষা-সচেতন সম্ভাবনাভিত্তিক পূর্বাভাস",
  claimYes2: "রোপা ধানের দুই-ঘড়ির সিদ্ধান্ত মডেল, অতীত মৌসুমে সিদ্ধান্তের মূল্য দিয়ে যাচাইকৃত",
  claimYes3: "Han et al. (2024)-এর উন্মুক্ত, পুনরুৎপাদনযোগ্য বাস্তবায়ন",
  claimNo1: "নতুন বর্ষা-শুরুর সংজ্ঞা (এটি Han et al. 2024-এর)",
  claimNo2: "এক মাস আগে নির্ভুল বর্ষা-শুরুর পূর্বাভাস",
  claimNo3: "ফলনের পূর্বাভাস বা সরকারি পরামর্শ",
  sitesTitle: "বৃষ্টির ঢাল বরাবর চারটি স্টেশন",
  meanOnset: "মধ্যমা বর্ষা শুরু",
  metaRain: "বৃষ্টি",
  metaRainV: "CHIRPS v2.0, ০.০৫°",
  metaSeasons: "মৌসুম",
  metaSeasonsV: "১৯৮১–২০২৫",
  metaRule: "বর্ষা শুরুর নিয়ম",
  metaRuleV: "হান ও অন্যান্য ২০২৪",
  towerTitle: "৪৫টি বর্ষা, স্তরে স্তরে",
  read1: "প্রতিটি স্তম্ভ একটি বৃষ্টি-স্থান।",
  read2: "প্রতিটি চাকতি একটি মৌসুম: নিচে ১৯৮১, উপরে ২০২৫।",
  read3:
    "গাঢ় নীল: প্রকৃত বর্ষা আগে এসেছে। বালুরঙা: দেরিতে এসেছে। সাদা: নিয়ম অনুযায়ী সেই মৌসুমে প্রকৃত শুরু হয়নি।",
  keyEarly: "আগে",
  keyLate: "দেরিতে",
  keyNone: "শুরু হয়নি",
  hint3d:
    "ঘোরাতে টানুন (ফোনে দুই আঙুলে) · জুম করতে Ctrl + স্ক্রল বা পিঞ্চ করুন · মৌসুম দেখতে চাকতির ওপর রাখুন",
  noWebgl: "৩ডি মানচিত্রের জন্য WebGL দরকার, যা এই ব্রাউজারে বন্ধ। সারণিতে একই সংখ্যা আছে।",
  mapAria:
    "বাংলাদেশের ৩ডি মানচিত্র। চারটি স্থানের প্রতিটিতে ৪৫টি চাকতির স্তম্ভ, নিচে ১৯৮১ থেকে উপরে ২০২৫, রং বর্ষা শুরুর তারিখ অনুযায়ী। সারণিতে একই সংখ্যা আছে।",
  colRange: "মাঝের ১০টির ৮টি শুরুর তারিখ (শুরু না হওয়া মৌসুম বাদে)",
  colFalse: "ভুয়া শুরু হওয়া মৌসুম",
  sumText:
    "{total}টি মৌসুমের {n}টিতে প্রকৃত বর্ষা শুরু হয়েছে। সেগুলোর মধ্যমা {med}, এবং প্রতি ১০টির ৮টি {p10} থেকে {p90}-এর মধ্যে। {none}টি মৌসুমে প্রকৃত শুরু হয়নি। সব মৌসুমের {false}%-এ অন্তত একবার ভুয়া শুরু হয়েছে।",
  yrOnset: "প্রকৃত বর্ষা শুরু {date}।",
  yrNone: "এই মৌসুমে নিয়ম অনুযায়ী প্রকৃত বর্ষা শুরু হয়নি।",
  yrFalse: "{n} দিন বৃষ্টি শুরুর শর্ত পূরণ করেছিল, তারপর ক্ষতিকর খরা এসেছে।",
  yrFalse1: "১ দিন বৃষ্টি শুরুর শর্ত পূরণ করেছিল, তারপর ক্ষতিকর খরা এসেছে।",
  yrNoFalse: "কোনো ভুয়া শুরুর দিন নেই।",
  bay: "বঙ্গোপসাগর",
  resultsTitle: "৪৫ বছর যা দেখায়",
  navAtlas: "বর্ষা-শুরুর মানচিত্র",
  viewLabel: "মানচিত্রের ধরন",
  viewDivisions: "৮ বিভাগ, তারিখ অনুযায়ী",
  viewStations: "৪ স্টেশন, ৪৫ মৌসুম",
  atTitle: "প্রকৃত বর্ষা কি শুরু হয়েছে? বিভাগ ধরে ধরে",
  atBody:
    "বাংলাদেশের আটটি বিভাগের প্রতিটি উঁচু হয় গত ৪৫ মৌসুমের (১৯৮১–২০২৫) কতটিতে বাছাই করা তারিখের মধ্যে প্রকৃত বর্ষা শুরু হয়েছিল সেই হারে। বৃষ্টি CHIRPS উপগ্রহ-তথ্য, প্রতিটি বিভাগের ৫টি স্থানে, প্রতিটি গবেষণা-স্টেশনের মতো করেই পড়া।",
  atDate: "তারিখ",
  atPlay: "মৌসুম চালান",
  atPause: "থামান",
  atRead1: "প্রতিটি ব্লক একটি বিভাগ। বিন্দুগুলো তার ৫টি নমুনা-স্থান; ত্রিভুজ গবেষণা-স্টেশন।",
  atRead2: "উঁচু ও গাঢ়: ৪৫ মৌসুমের বেশিগুলোতে এই তারিখের মধ্যে প্রকৃত বর্ষা শুরু হয়েছিল।",
  atRead3:
    "ডোরাকাটা ছাদ: শুরুর নিয়মটি নিকটতম গবেষণা-স্থান থেকে ধার করা, তাই বেশি সতর্কভাবে পড়ুন।",
  atShare:
    "{date}-এর মধ্যে এই বিভাগের {pts}টি স্থানে অতীত মৌসুমের {p}%-এ প্রকৃত বর্ষা শুরু হয়েছিল ({n}টি স্থান-মৌসুমের {k}টি)।",
  atStats:
    "মধ্যমা বর্ষা শুরু {med}; প্রতি ১০টির ৮টি শুরু {p10} থেকে {p90}-এর মধ্যে। {false}% স্থান-মৌসুমে অন্তত একবার ভুয়া শুরু; {none}টিতে প্রকৃত শুরু হয়নি।",
  atCalibrated: "শুরুর নিয়ম: এই বিভাগের ভেতরের {site} গবেষণা-স্থান (যাচাইকৃত)।",
  atBorrowed: "শুরুর নিয়ম {km} কিমি দূরের {site} গবেষণা-স্থান থেকে ধার করা। কম নিশ্চিত।",
  atRank: "{date}-এ বিভাগগুলো",
  atOwn: "নিজস্ব স্থান",
  atBor: "ধার করা",
  atCheckTitle: "একই বিভাগের ভেতরে স্থানভেদে কতটা পার্থক্য?",
  atCheckBody:
    "যে চারটি বিভাগে গবেষণা-স্টেশন আছে, সেখানে স্টেশনটি পাঁচটি স্থানের একটি, আর তার সংখ্যা স্টেশনের নিজের ফলাফলের সাথে হুবহু মেলে। বাকি চারটি স্থান দেখায় একই বিভাগের ভেতরে বর্ষা শুরু কতটা বদলায়।",
  atColMed: "স্টেশনে মধ্যমা শুরু",
  atColWithin: "অন্য ৪টি স্থানে মধ্যমা",
  atColBy20: "২০ জুনের মধ্যে শুরু: স্টেশন / অন্য স্থান",
  atAria:
    "বাংলাদেশের আটটি বিভাগের ৩ডি মানচিত্র। প্রতিটি উঁচু হয় বাছাই করা তারিখের মধ্যে প্রকৃত বর্ষা শুরু হওয়া মৌসুমের হারে। সারণিতে একই সংখ্যা আছে।",
  atNote: "অতীতের হার, পূর্বাভাস নয়।",
  atHint:
    "ঘোরাতে টানুন (ফোনে দুই আঙুলে) · জুম করতে Ctrl + স্ক্রল বা পিঞ্চ করুন · পড়তে বিভাগের ওপর রাখুন",
  division: "বিভাগ",

  obsTitle: "বর্ষা পর্যবেক্ষণাগার",
  obsBody:
    "১৯৮১ থেকে প্রতিটি মৌসুম, চারটি স্থানে: দৈনিক বৃষ্টি, কৃষিভিত্তিক বর্ষা শুরু, ভুয়া শুরু ও ধানক্ষেতের পানির হিসাব।",
  dailyRain: "দৈনিক বৃষ্টিপাত",
  ponding: "আইলঘেরা ক্ষেতে জমা পানি",
  onsetClimTitle: "প্রতি মৌসুমে বর্ষা শুরুর তারিখ",
  onsetClimBody:
    "কৃষিভিত্তিক বর্ষা শুরু (Han নিয়ম) বনাম সাধারণ ৫০ মিমি / ৩ দিনের নিয়ম। ফাঁপা চিহ্ন = আগে ভুয়া শুরু হয়েছিল।",
  hanRule: "কৃষিভিত্তিক শুরু (Han নিয়ম)",
  thresholdRule: "৫০ মিমি / ৩ দিনের নিয়ম",
  falseOnset: "ভুয়া শুরু",
  transplantLine: "রোপণের সীমা (৩০ মিমি)",
  sourceCheck: "ডেটা উৎস যাচাই",
  wetDays: "বৃষ্টির দিন (≥১ মিমি), জুন–সেপ্টেম্বর",
  sourceNote:
    "ERA5 রিঅ্যানালাইসিসে গুঁড়ি বৃষ্টি বেশি: CHIRPS-এর চেয়ে অনেক বেশি বৃষ্টির দিন। খরা-নির্ভর নিয়ম এতে প্রভাবিত হয়, তাই CHIRPS প্রধান উৎস।",
  medianOnset: "মধ্যমা বর্ষা শুরু",
  falseSeasons: "ভুয়া শুরু হওয়া মৌসুম",
  thresholdEarlier: "৫০ মিমি নিয়ম আগে দেয়",

  fcTitle: "বর্ষা শুরুর পূর্বাভাস",
  fcBody:
    "একটি অতীত মৌসুম ও পূর্বাভাসের তারিখ বেছে নিন। মডেল শুধু ওই তারিখ পর্যন্ত বৃষ্টি দেখে, তারপর সবচেয়ে অনুরূপ ১০টি বছর দিয়ে বাকিটা পূরণ করে (ওই মৌসুম বাদে) এবং প্রতিটিতে একই নিয়ম প্রয়োগ করে।",
  method: "পদ্ধতি",
  mAnalog: "অ্যানালগ এনসেম্বল",
  mPerfect: "নিখুঁত ১৫ দিনের পূর্বাভাস",
  mEvolving: "পরিবর্তনশীল জলবায়ু-গড়",
  cdfTitle: "প্রতিটি তারিখের মধ্যে বর্ষা শুরুর সম্ভাবনা",
  weeklyTitle: "বর্ষা শুরুর সপ্তাহ",
  falseGauge: "পরের বৃষ্টির ধারা ভুয়া শুরু",
  window50: "সম্ভাব্য বর্ষা শুরুর সময় (৫০%)",
  cumTitle: "পূর্বাভাসের তারিখ থেকে মোট বৃষ্টি",
  observed: "প্রকৃত",
  analogMedian: "অ্যানালগ মধ্যমা",
  bandInner: "২৫–৭৫%",
  bandOuter: "১০–৯০%",
  before: "তারিখের আগে",
  later: "পরে / হয়নি",
  week: "সপ্তাহ",
  hindcastNote:
    "অতীত-পরীক্ষা: প্রকৃত বর্ষা শুরু শুধু তুলনার জন্য দেখানো। অ্যানালগ বছরে পূর্বাভাসের মৌসুমটি বাদ।",
  perfectNote:
    "“নিখুঁত ১৫ দিনের পূর্বাভাস” পরের ১৫ দিনের প্রকৃত বৃষ্টি নেয়। এটি বাস্তব পূর্বাভাসের সম্ভাব্য সর্বোচ্চ সীমা, বাস্তব পূর্বাভাস নয়।",

  dlTitle: "সিদ্ধান্ত ল্যাব",
  dlBody:
    "বীজতলা কবে করবেন? অনুমানগুলো বদলান — আটটি কৌশল প্রতিটি মৌসুমে আপনার ব্রাউজারেই আবার চলবে।",
  pStar: "পূর্বাভাসে বীজতলার আস্থা p*",
  percolation: "চুইয়ে যাওয়া (মিমি/দিন)",
  soak: "মাটি ভেজাতে প্রয়োজন (মিমি)",
  latePenalty: "দেরিতে রোপণের ক্ষতি (কেজি/হে/দিন)",
  resowCost: "বীজতলা আবার করার খরচ (কেজি/হে)",
  threshold: "রোপণে প্রয়োজনীয় পানি (মিমি)",
  meanLoss: "গড় ক্ষতি",
  cvar: "সবচেয়ে খারাপ ১০% মৌসুম (CVaR)",
  failure: "চারা প্রতিষ্ঠায় ব্যর্থতা",
  resow: "আবার বীজতলা",
  transplantDate: "গড় রোপণ",
  strategy: "কৌশল",
  lossChart: "কৌশলভেদে প্রত্যাশিত ক্ষতি (কম ভালো)",
  seasonGrid: "প্রতি মৌসুমে ক্ষতি",
  sFixed: "নির্দিষ্ট ১৫ জুন",
  sThreshold: "৫০ মিমি / ৩ দিনের নিয়ম",
  sClim: "জলবায়ু-গড় মধ্যমা",
  sHanConfirmed: "Han নিয়ম, বাস্তব সময়ে নিশ্চিত",
  sForecast: "অ্যানালগ-এনসেম্বল পূর্বাভাস",
  sCalForecast: "স্বাভাবিক তারিখ + পূর্বাভাস দেখে অপেক্ষা",
  variety: "ধানের জাত",
  varSensitive: "আলোক-সংবেদনশীল (বিআর১১-ধরন)",
  varInsensitive: "স্বল্পমেয়াদি",
  sPerfect: "নিখুঁত ১৫ দিনের পূর্বাভাস (সীমা)",
  sHindsight: "Han নিয়ম, পরে জেনে (সীমা)",
  boundNote:
    "সীমাগুলো এমন তথ্য ব্যবহার করে যা কৃষকের কাছে থাকে না; এগুলো উন্নতির সুযোগ দেখায়।",
  readinessTitle: "নির্বাচিত মৌসুমে পূর্বাভাসের প্রস্তুতি",
  readinessBody:
    "আজ বীজতলা করলে চারার বয়স ২১–৪৫ দিনের মধ্যে জমিতে পানি জমবে এবং রোপণের পর ফসল টিকে যাবে, তার সম্ভাবনা। যেদিন এটি p* পার হয়, সেদিন বীজতলা করা হয়।",
  tunedTitle: "সীমা-নিয়ম বনাম প্রত্যাশিত-ক্ষতি নিয়ম",
  tunedBody:
    "ডিফল্ট ধারণায় ব্যাকটেস্ট; স্লাইডার এই কার্ড বদলায় না। বাছাই করা পূর্বাভাস প্রতি বছর শুধু বাকি ৪৪ বছর দেখে p* ঠিক করে। প্রত্যাশিত-ক্ষতি নিয়মে কোনো p* নেই: প্রতিদিন এটি পূর্বাভাসের প্রতিটি সদস্যে আজ বীজতলা করা আর ৩ থেকে ২৮ দিন পরে করার তুলনা করে, এবং আজকের খরচ সবচেয়ে কম হলে বীজতলা করে।",
  sBayes: "প্রত্যাশিত-ক্ষতি নিয়ম (p* ছাড়া)",
  sBayesPerfect: "প্রত্যাশিত-ক্ষতি নিয়ম, নিখুঁত ১৫ দিন (সীমা)",
  sForecastTuned: "পূর্বাভাস, p* বাছাই করা (এক বছর বাদ দিয়ে)",
  tunedChosen: "সবচেয়ে বেশি বাছাই হওয়া p*",
  tunedYears: "বছর",
  tunedSameTitle: "পূর্বাভাসের কিছু বার একই কেন?",
  tunedSameBody:
    "প্রায় ১৫ মে থেকে জমিতে পানি জমার সম্ভাবনা ১-এর কাছাকাছি, তাই P ≥ p* হলেই বীজতলা করার নিয়ম পূর্বাভাস যা-ই বলুক প্রথম দিনেই বীজতলা করে। নিখুঁত পূর্বাভাসও একই সিদ্ধান্ত নেয়। ১ জুলাইয়ের আগে রোপণে ফলন কমে, কারণ জমিতে তখনও অন্য ফসল থাকে, তাই দুটিই বড় ক্ষতি করে। দোষ নিয়মের, পূর্বাভাসের নয়: জমি তৈরি হওয়ার সম্ভাবনা বলে না যে এখনই বীজতলা করা লাভজনক কি না। প্রত্যাশিত-ক্ষতি নিয়ম সরাসরি এই প্রশ্নটি করে।",
  tunedEdgeTitle: "বাছাই করা p* আসলে বাছাই নয়",
  tunedEdgeBody:
    "প্রায় প্রতি বছরই বাছাই করা p* খোঁজার সীমার একদম প্রান্তে (০.১ বা ০.৯৫) থাকে। যে সম্ভাবনা প্রায় সবসময় ১-এর কাছে, তার উপর কোনো সীমা কাজ করে না, তাই খোঁজ চরম মানে চলে যায়। প্রত্যাশিত-ক্ষতি নিয়ম এই সীমার জায়গা নেয়।",
  resetDefaults: "আগের মান",
  assumptionsNote:
    "এসব খরচের কয়েকটির জন্য বাংলাদেশের পিয়ার-রিভিউড মান নেই। তাই এগুলো একটি পরিসরে বদলে দেখা হয়, ধরে নেওয়া হয় না।",

  valTitle: "যাচাই",
  valBody:
    "এক-বছর-বাদ অতীত-পরীক্ষা: ১ জুন থেকে ১৩ জুলাই প্রতি সপ্তাহে, চারটি স্থানে, যতক্ষণ বর্ষা শুরু এখনো নিশ্চিত করা যায় না। স্কোরগুলো যথাযথ (proper); ব্যবধান পুরো বছর পুনঃনমুনায়ন করে।",
  rpssTitle: "সাপ্তাহিক বর্ষা-শুরুর পূর্বাভাসের র‍্যাংকড প্রোবাবিলিটি স্কিল",
  rpssBody: "০-এর বেশি = তুলনার চেয়ে ভালো। দাগগুলো ৯০% বছর-বুটস্ট্র্যাপ ব্যবধান।",
  vsStatic: "স্থির জলবায়ু-গড়ের তুলনায়",
  vsEvolving: "পরিবর্তনশীল জলবায়ু-গড়ের তুলনায়",
  reliabilityTitle: "নির্ভরযোগ্যতা: ১৪ দিনের মধ্যে বর্ষা শুরু",
  reliabilityBody:
    "পূর্বাভাসের সম্ভাবনা বনাম বাস্তবে কতবার ঘটেছে। কর্ণরেখায় থাকলে সম্ভাবনা বিশ্বাসযোগ্য।",
  forecastProb: "পূর্বাভাসের সম্ভাবনা",
  observedFreq: "বাস্তব হার",
  sensTitle: "ফলাফল কি টেকসই?",
  sensBody:
    "চুইয়ে যাওয়া, আইল, মাটি ভেজানো, রোপণের পানি, দেরির ক্ষতি, বীজতলার খরচ, খরার দৈর্ঘ্য ও ব্যর্থতার ক্ষতির ৩০০টি এলোমেলো সমন্বয়।",
  winRate: "পূর্বাভাস কৌশল যাদের হারায়",
  canTitle: "আমরা যা পারি আর যা পারি না",
  can1: "সাম্প্রতিক বৃষ্টি আসল না ভুয়া বর্ষা শুরু হওয়ার সম্ভাবনা",
  can2: "২০+ দিন অপেক্ষার চেয়ে দ্রুত, ঝুঁকি-সচেতন নিশ্চিতকরণ",
  can3: "পরের ২–৪ সপ্তাহে বর্ষা শুরুর সম্ভাব্য তারিখের পরিসর",
  cannot1: "এক মাস আগে বর্ষা শুরুর সঠিক দিন",
  cannot2: "ফলন, পোকামাকড়, বন্যা বা দাম",
  cannot3: "বাস্তব আবহাওয়া পূর্বাভাস ছাড়া জলবায়ু-গড়ের চেয়ে অনেক ভালো দক্ষতা",
  cases: "ঘটনা",
  perSite: "স্থানভেদে",

  mtTitle: "পদ্ধতি ও ডেটা",
  mtBody: "এই কাজ পুনরুৎপাদন, সমালোচনা বা সম্প্রসারণের জন্য যা দরকার সব।",

  gTitle: "মহাকাশ থেকে দেখা বর্ষা",
  gBody:
    "নাসার GPM উপগ্রহ কক্ষপথ থেকে বৃষ্টি মাপে। একটি বছর বেছে চালান চাপুন, দেখুন বর্ষা কীভাবে বাংলাদেশে পৌঁছায়, তারপর একটি স্থানে ক্লিক করে সেই মৌসুমের ফল দেখুন।",
  gYear: "বছর",
  gDay: "দিন",
  gPlay: "চালান",
  gPause: "থামান",
  gLive: "এখনকার",
  gLiveOn: "এখনকার: নাসার সর্বশেষ বৃষ্টির ছবি",
  gLoadingRain: "নাসার বৃষ্টির ছবি আসছে",
  gNoImage: "এই দিনের জন্য নাসার বৃষ্টির ছবি নেই।",
  gNoImageYear:
    "নাসার দৈনিক বৃষ্টির ছবি ২০০১ থেকে। এই বছরের জন্য প্যানেল শুধু আমাদের CHIRPS রেকর্ড ব্যবহার করে।",
  gDivisions: "বিভাগ দেখান (যাচাই হয়নি)",
  gBorrowed: "কাছের স্থানের নিয়ম ধার করা",
  gSatNow: "সাদা রেখা: GPM উপগ্রহের কক্ষপথ, এখনকার।",
  gCredit:
    "বৃষ্টি: NASA GIBS, IMERG দৈনিক বৃষ্টির হার। পৃথিবী: NASA Blue Marble। উপগ্রহ: নাসার GPM মডেল, কক্ষপথ CelesTrak থেকে। আমাদের পূর্বাভাস CHIRPS (১৯৮১-২০২৫) দিয়ে তৈরি, যা আলাদা একটি উপগ্রহ-বৃষ্টি রেকর্ড।",
  gOnset: "বর্ষা শুরু",
  gEarly: "আগে",
  gNormal: "স্বাভাবিক",
  gLate: "দেরিতে",
  gNone: "এ বছর বর্ষা শুরু হয়নি",
  gVsRecord: "এই স্থানের ৪৫ মৌসুমের তুলনায়",
  gFalseStarts: "ভুয়া শুরু",
  gFalseNone: "নেই। বৃষ্টি শুরু হয়ে টিকে ছিল।",
  gFalseBody: "বৃষ্টি শুরু হয়ে থেমে গেছে:",
  gTypes: "{site}-এর কৃষক-ধরন, সব ৪৫ মৌসুম",
  gTypesNote:
    "প্রতিটি ধরন হলো একটি জমি (নিচু বা উঁচু), একটি ধানের জাত, একটি সাধারণ বোনার তারিখ ও ঝুঁকি নেওয়ার মনোভাব। ক্ষতিতে পড়া মানে নিজের সাধারণ তারিখে বোনার চেয়ে কম নিশ্চিত-সমতুল্য ফলন।",
  gBroadcast: "সবার জন্য একটি বার্তা (৫০% নিশ্চিত হলে বুনুন)",
  gOwn: "প্রতিটি ধরনের নিজের মাত্রা",
  gOfTypes: "/{n} ধরন ক্ষতিতে",
  gAllSites:
    "চার স্থান মিলিয়ে: একটি বার্তায় {a}% কৃষক-ধরন ক্ষতিতে পড়ে, নিজের মাত্রায় {b}%।",
  gOpenForecast: "{site}-এর পুরো পূর্বাভাস খুলুন",
  gAria: "নাসার বৃষ্টি ও GPM উপগ্রহসহ বাংলাদেশের ত্রিমাত্রিক গ্লোব",
  gNoWebgl: "এই ব্রাউজারে ত্রিমাত্রিক গ্লোব আঁকা যাচ্ছে না, তাই সমতল মানচিত্র দেখানো হলো।",

  heroClaim:
    "সবার জন্য একটি রোপণ-তারিখ বেশিরভাগ কৃষকের ক্ষতি করে। মনসুনসেন্স প্রত্যেক কৃষককে তাঁর নিজের সিদ্ধান্ত দেয়।",
  satS1: "নাসার একটি উপগ্রহ মহাকাশ থেকে বৃষ্টি মাপে।",
  satS1Sub:
    "GPM-এ আছে একটি বৃষ্টি-রাডার, যা ঝড়ের ভেতর দেখে, আর একটি মাইক্রোওয়েভ ইমেজার, যা গ্রীষ্মমণ্ডলের বৃষ্টির মানচিত্র বানায়।",
  satS2: "৪৫ বছরের বৃষ্টি, বাংলাদেশের চারটি স্থানে।",
  satS2Sub:
    "বরিশাল, যশোর, রাজশাহী ও দিনাজপুর, ১৯৮১ থেকে ২০২৫ পর্যন্ত প্রতিদিন, CHIRPS থেকে: বৃষ্টিমাপক যন্ত্রে যাচাই করা উপগ্রহ-বৃষ্টি।",
  satS3: "একটি সিদ্ধান্তে রূপান্তর: আমনের বীজতলা কখন করবেন।",
  satS3Sub:
    "সবার জন্য একটি তারিখ নয়, বরং একটি সম্ভাবনা, যা প্রত্যেক কৃষক নিজের ঝুঁকির সঙ্গে মিলিয়ে নিতে পারেন।",
  satDpr: "DPR · বৃষ্টি-রাডার",
  satGmi: "GMI · মাইক্রোওয়েভ ইমেজার",
  satCaption:
    "নাসার GPM Core Observatory-র ত্রিমাত্রিক মডেল (নাসা, পাবলিক ডোমেইন)। অবস্থান বোঝানোর জন্য দেখানো। পৃথিবী: NASA Blue Marble।",
  satAria: "বাংলাদেশের ওপরে নাসার GPM উপগ্রহের ত্রিমাত্রিক মডেল",
  satNoWebgl: "এই ব্রাউজারে ত্রিমাত্রিক উপগ্রহ আঁকা যাচ্ছে না।",
  probShort:
    "বর্ষার আগের বৃষ্টি দেখে মনে হয় মৌসুম শুরু হয়ে গেছে। কৃষক বীজতলা করেন, তারপর খরা আসে আর চারা বুড়িয়ে যায় বা মরে যায়।",
  findHead: "সবার জন্য একটি তারিখ বেশিরভাগ কৃষকের ক্ষতি করে",
  findIntro:
    "আমরা চার স্থানে ৪৫ মৌসুম ধরে ১৪৪ ধরনের কৃষক পরীক্ষা করেছি। প্রতিটি বিন্দু একটি ধরন। লাল: নিজের সাধারণ তারিখে বোনার চেয়ে ক্ষতিতে।",
  findOne: "সবার জন্য একটি বার্তা",
  findOwn: "প্রত্যেক কৃষকের নিজের মাত্রা",
  findWorse: "ক্ষতিতে",
  trustTitle: "প্রতিটি সংখ্যা কেন যাচাই করা যায়",
  trust1: "মৌসুম, যেন সরাসরি চলছে এমনভাবে আবার চালানো",
  trust1Note:
    "৪ স্থান × ৪৫ বছর, ১৯৮১ থেকে ২০২৫। পূর্বাভাস শুধু প্রকাশের দিন পর্যন্ত বৃষ্টি দেখে।",
  trust2: "জলবায়ু-গড়ের তুলনায় পূর্বাভাসের দক্ষতা",
  trust2Note: "সাপ্তাহিক বর্ষা শুরু, RPSS, পুরো বছর পুনর্নমুনা করে ৯০% পরিসরসহ",
  trust3Title: "এটি যা নয়",
  trust3:
    "গবেষণা সফটওয়্যার, সরকারি পরামর্শ নয়। এখনো কৃষকদের সঙ্গে মাঠে পরীক্ষা হয়নি। যেখানে পূর্বাভাস কোনো কৃষক-ধরনের ক্ষতি করে, আমরা তা বলি।",
  trustLink: "আমরা কীভাবে যাচাই করি দেখুন",
  toolTitle: "টুলের ভেতরে কী আছে",
  install: "অ্যাপ ইনস্টল করুন",
  satSitesNote: "তারিখ: প্রতিটি স্থানের বর্ষা শুরুর মধ্যমা, ১৯৮১-২০২৫।",
  close: "বন্ধ করুন",
  installTitle: "মনসুনসেন্স ইনস্টল করুন",
  installWhy:
    "হোম স্ক্রিনে যোগ করুন। এটি অ্যাপের মতো খুলবে, আর একবার খোলার পর ইন্টারনেট ছাড়াও চলবে।",
  installIos1: "Safari-র নিচের Share বোতামে চাপুন",
  installIos2: "নিচে নেমে \u201cAdd to Home Screen\u201d-এ চাপুন",
  installIos3: "\u201cAdd\u201d চাপুন। হোম স্ক্রিনে মনসুনসেন্স চলে আসবে।",
  installAnd1: "ব্রাউজারের মেনু খুলুন (উপরে ডানে ⋮)",
  installAnd2: "\u201cInstall app\u201d বা \u201cAdd to Home screen\u201d-এ চাপুন",
  installAnd3: "নিশ্চিত করতে \u201cInstall\u201d চাপুন",
  installDesk1: "ঠিকানা বারের ডান পাশে ইনস্টল চিহ্নে ক্লিক করুন (Chrome বা Edge)",
  installDesk2: "অথবা ব্রাউজারের মেনু খুলে \u201cInstall MonsoonSense\u201d বেছে নিন",
  installNo:
    "এই ব্রাউজারে অ্যাপ ইনস্টল করা যায় না। পেজটি Chrome, Edge বা Safari-তে খুলে আবার ইনস্টল চাপুন।",
  installOk: "বুঝেছি",
  liveNow: "লাইভ: ৬৪ জেলার এই সপ্তাহের রোপণ পরামর্শ, হালনাগাদ",
  tool1Title: "পর্যবেক্ষণাগার",
  tool1Body:
    "১৯৮১ থেকে প্রতিটি মৌসুম, চার স্থানে: দৈনিক বৃষ্টি, বর্ষা আসলে কবে শুরু হয়েছিল, আর ভুয়া শুরুগুলো।",
  tool2Title: "বর্ষা শুরুর পূর্বাভাস",
  tool2Body: "প্রতিটি তারিখের মধ্যে বর্ষা শুরু হওয়ার সম্ভাবনা, বৃষ্টি আসার সঙ্গে সঙ্গে হালনাগাদ।",
  tool3Title: "সিদ্ধান্ত পরীক্ষাগার",
  tool3Body: "৪৫টি আসল মৌসুমে একটি বোনার নিয়ম চালিয়ে দেখুন, কত ধান নষ্ট হয়।",
  tool4Title: "যাচাই",
  tool4Body:
    "পূর্বাভাস কতটা ভালো, আসলে যা ঘটেছে তার সঙ্গে মিলিয়ে, যেখানে ব্যর্থ হয় সেটিসহ।",
};

export type Lang = "en" | "bn";
export type TKey = keyof typeof en;
const DICTS: Record<Lang, Dict> = { en, bn };

interface LangCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: TKey) => string;
  /** Locale-aware number formatting (Bangla digits in bn). */
  num: (x: number, digits?: number) => string;
  /** Short calendar date for a season day of a given year. */
  date: (iso: string) => string;
}

const Ctx = createContext<LangCtx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    const saved = localStorage.getItem("ms-lang");
    if (saved === "bn" || saved === "en") setLangState(saved);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem("ms-lang", l);
  }, []);
  const value = useMemo<LangCtx>(() => {
    const locale = lang === "bn" ? "bn-BD" : "en-GB";
    const dateFmt = new Intl.DateTimeFormat(locale, {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    });
    return {
      lang,
      setLang,
      t: (k) => DICTS[lang][k],
      num: (x, digits = 0) =>
        new Intl.NumberFormat(locale, {
          maximumFractionDigits: digits,
          minimumFractionDigits: digits,
        }).format(x),
      date: (iso) => dateFmt.format(new Date(`${iso}T00:00:00Z`)),
    };
  }, [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLang(): LangCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useLang outside LangProvider");
  return c;
}
