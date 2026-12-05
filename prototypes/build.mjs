// Builds 3 brand-direction prototypes from real MonsoonSense data.
// Usage: node prototypes/build.mjs  → prototypes/survey.html, gauge.html, pluvio.html
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const map = json("apps/web/src/data/map.json");
const bt = json("data/processed/backtest.json");
const barishal = json("data/processed/sites/barishal.json");

const SITES = ["barishal", "jashore", "rajshahi", "dinajpur"];
const NAME = { barishal: "Barishal", jashore: "Jashore", rajshahi: "Rajshahi", dinajpur: "Dinajpur" };
const BN = { barishal: "বরিশাল", jashore: "যশোর", rajshahi: "রাজশাহী", dinajpur: "দিনাজপুর" };
const LONLAT = { barishal: [90.37, 22.7], jashore: [89.21, 23.17], rajshahi: [88.6, 24.37], dinajpur: [88.64, 25.63] };
// Season day index: 0 = 1 April (engine/season.ts SEASON_START).
const date = (i) => new Date(Date.UTC(2001, 3, 1) + i * 864e5);
const MON = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const fmt = (i) => `${date(i).getUTCDate()} ${MON[date(i).getUTCMonth()]}`;
assert.equal(fmt(44), "15 May");
assert.equal(fmt(80), "20 Jun");

const stats = Object.fromEntries(
  SITES.map((k) => {
    const o = bt.sites[k].onsets.chirps;
    const v = o.map((x) => x.han).filter((x) => x != null).sort((a, b) => a - b);
    const q = (p) => v[Math.round((v.length - 1) * p)];
    return [k, {
      n: o.length, none: o.length - v.length, p10: q(0.1), med: q(0.5), p90: q(0.9),
      falsePct: Math.round((o.filter((x) => x.falseOnsets.length).length / o.length) * 100),
      by20Jun: o.filter((x) => x.han != null && x.han <= 80).length,
      y2025: o.at(-1),
    }];
  }),
);
assert.equal(stats.barishal.falsePct, 84);
const pStar = bt.config.pStar;

