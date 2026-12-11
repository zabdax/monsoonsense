"use client";

import { HAN2024_PARAMS } from "@monsoonsense/engine";
import type { ReactNode } from "react";
import { Card, PageHeader } from "@/components/ui";
import { SITE_IDS, siteMeta } from "@/lib/data";
import { useLang } from "@/lib/i18n";

function Eq({ children }: { children: ReactNode }) {
  return (
    <pre className="overflow-x-auto border border-rule bg-ink-800 px-4 py-3 font-[ui-monospace,Consolas,monospace] text-[13px] text-fg leading-relaxed">
      {children}
    </pre>
  );
}

const REFS: [string, string][] = [
  [
    "Han E., Montes C., Hussain S.G., Krupnik T.J. (2024). Agronomic monsoon onset definitions to support planting decisions for rainfed rice in Bangladesh. Climatic Change 177:77.",
    "https://doi.org/10.1007/s10584-024-03736-z",
  ],
  [
    "Aitken et al. (2026). Designing probabilistic AI monsoon forecasts to inform agricultural decision-making. arXiv:2603.07893.",
    "https://arxiv.org/abs/2603.07893",
  ],
  [
    "Masiwal et al. (2026). Decision-oriented benchmarking to transform AI weather forecast access: application to the Indian monsoon. arXiv:2602.03767.",
    "https://arxiv.org/abs/2602.03767",
  ],
  [
    "Aitken et al. (2026). Can we create a “race to the top” for weather forecasts to inform smallholder farmer decisions? arXiv:2610.00782.",
    "https://arxiv.org/abs/2610.00782",
  ],
  [
    "Montes C. et al. (2021). Interannual variability of monsoon onset and withdrawal in Bangladesh. Atmospheric Science Letters 22:e1069.",
    "https://doi.org/10.1002/asl.1069",
  ],
  [
    "NOAA PSL. Real-time OLR MJO Index (ROMI); NOAA CPC Oceanic Niño Index; HadISST Dipole Mode Index.",
    "https://psl.noaa.gov/mjo/mjoindex/",
  ],
  [
    "Sen P.K. (1968). Estimates of the regression coefficient based on Kendall’s tau. JASA 63:1379–1389.",
    "https://doi.org/10.1080/01621459.1968.10480934",
  ],
  [
    "Allen R.G. et al. (1998). Crop evapotranspiration, FAO Irrigation and Drainage Paper 56.",
    "https://www.fao.org/4/x0490e/x0490e00.htm",
  ],
  [
    "Funk C. et al. (2015). The climate hazards infrared precipitation with stations (CHIRPS). Scientific Data 2:150066.",
    "https://doi.org/10.1038/sdata.2015.66",
  ],
  [
    "Hersbach H. et al. (2020). The ERA5 global reanalysis. QJRMS 146:1999–2049.",
    "https://doi.org/10.1002/qj.3803",
  ],
  [
    "Lall U., Sharma A. (1996). A nearest neighbor bootstrap for resampling hydrologic time series. Water Resources Research 32:679–693.",
    "https://doi.org/10.1029/95WR02966",
  ],
  [
    "Richardson D.S. (2000). Skill and relative economic value of the ECMWF ensemble prediction system. QJRMS 126:649–667.",
    "https://doi.org/10.1002/qj.49712656313",
  ],
  [
    "Thompson et al. (2024). Sub-seasonal forecasts of rainy-season onset in Ghana. Frontiers in Climate.",
    "https://www.frontiersin.org/articles/10.3389/fclim.2024.1441647/full",
  ],
];

