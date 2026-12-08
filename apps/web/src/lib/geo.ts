/** Globe geometry shared by every layer, so markers, rain and the satellite line up. */

const D = Math.PI / 180;

/**
 * lat/lon → point on a three.js SphereGeometry of radius r.
 * Same formula three uses for its vertices (phi from −x, theta from +y), with an
 * equirectangular texture: u = 0 at lon −180, v = 1 at the north pole.
 */
export function latLonToXyz(
  lat: number,
  lon: number,
  r = 1,
): [number, number, number] {
  const phi = (lon + 180) * D;
  const theta = (90 - lat) * D;
  return [
    -r * Math.cos(phi) * Math.sin(theta),
    r * Math.cos(theta),
    r * Math.sin(phi) * Math.sin(theta),
  ];
}

/** A lat/lon box, and the SphereGeometry arguments that cover exactly that box. */
export interface Box {
  south: number;
  north: number;
  west: number;
  east: number;
}
export const sphereArgs = (b: Box) =>
  [
    (b.west + 180) * D, // phiStart
    (b.east - b.west) * D, // phiLength
    (90 - b.north) * D, // thetaStart
    (b.north - b.south) * D, // thetaLength
  ] as const;

/** Rain window: the Bay of Bengal monsoon, from the Arabian Sea edge to Myanmar. */
export const RAIN_BOX: Box = { south: 5, north: 35, west: 70, east: 105 };
/** Bangladesh, for the division layer. */
export const BD_BOX: Box = {
  south: 20.5,
  north: 26.75,
  west: 87.9,
  east: 92.8,
};

/** Inverse of the Mercator projection used by divisions-map.json (d3 geoMercator). */
export function unMercator(
  x: number,
  y: number,
  scale: number,
  tx: number,
  ty: number,
): [number, number] {
  const lon = (x - tx) / scale / D;
  const lat = (2 * Math.atan(Math.exp((ty - y) / scale)) - Math.PI / 2) / D;
  return [lon, lat];
}
