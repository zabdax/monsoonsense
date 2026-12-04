# Web/TypeScript Stack for MONSOONSENSE (as of 4 Dec 2026)

Method note: exact versions and publish dates below were pulled live from the npm registry on 2026-12-04 (`npm view <pkg> version` / `time`) on the user's machine (Node v26.13.0, npm 11.20.0). Registry page for any package: `https://www.npmjs.com/package/<name>`. Qualitative claims are cited to official docs/blogs where fetched; anything from background knowledge only is placed under Inferences or Gaps.

## 1. Framework: Next.js vs Vite+React vs TanStack Start vs Astro; static/offline export + PWA; Node 26

### Takeaway
Next.js 16.5.0 (App Router, `output: 'export'`) is a sound choice: it produces a plain static `out/` folder that runs offline from any local static server and deploys unchanged to Vercel, and the dashboard needs none of the features static export disables. Vite 8 + React 19 is the leaner, lower-risk alternative if PWA tooling friction with Turbopack becomes a problem.

### Cited Findings
- Latest stable versions (npm, 2026-12-04): next 16.5.0 (published 2026-12-02), react 19.3.1 (2026-10-14), vite 8.4.1 (2026-12-02), @tanstack/react-start 1.170.0 (2026-11-28), astro 7.4.14 (2026-12-01). Next dist-tags: latest 16.5.0, canary 16.6.0-canary.2, backport 15.5.29 — [npm: next](https://www.npmjs.com/package/next)
- Engines: next `node >=20.9.0`; vite `^20.19.0 || >=22.12.0`; astro `node >=22.23.4`; vitest explicitly lists `>=26.0.0`; eslint `>=24` — so all are Node 26 compatible on paper — [npm registry engines fields](https://www.npmjs.com/package/vitest)
- Next.js static export: `output: 'export'` writes HTML/CSS/JS to `out/`, hostable on any static web server; Server Components run at build time; route handlers are prerendered only for GET with `export const dynamic = 'force-static'` (useful for emitting JSON data files at build) — [Next.js Static Exports guide (updated 2026-12-02)](https://nextjs.org/docs/app/guides/static-exports)
- Unsupported under static export: dynamic routes without `generateStaticParams`, cookies, rewrites/redirects/headers, Proxy, ISR, default `next/image` loader, Draft Mode, Server Actions, intercepting routes; Cache Components and Partial Prefetching are "not yet supported with static exports" and must be disabled — [Next.js Static Exports guide](https://nextjs.org/docs/app/guides/static-exports)
- Browser APIs (`window`, `localStorage`) must be accessed only on the client (e.g., inside `useEffect`) because client components are prerendered at build — [Next.js Static Exports guide](https://nextjs.org/docs/app/guides/static-exports)
- Next.js 16 (Oct 2025) made Turbopack the default bundler for dev and build; `proxy.ts` replaces `middleware.ts`; min Node raised to 20.9.0 — [Next.js 16 blog](https://nextjs.org/blog/next-16); [Upgrading to v16](https://nextjs.org/docs/app/guides/upgrading/version-16); [InfoQ](https://www.infoq.com/news/2025/12/nextjs-16-release)
- Vite 8 stable shipped 2026-03-12 with Rolldown (Rust) as its single bundler replacing esbuild+Rollup, claiming 10-30x faster builds; Vite 8.1 (2026-06-23) added an experimental bundled dev mode — [Vite 8 announcement](https://vite.dev/blog/announcing-vite8); [Vite 8.1](https://vite.dev/blog/announcing-vite8-1); [The Register](https://theregister.com/2026/03/16/vite_8_rolldown)
- PWA on Next 16: Serwist 9.6.0 (@serwist/next, 2026-11-25). Since Serwist 9.4 the Next integration uses an external build step; a dedicated `@serwist/turbopack` package compiles `app/sw.ts` with esbuild and serves it via a route handler `app/serwist/[path]/route.ts`, with `SerwistProvider swUrl="/serwist/sw.js"` and an `/~offline` fallback — [Serwist Turbopack docs](https://serwist.pages.dev/docs/next/turbo); [Serwist config](https://serwist.pages.dev/docs/next/config)
- A LogRocket guide (Jan 2026) says Serwist's classic plugin needs webpack and runs `next build --webpack` while dev uses Turbopack — [LogRocket: Next.js 16 PWA offline](https://blog.logrocket.com/nextjs-16-pwa-offline-support/)
- Next.js also documents a manual PWA path (manifest + hand-written service worker) — [Next.js PWA guide](https://nextjs.org/docs/app/guides/progressive-web-apps)
- Vite PWA: vite-plugin-pwa 2.0.0 (2026-10-03) — [npm: vite-plugin-pwa](https://www.npmjs.com/package/vite-plugin-pwa)

### Inferences
- For MONSOONSENSE, every page can be statically generated (4 sites → `generateStaticParams` returns 4 slugs; locales `en`/`bn` likewise), so static export loses nothing important. The whole sim runs client-side in a Worker.
- Pitfall: Serwist's Turbopack route-handler approach (`app/serwist/[path]/route.ts`) is a GET route handler; under `output: 'export'` it would need `force-static` + `generateStaticParams` to emit `sw.js`. This interplay is not documented (see Gaps). Lowest-risk offline path for the science fair: (a) build with `next build` (export) then generate the SW post-build with `@serwist/cli`/workbox-style `injectManifest` over `out/`, or (b) simply hand-write a small SW that precaches a generated file list. Test by toggling network off in Playwright.
- The fair-day primary path should not depend on the SW at all: serve `out/` from a local static server (`npx serve out` or `pnpm dlx http-server`) on localhost; the PWA is a second layer. Also pre-install dependencies; never rely on npx fetching at the venue.
- `trailingSlash: true` is advisable for static export so `/sites/dhaka/` maps to `index.html` on dumb static servers and `file://`-adjacent hosting.
- TanStack Start is server-oriented (SSR full-stack) and Astro is content-first; both work, but Next.js has the strongest Vercel path and shadcn/next-intl ecosystem; Vite+React SPA is simplest for offline (single `dist/`, mature vite-plugin-pwa). Recommendation: Next.js 16.5 static export; fallback Vite 8 SPA if PWA integration costs >1 day.
- Node 26: an even-numbered line expected to enter LTS around Oct 2026 per Node's historical cadence; verify on nodejs.org. Pin with `.nvmrc`/`engines` and `packageManager` field; set CI to Node 24 and 26 matrix.

### Gaps
- No official doc found on Serwist + `output: 'export'` specifically; needs a spike test.
- Did not fetch the nodejs.org release schedule to confirm Node 26 LTS status.
- Did not verify TanStack Start's static prerender/SPA mode details for v1.170.

## 2. Styling/UI: Tailwind v4, shadcn/ui, Radix vs Base UI, Motion, fonts, dark mode, Bangla, i18n

### Takeaway
Tailwind CSS 4.3.5 + shadcn CLI 4.24 (Base UI is now shadcn's default primitive layer; Radix still fully supported) + Motion 14 + next-themes + next-intl 4.16 is the current mainstream combo. Bengali text needs a dedicated Bengali font (Noto Sans Bengali / Hind Siliguri) loaded locally.

### Cited Findings
- Versions (npm, 2026-12-04): tailwindcss 4.3.5 (2026-11-06); shadcn CLI 4.24.1 (2026-12-04); @base-ui/react 1.9.0 (2026-10-09); radix-ui 1.8.1 (2026-10-12); motion 14.14.0 (2026-11-13); next-intl 4.16.3 (2026-12-03); next-themes 0.4.6 (2025-03-11, not updated in ~21 months); geist 1.9.2; @fontsource/noto-sans-bengali 5.3.0; @fontsource/hind-siliguri 5.3.0 — [npm registry](https://www.npmjs.com/package/tailwindcss)
- shadcn timeline: Dec 2025 `npx shadcn create` lets you choose Radix or Base UI; Jan 2026 Base UI docs complete; Feb 2026 all blocks available for both; Mar 2026 CLI v4 adds `--base` flag; Jul 2026 Base UI became the default, Radix still fully supported, existing projects keep their base; React Aria added as a third base (`--base aria`) — [shadcn changelog](https://ui.shadcn.com/docs/changelog); [Base UI default (2026-07)](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default); [CLI v4 (2026-03)](https://ui.shadcn.com/docs/changelog/2026-03-cli-v4); [Base UI (2026-01)](https://ui.shadcn.com/docs/changelog/2026-01-base-ui)
- Conflict: an OpenReplay article cites Base UI 1.8.0 (4 Sep 2026) as latest; npm shows 1.9.0 published 2026-10-09 — [OpenReplay](https://blog.openreplay.com/shadcn-ui-radix-base-ui-switch/) vs [npm @base-ui/react](https://www.npmjs.com/package/@base-ui/react)
- Migration discussion for Radix→Base UI in shadcn — [GitHub discussion #9562](https://github.com/shadcn-ui/ui/discussions/9562)

### Inferences
- Use `npx shadcn@latest init` with the default Base UI base for a new project (no legacy Radix code to keep). Tailwind v4 is CSS-first: tokens live in `@theme { --color-monsoon-500: ...; }` inside `globals.css`, no `tailwind.config.js` needed; shadcn v4 templates already emit Tailwind v4 + OKLCH CSS variables (background knowledge; verify in [tailwindcss.com/docs/theme](https://tailwindcss.com/docs/theme)).
- Dark mode: dark-first design (science-fair lighting + dark map) with `next-themes` (class strategy) and Tailwind v4 `@custom-variant dark (&:where(.dark, .dark *));`. next-themes is stale but stable; alternative is a 20-line custom script.
- Fonts offline: `next/font/local` or `next/font/google` both self-host at build time (Google fonts are downloaded at build, so build needs internet once, runtime does not). Prefer `next/font/local` with files from `@fontsource/*` or the `geist` package to make builds reproducible offline. Use Geist Sans/Mono (or Inter) for Latin + Noto Sans Bengali as fallback in the same font stack; Hind Siliguri is a more "display" Bengali alternative. Pitfall: Bengali conjuncts need correct shaping — avoid `letter-spacing` and uppercase transforms on Bangla text; set larger `line-height` (~1.6) for Bengali.
- Bengali numerals: `Intl.NumberFormat('bn-BD')` renders ০-৯ digits; ECharts axis label formatters must call this explicitly.
- next-intl with static export: use locale-prefixed routes (`/en/...`, `/bn/...`) and `generateStaticParams` + `setRequestLocale`; middleware/proxy-based locale detection is unavailable under export, so add a root `index.html` redirect or language switcher.
- Motion 14 (`motion/react`) for page/panel transitions and number tweening; respect `prefers-reduced-motion`; don't animate chart internals with Motion (let ECharts animate).

### Gaps
- Did not fetch Tailwind v4.3 release notes or next-intl static-export docs in this session; claims above about `@theme`/`@custom-variant` and `setRequestLocale` are from background knowledge.
- No source found on Motion 14 breaking changes vs v12.

## 3. Charts: ECharts vs visx vs Recharts 3 vs Observable Plot vs Nivo vs uPlot

### Takeaway
Apache ECharts 6.1 is the best single library for this app: canvas/WebGL-grade performance well beyond 15k points/site, a refreshed 2025 default theme with runtime theme switching, built-in heatmaps, zoom/brush, and stacked-area tricks for fan charts. uPlot is the fastest for pure dense lines but weak on anything else; Observable Plot is ideal for static publication-quality figures (reliability diagrams) and export to paper.

### Cited Findings
- Versions/dates (npm): echarts 6.1.0 (2026-05-19); echarts-for-react 3.1.0 (peer: echarts ^3-^6); recharts 3.11.3 (2026-11-29, peer react ^16.8-^19); @observablehq/plot 0.6.19 (2026-11-05); @visx/xychart 4.0.0 (2026-06-11); @nivo/core 0.99.0 (2025-05-23, no release in 18 months); uplot 1.6.32 (2025-03-14) — [npm registry](https://www.npmjs.com/package/echarts)
- ECharts 6 ships a brand-new default theme (v5 look available via a `v5.js` theme), dynamic theme registration/switching, new chord series, matrix coordinate system, axis breaks, scatter jitter, and an official custom-series collection on npm; API kept backward compatible — [ECharts 6 New Features](https://echarts.apache.org/handbook/en/basics/release-note/v6-feature); [v6 Upgrade Guide](https://echarts.apache.org/handbook/en/basics/release-note/v6-upgrade-guide); [6.0.0 release notes](https://newreleases.io/project/github/apache/echarts/release/6.0.0)
- Vendor benchmark (ApexCharts, 2026, Apple M4 Pro) compared echarts 6.1.0 and uplot 1.6.32 at up to 100k points: uPlot strongest on lines but "collapses on scatter" (5,962 ms at 50k) because it has no first-class scatter mode; ECharts far less extreme on scatter — [ApexCharts benchmark](https://apexcharts.com/blog/javascript-chart-library-benchmark/) (vendor source; treat as directional)
- uPlot README itself says for true real-time 60fps with massive datasets "uPlot can only get you so far" — [uPlot](https://leeoniya.github.io/uPlot); a SciChart (competitor) benchmark shows ECharts lower FPS at very large multi-series loads — [SciChart blog](https://www.scichart.com/blog/alternatives-to-echarts/)

### Inferences
- Data scale: 40 yr × 365 d ≈ 14,600 points per site; even 4 sites overlaid (~58k) is trivial for ECharts canvas with `sampling: 'lttb'` and `dataZoom`. Recharts/Nivo (SVG, one DOM node per point) would get sluggish at this density and on slider-driven re-renders.
- Fan charts: in ECharts, draw quantile ribbons as stacked line series (lower bound transparent, band = upper−lower, `areaStyle`) for 5–95, 10–90, 25–75 bands + median line; or a custom series. Reliability diagram: line + scatter on [0,1]² with diagonal `markLine` and a sharpness histogram in a second grid. Onset-date heatmaps (year × day-of-year) via `heatmap` + `visualMap`.
- Use ECharts tree-shaken imports (`echarts/core` + only needed charts/components + CanvasRenderer) to keep bundle small; wrap in a thin custom React hook rather than relying solely on echarts-for-react (which is maintained but lightly).
- Ranking for "looks best" (subjective): ECharts 6 new theme + custom dark palette, or Observable Plot for clean, journal-like static figures. visx gives total design control but costs much more code. Nivo appears semi-dormant (no release since May 2025). Recommendation: ECharts primary; Observable Plot optional for export-to-paper figures.

### Gaps
- No independent (non-vendor) head-to-head benchmark found; no data on visx/Recharts 3 at 15k points.
- Did not verify ECharts 6 dark-theme auto-adaptation claim (third-party only).

## 4. Maps: MapLibre GL JS, react-map-gl, deck.gl, PMTiles/Protomaps offline basemap

### Takeaway
MapLibre GL JS 6.20 + react-map-gl 8.1 (`react-map-gl/maplibre`) + a bundled Bangladesh PMTiles extract via the `pmtiles` protocol, styled with `@protomaps/basemaps` dark flavor, with glyphs and sprites also bundled locally, gives a fully offline, beautiful map. deck.gl is unnecessary for 4 point sites.

### Cited Findings
- Versions (npm): maplibre-gl 6.20.0 (2026-11-27); react-map-gl 8.1.3 (2026-09-02; peer maplibre-gl >=1.13); deck.gl 9.4.2 (2026-11-24); pmtiles 4.5.0 (2026-08-10); @protomaps/basemaps 5.7.2 (2026-03-10) — [npm registry](https://www.npmjs.com/package/maplibre-gl)
- MapLibre GL JS v6.0.0 (July 2026): ESM-only distribution (`maplibre-gl.mjs`, UMD bundles no longer published), WebGL1 dropped, nested GeoJSON object properties now supported (breaking), icon scaling with offset disabled, `#pragma mapbox` → `#pragma maplibre`; v6.1.0 followed the same month — [MapLibre July 2026 newsletter](https://maplibre.org/news/2026-08-02-maplibre-newsletter-jul-2026/); [v5→v6 migration guide](https://maplibre.org/maplibre-gl-js/docs/guides/v5-to-v6-migration-guide/); [v6.0.0 release](https://newreleases.io/project/github/maplibre/maplibre-gl-js/release/v6.0.0); [April 2026 newsletter](https://maplibre.org/news/2026-05-02-maplibre-newsletter-april-2026/)
- Protomaps regional extract: `pmtiles extract <planet build URL> my_area.pmtiles --bbox=<minLon,minLat,maxLon,maxLat> --maxzoom=N`; daily builds at maps.protomaps.com/builds; a z0–6 planet subset is ~60 MB; files can be previewed by drag-drop at maps.protomaps.com; basemap "flavors" control appearance — [Protomaps getting started](https://docs.protomaps.com/guide/getting-started)

### Inferences
- Bangladesh bbox roughly `88.0,20.6,92.7,26.7`; with `--maxzoom=10` or 11 the extract should be tens of MB (estimate; measure). Ship in `public/tiles/bangladesh.pmtiles`; PMTiles reads via HTTP Range requests, which `next start`, `serve`, and Vercel all support. Pitfall: some simple static servers and service-worker caches mishandle Range requests — precache the whole file and serve ranges from the SW cache, or test the local server explicitly.
- Offline pitfall #1: the default Protomaps style references remote `glyphs` (fonts) and `sprite` URLs; download them (protomaps basemaps-assets) into `public/map-assets/` and rewrite URLs, otherwise labels/icons vanish offline. Bengali place labels need Bengali glyph ranges in the PBF fonts.
- Offline pitfall #2: WebGL2 is mandatory in v6 — test the actual fair laptop's GPU/browser (chrome://gpu). Keep a static SVG/PNG fallback map of the 4 sites.
- For "beautiful dark": start from `@protomaps/basemaps` `layers('protomaps', namedFlavor('dark'))` (or `black`), then tint water/land toward the app palette, add a hillshade-free minimal look, and render the 4 sites as pulsing circles with Motion-free MapLibre `circle` layers + HTML markers.
- deck.gl only if later adding gridded CHIRPS rasters/heatmaps over Bangladesh; MapLibre raster/`heatmap` layers suffice otherwise.

### Gaps
- Did not fetch Protomaps docs on flavors, MapLibre integration, or offline glyph/sprite hosting; exact flavor API names are from background knowledge.
- No measured size for a Bangladesh extract.

## 5. Simulation engine: Web Worker/Comlink, numeric libs, seeded RNG, data format, DuckDB-WASM

### Takeaway
Run the weather generator/water-balance model as pure TypeScript in a Web Worker via Comlink, using typed arrays, a small seeded PRNG (pure-rand or a hand-rolled xoshiro128**/PCG), and d3-array/simple-statistics for summaries. Ship data as compact per-site binary/Parquet (hyparquet, <10 kB JS) or even gzipped columnar JSON; DuckDB-WASM (~36 MB raw wasm, still prerelease-tagged on npm) is not worth it for ~58k rows.

### Cited Findings
- Versions (npm): comlink 4.4.2 (2024-11-07, mature/unchanged); simple-statistics 8.0.0 (2026-10-28); d3-array 3.2.5; jstat 1.9.6; ml-matrix 6.15.1; pure-rand 8.4.2 (2026-07-10); seedrandom 3.0.5; hyparquet 1.34.1 (2026-12-03); apache-arrow 21.2.0 (2026-07-21); @duckdb/duckdb-wasm `latest` tag = 1.33.1-dev57.0 (a dev prerelease, 2026-06-22), `next` = 1.33.1-dev128.0 — [npm registry](https://www.npmjs.com/package/@duckdb/duckdb-wasm)
- DuckDB-WASM size: a community comment says the wasm blobs are >35 MB vs hyparquet <10 kB minzipped JS; a package listing puts the mvp wasm at 36 MB (~12 MB gzipped); parquet-wasm reports 1.2 MB brotli (456 KB read-only build) — [Reddit r/dataengineering thread](https://redlib.hbubli.cc/r/dataengineering/comments/1ex0muj/hyparquet_parquet_parsing_library_for_javascript/m5ycmgu/?context=3); [pkgstats](https://www.pkgstats.com/pkg:@dotdo/duckdb); [parquet-wasm README](https://unpkg.com/parquet-wasm@0.7.2/README.md) (community/secondary sources)
- HN discussion: DuckDB-WASM's large blob hurts first page load, others report acceptable load with the standard build — [Hacker News](https://news.ycombinator.com/item?id=45774571)
- DuckDB-WASM official overview/installation — [DuckDB WASM docs](https://duckdb.org/docs/current/clients/wasm/overview)

### Inferences
- Data budget: 4 sites × 14.6k days × ~8 variables × 4 bytes (Float32) ≈ 1.9 MB raw; gzip/brotli much smaller. A simple, robust format: per-site `site_<id>.bin` (Float32Array columns + a tiny JSON manifest with column names/offsets, units, source DOIs), or Parquet read with hyparquet. Plain JSON (~5–8 MB) also works offline but parses slower; avoid row-oriented JSON objects.
- For open-science reproducibility, also publish the same data as CSV + Parquet in the repo/Zenodo; the app consumes the binary/Parquet copy.
- Determinism: a counter-based or explicit-state PRNG (xoshiro128**/PCG32 via pure-rand) seeded from a user-visible seed; never use `Math.random`. Avoid `Math.pow`-heavy transcendental differences? Note: JS floating-point is IEEE-754 deterministic across engines for basic ops, but `Math.exp/log/sin` results can differ in last bits across engines — if bit-exact reproducibility across browsers matters, snapshot-test with tolerances rather than exact equality.
- Gamma/Markov-chain weather generators need gamma/beta sampling: implement Marsaglia–Tsang gamma on top of the seeded uniform RNG (jStat's samplers use `Math.random`, so don't use them for sampling; use jStat only for CDFs/quantiles if needed). simple-statistics/d3-array for quantiles (fan-chart bands), Brier score/reliability bins are a few lines of custom code.
- Worker setup: in Next/Vite, `new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })` + `Comlink.wrap`; transfer `Float32Array` buffers (`Comlink.transfer`) to avoid copies; debounce sliders (~100 ms) and cancel stale runs via a run-id. Keep the engine as a framework-free package so it also runs in Node for Vitest and for CLI batch runs.
- ml-matrix only needed if fitting regressions (e.g., logistic onset model) client-side; otherwise fit in the Node pipeline and ship coefficients.

### Gaps
- No controlled benchmark of hyparquet vs DuckDB-WASM vs JSON parse for this data shape; no official DuckDB-WASM size figure fetched.
- Comlink has had no release since Nov 2024; did not check open issues for Turbopack/Vite 8 worker compatibility.

## 6. Monorepo & tooling: pnpm vs npm, Turborepo, Biome vs ESLint+Prettier, Vitest, Playwright, TypeScript 7, Zod 4

### Takeaway
pnpm 12 workspaces + Turborepo 2.11 + Biome 2.6 + Vitest 5.1 + Playwright 1.65 + TypeScript 7.0 (Go-native `tsc`) + Zod 4.6 is the fast, modern default. Caveat: TS 7.0 has no programmatic API yet, so tools needing the TS API may require TypeScript 6.x/5.9 alongside.

### Cited Findings
- Versions (npm, 2026-12-04): pnpm 12.26.0 (2026-12-02); turbo 2.11.13 (2026-11-18); @biomejs/biome 2.6.10 (2026-12-03); eslint 10.16.0 (2026-11-27); prettier 3.10.2; oxlint 1.96.0; vitest 5.1.2 (2026-11-25); @playwright/test 1.65.2 (2026-12-01); typescript 7.0.2 (2026-07-08; dist-tags beta 7.1.0-beta, next 7.2.0-dev); zod 4.6.7 (2026-10-12); @changesets/cli 3.1.0 (2026-11-27); @commitlint/cli 21.3.0 — [npm registry](https://www.npmjs.com/package/typescript)
- TypeScript 7.0 stable shipped 2026-07-08 on a Go port of the compiler (beta 2026-04-21, RC 2026-06-18), typically 8–12x faster full builds, installed via the normal `typescript` package as `tsc`; it ships without a programmatic API, expected in 7.1 (affects tools like webpack loaders) — [TypeScript 7.0 announcement](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/); [RC](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0-rc/); [InfoWorld](https://www.infoworld.com/article/4196378/go-based-typescript-7-0-arrives.html); [The Register](https://www.theregister.com/devops/speedier-type-checks-in-typescript-70-as-first-stable-go-release-ships/5268828)

### Inferences
- pnpm over npm workspaces: strict node_modules catches undeclared deps (important for a published research package), fast offline installs from its content-addressable store (`pnpm install --offline` on the fair laptop if the store is warm). Pin via `"packageManager": "pnpm@12.26.0"` and Corepack.
- Turborepo is optional for 3–4 packages; it pays off for cached `build`/`test`/`typecheck` in CI. Fine to start with plain `pnpm -r` scripts and add turbo later.
- Biome 2.x (lint+format, one Rust binary) replaces ESLint+Prettier for a small team; the trade-off is losing some ESLint plugins (e.g., Next's `eslint-config-next`, react-hooks rules may be partially covered). Acceptable for this project; oxlint is another fast option.
- TS 7 pitfall: Next.js and some tooling call the TS API for type-checking during `next build`; if `next build` type-check misbehaves with 7.0, run `tsc --noEmit` (TS 7) as a separate CI step and set `typescript.ignoreBuildErrors` only if necessary, or keep a TS 6.x/5.9 devDependency for API consumers. Verify on a spike.
- Zod 4: validate data manifests, fetched API payloads in the pipeline, and URL/slider state (shareable scenario URLs).
- Vitest for engine unit tests (seeded golden snapshots, water-balance conservation checks, property tests via fast-check, which uses pure-rand); Playwright for an "offline smoke test" (`context.setOffline(true)` after first load) and visual regression screenshots of charts.

### Gaps
- Did not fetch Biome 2.6, Vitest 5, pnpm 12, or Turborepo release notes to list breaking changes; did not verify Next 16.5 compatibility with TS 7.0 type-checking.

## 7. Node data pipeline: Open-Meteo, NASA POWER, ClimateSERV, GeoTIFF/COG and netCDF in Node

### Takeaway
All three sources are reachable from plain Node 26 `fetch`; Open-Meteo archive and NASA POWER return JSON point series directly, and CHIRPS can be read with geotiff.js 3.0 (`fromUrl`/`fromFile` + windowed `readRasters`) or netcdfjs 4.0. Important: CHIRPS v2 production ends after Dec 2026 — target CHIRPS v3.

### Cited Findings
- Open-Meteo Historical Weather API endpoint `https://archive-api.open-meteo.com/v1/archive`; sources ERA5 0.25° from 1940, ERA5-Land 0.1° from 1950, ECMWF IFS 9 km from 2017; daily vars include `precipitation_sum`, `et0_fao_evapotranspiration`, temperature max/min/mean, soil moisture; cite Zippenfenig (2023) DOI 10.5281/ZENODO.7970649 and Copernicus attribution; free non-commercial use, commercial needs API key — [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- NASA POWER: daily temporal point API, community `AG`, up to 20 parameters per point request, no authentication; `PRECTOTCORR` is MERRA-2-based corrected precipitation (mm/day); OpenAPI spec at `/api/temporal/daily/openapi.json` — [NASA POWER daily API](https://power.larc.nasa.gov/docs/services/api/temporal/daily/); [NASA POWER llms.txt](https://power.larc.nasa.gov/llms.txt); [nasapower R docs](https://docs.ropensci.org/nasapower/articles/nasapower.html)
- CHIRPS: v2 production will end after December 2026 and users should transition to CHIRPS v3; v3 is available as GeoTIFF, NetCDF, BIL and COG at multiple timesteps; v2 at `https://data.chc.ucsb.edu/products/CHIRPS-2.0/`; public domain — [CHC CHIRPS page](https://chc.ucsb.edu/data/chirps); [CHC node 497](https://www.chc.ucsb.edu/node/497); [data.gov CHIRPS v2 daily](https://catalog.data.gov/dataset/chirps-version-2-0-precipitation-global-0-05-daily-1981-present)
- Versions: geotiff 3.0.5 (2026-03-11); netcdfjs 4.0.0 (2026-03-06) — [npm: geotiff](https://www.npmjs.com/package/geotiff); [npm: netcdfjs](https://www.npmjs.com/package/netcdfjs)

### Inferences
- Pipeline design: `packages/pipeline` (Node 26 ESM scripts, run with `node --experimental-strip-types` or `tsx`) → fetch with retry/backoff + on-disk cache (raw responses committed or archived to Zenodo) → validate with Zod → write `data/processed/*.parquet|csv` and app binaries. Record source, URL, access date, version in a provenance manifest.
- CHIRPS point extraction: per-day COGs mean ~14.6k files × 4 sites; prefer CHIRPS yearly/monthly-stacked netCDF (one file per year, read with netcdfjs) or COG with HTTP range reads (geotiff.js `fromUrl` + `window` of one pixel) to avoid downloading whole global rasters. Pitfall: netcdfjs reads netCDF-3 (classic) only — netCDF-4/HDF5 files are not supported (background knowledge; verify), so check the CHIRPS file format before committing to it.
- ClimateSERV has a REST API (submitDataRequest / getDataRequestProgress / getDataFromRequest) for CHIRPS point/polygon time series — a simpler alternative to raster reads (not verified this session).

### Gaps
- Did not fetch ClimateSERV API docs or Open-Meteo rate limits (pricing page); did not confirm netcdfjs netCDF-4 support or CHIRPS v3 daily file layout/URLs.

## 8. Repo hygiene for research software

### Takeaway
Use GitHub Actions CI (lint/typecheck/test/build/Playwright offline smoke), CITATION.cff, Zenodo GitHub integration for DOI-per-release, MIT or Apache-2.0 for code, CC-BY-4.0 for docs/derived data (respecting upstream data licenses), Conventional Commits + Changesets.

### Cited Findings
- Versions: @changesets/cli 3.1.0 (2026-11-27); @commitlint/cli 21.3.0 — [npm: @changesets/cli](https://www.npmjs.com/package/@changesets/cli)
- CHIRPS is public domain; Open-Meteo asks for citation of Open-Meteo and the underlying datasets with Copernicus attribution — [CHC CHIRPS](https://chc.ucsb.edu/data/chirps); [Open-Meteo](https://open-meteo.com/en/docs/historical-weather-api)

### Inferences
- License: Apache-2.0 (explicit patent grant) or MIT for code; CC-BY-4.0 for docs/figures; processed data CC-BY-4.0 with upstream attributions in `DATA_LICENSES.md` (ERA5/Copernicus licence, NASA POWER acknowledgement, CHIRPS public domain). Map data: OpenStreetMap-derived Protomaps tiles are ODbL — must show "© OpenStreetMap contributors" attribution on the map and note ODbL for the bundled `.pmtiles`.
- Zenodo: enable the repo in Zenodo's GitHub integration; every GitHub Release gets a versioned DOI plus a concept DOI; add `.zenodo.json` or rely on CITATION.cff; put the concept DOI badge in README.
- CITATION.cff (CFF 1.2.0) at repo root; GitHub renders a "Cite this repository" button.
- Changesets suits multi-package versioning (engine package can be published to npm as `@monsoonsense/engine`); Conventional Commits + commitlint keep history readable. For a single-app repo, release-please is a simpler alternative.
- Also: CODE_OF_CONDUCT, CONTRIBUTING, Dependabot/Renovate, `pnpm audit` in CI, a reproducibility doc (exact Node/pnpm versions, seeds), and consider a JOSS submission later.

### Gaps
- Did not fetch Zenodo/GitHub/CFF docs this session; claims above are background knowledge and should be checked at [citation-file-format.github.io](https://citation-file-format.github.io/) and [Zenodo GitHub docs](https://help.zenodo.org/docs/github/).

## 9. Final recommended stack table and folder structure

### Takeaway
Recommended stack (versions = npm latest on 2026-12-04; pin exact versions in lockfile):

| Layer | Choice | Version (date) | Notes |
|---|---|---|---|
| Runtime | Node.js | 26.13.0 (installed) | Also test Node 24 in CI |
| Package mgr | pnpm workspaces | 12.26.0 (2026-12-02) | `packageManager` field + Corepack |
| Task runner | Turborepo (optional) | 2.11.13 (2026-11-18) | Add when CI caching matters |
| Framework | Next.js App Router, `output: 'export'` | 16.5.0 (2026-12-02) | Fallback: Vite 8.4.1 SPA |
| UI runtime | React | 19.3.1 (2026-10-14) | |
| Styling | Tailwind CSS (CSS-first `@theme`) | 4.3.5 (2026-11-06) | |
| Components | shadcn/ui CLI, Base UI base | shadcn 4.24.1 / @base-ui/react 1.9.0 | Radix 1.8.1 still supported |
| Animation | Motion | 14.14.0 (2026-11-13) | `motion/react` |
| Theme | next-themes | 0.4.6 (2025-03-11) | stale but stable |
| i18n | next-intl | 4.16.3 (2026-12-03) | `en`, `bn` static routes |
| Fonts | Geist + Noto Sans Bengali (Hind Siliguri alt) | geist 1.9.2; @fontsource 5.3.0 | self-hosted |
| Charts | Apache ECharts (tree-shaken) | 6.1.0 (2026-05-19) | Observable Plot 0.6.19 optional |
| Maps | MapLibre GL JS + react-map-gl/maplibre | 6.20.0 / 8.1.3 | WebGL2 required |
| Basemap | PMTiles + Protomaps basemaps | pmtiles 4.5.0 / @protomaps/basemaps 5.7.2 | bundled BD extract + glyphs/sprites |
| Worker RPC | Comlink | 4.4.2 | |
| RNG | pure-rand (xoshiro/PCG) | 8.4.2 | seeded, deterministic |
| Stats | d3-array, simple-statistics | 3.2.5 / 8.0.0 | jStat 1.9.6 for CDFs only |
| Data format | Float32 binary + JSON manifest, or Parquet via hyparquet | hyparquet 1.34.1 | skip DuckDB-WASM |
| PWA | Serwist | 9.6.0 (2026-11-25) | spike-test with static export |
| Validation | Zod | 4.6.7 | |
| Lint/format | Biome | 2.6.10 (2026-12-03) | |
| Types | TypeScript (Go-native) | 7.0.2 (2026-07-08) | no API until 7.1 |
| Unit tests | Vitest | 5.1.2 (2026-11-25) | |
| E2E | Playwright | 1.65.2 (2026-12-01) | offline smoke test |
| Pipeline I/O | geotiff, netcdfjs | 3.0.5 / 4.0.0 | |
| Releases | Changesets + commitlint | 3.1.0 / 21.3.0 | |

### Cited Findings
- All versions/dates above: npm registry query on 2026-12-04 — [npm](https://www.npmjs.com/)

### Inferences
Suggested folder structure:
```
monsoonsense/
├─ apps/
│  └─ web/                      # Next.js 16 static-export app
│     ├─ app/[locale]/(dashboard)/{page.tsx, sites/[site]/page.tsx, simulate/page.tsx, about/page.tsx}
│     ├─ components/{charts,map,ui,controls}/
│     ├─ workers/sim.worker.ts  # Comlink-exposed engine
│     ├─ messages/{en,bn}.json  # next-intl
│     ├─ public/{data/,tiles/bangladesh.pmtiles,map-assets/{fonts,sprites}/,icons/}
│     └─ app/sw.ts, app/manifest.ts
├─ packages/
│  ├─ engine/                   # pure TS: RNG, weather generator, water balance, onset, verification metrics
│  ├─ data-schema/              # Zod schemas + types shared by pipeline & app
│  ├─ pipeline/                 # Node 26 scripts: fetch Open-Meteo/POWER/CHIRPS -> processed data
│  └─ config/                   # shared tsconfig, biome.json
├─ data/{raw/,processed/,PROVENANCE.md}
├─ docs/                        # methods, model description (CC-BY-4.0)
├─ e2e/                         # Playwright (offline smoke, visual)
├─ .github/workflows/{ci.yml,release.yml}
├─ .changeset/
├─ CITATION.cff  LICENSE  LICENSE-docs  DATA_LICENSES.md  README.md
├─ biome.json  turbo.json  pnpm-workspace.yaml  .nvmrc  package.json
```
- Science-fair runbook: build `out/` ahead of time, copy to laptop, serve via a pre-installed local static server on localhost, open once with network to warm the SW (or skip SW entirely), test with Wi-Fi off, keep a screen recording and static PNG exports as backup.

### Gaps
- Exact compatibility of every pairing (Next 16.5 + TS 7.0 type-check; Serwist + export; MapLibre 6 + react-map-gl 8.1 typings) was not verified by a build spike; recommend a 1-day scaffold spike before committing.
