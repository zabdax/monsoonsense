# paper/

Manuscript draft (task S-7). Owner: Track S.

- `manuscript.md` is the first full draft. Every number comes from `data/processed/backtest.json` or `science.json`.
- `figures/` holds SVGs drawn by `node packages/pipeline/src/figures.ts`. Do not edit them by hand; re-run the script.
  - `fig1-rev.svg`: relative economic value of the readiness forecast.
  - `fig2-morris.svg`: Morris screening of the forecast's decision value.
  - `fig3-onset-replication.svg`: Han et al. station onsets vs CHIRPS.

To build a PDF later: `pandoc manuscript.md -o manuscript.pdf` (convert the SVGs to PDF first or use `--pdf-engine=xelatex` with `rsvg-convert`).
