// Builds poster.html from data/processed/backtest.json so every number traces to the backtest.
// Usage (from the repo root):  node docs/presentation/poster/build-poster.mjs [--pdf]
// --pdf also writes poster.pdf (A2 portrait) and poster-preview.png using Playwright's Chromium.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const b = JSON.parse(
  readFileSync(join(here, "../../../data/processed/backtest.json"), "utf8"),
);
const mark = readFileSync(join(here, "mark.svg"), "utf8");
const qr = readFileSync(join(here, "qr.svg"), "utf8").replace(
  /<\?xml[^>]*\?>/,
  "",
);

const pct = (x, d = 0) => (x * 100).toFixed(d);
const sites = ["dinajpur", "rajshahi", "jashore", "barishal"]; // north to south, like the map
const names = {
  dinajpur: "Dinajpur",
  rajshahi: "Rajshahi",
  jashore: "Jashore",
  barishal: "Barishal",
};
const falseShare = (id) => {
  const o = b.sites[id].onsets.chirps;
  return o.filter((s) => s.falseOnsets.length).length / o.length;
};
const all = sites.flatMap((id) => b.sites[id].onsets.chirps);
const pooledFalse = all.filter((s) => s.falseOnsets.length).length / all.length;
const rp = b.pooled.verification.rpss;
const wb = b.pooled.whoBenefits;
const rpssV = pct(rp.analog.vsEvolving.value, 1);
const rpssLo = pct(rp.analog.vsEvolving.lo, 1);
const rpssHi = pct(rp.analog.vsEvolving.hi, 1);
const perfect = pct(rp.perfect15.vsEvolving.value);
const siteIds = Object.keys(b.sites);
// "Matches or beats": the 90% interval of (expected-loss rule − fixed 15 June) reaches zero or below.
const bayesOk = siteIds.filter(
  (id) => b.sites[id].decisions.forecastBayes.vsFixed.lo <= 0,
).length;
const cases = b.pooled.verification.cases;

const siteRows = sites
  .map(
    (id) => `<div class="srow"><span class="sname">${names[id]}</span>
      <span class="sbar"><i style="width:${pct(falseShare(id))}%"></i></span>
      <span class="spct">${pct(falseShare(id))}%</span></div>`,
  )
  .join("");

