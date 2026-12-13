// Copies the pipeline's processed data into public/data so the static export
// serves it (and the dashboard works offline). Fails loudly if data is missing.
import { cpSync, existsSync } from "node:fs";

const src = new URL("../../../data/processed/", import.meta.url);
const dst = new URL("../public/data/", import.meta.url);
if (!existsSync(new URL("backtest.json", src))) {
  console.error(
    "data/processed/backtest.json missing: run `npm run data && npm run backtest` at the repo root.",
  );
  process.exit(1);
}
// Per-place division rain (data/processed/divisions/) feeds the pipeline only; the page
// reads the 52 KB divisions.json summary, so the raw series stay out of the site.
cpSync(src, dst, {
  recursive: true,
  // district-shapes.json is for the live job only (request polygons), not the site.
  filter: (p) => {
    const f = p.replaceAll("\\", "/");
    return (
      !f.endsWith("/processed/divisions") &&
      !f.endsWith("/district-shapes.json")
    );
  },
});
console.log("synced data/processed -> apps/web/public/data");
