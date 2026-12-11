/**
 * Daily NASA IMERG rain-rate images over the Bay of Bengal, from NASA GIBS (no key, CORS open),
 * repainted in the brand's rain blue. GIBS sends no-store headers, so frames are kept here.
 */
import { RAIN_BOX } from "./geo";

const WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
// Self-hosted so the default views work offline: the colour scale, and every daily frame of the
// 2025 May-July season (public/media/nasa/rain/<date>.png). Other days come from NASA live.
const COLORMAP = "/media/nasa/rain-colormap.xml";
const BUNDLED = /^2025-0[5-7]-\d\d$/;
export const RAIN_W = 700;
export const RAIN_H = 600;
const RAIN_RGB = [11, 111, 168] as const; // #0b6fa8

/** GIBS colour → rank in its rain-rate scale (0 light … 1 heaviest). The scale is log-spaced. */
let ramp: Promise<Map<number, number>> | null = null;
function loadRamp() {
  ramp ??= fetch(COLORMAP)
    .then((r) => r.text())
    .then((xml) => {
      const rgbs = [
        ...xml.matchAll(
          /<ColorMapEntry rgb="(\d+),(\d+),(\d+)" transparent="false"/g,
        ),
      ].map((m) => (+m[1]! << 16) | (+m[2]! << 8) | +m[3]!);
      return new Map(rgbs.map((k, i) => [k, i / (rgbs.length - 1)]));
    })
    .catch((e) => {
      ramp = null;
      throw e;
    });
  return ramp;
}

const url = (date: string) =>
  BUNDLED.test(date)
    ? `/media/nasa/rain/${date}.png`
    : `${WMS}?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=IMERG_Precipitation_Rate&CRS=EPSG:4326&BBOX=${RAIN_BOX.south},${RAIN_BOX.west},${RAIN_BOX.north},${RAIN_BOX.east}&WIDTH=${RAIN_W}&HEIGHT=${RAIN_H}&FORMAT=image/png&TRANSPARENT=true&TIME=${date}`;

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // or getImageData throws on the tainted canvas
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error(`image failed: ${src}`));
    img.src = src;
  });
}

/** A repainted frame, plus how much of the window had rain (0 = blank or a missing day). */
export interface RainFrame {
  canvas: HTMLCanvasElement;
  wetShare: number;
}

const frames = new Map<string, Promise<RainFrame | null>>();

/** One day's frame; null when NASA has no image for that day or the fetch failed. */
export function rainFrame(date: string): Promise<RainFrame | null> {
  let p = frames.get(date);
  if (!p) {
    p = Promise.all([loadRamp(), loadImage(url(date))])
      .then(([rank, img]) => {
        const c = document.createElement("canvas");
        c.width = RAIN_W;
        c.height = RAIN_H;
        const ctx = c.getContext("2d", { willReadFrequently: true });
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, RAIN_W, RAIN_H);
        const px = ctx.getImageData(0, 0, RAIN_W, RAIN_H);
        const d = px.data;
        let wet = 0;
        for (let i = 0; i < d.length; i += 4) {
          const k = rank.get((d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!);
          if (d[i + 3] === 0 || k === undefined) {
            d[i + 3] = 0;
            continue;
          }
          wet++;
          d[i] = RAIN_RGB[0];
          d[i + 1] = RAIN_RGB[1];
          d[i + 2] = RAIN_RGB[2];
          // Drizzle faint, downpours solid; fade out near the window's edge so it has no hard box.
          const p = i / 4;
          const x = (p % RAIN_W) / RAIN_W;
          const y = Math.floor(p / RAIN_W) / RAIN_H;
          const edge = Math.min(1, Math.min(x, 1 - x, y, 1 - y) / 0.08);
          d[i + 3] = Math.round(255 * (0.1 + 0.9 * k ** 0.7) * edge);
        }
        ctx.putImageData(px, 0, 0);
        return { canvas: c, wetShare: wet / (RAIN_W * RAIN_H) };
      })
      .catch(() => {
        frames.delete(date); // let a later attempt retry
        return null;
      });
    frames.set(date, p);
  }
  return p;
}

/** Fetch many days, a few at a time, in order; onFrame fires as each one lands. */
export function prefetch(
  dates: string[],
  onFrame: (date: string, f: RainFrame | null) => void,
  signal: { cancelled: boolean },
  parallel = 6,
) {
  let next = 0;
  const worker = async () => {
    while (!signal.cancelled && next < dates.length) {
      const d = dates[next++] as string;
      const f = await rainFrame(d);
      if (!signal.cancelled) onFrame(d, f);
    }
  };
  return Promise.all(Array.from({ length: parallel }, worker));
}

/** The newest day NASA has published (GIBS lags a day or two, and has gaps). */
export async function latestRainDate(): Promise<string | null> {
  const day = 86_400_000;
  for (let back = 1; back <= 6; back++) {
    const d = new Date(Date.now() - back * day).toISOString().slice(0, 10);
    const f = await rainFrame(d);
    if (f && f.wetShare > 0) return d;
  }
  return null;
}
