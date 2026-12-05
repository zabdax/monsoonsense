// Survey Sheet, 3D: Bangladesh lifted off the map sheet; each site is a tower of 45 seasons.
// Usage: node prototypes/build-3d.mjs → prototypes/survey-3d.html
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert";

const root = new URL("../", import.meta.url);
const json = (p) => JSON.parse(readFileSync(new URL(p, root), "utf8"));
const map = json("apps/web/src/data/map.json");
const bt = json("data/processed/backtest.json");

const SITES = ["dinajpur", "rajshahi", "jashore", "barishal"];
const NAME = { barishal: "Barishal", jashore: "Jashore", rajshahi: "Rajshahi", dinajpur: "Dinajpur" };
const BN = { barishal: "বরিশাল", jashore: "যশোর", rajshahi: "রাজশাহী", dinajpur: "দিনাজপুর" };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Season day index: 0 = 1 April (engine/season.ts SEASON_START).
const fmt = (i) => { const d = new Date(Date.UTC(2001, 3, 1) + i * 864e5); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
assert.equal(fmt(44), "15 May");
assert.equal(fmt(167), "15 Sep");

const data = Object.fromEntries(SITES.map((k) => {
  const s = bt.sites[k], o = s.onsets.chirps;
  const v = o.map((x) => x.han).filter((x) => x != null).sort((a, b) => a - b);
  const q = (p) => v[Math.round((v.length - 1) * p)];
  return [k, {
    name: NAME[k], bn: BN[k], pos: map.sites[k],
    years: s.years.map((y, i) => ({ y, han: o[i].han, f: o[i].falseOnsets.length, date: o[i].han == null ? null : fmt(o[i].han) })),
    p10: q(0.1), med: q(0.5), p90: q(0.9), medDate: fmt(q(0.5)), p10Date: fmt(q(0.1)), p90Date: fmt(q(0.9)),
    none: o.length - v.length,
    falsePct: Math.round((o.filter((x) => x.falseOnsets.length).length / o.length) * 100),
  }];
}));
assert.equal(data.barishal.years.length, 45);
assert.equal(data.barishal.none, 6);

const span = [44, 167];
const x = (d) => (((Math.min(Math.max(d, span[0]), span[1]) - span[0]) / (span[1] - span[0])) * 100).toFixed(2);
const ticks = [[44, "15 May"], [75, "15 Jun"], [105, "15 Jul"], [136, "15 Aug"], [167, "15 Sep"]];
const rows = SITES.map((k) => {
  const s = data[k];
  return `<tr data-site="${k}"><th scope="row"><button type="button" data-site="${k}"><span class="place">${s.name}</span><span class="bn">${s.bn}</span></button></th>
<td class="bar"><div class="track"><span class="range" style="left:${x(s.p10)}%;width:${(x(s.p90) - x(s.p10)).toFixed(2)}%"></span><span class="med" style="left:${x(s.med)}%"></span></div></td>
<td class="num">${s.medDate}</td><td class="num">${s.falsePct}%</td></tr>`;
}).join("");
const NAV = ["Overview", "Observatory", "Forecast", "Decision lab", "Findings", "Validation", "Methods"];

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MonsoonSense · Survey Sheet 3D</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;600&family=Source+Serif+4:ital,opsz@1,8..60&family=Hind+Siliguri:wght@400;600&display=swap">
<script type="importmap">{"imports":{"three":"https://unpkg.com/three@0.170.0/build/three.module.js","three/addons/":"https://unpkg.com/three@0.170.0/examples/jsm/"}}</script>
<style>
:root{--ink:#111;--cyan:#0E86C8;--paper:#FBFBF8;--rule:#CFCAC0;--muted:#555}
*{box-sizing:border-box}html{background:#E9E8E3}body{margin:0;font-family:'Barlow',sans-serif;color:var(--ink);font-variant-numeric:tabular-nums}::selection{background:#DCEEF8}
.sheet{max-width:1440px;margin:20px auto;background:var(--paper);border:1px solid var(--ink);outline:5px double var(--ink);outline-offset:6px;padding:24px 36px 18px}
.title{display:flex;justify-content:space-between;align-items:end;border-bottom:1px solid var(--ink);padding-bottom:12px}
h1{margin:0;font-family:'Barlow Condensed';font-weight:700;font-size:56px;letter-spacing:.06em;text-transform:uppercase;line-height:.9}
.sub{margin:6px 0 0;font-size:16px}
.meta{display:flex;gap:28px;margin:0}.meta dt{font-family:'Barlow Condensed';font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--muted)}.meta dd{margin:2px 0 0;font-size:15px}
main{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:40px;padding:20px 0}
.stage{position:relative;height:640px;border:1px solid var(--ink);background:var(--paper);overflow:hidden;cursor:grab}.stage:active{cursor:grabbing}
.stage canvas{display:block}
.tag{font-family:'Barlow Condensed';font-weight:600;font-size:14px;letter-spacing:.08em;text-transform:uppercase;background:var(--paper);border:1px solid var(--ink);padding:2px 6px;white-space:nowrap;pointer-events:none;transform:translateY(-14px)}
.tag small{display:block;font-family:'Barlow';font-weight:400;letter-spacing:0;text-transform:none;font-size:12px}
.tag.dim{opacity:.35}.yr{font-family:'Barlow';font-size:12px;color:var(--muted);pointer-events:none}
.water{font-family:'Source Serif 4',serif;font-style:italic;font-size:16px;color:var(--cyan);letter-spacing:.06em;pointer-events:none}
.hint{position:absolute;left:12px;bottom:10px;font-size:13px;color:var(--muted);background:var(--paper);padding:2px 6px;pointer-events:none}
.compass{position:absolute;right:12px;top:10px;font-family:'Barlow Condensed';font-size:14px;letter-spacing:.08em;pointer-events:none}
h2{margin:0 0 6px;font-family:'Barlow Condensed';font-weight:700;font-size:38px;line-height:1.05}
.lede{margin:0 0 14px;font-size:16px;line-height:1.5;max-width:60ch}
ol.read{margin:0 0 16px;padding:0;list-style:none;display:grid;gap:8px;counter-reset:r}
ol.read li{display:grid;grid-template-columns:28px 1fr;align-items:start;font-size:15px;line-height:1.45;counter-increment:r}
ol.read li::before{content:counter(r);font-family:'Barlow Condensed';font-weight:700;font-size:15px;width:22px;height:22px;border:1px solid var(--ink);display:grid;place-items:center}
.key{margin:0 0 16px}.keybar{display:flex;align-items:center;gap:10px;font-size:13px}.ramp{flex:1;height:14px;border:1px solid var(--ink);background:linear-gradient(90deg,#0B4F7A,#3F86B0 30%,#9DC4D8 60%,#E9D9B5)}
.none{display:inline-flex;align-items:center;gap:6px}.none i{width:14px;height:14px;border:1px solid var(--ink);background:#fff}
.keylab{display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin:3px 120px 0 0}
.readout{border:1px solid var(--ink);padding:12px 14px;min-height:92px;margin-bottom:16px}
.readout .h{font-family:'Barlow Condensed';font-weight:600;font-size:20px;letter-spacing:.03em}.readout p{margin:4px 0 0;font-size:15px;line-height:1.45}
table{width:100%;border-collapse:collapse}thead th{font-family:'Barlow Condensed';font-weight:500;font-size:13px;text-transform:uppercase;letter-spacing:.06em;text-align:left;padding:0 0 6px;border-bottom:1px solid var(--ink);vertical-align:bottom}
tbody th{text-align:left}tbody th,tbody td{padding:8px 0;border-bottom:1px solid var(--rule);vertical-align:middle}
tbody tr.on{background:#EEF6FB}
th button{all:unset;cursor:pointer;display:block;padding:2px 6px}th button:focus-visible{outline:2px solid var(--cyan)}th button:hover .place{text-decoration:underline}
.place{display:block;font-family:'Barlow Condensed';font-weight:600;font-size:18px;letter-spacing:.04em}.bn{font-family:'Hind Siliguri';font-size:13px;color:#444}
td.bar,th.bar{width:44%;padding-right:18px}.track{position:relative;height:20px}.range{position:absolute;top:7px;height:6px;background:var(--cyan)}.med{position:absolute;top:1px;width:3px;height:18px;margin-left:-1.5px;background:var(--ink)}
.ticks{position:relative;height:16px;font-size:12px}.ticks span{position:absolute;transform:translateX(-50%);white-space:nowrap}.ticks span:first-child{transform:none}.ticks span:last-child{transform:translateX(-100%)}
.num{text-align:right;font-size:17px;width:13%}thead .num{font-size:12px}
footer{display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--ink);padding-top:10px}
.index{display:grid;grid-template-columns:repeat(7,auto);border:1px solid var(--ink)}.index a{padding:7px 13px;font-family:'Barlow Condensed';font-size:15px;letter-spacing:.04em;color:var(--ink);text-decoration:none;border-left:1px solid var(--ink)}.index a:first-child{border-left:0}
.index a[aria-current]{background:var(--ink);color:var(--paper)}.index a:hover{background:#DCEEF8}.index a:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}
.disc{margin:0;font-size:13px;color:var(--muted)}
.nogl{padding:24px;font-size:15px}
</style></head><body>
<div class="sheet">
<header class="title">
  <div><h1>MonsoonSense</h1><p class="sub">Agronomic monsoon onset for rainfed Aman rice · Bangladesh</p></div>
  <dl class="meta"><div><dt>Rain</dt><dd>CHIRPS v2.0, 0.05°</dd></div><div><dt>Seasons</dt><dd>1981–2025</dd></div><div><dt>Onset rule</dt><dd>Han et al. 2024</dd></div></dl>
</header>
<main>
  <figure style="margin:0">
    <div class="stage" id="stage" role="img" aria-label="3D map of Bangladesh. Each of the four sites has a tower of 45 slices, one per season from 1981 at the bottom to 2025 at the top, coloured by onset date. The table beside it gives the same numbers.">
      <span class="hint">Drag to turn · scroll to zoom · point at a slice to read its year</span>
    </div>
  </figure>
  <section aria-labelledby="h">
    <h2 id="h">45 monsoons, stacked</h2>
    <p class="lede">When does the real monsoon start where the rice is planted? Each tower answers that for one place, season by season.</p>
    <ol class="read">
      <li>Each tower is one rain site.</li>
      <li>Each slice is one season. 1981 is at the bottom, 2025 at the top.</li>
      <li>Darker blue means the real monsoon came earlier. Sand means it came late. White means the onset rule found no real start that season.</li>
    </ol>
    <div class="key" aria-hidden="true"><div class="keybar"><span>Early</span><div class="ramp"></div><span>Late</span><span class="none"><i></i>No onset</span></div><div class="keylab" style="margin-left:42px"><span>15 May</span><span>15 Jul</span><span>15 Sep</span></div></div>
    <div class="readout" id="readout" aria-live="polite"></div>
    <table>
      <thead><tr><th scope="col">Site</th><th scope="col" class="bar"><div class="ticks">${ticks.map(([d, l]) => `<span style="left:${x(d)}%">${l}</span>`).join("")}</div></th><th scope="col" class="num">Median</th><th scope="col" class="num">Seasons with a false onset</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </section>
</main>
<footer>
  <nav class="index" aria-label="Sheets">${NAV.map((n, i) => `<a href="#"${i === 0 ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
  <p class="disc">Research software. Not an official advisory: follow BMD, DAE and BAMIS guidance.</p>
</footer>
</div>
<script type="module">
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";

const D = ${JSON.stringify(data)};
const MAP = ${JSON.stringify({ bd: map.bangladesh, nb: map.neighbours, gr: map.graticule, bay: map.bay })};
const ORDER = ${JSON.stringify(SITES)};
const stage = document.getElementById("stage"), readout = document.getElementById("readout");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

const summary = (k) => { const s = D[k]; return '<div class="h">' + s.name + '</div><p>Median onset <strong>' + s.medDate + '</strong>. In 8 of 10 seasons it fell between ' + s.p10Date + ' and ' + s.p90Date + '. ' + s.falsePct + '% of seasons had at least one false start; ' + s.none + ' had no real onset at all.</p>'; };
const yearText = (k, r) => { const s = D[k]; return '<div class="h">' + s.name + ' · ' + r.y + '</div><p>' + (r.han == null ? 'No real onset by the rule this season.' : 'Real onset on <strong>' + r.date + '</strong>.') + ' ' + (r.f ? r.f + ' day' + (r.f > 1 ? 's' : '') + ' when rain met the onset test, then a damaging dry spell followed.' : 'No false-start days.') + '</p>'; };

let gl;
try { gl = new THREE.WebGLRenderer({ antialias: true }); } catch { stage.innerHTML = '<p class="nogl">3D needs WebGL, which this browser has turned off. The table beside this box shows the same data.</p>'; }
if (gl) {
  gl.setPixelRatio(Math.min(devicePixelRatio, 2));
  stage.prepend(gl.domElement);
  const css = new CSS2DRenderer(); css.domElement.style.cssText = "position:absolute;inset:0;pointer-events:none"; stage.appendChild(css.domElement);
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#FBFBF8");
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 4000);
  cam.position.set(-420, 560, 520); cam.zoom = 1;
  const controls = new OrbitControls(cam, gl.domElement);
  controls.target.set(-20, 90, 20); controls.enableDamping = true; controls.minPolarAngle = 0.15; controls.maxPolarAngle = 1.38; controls.minZoom = 0.7; controls.maxZoom = 3.5;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c4, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-300, 600, 300); scene.add(sun);

  // Sheet: sea plane with survey hatching, graticule.
  const tex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#DCEEF8"; g.fillRect(0, 0, 64, 64); g.strokeStyle = "rgba(14,134,200,.45)"; g.lineWidth = 1; for (let y = 4; y < 64; y += 8) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(64, y + .5); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 32); t.anisotropy = 4; return t; })();
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(520, 640), new THREE.MeshBasicMaterial({ map: tex }));
  sea.rotation.x = -Math.PI / 2; scene.add(sea);
  const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(520, 0.01, 640)), new THREE.LineBasicMaterial({ color: 0x111111 })); scene.add(frame);

  const loader = new SVGLoader();
  const shapesOf = (d) => loader.parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="' + d + '"/></svg>').paths.flatMap((p) => SVGLoader.createShapes(p));
  const slab = (d, depth, fill, edge) => {
    const geo = new THREE.ExtrudeGeometry(shapesOf(d), { depth, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(Math.PI / 2); geo.translate(-260, depth, -320);
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: fill })));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 80), new THREE.LineBasicMaterial({ color: edge })));
    return g;
  };
  scene.add(slab(MAP.nb, 2, 0xF2F0EA, 0x9C8F7A));
  const LAND = 16;
  const land = slab(MAP.bd, LAND, 0xFFFFFF, 0x111111); scene.add(land);
  const grat = loader.parse('<svg xmlns="http://www.w3.org/2000/svg"><path d="' + MAP.gr + '"/></svg>').paths[0];
  for (const sp of grat.subPaths) { const pts = sp.getPoints().map((p) => new THREE.Vector3(p.x - 260, 0.3, p.y - 320)); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x0E86C8, transparent: true, opacity: .45 }))); }
  const bay = document.createElement("div"); bay.className = "water"; bay.textContent = "Bay of Bengal"; const bayO = new CSS2DObject(bay); bayO.position.set(MAP.bay[0] - 260, 1, MAP.bay[1] - 320); scene.add(bayO); const n = document.createElement("div"); n.className = "water"; n.style.cssText = "font-style:normal;color:#111;font-family:Barlow Condensed;font-weight:700"; n.textContent = "N"; const nO = new CSS2DObject(n); nO.position.set(-250, 1, -335); scene.add(nO);

  // Towers: one slice per season. Colour = onset date, darker = earlier (lightness is monotonic, not hue alone).
  const stops = [[0, [11, 79, 122]], [.3, [63, 134, 176]], [.6, [157, 196, 216]], [1, [233, 217, 181]]];
  const colour = (han) => { const t = Math.min(1, Math.max(0, (han - 44) / (167 - 44))); let i = 0; while (i < stops.length - 2 && t > stops[i + 1][0]) i++; const [t0, a] = stops[i], [t1, b] = stops[i + 1], k = (t - t0) / (t1 - t0); return new THREE.Color(...a.map((v, j) => (v + (b[j] - v) * k) / 255)); };
  const H = 3.1, GAP = 0.45, R = 13;
  const disc = new THREE.CylinderGeometry(R, R, H, 48), ring = new THREE.EdgesGeometry(disc, 30);
  const towers = {}, slices = [];
  for (const k of ORDER) {
    const s = D[k], g = new THREE.Group();
    g.position.set(s.pos[0] - 260, LAND, s.pos[1] - 320);
    s.years.forEach((r, i) => {
      const m = new THREE.Mesh(disc, new THREE.MeshLambertMaterial({ color: r.han == null ? 0xffffff : colour(r.han) }));
      m.position.y = H / 2 + i * (H + GAP); m.userData = { k, r, i }; g.add(m); slices.push(m);
      if (r.han == null) { const e = new THREE.LineSegments(ring, new THREE.LineBasicMaterial({ color: 0x111111 })); e.position.copy(m.position); g.add(e); }
    });
    const top = s.years.length * (H + GAP);
    const tag = document.createElement("div"); tag.className = "tag"; tag.innerHTML = s.name + "<small>median " + s.medDate + "</small>";
    const to = new CSS2DObject(tag); to.position.set(0, top + 8, 0); g.add(to);
    const y0 = document.createElement("div"); y0.className = "yr"; y0.textContent = "1981"; const y0o = new CSS2DObject(y0); y0o.position.set(R + 12, 2, 0); g.add(y0o);
    const y1 = document.createElement("div"); y1.className = "yr"; y1.textContent = "2025"; const y1o = new CSS2DObject(y1); y1o.position.set(R + 12, top - 2, 0); g.add(y1o);
    scene.add(g); towers[k] = { g, tag, years: [y0, y1] };
  }

  // Selection: table row ↔ tower. Others dim so one site can be read alone.
  let sel = "barishal";
  const select = (k) => {
    sel = k; readout.innerHTML = summary(k);
    for (const [id, t] of Object.entries(towers)) { const on = id === k; t.tag.classList.toggle("dim", !on); t.years.forEach((e) => (e.style.visibility = on ? "visible" : "hidden")); t.g.children.forEach((c) => { if (c.material) { c.material.transparent = !on; c.material.opacity = on ? 1 : .4; } }); }
    document.querySelectorAll("tbody tr").forEach((tr) => tr.classList.toggle("on", tr.dataset.site === k));
  };
  document.querySelectorAll("tbody button").forEach((b) => b.addEventListener("click", () => select(b.dataset.site)));
  select(sel);

  // Hover a slice → its season in the readout; click → select its tower.
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let hot = null;
  const pick = (e) => { const r = gl.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ptr, cam); return ray.intersectObjects(slices)[0]?.object ?? null; };
  gl.domElement.addEventListener("pointermove", (e) => { const o = pick(e); if (o === hot) return; if (hot) hot.scale.set(1, 1, 1); hot = o; if (o) { o.scale.set(1.35, 1, 1.35); readout.innerHTML = yearText(o.userData.k, o.userData.r); } else readout.innerHTML = summary(sel); });
  gl.domElement.addEventListener("click", (e) => { const o = pick(e); if (o) select(o.userData.k); });

  const fit = () => { const w = stage.clientWidth, h = stage.clientHeight, vh = 600, vw = vh * w / h; gl.setSize(w, h); css.setSize(w, h); cam.left = -vw / 2; cam.right = vw / 2; cam.top = vh / 2; cam.bottom = -vh / 2; cam.updateProjectionMatrix(); };
  new ResizeObserver(fit).observe(stage); fit();

  // One authored moment: the land lifts off the sheet, then the seasons stack up, oldest first.
  const t0 = performance.now(), ease = (t) => 1 - Math.pow(1 - t, 4);
  const intro = (now) => { const t = reduce ? 1 : Math.min(1, (now - t0) / 1600); land.scale.y = Math.max(.001, ease(Math.min(1, t / .45))); for (const t of Object.values(towers)) t.g.position.y = LAND * land.scale.y; slices.forEach((m) => { const u = Math.min(1, Math.max(0, (t - .35 - m.userData.i * .012) / .2)); m.visible = u > 0; m.scale.y = Math.max(.001, ease(u)); }); return t < 1; };
  let introRunning = true;
  gl.setAnimationLoop((now) => { if (introRunning) introRunning = intro(now); controls.update(); gl.render(scene, cam); css.render(scene, cam); });
}
</script>
</body></html>`;
writeFileSync(new URL("prototypes/survey-3d.html", root), html);
console.log("ok survey-3d", { barishalNone: data.barishal.none, med: data.barishal.medDate });
