# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Judges** (primary for now): science-competition judges opening the link on their own laptops and exploring it up close, without a presenter beside them. They need to understand the claim and trust the numbers on their own.
- **DAE / BAMIS extension officers** (the real user): they turn the forecast into planting advice for rainfed Aman farmers in their area.

## Product Purpose
MonsoonSense turns rainfall data into a planting decision for rainfed Aman rice in Bangladesh. It says how likely the agronomic monsoon onset is, whether the field will actually hold water for transplanting, and which planting strategy carries less risk. Success = a judge or officer can read one site's outlook and understand why a calibrated probability beats a single go/no-go message.

## Positioning
It tells you the onset is not a single date. It models false onsets (rain that starts, then stops), paddy-field ponding and each farmer's own risk threshold, and verifies everything honestly against 45 years of satellite rain. Its core finding: one broadcast message leaves 44% of farmer types worse off, but only 19% when each type uses its own threshold.

## Operating Context
- 4 sites: Barishal, Jashore, Rajshahi, Dinajpur. CHIRPS v2.0, 1981-2025.
- Builds on Han et al. (2024) onset rules. Uses the Bengali farming calendar (Aman, Borsha = Asharh + Srabon).
- Static site that runs fully offline. Pages: overview, observatory, forecast, decision lab, findings, validation, methods.

## Capabilities and Constraints
- Next.js 16 static export, Tailwind 4, ECharts, d3-geo. EN and বাংলা UI already exists.
- Research software, not an official advisory: must say so and point to BMD / DAE / BAMIS.
- Planned next: 3D map cutouts of Bangladesh regions with mathematically accurate data display.
- Open: whether Bangla is a hard brand commitment (not confirmed 2026-12-05).

## Brand Commitments
- Name: MonsoonSense (fixed).
- Rejected: the current look (dark navy, glow gradients, Geist) and a brand board with swatch rows, mono micro-labels, KPI tiles, cream+serif and dark-green+lime (2026-12-05: "all AI slop").

## Evidence on Hand
- `data/processed/backtest.json`, `data/processed/sites/*.json`: real onsets, false onsets, verification scores.
- README results table (RPSS +7.4% [2.4, 12.5]; 72% seasons with a false onset; 44% to 19%).
- No testimonials, users, pilots or endorsements exist. Do not invent them.

## Product Principles
1. Honest numbers first: every figure shows its uncertainty and source.
2. A probability, not a verdict: the UI respects each user's own threshold.
3. Rooted in Bangladesh's own calendar and places, not a generic weather app.
4. A judge alone with a laptop must get it without a presenter.
