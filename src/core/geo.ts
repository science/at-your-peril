/**
 * Latitude and longitude on a plane chart. The simulation works in metres (x east, y north)
 * from a world origin; this places that frame on the globe.
 *
 * A minute of latitude is taken as one nautical mile (1852 m) everywhere, and a minute of
 * longitude as a nautical mile times the cosine of the origin's latitude. This is plane
 * sailing: within a few tens of miles of the origin the error is well under a cable. A sea area
 * of hundreds of miles (milestone 5) will need a Mercator chart in its place.
 */
import * as Maths from "./maths.ts";
import { NAUTICAL_MILE } from "./units.ts";

/** Degrees: latitude + north, longitude + east. */
export interface LatLon { lat: number; lon: number }

const RAD = Math.PI / 180;
const M_PER_DEG_LAT = 60 * NAUTICAL_MILE;
const mPerDegLon = (origin: LatLon) => M_PER_DEG_LAT * Maths.cos(origin.lat * RAD);

/** A world position (m) as latitude and longitude. */
export function toLatLon(origin: LatLon, p: { x: number; y: number }): LatLon {
  return { lat: origin.lat + p.y / M_PER_DEG_LAT, lon: origin.lon + p.x / mPerDegLon(origin) };
}

/** Latitude and longitude as a world position (m). */
export function fromLatLon(origin: LatLon, p: LatLon): { x: number; y: number } {
  return { x: (p.lon - origin.lon) * mPerDegLon(origin), y: (p.lat - origin.lat) * M_PER_DEG_LAT };
}

/** Degrees and minutes with the hemisphere, e.g. 50°12.4′N. */
function format(deg: number, decimals: number, pos: string, neg: string): string {
  const scale = Maths.pow(10, decimals);
  const total = Math.round(Math.abs(deg) * 60 * scale); // in 1/scale minutes, so rounding carries
  const d = Math.floor(total / (60 * scale));
  const m = (total % (60 * scale)) / scale;
  const mm = m.toFixed(decimals).padStart(decimals ? decimals + 3 : 2, "0");
  return `${d}°${mm}′${deg < 0 && total > 0 ? neg : pos}`;
}

export const formatLat = (deg: number, decimals = 0): string => format(deg, decimals, "N", "S");
export const formatLon = (deg: number, decimals = 0): string => format(deg, decimals, "E", "W");
