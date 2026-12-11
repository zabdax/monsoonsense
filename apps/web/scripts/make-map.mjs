// Pre-projects Natural Earth 1:10m country outlines (world-atlas, public domain)
// into SVG path strings for an offline Bangladesh locator map.
// Usage: node apps/web/scripts/make-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoArea, geoMercator, geoPath } from "d3-geo";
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

// Divisions (geoBoundaries gbOpen BGD ADM1, CC0), in the same projection as map.json so
// they line up with the sites. Kept in their own file so the overview bundle stays small.
const adm1 = JSON.parse(
  readFileSync(
    new URL(
      "../../../data/raw/boundaries/bgd-adm1-simplified.geojson",
      import.meta.url,
    ),
    "utf8",
  ),
);
const ISO = {
  "BD-A": "barishal",
  "BD-B": "chattogram",
  "BD-C": "dhaka",
  "BD-D": "khulna",
  "BD-E": "rajshahi",
  "BD-F": "rangpur",
  "BD-G": "sylhet",
  "BD-H": "mymensingh",
};
// d3-geo reads exterior rings clockwise on the sphere; GeoJSON files use the opposite
// order, which d3 would read as "the whole globe minus the division".
const rewind = (f) => {
  if (geoArea(f) <= 2 * Math.PI) return f;
  const g = f.geometry;
  const flip = (poly) => poly.map((ring) => [...ring].reverse());
  return {
    ...f,
    geometry: {
      type: g.type,
      coordinates:
        g.type === "Polygon" ? flip(g.coordinates) : g.coordinates.map(flip),
    },
  };
};
const divisions = {};
for (const f of adm1.features) {
  const id = ISO[f.properties.shapeISO];
  if (!id) throw new Error(`unknown division ${f.properties.shapeISO}`);
  const g = rewind(f);
  if (geoArea(g) > 0.01)
    throw new Error(`${id}: area still wrong after rewind`);
  divisions[id] = {
    d: round(path(g)),
    label: path.centroid(g).map((v) => Math.round(v)),
  };
}
writeFileSync(
  new URL("../src/data/divisions-map.json", import.meta.url),
  JSON.stringify({
    width: W,
    height: H,
    source: "geoBoundaries gbOpen BGD ADM1 simplified (CC0), 2015",
    // Spherical Mercator: x = tx + k·λ, y = ty − k·ln tan(π/4 + φ/2), λ φ in radians.
    projection: {
      scale: projection.scale(),
      translate: projection.translate(),
    },
    divisions,
  }),
);
// Self-check: the stored projection must place the sites where map.json puts them.
{
  const k = projection.scale();
  const [tx, ty] = projection.translate();
  const r = Math.PI / 180;
  for (const [id, [lon, lat]] of Object.entries(sites)) {
    const x = tx + k * lon * r;
    const y = ty - k * Math.log(Math.tan(Math.PI / 4 + (lat * r) / 2));
    const [px, py] = projection([lon, lat]);
    if (Math.hypot(x - px, y - py) > 0.01)
      throw new Error(`projection mismatch at ${id}`);
  }
}
console.log("divisions-map.json", Object.keys(divisions).length, "divisions");

// Districts (geoBoundaries gbOpen BGD ADM2 simplified, CC BY 3.0 IGO, 2020), same
// projection. Joined to data/processed/districts.json by shapeID. Loaded lazily by
// the Findings page, so it never weighs on the overview bundle.
{
  const adm2 = JSON.parse(
    readFileSync(
      new URL(
        "../../../data/raw/boundaries/bgd-adm2-simplified.geojson",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const results = JSON.parse(
    readFileSync(
      new URL("../../../data/processed/districts.json", import.meta.url),
      "utf8",
    ),
  );
  const idOf = new Map(results.districts.map((d) => [d.shapeID, d.id]));
  const districts = {};
  for (const f of adm2.features) {
    const id = idOf.get(f.properties.shapeID);
    if (!id)
      throw new Error(`no result for district ${f.properties.shapeName}`);
    // Pixel-precision path: project every ring, drop points < 1 px from the last kept one.
    // At this map size that is invisible and keeps the file small.
    const polys =
      f.geometry.type === "Polygon"
        ? [f.geometry.coordinates]
        : f.geometry.coordinates;
    let d = "";
    for (const poly of polys)
      for (const ring of poly) {
        const pts = [];
        for (const c of ring) {
          const [x, y] = projection(c).map((v) => Math.round(v));
          const last = pts.at(-1);
          if (!last || Math.abs(x - last[0]) + Math.abs(y - last[1]) >= 1)
            pts.push([x, y]);
        }
        if (pts.length >= 3) d += `M${pts.map((p) => p.join(" ")).join("L")}Z`;
      }
    districts[id] = d;
  }
  if (Object.keys(districts).length !== results.districts.length)
    throw new Error("district count mismatch");
  const json = JSON.stringify({
    width: W,
    height: H,
    source: "geoBoundaries gbOpen BGD ADM2 simplified (CC BY 3.0 IGO), 2020",
    districts,
  });
  writeFileSync(
    new URL("../src/data/districts-map.json", import.meta.url),
    json,
  );
  console.log(
    "districts-map.json",
    Object.keys(districts).length,
    "districts,",
    json.length,
    "bytes",
  );
}
