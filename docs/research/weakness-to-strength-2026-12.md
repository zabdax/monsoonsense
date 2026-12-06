# From weaknesses to strengths: an open-data plan

Status: proposal, 5 Dec 2026; **A–C done 6 Dec**, results in [`steps-a-c-2026-12.md`](steps-a-c-2026-12.md) · Owner: Track S (with P for the UI items) · Follows
[`track-s-results-2026-12.md`](track-s-results-2026-12.md).

Each weakness of the current study is paired with **open** data or tools that already exist (checked
5 Dec 2026), and with what the weakness becomes once that data is used. The principle: *don't hide an
assumption; measure it, or hand it to the farmer.*

## 1. Map

| # | Weakness now | Open resource (checked) | Becomes |
|---|---|---|---|
| W1 | Early/late transplanting costs are assumed, and they drive the result (Morris) | Published Bangladesh trials, which put the yield optimum around 25 Jul – 4 Aug for T. Aman; rotation studies (a late Aman delays wheat, mustard and Boro). **And the farmer.** | **Farmer-set economics:** each user enters or picks their own costs; the tool shows the decision that is right for *their* cost/loss ratio, plus a regret check across the whole plausible range. No single assumed number. |
| W2 | Yield model is a stress index, not DSSAT | **District rice yields, 64 districts × Aus/Aman/Boro, 2015-16 – 2023-24**, CC BY 4.0 ([Mendeley h94z4ftts2](https://data.mendeley.com/datasets/h94z4ftts2/1)); ORYZA2000 (open source, IRRI/WUR) for a model comparison | **A validated light model:** test out of sample whether the stress index explains Aman yield anomalies by district. If it does, it is a transparent model that runs on a phone, which DSSAT cannot. |
| W3 | CHIRPS is not station truth (onset 8–27 days late) | **ENACTS-BMD**, 0.05° daily rain merged with BMD stations, 1981+, open ([IRI / BMD](https://www.preprints.org/manuscript/202012.0468)); IMERG Final (ClimateSERV 226/227) | **Multi-product robustness:** report only the conclusions that hold on CHIRPS, ENACTS and IMERG alike. Reviewers trust that more than a single "truth". |
| W4 | Four sites | CHIRPS for any polygon via ClimateSERV (already coded: `fetchChirpsArea`); district boundaries (geoBoundaries ADM2, open) | **A national "who benefits" map** for 64 districts, joined with Track P's Atlas. |
| W5 | Farmer types are hypothetical | **BIHS 2011-12 / 2015 / 2018-19**, IFPRI, CC BY 4.0, ~5,600 households, plot-level practices ([Dataverse BXSYEL](https://doi.org/10.7910/DVN/BXSYEL)); **MARC** satellite transplanting dates, 0.5°, 2019–2020, CC BY 4.0 ([NIES](https://www.nies.go.jp/doi/10.17595/20230728.001-e.html)) | **Real farmer weights:** "x % of Bangladesh's Aman farmers would gain". Satellite transplant dates check that the model's windows match what farmers actually do. |
| W6 | GEFS ensemble mean gave no skill | **GEFSv12 reforecast on AWS**, 5 members daily 2000–2019 (APCP for days 1–10 per member, GRIB2 with `.idx`, no sign-in; layout checked: `GEFSv12/reforecast/YYYY/YYYYMMDD00/{c00,p01..p04}/Days:1-10/apcp_sfc_…grib2`) | **A test of ensemble spread**, the one ingredient a mean cannot give. The files are global GRIB2 (hundreds of GB for all seasons), so this needs a cloud/Python job: Phase B. |
| W7 | Everything is a hindcast | Open-Meteo ensemble API (live GEFS / ECMWF members, free) | **A pre-registered 2027 forecast:** publish the field-readiness forecast for the 2027 monsoon *before* the season, frozen code, then verify. That is the strongest out-of-sample test there is, and few onset studies have done it. |
| W8 | "Only Bangladesh" | The engine is generic: any CHIRPS point plus onset parameters | **A portable open toolkit:** the same code for a Thai, Indian or Nepali site with local parameters. Existing advisories (Ricult / Farm Man Yum, ALLRice in Thailand; m-Kisan in India) are closed or deterministic. |

## 2. What is genuinely new after this

1. **Probability as a personal decision, measured:** forecast value by farmer economics, validated against
   real yields and real farmers. Aitken et al. (2026) argue this in theory only.
2. **Expected-loss sowing rule**, robust across the whole uncertain cost range (regret analysis).
3. **Open, multi-product, nationally mapped**, and, from 2027, **prospectively verified**.

## 3. Proposed order (fair on 19 Dec, then Phase B)

| Step | Work | Days | Track |
|---|---|---|---|
| A | Farmer-set costs: engine API for "best sowing rule for my costs" plus a minimax-regret check over the Morris ranges; Decision Lab sliders | 2 | S + P |
| B | District yield validation: CHIRPS for 64 districts (ClimateSERV), stress index vs Aman yield anomalies 2015–2024, LOYO | 3 | S |
| C | National who-benefits map (64 districts) | 2–3 | S + P (Atlas) |
| D | MARC transplant-date check (2019–20) | 1 | S |
| E | ENACTS / IMERG robustness | 2 | S |
| F | BIHS farmer weights | 3 | S |
| G | GEFSv12 members (cloud job); 2027 pre-registered forecast | Phase B | S |

A–C fit before the fair and change the pitch from "a model with assumptions" to "a tool that takes the
farmer's own economics, validated on 64 districts of real yields".

## 4. Caveats found while checking

- The Mendeley yield panel is 9 seasons long. Validation will be about cross-district yield anomalies,
  not long trends. The original BBS tables are not redistributed.
- MARC is coarse (0.5°) and covers only 2019–2020.
- Whether BIHS records the transplanting month per plot is not yet confirmed (codebook to check).
- ENACTS-BMD's current download path needs confirming; the 2019–2020 sources say it is open on the BMD site.
- No published per-day yield loss for early or late Aman transplanting was found. The trials give optimum dates, not slopes,
  which is one more reason to hand that number to the farmer (W1).
