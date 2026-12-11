/** NASA imagery and model shared by the app globe and the landing satellite. */

export const EARTH_TEX = (w: number) =>
  `https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=BlueMarble_ShadedRelief&CRS=EPSG:4326&BBOX=-90,-180,90,180&WIDTH=${w}&HEIGHT=${w / 2}&FORMAT=image/jpeg`;
// shortcut: loaded from NASA directly; self-host in public/media before demo day if their URL moves.
export const GPM_MODEL =
  "https://assets.science.nasa.gov/content/dam/science/cds/3d/resources/model/global-precipitation-measurement/Global%20Precipitation%20Measurement.glb";

/**
 * NASA's land photo with the near-black ocean repainted in the brand's pale sea,
 * and land lifted a little: a daylight Earth that rain blue reads on.
 */
export async function paintEarth(src: string) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("no 2d");
  ctx.drawImage(img, 0, 0);
  const px = ctx.getImageData(0, 0, c.width, c.height);
  const d = px.data;
  const SEA = [214, 232, 242];
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i]!;
    const g = d[i + 1]!;
    const b = d[i + 2]!;
    const lum = Math.max(r, g, b);
    // Ocean in this layer is near-black blue; fade it to sea over a soft edge.
    const sea = b >= r && lum < 70 ? Math.min(1, (70 - lum) / 35) : 0;
    for (let k = 0; k < 3; k++) {
      const land = d[i + k]! * 0.82 + 255 * 0.18;
      d[i + k] = land + ((SEA[k] as number) - land) * sea;
    }
  }
  ctx.putImageData(px, 0, 0);
  return c;
}