// Scale bar: km per map pixel from two sites (haversine vs projected distance).
const hav = ([a, b], [c, d]) => {
  const r = Math.PI / 180, x = Math.sin(((d - b) * r) / 2) ** 2 + Math.cos(b * r) * Math.cos(d * r) * Math.sin(((c - a) * r) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
};
const [p1, p2] = [map.sites.barishal, map.sites.dinajpur];
const kmPerPx = hav(LONLAT.barishal, LONLAT.dinajpur) / Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
const px100km = 100 / kmPerPx;

// Barishal cumulative rain, 1 Apr – 30 Sep (183 days), every year.
const t0 = Date.UTC(1981, 0, 1);
const traces = bt.sites.barishal.years.map((y) => {
  const i0 = (Date.UTC(y, 3, 1) - t0) / 864e5;
  let c = 0;
  return barishal.rainChirps.slice(i0, i0 + 183).map((r) => (c += r));
});
const maxCum = Math.max(...traces.map((t) => t.at(-1)));

const fonts = (q) => `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${q}&display=swap">`;
const page = (title, head, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>${head}</head><body>${body}</body></html>`;
const NAV = ["Overview", "Observatory", "Forecast", "Decision lab", "Findings", "Validation", "Methods"];

/* ---------- A. Survey Sheet ---------- */
{
  const mapX = (d) => (d / 167) * 100; // unused guard
  void mapX;
  const span = [44, 167]; // 15 May – 15 Sep
  const x = (d) => (((Math.min(Math.max(d, span[0]), span[1]) - span[0]) / (span[1] - span[0])) * 100).toFixed(2);
  const ticks = [[44, "15 May"], [75, "15 Jun"], [105, "15 Jul"], [136, "15 Aug"], [167, "15 Sep"]];
  const rows = SITES.map((k) => {
    const s = stats[k];
    return `<tr><th scope="row"><span class="place">${NAME[k]}</span><span class="bn">${BN[k]}</span></th>
<td class="bar"><div class="track"><span class="range" style="left:${x(s.p10)}%;width:${(x(s.p90) - x(s.p10)).toFixed(2)}%"></span><span class="med" style="left:${x(s.med)}%"></span></div></td>
<td class="num">${fmt(s.med)}</td><td class="num">${s.falsePct}%</td></tr>`;
  }).join("");
  const sites = SITES.map((k) => {
    const [sx, sy] = map.sites[k];
    return `<g transform="translate(${sx},${sy})"><path d="M0 -7 L6.5 4.5 H-6.5 Z" fill="#111" /><circle r="1.3" fill="#fff"/><text x="10" y="4" class="lbl">${NAME[k].toUpperCase()}</text><text x="10" y="17" class="lbl2">${fmt(stats[k].med)}</text></g>`;
  }).join("");
  const body = `
<div class="sheet">
<header class="title">
  <div><h1>MonsoonSense</h1><p class="sub">Agronomic monsoon onset for rainfed Aman rice · Bangladesh</p></div>
  <dl class="meta"><div><dt>Rain</dt><dd>CHIRPS v2.0, 0.05°</dd></div><div><dt>Seasons</dt><dd>1981–2025</dd></div><div><dt>Onset rule</dt><dd>Han et al. 2024</dd></div></dl>
</header>
<main>
  <figure class="map">
    <svg viewBox="0 0 520 640" role="img" aria-label="Map of Bangladesh with the four study sites and their median onset dates">
      <defs><pattern id="water" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 3 H6" stroke="#0E86C8" stroke-width=".5" opacity=".55"/></pattern></defs>
      <rect width="520" height="640" fill="#DCEEF8"/><rect width="520" height="640" fill="url(#water)"/>
      <path d="${map.neighbours}" fill="#F2F0EA" stroke="#9C8F7A" stroke-width=".7"/>
      <path d="${map.graticule}" fill="none" stroke="#0E86C8" stroke-width=".5" opacity=".5"/>
      <path d="${map.bangladesh}" fill="#fff" stroke="#111" stroke-width="1.3"/>
      <text x="${map.bay[0]}" y="${map.bay[1]}" class="water">Bay of Bengal</text>
      ${sites}
    </svg>
    <figcaption><span class="scale" style="width:${px100km.toFixed(1)}px"></span>100 km <span class="note">· triangles mark the four rain sites; date = median onset</span></figcaption>
  </figure>
  <section class="legend" aria-labelledby="lg">
    <h2 id="lg">When does the real monsoon start?</h2>
    <p class="lede">Each bar spans the middle 80% of 45 seasons. The black tick is the median. A false onset is rain that qualifies, then fails with a damaging dry spell.</p>
    <table>
      <thead><tr><th scope="col">Site</th><th scope="col" class="bar"><div class="ticks">${ticks.map(([d, l]) => `<span style="left:${x(d)}%">${l}</span>`).join("")}</div></th><th scope="col" class="num">Median</th><th scope="col" class="num">Seasons with a false onset</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="read">Barishal's median onset is <strong>${fmt(stats.barishal.med)}</strong>, a month after Dinajpur's. ${stats.barishal.falsePct}% of its seasons had at least one false start.</p>
  </section>
</main>
<footer>
  <nav class="index" aria-label="Sheets">${NAV.map((n, i) => `<a href="#"${i === 0 ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
  <p class="disc">Research software. Not an official advisory: follow BMD, DAE and BAMIS guidance.</p>
</footer>
</div>`;
  const css = `<style>
:root{--ink:#111;--cyan:#0E86C8;--sienna:#9A4B26;--paper:#FBFBF8}
*{box-sizing:border-box}html{background:#E9E8E3}body{margin:0;font-family:'Barlow',sans-serif;color:var(--ink);font-variant-numeric:tabular-nums}
::selection{background:#DCEEF8}
.sheet{max-width:1400px;margin:24px auto;background:var(--paper);border:1px solid var(--ink);outline:5px double var(--ink);outline-offset:6px;padding:28px 40px 20px}
.title{display:flex;justify-content:space-between;align-items:end;border-bottom:1px solid var(--ink);padding-bottom:14px}
h1{margin:0;font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:64px;letter-spacing:.06em;text-transform:uppercase;line-height:.9}
.sub{margin:8px 0 0;font-size:17px}
.meta{display:flex;gap:28px;margin:0}.meta dt{font-family:'Barlow Condensed';font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:#555}.meta dd{margin:2px 0 0;font-size:15px}
main{display:grid;grid-template-columns:minmax(0,520px) minmax(0,1fr);gap:56px;padding:24px 0}
.map{margin:0}.map svg{width:100%;height:auto;border:1px solid var(--ink)}
.lbl{font-family:'Barlow Condensed';font-weight:600;font-size:13px;letter-spacing:.08em}.lbl2{font-family:'Barlow';font-size:12px;fill:#333}
.water{font-family:'Source Serif 4',serif;font-style:italic;font-size:15px;fill:var(--cyan);text-anchor:middle;letter-spacing:.06em}
figcaption{margin-top:10px;font-size:13px;display:flex;align-items:center;gap:8px}.scale{display:inline-block;height:6px;border:1px solid var(--ink);border-top:0;background:linear-gradient(90deg,var(--ink) 50%,transparent 50%)}.note{color:#555}
.legend h2{margin:8px 0 10px;font-family:'Barlow Condensed';font-weight:700;font-size:40px;line-height:1.05}
.lede{margin:0 0 26px;max-width:62ch;font-size:16px;line-height:1.5}
table{width:100%;border-collapse:collapse}thead th{font-family:'Barlow Condensed';font-weight:500;font-size:13px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:0 0 8px;border-bottom:1px solid var(--ink);vertical-align:bottom}
tbody th{text-align:left}tbody th,tbody td{padding:16px 0;border-bottom:1px solid #CFCAC0;vertical-align:middle}
.place{display:block;font-family:'Barlow Condensed';font-weight:600;font-size:20px;letter-spacing:.04em}.bn{font-family:'Hind Siliguri';font-size:14px;color:#444}
td.bar,th.bar{width:46%;padding-right:24px}.track{position:relative;height:22px;background:repeating-linear-gradient(90deg,transparent 0 calc(24.4% - 1px),#CFCAC0 calc(24.4% - 1px) 24.4%)}
.range{position:absolute;top:8px;height:6px;background:var(--cyan)}.med{position:absolute;top:2px;width:3px;height:18px;margin-left:-1.5px;background:var(--ink)}
.ticks{position:relative;height:16px}.ticks span{position:absolute;transform:translateX(-50%);white-space:nowrap}.ticks span:first-child{transform:none}.ticks span:last-child{transform:translateX(-100%)}
.num{text-align:right;font-size:18px;width:13%}thead .num{font-size:12px}
.read{margin:24px 0 0;font-size:18px;line-height:1.5;max-width:60ch}
footer{display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--ink);padding-top:12px}
.index{display:grid;grid-template-columns:repeat(7,auto);border:1px solid var(--ink)}.index a{padding:8px 14px;font-family:'Barlow Condensed';font-size:15px;letter-spacing:.04em;color:var(--ink);text-decoration:none;border-left:1px solid var(--ink)}.index a:first-child{border-left:0}
.index a[aria-current]{background:var(--ink);color:var(--paper)}.index a:hover{background:#DCEEF8}.index a:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
.disc{margin:0;font-size:13px;color:#555}
</style>`;
  writeFileSync(new URL("prototypes/survey.html", root), page("MonsoonSense · Survey Sheet", fonts("family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;600&family=Source+Serif+4:ital,opsz@1,8..60&family=Hind+Siliguri:wght@400;600") + css, body));
}

/* ---------- B. Danger Level ---------- */
{
  const s = stats.barishal;
  const pct = Math.round((s.by20Jun / s.n) * 100);
  const bands = Array.from({ length: 20 }, (_, i) => `<span class="band${i % 2 ? "" : " red"}" style="bottom:${i * 5}%"></span>`).join("");
  const nums = Array.from({ length: 11 }, (_, i) => `<span class="n" style="bottom:${i * 10}%">${i * 10}</span>`).join("");
  const rows = SITES.map((k) => {
    const t = stats[k], p = Math.round((t.by20Jun / t.n) * 100), above = p / 100 >= pStar;
    return `<tr${k === "barishal" ? ' class="cur"' : ""}><th scope="row">${NAME[k]} <span class="bn">${BN[k]}</span></th><td>${t.by20Jun} of ${t.n}</td><td class="big">${p}%</td><td><span class="mini"><span style="height:${p}%"></span><i style="bottom:${pStar * 100}%"></i></span></td><td class="${above ? "go" : "wait"}">${above ? "Above line" : "Below line"}</td></tr>`;
  }).join("");
  const body = `
<header class="bar"><span class="brand">MONSOONSENSE</span><nav aria-label="Pages">${NAV.map((n, i) => `<a href="#"${i === 0 ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav></header>
<main>
  <figure class="gauge" aria-label="Staff gauge: ${pct}% of Barishal seasons had their real onset by 20 June. The planting line is at ${pStar * 100}%.">
    <div class="staff">${bands}<div class="water" style="height:${pct}%"></div><div class="line" style="bottom:${pStar * 100}%"><span>Planting line ${pStar * 100}%</span></div></div>
    <div class="scale">${nums}</div>
  </figure>
  <section>
    <h1>Barishal: has the real monsoon arrived by 20&nbsp;June?</h1>
    <p class="answer">In <strong>${s.by20Jun} of ${s.n}</strong> seasons, yes. The water stands at <strong>${pct}%</strong>, below the ${pStar * 100}% planting line.</p>
    <p class="why">Each farmer sets their own line. A risk-averse farmer may wait for 70%; one with a well can plant at 30%. One message for everyone leaves 44% of farmer types worse off; their own line, 19%.</p>
    <table><caption>Onset bulletin · real onset by 20 June · CHIRPS 1981–2025</caption>
      <thead><tr><th scope="col">Station</th><th scope="col">Seasons</th><th scope="col">Share</th><th scope="col"><span class="sr">Gauge</span></th><th scope="col">vs ${pStar * 100}% line</th></tr></thead>
      <tbody>${rows}</tbody></table>
  </section>
</main>
<footer>Research software. Not an official advisory: follow BMD, DAE and BAMIS guidance.</footer>`;
  const css = `<style>
:root{--red:#C4122F;--ink:#121212;--steel:#E4E6E3;--teal:#0F6E6B}
*{box-sizing:border-box}body{margin:0;background:var(--steel);color:var(--ink);font-family:'Archivo',sans-serif;font-variant-numeric:tabular-nums}::selection{background:#F2C6CD}
.bar{display:flex;align-items:center;justify-content:space-between;background:var(--ink);color:#fff;padding:0 40px;height:64px}
.brand{font-family:'Saira Stencil One';font-size:30px;letter-spacing:.06em}
.bar nav{display:flex;gap:4px}.bar a{color:#fff;text-decoration:none;padding:8px 12px;font-size:15px}.bar a[aria-current]{background:var(--red)}.bar a:hover{background:#333}.bar a:focus-visible{outline:2px solid #fff}
main{display:grid;grid-template-columns:220px minmax(0,1fr);gap:64px;max-width:1360px;margin:0 auto;padding:40px}
.gauge{margin:0;display:flex;gap:10px;height:720px}
.staff{position:relative;width:110px;background:#fff;border:3px solid var(--ink)}
.band{position:absolute;left:0;width:55%;height:5%;background:#fff}.band.red{background:var(--red)}
.band.red::after{content:"";position:absolute;left:100%;top:40%;width:30px;height:20%;background:var(--red)}
.water{position:absolute;left:0;right:0;bottom:0;background:rgba(15,110,107,.55);border-top:3px solid var(--teal)}
.line{position:absolute;left:-14px;right:-60px;border-top:3px dashed var(--ink)}.line span{position:absolute;left:calc(100% + 8px);top:-10px;background:var(--steel);padding:0 4px;font-weight:700;font-size:13px;white-space:nowrap}
.scale{position:relative;width:60px}.n{position:absolute;transform:translateY(50%);font-family:'Saira Stencil One';font-size:26px}
h1{margin:0;font-size:56px;font-weight:800;font-stretch:88%;line-height:1;max-width:16ch;letter-spacing:-.015em}
.answer{font-size:26px;line-height:1.35;margin:22px 0 0;max-width:34ch}.answer strong{color:var(--red)}
.why{font-size:17px;line-height:1.55;max-width:62ch;margin:18px 0 34px}
table{width:100%;border-collapse:collapse;background:#fff;border:2px solid var(--ink)}caption{text-align:left;font-weight:700;padding:0 0 8px;font-size:15px}
th,td{padding:12px 16px;border-bottom:1px solid #CFD2CE;text-align:left;font-size:16px}thead th{background:var(--ink);color:#fff;font-size:13px;font-weight:600}
.big{font-family:'Saira Stencil One';font-size:26px}.cur{background:#FBEFF1}.bn{font-family:'Hind Siliguri';font-weight:400;color:#555;font-size:14px}
.mini{position:relative;display:inline-block;width:16px;height:40px;border:2px solid var(--ink);vertical-align:middle}.mini span{position:absolute;left:0;right:0;bottom:0;background:var(--teal)}.mini i{position:absolute;left:-5px;right:-5px;border-top:2px dashed var(--ink)}
.go{color:var(--teal);font-weight:700}.wait{color:var(--red);font-weight:700}.sr{position:absolute;clip:rect(0 0 0 0);width:1px;height:1px;overflow:hidden}
footer{max-width:1360px;margin:0 auto;padding:0 40px 32px;font-size:13px;color:#444}
</style>`;
  writeFileSync(new URL("prototypes/gauge.html", root), page("MonsoonSense · Danger Level", fonts("family=Saira+Stencil+One&family=Archivo:wdth,wght@62..125,400..800&family=Hind+Siliguri:wght@400;600") + css, body));
}

/* ---------- C. Pluviograph ---------- */
{
  const W = 1000, H = 520, top = 2600;
  assert(maxCum < top, `cumulative rain ${maxCum} exceeds chart top`);
  const px = (i) => (i / 182) * W, py = (v) => H - (v / top) * H;
  const path = (t) => "M" + t.map((v, i) => `${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join("L");
  const last = traces.at(-1), y25 = stats.barishal.y2025;
  const old = traces.slice(0, -1).map((t) => `<path d="${path(t)}"/>`).join("");
  const falses = y25.falseOnsets.map((d) => `<line x1="${px(d)}" x2="${px(d)}" y1="${py(last[d]) - 10}" y2="${py(last[d]) + 10}"/>`).join("");
  const months = [[0, "1 Apr"], [30, "1 May"], [61, "1 Jun"], [91, "1 Jul"], [122, "1 Aug"], [153, "1 Sep"]];
  assert.equal(fmt(153), "1 Sep");
  const yt = [0, 500, 1000, 1500, 2000, 2500];
  const sites = SITES.map((k, i) => `<a href="#"${i === 0 ? ' aria-current="true"' : ""}><span>${NAME[k]}</span><span>${fmt(stats[k].med)}</span></a>`).join("");
  const body = `
<header><h1>MonsoonSense</h1><p>Rain recorder · Barishal · 1 April to 30 September · cumulative mm</p><nav aria-label="Pages">${NAV.map((n, i) => `<a href="#"${i === 0 ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav></header>
<main>
  <figure>
    <svg viewBox="-56 -10 ${W + 80} ${H + 44}" role="img" aria-label="Cumulative rainfall at Barishal from 1 April to 30 September for every season 1981 to 2025, with 2025 highlighted and its onset on ${fmt(y25.han)}">
      <g class="ax">${months.map(([d, l]) => `<line x1="${px(d)}" x2="${px(d)}" y1="0" y2="${H}"/><text x="${px(d) + 4}" y="${H + 22}">${l}</text>`).join("")}${yt.map((v) => `<text x="-10" y="${py(v) + 4}" text-anchor="end">${v}</text>`).join("")}</g>
      <g class="old">${old}</g>
      <path class="pen" d="${path(last)}"/>
      <g class="false">${falses}</g>
      <line class="onset" x1="${px(y25.han)}" x2="${px(y25.han)}" y1="0" y2="${H}"/>
      <text class="onsetl" x="${px(y25.han) + 8}" y="18">2025 onset · ${fmt(y25.han)}</text>
    </svg>
    <figcaption>Violet pen: 2025. Grey: the 44 seasons from 1981 to 2024. Red ticks: days the rain looked like an onset, then failed.</figcaption>
  </figure>
  <aside>
    <h2>Median onset</h2>
    <div class="sites">${sites}</div>
    <p>In 2025, Barishal had ${y25.falseOnsets.length} days before ${fmt(y25.han)} when the rain met the onset test, then failed it. Across all four sites, 72% of seasons had at least one false start.</p>
  </aside>
</main>
<footer>Research software. Not an official advisory: follow BMD, DAE and BAMIS guidance. Data: CHIRPS v2.0.</footer>`;
  const css = `<style>
:root{--violet:#4B2C83;--rule:#B7CFA8;--fine:#D6E4CC;--chart:#F5F8F1;--red:#B23A3A;--ink:#1F2A1F}
*{box-sizing:border-box}body{margin:0;color:var(--ink);font-family:'Chivo',sans-serif;background-color:var(--chart);background-image:linear-gradient(var(--rule) 1px,transparent 1px),linear-gradient(90deg,var(--rule) 1px,transparent 1px),linear-gradient(var(--fine) 1px,transparent 1px),linear-gradient(90deg,var(--fine) 1px,transparent 1px);background-size:50px 50px,50px 50px,10px 10px,10px 10px;font-variant-numeric:tabular-nums}
::selection{background:#D9CDEE}
header{display:grid;grid-template-columns:auto 1fr auto;align-items:baseline;gap:24px;padding:24px 40px;border-bottom:2px solid var(--red);background:var(--chart)}
h1{margin:0;font-size:34px;font-weight:800;color:var(--violet);letter-spacing:-.01em}header p{margin:0;color:var(--red);font-size:15px}
nav{display:flex;gap:2px}nav a{color:var(--ink);text-decoration:none;padding:6px 10px;font-size:14px}nav a[aria-current]{color:#fff;background:var(--violet)}nav a:hover{text-decoration:underline}nav a:focus-visible{outline:2px solid var(--violet)}
main{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:40px;padding:32px 40px;max-width:1440px;margin:0 auto}
figure{margin:0}svg{width:100%;height:auto;overflow:visible}
.ax line{stroke:var(--red);stroke-width:.8;opacity:.6}.ax text{font-family:'Chivo Mono';font-size:13px;fill:var(--red)}
.old path{fill:none;stroke:#6E7A6A;stroke-width:1;opacity:.28}
.pen{fill:none;stroke:var(--violet);stroke-width:3;stroke-linejoin:round}
.false line{stroke:var(--red);stroke-width:2}
.onset{stroke:var(--violet);stroke-width:1.5;stroke-dasharray:6 4}.onsetl{font-size:15px;font-weight:700;fill:var(--violet)}
figcaption{margin-top:12px;font-size:15px;max-width:70ch;background:var(--chart);display:inline-block;padding:4px 0}
aside{background:var(--chart);border:1.5px solid var(--violet);padding:20px;align-self:start}
h2{margin:0 0 12px;font-size:20px}
.sites a{display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--rule);color:var(--ink);text-decoration:none;font-size:17px}.sites a[aria-current]{color:var(--violet);font-weight:700}.sites a:hover{color:var(--violet)}
aside p{font-size:15px;line-height:1.55;margin:16px 0 0}
footer{padding:0 40px 28px;font-size:13px;max-width:1440px;margin:0 auto}
</style>`;
  writeFileSync(new URL("prototypes/pluvio.html", root), page("MonsoonSense · Pluviograph", fonts("family=Chivo:wght@400;700;800&family=Chivo+Mono:wght@400") + css, body));
}
console.log("ok", { kmPerPx: kmPerPx.toFixed(3), maxCum: Math.round(maxCum), y2025: stats.barishal.y2025.han });
