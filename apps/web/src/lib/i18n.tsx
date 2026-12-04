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
  brand: "MONSOONSENSE",
  tagline: "Monsoon onset & planting-decision intelligence",
  navOverview: "Overview",
  navObservatory: "Observatory",
  navForecast: "Onset Forecast",
  navDecision: "Decision Lab",
  navValidation: "Validation",
  navMethods: "Methods",
  langToggle: "বাংলা",
  disclaimer:
    "Research software. Not an official agricultural advisory — in Bangladesh, follow BMD, DAE and BAMIS guidance.",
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

  heroEyebrow: "Research software · Bangladesh · Rainfed Aman rice",
  heroTitle1: "When is it",
  heroTitle2: "safe to plant?",
  heroBody:
    "MONSOONSENSE turns 45 years of satellite rainfall into probabilistic, false-onset-aware planting decisions for rainfed Aman rice, and tests every decision against what a farmer could actually have known at the time.",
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
    "A fixed mid-June nursery is hard to beat. Every onset-triggered strategy — even perfect hindsight of the Han onset — acts earlier than it needs to and pays for early-season dry spells. In this model the value of onset information for transplanted rice is not in starting earlier, but in quantifying risk.",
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
    "Nursery age × field ponding. Seven strategies backtested over 45 seasons with losses, tail risk (CVaR) and year-bootstrap intervals.",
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
    "When should the nursery be sown? Change the assumptions and watch all seven strategies re-run over every season in your browser.",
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
  sPerfect: "Perfect 15-day forecast (bound)",
  sHindsight: "Han rule, hindsight (bound)",
  boundNote: "Bounds use information no farmer has; they show the headroom.",
  readinessTitle: "Forecast readiness in the selected season",
  readinessBody:
    "Probability that a nursery sown today will find a ponded field once seedlings are 21–45 days old, and that the crop then establishes. The nursery is sown the first day it crosses p*.",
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
    "জুনের মাঝামাঝি নির্দিষ্ট বীজতলাকে হারানো কঠিন। বর্ষা-শুরু দেখে নেওয়া প্রতিটি কৌশল — এমনকি পরে জেনে নেওয়া Han তারিখও — প্রয়োজনের আগে কাজ শুরু করে এবং মৌসুমের শুরুর খরার মূল্য দেয়। এই মডেলে রোপা ধানের জন্য বর্ষা-শুরুর তথ্যের মূল্য আগে শুরু করায় নয়, ঝুঁকি পরিমাপে।",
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
    "চারার বয়স × জমিতে জমা পানি। সাতটি কৌশল ৪৫ মৌসুমে পরীক্ষিত — ক্ষতি, চরম ঝুঁকি (CVaR) ও বছর-বুটস্ট্র্যাপ ব্যবধানসহ।",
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
    "বীজতলা কবে করবেন? অনুমানগুলো বদলান — সাতটি কৌশল প্রতিটি মৌসুমে আপনার ব্রাউজারেই আবার চলবে।",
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
  sPerfect: "নিখুঁত ১৫ দিনের পূর্বাভাস (সীমা)",
  sHindsight: "Han নিয়ম, পরে জেনে (সীমা)",
  boundNote:
    "সীমাগুলো এমন তথ্য ব্যবহার করে যা কৃষকের কাছে থাকে না; এগুলো উন্নতির সুযোগ দেখায়।",
  readinessTitle: "নির্বাচিত মৌসুমে পূর্বাভাসের প্রস্তুতি",
  readinessBody:
    "আজ বীজতলা করলে চারার বয়স ২১–৪৫ দিনের মধ্যে জমিতে পানি জমবে এবং রোপণের পর ফসল টিকে যাবে, তার সম্ভাবনা। যেদিন এটি p* পার হয়, সেদিন বীজতলা করা হয়।",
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
