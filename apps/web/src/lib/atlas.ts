/**
 * A drawn atlas Earth for the landing page: Natural Earth 1:50m (public domain, world-atlas),
 * painted into equirectangular canvases. Paper sea, warm grey land, ink coastlines,
 * a faint 10° graticule and Bangladesh outlined. Stays crisp where a photo would blur.
 */
import { geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import type { Box } from "./geo";

export const INK = "#111111";
export const SEA = "#eef2f4";
export const LAND = "#dcdcd5";
export const BD_LAND = "#c4c6bd";
const BANGLADESH_ID = "050"; // ISO 3166-1 numeric

type World = {
  countries: GeoJSON.FeatureCollection;
  coast: GeoJSON.MultiLineString;
  bangladesh: GeoJSON.Feature | undefined;
};
let world: Promise<World> | null = null;
function loadWorld() {
  world ??= Promise.all([
    import("world-atlas/countries-50m.json"),
    import("topojson-client"),
  ]).then(([m, topo]) => {
    const t = (m.default ?? m) as unknown as Parameters<
      typeof topo.feature
    >[0] & {
      objects: { countries: Parameters<typeof topo.feature>[1] };
    };
    const countries = topo.feature(
      t,
      t.objects.countries,
    ) as unknown as GeoJSON.FeatureCollection;
    // Shared borders appear twice; exterior arcs (a === b) are the coastlines.
    const coast = topo.mesh(
      t,
      t.objects.countries as never,
      (a: unknown, b: unknown) => a === b,
    ) as unknown as GeoJSON.MultiLineString;
    return {
      countries,
      coast,
      bangladesh: countries.features.find(
        (f) => String(f.id) === BANGLADESH_ID,
      ),
    };
  });
  return world;
}

/**
 * Paint `box` at `width` px into a new canvas (height keeps degrees square).
 * `line` is the coastline width in px; it is scaled down for coarse whole-world canvases.
 */
export async function paintAtlas(box: Box, width: number, line = 1.2) {
  const w = await loadWorld();
  const height = Math.round(
    (width * (box.north - box.south)) / (box.east - box.west),
  );
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no 2d");
  const k = width / (((box.east - box.west) * Math.PI) / 180);
  const proj = geoEquirectangular()
    .scale(k)
    .translate([
      (-k * box.west * Math.PI) / 180,
      (k * box.north * Math.PI) / 180,
    ])
    .precision(0.1);
  const path = geoPath(proj, ctx);

  ctx.fillStyle = SEA;
  ctx.fillRect(0, 0, width, height);
  ctx.beginPath();
  path(geoGraticule10());
  ctx.strokeStyle = "rgb(17 17 17 / 0.09)";
  ctx.lineWidth = Math.max(0.6, line * 0.6);
  ctx.stroke();

  ctx.beginPath();
  path(w.countries);
  ctx.fillStyle = LAND;
  ctx.fill();
  if (w.bangladesh) {
    ctx.beginPath();
    path(w.bangladesh);
    ctx.fillStyle = BD_LAND;
    ctx.fill();
  }
  ctx.lineJoin = "round";
  ctx.beginPath();
  path(w.coast);
  ctx.strokeStyle = INK;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = line;
  ctx.stroke();
  if (w.bangladesh) {
    ctx.beginPath();
    path(w.bangladesh);
    ctx.globalAlpha = 1;
    ctx.lineWidth = line * 1.6;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return c;
}
