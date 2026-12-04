/**
 * FAO-56 Penman–Monteith daily reference evapotranspiration (Allen et al. 1998,
 * FAO Irrigation and Drainage Paper 56, Eq. 6), with the radiation terms from
 * Chapter 3. Units follow FAO-56 throughout.
 */
export interface Et0Input {
  /** Daily max / min air temperature at 2 m, °C. */
  tmax: number;
  tmin: number;
  /** Mean relative humidity, %. Used when actual vapour pressure `ea` is not given. */
  rhMean?: number;
  /** Actual vapour pressure, kPa (preferred if known). */
  ea?: number;
  /** Wind speed at 2 m, m/s. */
  u2: number;
  /** Incoming shortwave radiation, MJ m-2 day-1. */
  rs: number;
  /** Latitude, decimal degrees. */
  lat: number;
  /** Elevation, m. */
  elevation: number;
  /** Day of year, 1..366. */
  doy: number;
}

const GSC = 0.082; // solar constant, MJ m-2 min-1
const SIGMA = 4.903e-9; // Stefan–Boltzmann, MJ K-4 m-2 day-1

/** Saturation vapour pressure at temperature T (°C), kPa. FAO-56 Eq. 11. */
export const satVap = (t: number) =>
  0.6108 * Math.exp((17.27 * t) / (t + 237.3));

/** Extraterrestrial radiation Ra, MJ m-2 day-1. FAO-56 Eq. 21. */
export function extraterrestrialRadiation(latDeg: number, doy: number): number {
  const phi = (Math.PI / 180) * latDeg;
  const dr = 1 + 0.033 * Math.cos(((2 * Math.PI) / 365) * doy);
  const delta = 0.409 * Math.sin(((2 * Math.PI) / 365) * doy - 1.39);
  const ws = Math.acos(
    Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(delta))),
  );
  return (
    ((24 * 60) / Math.PI) *
    GSC *
    dr *
    (ws * Math.sin(phi) * Math.sin(delta) +
      Math.cos(phi) * Math.cos(delta) * Math.sin(ws))
  );
}

export function et0PenmanMonteith(x: Et0Input): number {
  const tmean = (x.tmax + x.tmin) / 2;
  const P = 101.3 * ((293 - 0.0065 * x.elevation) / 293) ** 5.26; // Eq. 7
  const gamma = 0.000665 * P; // Eq. 8
  const delta = (4098 * satVap(tmean)) / (tmean + 237.3) ** 2; // Eq. 13
  const es = (satVap(x.tmax) + satVap(x.tmin)) / 2; // Eq. 12
  const ea =
    x.ea ?? (x.rhMean !== undefined ? (x.rhMean / 100) * es : satVap(x.tmin)); // Eq. 19 / 48
  const ra = extraterrestrialRadiation(x.lat, x.doy);
  const rso = (0.75 + 2e-5 * x.elevation) * ra; // Eq. 37
  const rns = (1 - 0.23) * x.rs; // Eq. 38, albedo 0.23
  const ratio = rso > 0 ? Math.min(1, x.rs / rso) : 0.5;
  const rnl =
    SIGMA *
    (((x.tmax + 273.16) ** 4 + (x.tmin + 273.16) ** 4) / 2) *
    (0.34 - 0.14 * Math.sqrt(Math.max(ea, 0))) *
    (1.35 * ratio - 0.35); // Eq. 39
  const rn = rns - rnl;
  const G = 0; // daily soil heat flux ≈ 0
  const num =
    0.408 * delta * (rn - G) + gamma * (900 / (tmean + 273)) * x.u2 * (es - ea);
  const den = delta + gamma * (1 + 0.34 * x.u2);
  return Math.max(0, num / den);
}