export function Methods() {
  const { t, lang } = useLang();
  return (
    <div>
      <PageHeader
        eyebrow="05 · Methods"
        title={t("mtTitle")}
        body={t("mtBody")}
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="1 · Agronomic onset (Han et al. 2024, re-implemented)">
          <p className="mb-3 text-fg-muted text-sm leading-relaxed">
            Searching from 15 May, onset is the first day with ≥ 1 mm that
            starts a wet spell of LWS days totalling ≥ AWS mm, provided no
            LDS-day window with &lt; ADS mm occurs in the 20 days after the wet
            spell. A wet spell that fails the check is a <em>false onset</em>. A
            wet spell whose check window is not yet observed is never accepted.
          </p>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-fg-subtle text-xs">
                <th className="py-1.5 font-medium">{t("site")}</th>
                <th className="py-1.5 text-right font-medium">LWS</th>
                <th className="py-1.5 text-right font-medium">AWS</th>
                <th className="py-1.5 text-right font-medium">LDS</th>
                <th className="py-1.5 text-right font-medium">ADS</th>
              </tr>
            </thead>
            <tbody className="font-mono">
              {SITE_IDS.map((id) => {
                const p = HAN2024_PARAMS[id];
                const m = siteMeta(id);
                return (
                  <tr key={id} className="border-rule border-t">
                    <td className="py-1.5 font-sans text-fg">
                      {lang === "bn" ? m.nameBn : m.name}
                    </td>
                    <td className="py-1.5 text-right">{p?.lws} d</td>
                    <td className="py-1.5 text-right">{p?.aws} mm</td>
                    <td className="py-1.5 text-right">{p?.lds} d</td>
                    <td className="py-1.5 text-right">{p?.ads} mm</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 text-fg-subtle text-xs leading-relaxed">
            Han et al. calibrated these on BMD station data (1981–2017). We
            apply them unchanged to CHIRPS, a satellite–gauge blend, so absolute
            onset dates are not expected to match theirs exactly. Documented
            ambiguities in the paper (ADS vs LDS × ET0; the transplanting
            cutoff) are listed in docs/research.
          </p>
        </Card>

        <Card title="2 · Seamless analog-ensemble forecast">
          <p className="mb-3 text-fg-muted text-sm leading-relaxed">
            For a season Y and issue day t, every member is a full daily trace:
            observed rain to t, then the continuation of an analog year from the
            same calendar day (shifted −3…+3 days). Analogs are the k = 10 years
            whose recent rain is closest, weighted 1/rank (Lall &amp; Sharma
            1996). Year Y is always excluded (leave-one-year-out). The exact
            onset rule is then applied to every trace, so the false-onset check
            is kept intact.
          </p>
          <Eq>{`d(Y, A) = ‖ ( √R30(Y) − √R30(A),  √R10(Y) − √R10(A) ) ‖
w_j  = (1/j) / Σ_{i≤k} (1/i),     j = rank of analog A
P(onset ≤ d | info at t) = Σ_members w · 1[onset(trace) ≤ d]`}</Eq>
          <p className="mt-3 text-fg-subtle text-xs leading-relaxed">
            “Perfect 15-day forecast” copies the observed next 15 days before
            the analog continuation. It is the upper bound on the value a real
            1–15-day forecast (e.g. CHIRPS-GEFS, GEFSv12) could add. Real
            archived forecasts are the next step of the project (see
            docs/PLAN.md).
          </p>
        </Card>

        <Card title="3 · Paddy water balance">
          <Eq>{`Soil not yet saturated (H = 0):
  D_t = min(D_max, D_{t−1} − (P_t − Kc·ET0_t));  ponding starts when D_t < 0
Ponded field:
  H_t = clamp(H_{t−1} + P_t − Kc·ET0_t − perc, 0, bund);  overflow = excess`}</Eq>
          <p className="mt-3 text-fg-muted text-sm leading-relaxed">
            Defaults mirror Han et al.’s DSSAT setup: 150 mm bunds, 2 mm/day
            percolation, Kc = 1.05, transplant at ≥ 30 mm ponding, plus a 100 mm
            soil-soaking requirement (without it ponding is predicted too
            early). ET0 is the FAO-56 Penman–Monteith reference from ERA5; the
            engine also contains an independent FAO-56 implementation checked
            against the FAO worked examples.
          </p>
        </Card>

        <Card title="4 · Two-clock decision model">
          <p className="text-fg-muted text-sm leading-relaxed">
            Nursery sown on day S → seedlings transplantable from S + 21 to S +
            45 days. Transplanting happens on the first day in that window with
            ≥ 30 mm ponded water; otherwise the nursery is re-sown. Seven
            consecutive days without ponding in the 30 days after transplanting
            is an establishment failure. Loss (kg/ha grain) = 50 × days after 25
            July + re-sowing cost + 25% of a 4.5 t/ha potential yield on
            failure. All of these are swept in the sensitivity analysis because
            Bangladesh-specific values are not published.
          </p>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-fg-muted text-sm">
            <li>
              Fixed 15 June (Han Static 1) · Climatological median
              (leave-one-year-out)
            </li>
            <li>
              50 mm / 3-day rule · Han rule confirmed in real time (onset + LWS
              + 20 days)
            </li>
            <li>
              Forecast trigger: sow on the first day the readiness ensemble says
              P(field ready to transplant and establish | sow today) ≥ p*. The
              headline uses p* = 0.5 fixed in advance; a leave-one-year-out
              tuned p* is reported alongside.
            </li>
            <li>
              Usual date + forecast: keep the farmer&apos;s usual date, but wait
              while P(ready) &lt; p*. The forecast acts as a brake, not a
              trigger.
            </li>
            <li>Bounds: perfect 15-day forecast; Han rule with hindsight</li>
          </ul>
          <Eq>{`Stress day: no ponded water and soil deficit ≥ 20 mm
Y = Yp · (1 − 0.25·f_veg) · (1 − 0.50·f_rep)
Photoperiod-sensitive (BR11-type): reproductive stage 20 Sep – 25 Oct
Short-duration: panicle initiation 35 d after transplanting, 30-d reproductive stage`}</Eq>
          <p className="mt-3 text-fg-subtle text-xs leading-relaxed">
            Season-long water stress follows the crop to 30 November, so
            terminal drought counts. Maximum stage losses follow Bangladesh
            rainfed-Aman reviews (vegetative 20–25 %, reproductive 28–50 %) and
            are swept in the sensitivity analysis.
          </p>
        </Card>

        <Card title="5 · Verification protocol">
          <ul className="list-disc space-y-1.5 pl-5 text-fg-muted text-sm leading-relaxed">
            <li>
              Issue dates 1 Jun – 13 Jul weekly; a case is kept while the onset
              is not yet confirmable (onset + LWS + 20 days still after the
              issue date), which is exactly what a farmer would know.
            </li>
            <li>
              Categories: onset in week 1, 2, 3, 4 or later/never. RPS and Brier
              (onset within 14 days).
            </li>
            <li>
              References: static climatology and the evolving-expectations
              climatology (kernel density conditioned on the same “not yet
              confirmable” information).
            </li>
            <li>
              Every fitted quantity (analogs, climatologies, medians) refit
              leave-one-year-out.
            </li>
            <li>
              90% intervals from resampling whole years (all sites and issues of
              a year together).
            </li>
          </ul>
        </Card>

        <Card title="7 · Readiness ensemble, climate drivers and farmer types">
          <ul className="list-disc space-y-1.5 pl-5 text-fg-muted text-sm leading-relaxed">
            <li>
              Readiness ensemble: the field&apos;s observed water state today,
              continued with the rain and ET0 of every other year (±3-day
              shifts). Choosing the 10 nearest analog years by recent rain made
              the probability overconfident, so it is kept only as a verified
              comparison.
            </li>
            <li>
              Climate drivers: the analog distance can add standardised ENSO
              (ONI, Feb–Apr), IOD (DMI, March) and MJO (real-time ROMI, the day
              before issue, from 1991), each known at issue time. Weights are
              equal and fixed in advance; skill is tested against the rain-only
              analog on identical cases.
            </li>
            <li>
              Farmer types: field (lowland 150 mm bunds, upland 75 mm with 4
              mm/day seepage) × variety × usual nursery date × risk aversion
              (CRRA γ = 0, 1, 2). Value is a certainty-equivalent yield gain
              over the farmer&apos;s own calendar, on held-out seasons.
            </li>
            <li>
              Trends 1981–2025: Mann–Kendall test (tie-corrected) and Theil–Sen
              slope per site.
            </li>
          </ul>
        </Card>

        <Card title="6 · Data & provenance">
          <ul className="space-y-2 text-fg-muted text-sm leading-relaxed">
            <li>
              <b className="text-fg">CHIRPS v2.0 daily</b> (0.05°, 1981–2025),
              UCSB Climate Hazards Center, CC BY 4.0, via SERVIR ClimateSERV.
              Primary rainfall. Daily values are disaggregated pentads, a known
              limitation.
            </li>
            <li>
              <b className="text-fg">ERA5</b> daily rainfall and FAO-56 ET0,
              Copernicus, CC BY 4.0, via Open-Meteo. Rainfall used only as a
              cross-check (reanalysis drizzle).
            </li>
            <li>
              <b className="text-fg">Natural Earth</b> 1:10m boundaries (public
              domain).
            </li>
          </ul>
          <Eq>{`npm run data        # fetch → validate → sites/*.json + indices.json
npm run backtest    # → data/processed/backtest.json
npm test && npm run build`}</Eq>
        </Card>
      </div>

      <Card title="References" className="mt-6">
        <ol className="list-decimal space-y-2 pl-5 text-fg-muted text-sm">
          {REFS.map(([text, url]) => (
            <li key={url}>
              {text}{" "}
              <a
                href={url}
                className="-my-1 inline-block rounded-full px-2 py-1 text-rain-soft underline underline-offset-2 hover:bg-sea"
                target="_blank"
                rel="noreferrer"
              >
                source ↗
              </a>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