const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>MONSOONSENSE poster, A2</title>
<link rel="stylesheet" href="fonts.css">
<style>
@page { size: 420mm 594mm; margin: 0; }
:root { --ink:#111; --muted:#474747; --subtle:#666; --sheet:#fbfbf8; --rule:#cfcac0; --sea:#dceef8;
  --rain:#0b6fa8; --dry:#a64b1c; --green:#00715f; --sun:#8a6100; --risk:#b8322a; }
* { box-sizing: border-box; margin: 0; }
html, body { width: 420mm; height: 594mm; background: var(--sheet); color: var(--ink); }
body { font-family: Barlow, "Hind Siliguri", sans-serif; font-variant-numeric: tabular-nums; font-size: 28px; line-height: 1.38; overflow: hidden; }
.frame { position: absolute; inset: 40px; border: 3px solid var(--ink); }
.frame::after { content: ""; position: absolute; inset: 10px; border: 2px solid var(--ink); pointer-events: none; }
.page { position: absolute; inset: 40px; padding: 46px 52px 40px; display: flex; flex-direction: column; }
header.title { display: flex; align-items: center; gap: 30px; padding-bottom: 26px; border-bottom: 3px solid var(--ink); }
header.title svg { width: 100px; height: 100px; flex: none; }
.word { font-family: "Barlow Condensed", sans-serif; font-size: 92px; font-weight: 700; letter-spacing: .06em; line-height: .9; text-transform: uppercase; }
.tag { font-size: 30px; color: var(--muted); margin-top: 6px; }
.keys { margin-left: auto; display: flex; gap: 32px; }
.keys div { font-size: 26px; font-weight: 500; white-space: nowrap; }
.keys b { display: block; font-family: "Barlow Condensed", sans-serif; font-weight: 500; font-size: 21px; letter-spacing: .06em; text-transform: uppercase; color: var(--subtle); }
h1 { font-family: "Barlow Condensed", "Hind Siliguri", sans-serif; font-size: 140px; font-weight: 700; line-height: .98; margin-top: 22px; }
.bn { font-size: 52px; font-weight: 600; color: var(--muted); font-family: "Hind Siliguri", sans-serif; line-height: 1.2; }
.hero { display: grid; grid-template-columns: 880px 1fr; gap: 44px; margin-top: 22px; height: 540px; }
.map { border: 2px solid var(--ink); overflow: hidden; background: #fff; position: relative; }
.map img { width: 100%; height: 100%; object-fit: cover; object-position: center 82%; display: block; }
.mapcap { position: absolute; left: 0; right: 0; bottom: 0; background: var(--sheet); border-top: 2px solid var(--ink); padding: 10px 18px; font-size: 22px; color: var(--muted); }
.lede { font-size: 27px; line-height: 1.34; }
.read { margin-top: 14px; border-top: 3px solid var(--ink); padding-top: 12px; }
.big { font-family: "Barlow Condensed", sans-serif; font-weight: 700; font-size: 130px; line-height: .9; color: var(--dry); }
.bigline { font-size: 26px; font-weight: 600; line-height: 1.2; margin: 4px 0 8px; }
.srow { display: grid; grid-template-columns: 132px 1fr 70px; align-items: center; gap: 12px; border-top: 1px solid var(--rule); padding: 3px 0; font-size: 25px; }
.sbar { height: 14px; background: var(--sea); display: block; } .sbar i { display: block; height: 100%; background: var(--dry); }
.spct { text-align: right; font-weight: 600; }
.cols { display: grid; grid-template-columns: .8fr 1.2fr; gap: 56px; margin-top: 22px; flex: 1; min-height: 0; font-size: 26px; }
h2 { font-family: "Barlow Condensed", sans-serif; font-size: 58px; font-weight: 700; line-height: 1; padding-bottom: 8px; border-bottom: 3px solid var(--ink); }
.step { display: grid; grid-template-columns: 62px 1fr; gap: 20px; padding: 13px 0; border-bottom: 1px solid var(--rule); }
.num { width: 54px; height: 54px; border: 2px solid var(--ink); font-family: "Barlow Condensed", sans-serif; font-weight: 700; font-size: 38px; display: grid; place-items: center; }
.step b, .find b { font-family: "Barlow Condensed", sans-serif; font-size: 36px; font-weight: 700; display: block; line-height: 1.1; margin-bottom: 4px; }
.find { display: grid; grid-template-columns: 330px 1fr; gap: 22px; padding: 13px 0; border-bottom: 1px solid var(--rule); align-items: start; }
.fig { font-family: "Barlow Condensed", sans-serif; font-weight: 700; font-size: 82px; line-height: .92; color: var(--green); white-space: nowrap; }
.fig .a { color: var(--dry); } .fig small { font-size: 40px; } .fig.two { font-size: 68px; }
.note { font-size: 23px; color: var(--muted); margin-top: 4px; line-height: 1.3; }
.limits { border-top: 3px solid var(--ink); margin-top: 6px; padding-top: 12px; display: grid; grid-template-columns: 210px repeat(4, 1fr); gap: 22px; font-size: 22px; line-height: 1.28; }
.limits h3 { font-family: "Barlow Condensed", sans-serif; font-size: 40px; font-weight: 700; line-height: 1; }
.limits div + div { border-left: 1px solid var(--rule); padding-left: 22px; }
footer { display: grid; grid-template-columns: 1fr 190px; gap: 36px; margin-top: 18px; padding-top: 14px; border-top: 1px solid var(--ink); font-size: 21px; color: var(--muted); line-height: 1.32; align-items: center; }
footer p + p { margin-top: 5px; }
.qr { text-align: center; font-size: 19px; color: var(--ink); } .qr svg { width: 150px; height: 150px; display: block; margin: 0 auto 4px; }
.warn { color: var(--ink); font-weight: 600; }
</style></head><body>
<div class="frame"></div>
<div class="page">
<header class="title">${mark}
  <div><div class="word">MonsoonSense</div><div class="tag">Monsoon onset &amp; planting-decision intelligence</div></div>
  <div class="keys"><div><b>Rain</b>CHIRPS v2.0, 0.05°</div><div><b>Seasons</b>1981–2025</div><div><b>Onset rule</b>Han et al. 2024</div></div>
</header>
<h1>When is it safe to plant?</h1>
<div class="bn">কখন রোপণ করা নিরাপদ?</div>

<section class="hero">
  <div class="map"><img src="tower-map.png" alt="3D map of Bangladesh with one stacked tower of 45 seasons at each of four rain sites">
    <div class="mapcap">Each tower is one rain site. Each slice is one season: 1981 at the bottom, 2025 at the top. Darker blue: the real monsoon came earlier.</div></div>
  <div>
    <p class="lede">Aman rice farmers plant with the monsoon. An early shower can look like the start. If the rain then stops, the seedlings die. We turn that risk into a probability.</p>
    <div class="read">
      <div class="big">${pct(pooledFalse)}%</div>
      <div class="bigline">of ${all.length} site-seasons had a false start.</div>
      ${siteRows}
    </div>
  </div>
</section>

<section class="cols">
  <div>
    <h2>How it works</h2>
    <div class="step"><div class="num">1</div><div><b>Replay similar years</b>On any day, keep the rain so far. Continue it with the 10 most similar past years, never the season itself.</div></div>
    <div class="step"><div class="num">2</div><div><b>Judge every replay</b>Apply the onset rule of Han et al., with its false-onset test, to each one. The share showing a safe start is the probability.</div></div>
    <div class="step"><div class="num">3</div><div><b>Check the field</b>A daily water model tracks soaking and ponding, and two clocks: nursery age and field water. Both must be ready to transplant.</div></div>
  </div>
  <div>
    <h2>What we found</h2>
    <div class="find"><div class="fig">+${rpssV}%</div><div><b>Skill over climatology</b>Weekly onset score (RPSS). 90% range ${rpssLo} to ${rpssHi}. A perfect 15-day forecast would reach about ${perfect}%.
      <div class="note">${cases} test cases, each year hidden in turn.</div></div></div>
    <div class="find"><div class="fig two"><span class="a">${pct(wb.broadcastLoss)}%</span> <small>to</small> ${pct(wb.probabilisticLoss)}%</div><div><b>Farmers worse off</b>One go-or-wait message, against each farmer using the probability with their own risk limit.
      <div class="note">${wb.types} modelled farmer types. <span style="font-family:'Hind Siliguri',sans-serif;font-size:24px">একটি বার্তা বনাম নিজের ঝুঁকির সীমা</span></div></div></div>
    <div class="find"><div class="fig">${bayesOk} <small>of</small> ${siteIds.length}</div><div><b>Sites where it matches 15 June</b>Our rule weighs sowing today against waiting, with nothing to tune. It finds mid-June on its own.
      <div class="note">Helps most where rain varies most.</div></div></div>
  </div>
</section>

<section class="limits">
  <h3>What we do not claim</h3>
  <div>It does not predict the monsoon a month ahead.</div>
  <div>It is not a yield forecast.</div>
  <div>Satellite onset dates run 8 to 27 days later than station dates.</div>
  <div>Farmer types are modelled, not surveyed.</div>
</section>

<footer>
  <div>
    <p><span class="warn">Research software, not an official advisory. Follow BMD, DAE and BAMIS.</span></p>
    <p>Onset rule: Han E., Montes C., Hussain S.G., Krupnik T.J. (2024), Climatic Change 177:77. Rain: CHIRPS v2.0, UCSB Climate Hazards Center, via SERVIR ClimateSERV. Evaporation: ERA5, Copernicus, via Open-Meteo, FAO-56. Boundaries: Natural Earth.</p>
    <p>Team: Zubayer Hasan Shaad · Ashfaq Zarif</p>
  </div>
  <div class="qr">${qr}monsoonsense.vercel.app</div>
</footer>
</div>
</body></html>`;

writeFileSync(join(here, "poster.html"), html);
console.log("wrote poster.html");

if (process.argv.includes("--pdf")) {
  const { chromium } = await import(
    pathToFileURL(
      join(process.cwd(), "node_modules/@playwright/test/index.mjs"),
    ).href
  );
  const browser = await chromium.launch({
    executablePath: process.env.PW_CHROMIUM_PATH || undefined,
  });
  const page = await browser.newPage({
    viewport: { width: 1588, height: 2246 },
    deviceScaleFactor: 2,
  });
  await page.goto(pathToFileURL(join(here, "poster.html")).href);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  const over = await page.evaluate(() => {
    const r = (sel) => document.querySelector(sel)?.getBoundingClientRect();
    const secs = [".hero", ".cols", ".limits", "footer"].map((s) => [s, r(s)]);
    const gaps = [];
    for (let i = 0; i < secs.length - 1; i++) {
      gaps.push([
        secs[i][0] + " -> " + secs[i + 1][0],
        Math.round(secs[i + 1][1].top - secs[i][1].bottom),
      ]);
    }
    const heroOver = [...document.querySelector(".hero").children].map((c) =>
      Math.round(
        c.lastElementChild.getBoundingClientRect().bottom -
          document.querySelector(".hero").getBoundingClientRect().bottom,
      ),
    );
    const cols = document.querySelector(".cols");
    const cb = cols.getBoundingClientRect().bottom;
    const kids = [...cols.children].map((c) =>
      Math.round(c.lastElementChild.getBoundingClientRect().bottom - cb),
    );
    const frame = r(".page");
    return {
      heroLastChildBottomMinusHeroBottomPx: heroOver,
      gaps,
      colsLastChildBottomMinusColsBottomPx: kids,
      keysRight: Math.round(r(".keys").right),
      pageRight: Math.round(r(".page").right - 52),
      footerBottom: Math.round(r("footer").bottom),
      pageBottom: Math.round(frame.bottom),
    };
  });
  console.log(
    "layout check (gaps >= 0, last-child offsets <= 0, header keys inside page)",
    JSON.stringify(over),
  );
  await page.pdf({
    path: join(here, "poster.pdf"),
    width: "420mm",
    height: "594mm",
    printBackground: true,
  });
  await page.screenshot({ path: join(here, "poster-preview.png") });
  await browser.close();
  console.log("wrote poster.pdf and poster-preview.png");
}
