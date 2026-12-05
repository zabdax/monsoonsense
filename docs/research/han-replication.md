# Replicating Han et al. (2024) with CHIRPS, and testing their parameter recipe

Tasks S-1 and S-4 · 5 Dec 2026 · Numbers from `data/processed/science.json` (`transferability`),
produced by `packages/pipeline/src/science.ts` and `packages/engine/src/recalibrate.ts`.

## 1. What we compare

Han, Montes, Hussain & Krupnik (2024, *Climatic Change* 177:77) fit the "Dynamic 2" agronomic onset
rule to BMD station rain for 1981–2017. Their Table 4 gives the mean (SD) onset day of year with the
search starting on 15 May. We apply **their published parameters unchanged** (Table 1) to CHIRPS v2.0
(0.05° box at each station) and to ERA5 rain, over the same years.

## 2. Onset dates (S-1)

| Site | Han Table 4, BMD 1981–2017 | CHIRPS 1981–2017 | CHIRPS 1981–2025 | ERA5 1981–2017 | Seasons with no onset, CHIRPS 1981–2017 |
|---|---|---|---|---|---|
| Barishal | 156 (14) | 183.3 (31.1) | 186.8 (33.9) | 166.2 (19.2) | 5 of 37 |
| Jashore | 152 (14) | 173.6 (27.3) | 172.8 (27.5) | 167.2 (17.4) | 3 of 37 |
| Rajshahi | 157 (13) | 168.9 (23.4) | 171.0 (26.7) | 156.2 (18.7) | 1 of 37 |
| Dinajpur | 150 (14) | 157.8 (23.4) | 156.2 (21.8) | 142.2 (8.4) | 1 of 37 |

Day of year, mean (SD) over seasons with an onset.

**Finding.** With Han's parameters, CHIRPS onsets are **later by 8 days (Dinajpur) to 27 days
(Barishal)** and about twice as variable as the station onsets. The gap is largest at the wettest,
coastal site. ERA5 is closer in the mean but for the wrong reason: drizzle (83–91 % wet days, issue K-3)
fills the dry-spell windows, so it finds almost no false onsets and its SD is too small.

Why CHIRPS is later: Han's AWS and ADS were tuned to point gauges. CHIRPS daily values are pentads
disaggregated over a 0.05° cell. That spreads heavy single-day rain over more days with smaller
amounts, so the rule's dry-spell test (< ADS mm in LDS days) fires more often. With Han's parameters,
CHIRPS meets the wet-spell condition and then fails the dry-spell check on 4–13 days per season
(Barishal 13.5, Dinajpur 3.9), counted as trigger days, not separate events.

**Consequence for the project.** Our "onset" is CHIRPS-onset, not station-onset. Every skill and decision
result is internally consistent: forecast and truth both use CHIRPS. But onset dates must not be quoted as
if they were BMD dates. Station data (BMD purchase or ENACTS-BMD) remain the Phase B check.

## 3. Han's recipe re-applied to CHIRPS (S-4)

Han's §2.2 gives a recipe for the parameters (wet and dry spells, May 15 – Oct 31):

- LWS = mean wet-spell length + 1 SD
- AWS = mean total of spells ≥ LWS days with daily rain ≥ pre-monsoon ET0
- LDS = mean dry-spell length (+ about 1 SD; the paper picks 5–6 days from means of 4–5)
- ADS = LDS × mean ET0

We code it in `calibrateOnsetParams` and run it in-sample (1981–2017) and leave-one-year-out.

| Site | Han (LWS/AWS/LDS/ADS) | CHIRPS recipe | ERA5 recipe | LOYO range, CHIRPS |
|---|---|---|---|---|
| Barishal | 4 / 55 / 5 / 19 | 6 / 195 / 6 / 18 | 33 / 0 / 7 / 21 | LWS 6, AWS 193–200 |
| Jashore | 3 / 27 / 5 / 17 | 5 / 138 / 7 / 28 | 23 / 458 / 7 / 28 | LWS 5, AWS 133–137 |
| Rajshahi | 3 / 31 / 6 / 11 | 6 / 147 / 7 / 28 | 18 / 390 / 7 / 28 | LWS 5, AWS 129–133 |
| Dinajpur | 3 / 34 / 6 / 12 | 5 / 158 / 7 / 21 | 30 / 766 / 7 / 21 | LWS 5, AWS 153–157 |

| Site | No-onset seasons (of 45): Han params | Recalibrated, LOYO | Median shift where both find one |
|---|---|---|---|
| Barishal | 6 | 28 | 14 days |
| Jashore | 4 | 33 | 28 days |
| Rajshahi | 1 | 33 | 30 days |
| Dinajpur | 1 | 28 | 34 days |

**Findings.**
1. **The recipe is stable but does not transfer.** Leave-one-year-out parameters barely move
   (AWS ± 4 mm), yet on CHIRPS they find no onset in 28–33 of 45 seasons. The reason is the
   "+1 SD" step: gridded wet spells have SD ≈ 2.6–2.9 days (stations: ≈ 1), so LWS becomes 5–6
   days, and AWS (the mean total of such long spells) becomes 130–200 mm. That is a heavy-rain-event
   detector, not an onset rule.
2. **The recipe is undefined on reanalysis.** On ERA5, drizzle makes wet spells of 18–33 days, and at
   Barishal no spell has every day ≥ ET0, so AWS = 0.
3. **Three places where the paper and its table differ**, now checkable in code:
   - ADS ≠ LDS × ET0 in Table 1 (Barishal 5 × 3 = 15, published 19; Rajshahi 6 × 4 = 24, published 11).
   - Pre-monsoon ET0 is 3–4 mm/d in the paper (1 Mar – 31 May) and 5 mm/d from ERA5 over 1 Apr – 31 May
     (our record starts 1 April; April–May is the hottest part of that window).
   - The LDS step ("mean + about 1 SD") is described only in words.

**What we use.** Han's published parameters stay the operational rule (they give an onset in 87–98 %
of CHIRPS seasons). The recipe result goes in the paper as a transferability warning: *an agronomic
onset definition calibrated on gauges should be re-derived, not re-used, on gridded products, and the
"+1 SD" recipe needs a product-aware spell definition* (for example pentad totals, or spells defined
at ≥ 2–3 mm to strip disaggregation drizzle). That variant is Phase B work.

## 4. Reproduce

```
npm run build -w @monsoonsense/engine
node packages/pipeline/src/science.ts      # writes data/processed/science.json
```
