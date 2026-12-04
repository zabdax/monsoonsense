// Pre-projects Natural Earth 1:10m country outlines (world-atlas, public domain)
// into SVG path strings for an offline Bangladesh locator map.
// Usage: node apps/web/scripts/make-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topo = JSON.parse(
  readFileSync(require.resolve("world-atlas/countries-10m.json"), "utf8"),
);
const countries = feature(topo, topo.objects.countries).features;
const bd = countries.find((f) => f.properties.name === "Bangladesh");
const neighbours = countries.filter((f) =>
  ["India", "Myanmar", "Nepal", "Bhutan", "China"].includes(f.properties.name),
);

const W = 520;
const H = 640;
const projection = geoMercator()
  .fitExtent(
    [
      [40, 30],
      [W - 40, H - 30],
    ],
    bd,
  )
  .clipExtent([
    [-5, -5],
    [W + 5, H + 5],
  ]);
const path = geoPath(projection);
const round = (d) => d.replace(/(\d+\.\d{1})\d+/g, "$1");

const sites = {
  barishal: [90.37, 22.7],
  jashore: [89.21, 23.17],
  rajshahi: [88.6, 24.37],
  dinajpur: [88.64, 25.63],
};
const graticule = [];
for (let lon = 88; lon <= 93; lon++)
  graticule.push(
    path({
      type: "LineString",
      coordinates: [
        [lon, 20],
        [lon, 27],
      ],
    }),
  );
for (let lat = 20; lat <= 27; lat++)
  graticule.push(
    path({
      type: "LineString",
      coordinates: [
        [87, lat],
        [93.5, lat],
      ],
    }),
  );

const out = {
  width: W,
  height: H,
  source: "Natural Earth 1:10m via world-atlas 2.0 (public domain)",
  bangladesh: round(path(bd)),
  neighbours: round(neighbours.map((f) => path(f)).join("")),
  graticule: round(graticule.join("")),
  sites: Object.fromEntries(
    Object.entries(sites).map(([k, c]) => [
      k,
      projection(c).map((v) => Math.round(v * 10) / 10),
    ]),
  ),
  bay: projection([90.2, 21.2]).map(Math.round),
};
writeFileSync(
  new URL("../src/data/map.json", import.meta.url),
  JSON.stringify(out),
);
console.log("map.json", JSON.stringify(out).length, "bytes");
