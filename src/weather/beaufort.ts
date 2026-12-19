/**
 * Beaufort scale, after the NOAA Weather Prediction Center table
 * (https://www.wpc.ncep.noaa.gov/html/beaufortbody.html). Speeds in knots,
 * probable wave heights in metres (open ocean, fully developed sea).
 */

interface BeaufortRow {
  force: number;
  name: string;
  minKn: number;
  maxKn: number;
  waveM: number;
}

export const BEAUFORT: readonly BeaufortRow[] = [
  { force: 0, name: "calm", minKn: 0, maxKn: 1, waveM: 0 },
  { force: 1, name: "light air", minKn: 1, maxKn: 3, waveM: 0.1 },
  { force: 2, name: "light breeze", minKn: 4, maxKn: 6, waveM: 0.2 },
  { force: 3, name: "gentle breeze", minKn: 7, maxKn: 10, waveM: 0.6 },
  { force: 4, name: "moderate breeze", minKn: 11, maxKn: 16, waveM: 1 },
  { force: 5, name: "fresh breeze", minKn: 17, maxKn: 21, waveM: 2 },
  { force: 6, name: "strong breeze", minKn: 22, maxKn: 27, waveM: 3 },
  { force: 7, name: "near gale", minKn: 28, maxKn: 33, waveM: 4 },
  { force: 8, name: "gale", minKn: 34, maxKn: 40, waveM: 5.5 },
  { force: 9, name: "strong gale", minKn: 41, maxKn: 47, waveM: 7 },
  { force: 10, name: "storm", minKn: 48, maxKn: 55, waveM: 9 },
  { force: 11, name: "violent storm", minKn: 56, maxKn: 63, waveM: 11.5 },
  { force: 12, name: "hurricane", minKn: 64, maxKn: 80, waveM: 14 },
];

/** Under this much wind (m/s, a knot: force 0, calm) nothing will fill her sails: no use getting her under way by them. */
export const BECALMED = 0.514444;

/** Beaufort force for a wind speed in knots (boundaries halfway between table integers; calm < 1 kn). */
export function beaufortForce(kn: number): number {
  for (let f = 12; f >= 2; f--) if (kn >= BEAUFORT[f]!.minKn - 0.5) return f;
  return kn >= 1 ? 1 : 0;
}

export const beaufortName = (force: number): string => BEAUFORT[Math.max(0, Math.min(12, force))]!.name;

/** Representative (mid-range) speed in knots for a force. */
export function forceToKnots(force: number): number {
  const row = BEAUFORT[Math.max(0, Math.min(12, force))]!;
  return force === 0 ? 0 : Math.round((row.minKn + row.maxKn) / 2);
}

/** Probable wave height (m) for a wind speed, interpolated between force mid-points. */
export function probableWaveHeight(kn: number): number {
  const mids = BEAUFORT.map((r) => ({ kn: r.force === 0 ? 0 : (r.minKn + r.maxKn) / 2, h: r.waveM }));
  if (kn <= 0) return 0;
  for (let i = 1; i < mids.length; i++) {
    const a = mids[i - 1]!, b = mids[i]!;
    if (kn <= b.kn) return a.h + ((kn - a.kn) / (b.kn - a.kn)) * (b.h - a.h);
  }
  return mids[mids.length - 1]!.h;
}
