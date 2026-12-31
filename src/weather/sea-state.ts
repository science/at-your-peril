/**
 * Sea state as a single probable wave height, approaching the Beaufort table's value for the
 * current wind with a lag (seas build over hours and take longer to go down).
 */
import * as Maths from "../core/maths.ts";
import { hours } from "../core/units.ts";
import { probableWaveHeight } from "./beaufort.ts";

export interface SeaState {
  waveHeight: number; // m
  /** Where the land lies to windward (a cove's level): the open water (nautical miles) for the wind to raise a sea over, by where it blows from. Unset, the open sea. */
  fetch?: readonly FetchSector[];
}

/** Winds from `from` clockwise to `to` (deg true) blow over so much open water (nautical miles). */
export interface FetchSector { from: number; to: number; nm: number }

/**
 * The sea a wind raises over so much open water (m), never more than the table's for the open sea: the wave-hindcasting
 * relation of Sverdrup, Munk and Bretschneider for deep water, H = 0.283 (U²/g) tanh(0.0125 (gF/U²)^0.42).
 */
export function waveOverFetch(windKn: number, nm: number): number {
  const u = windKn * 0.514444, g = 9.81;
  if (u <= 0) return 0;
  return Math.min(probableWaveHeight(windKn), 0.283 * (u * u / g) * Maths.tanh(0.0125 * Maths.pow(g * nm * 1852 / (u * u), 0.42)));
}

/** The sea a wind from here would raise, by the open water it blows over. */
export function windSea(windKn: number, from: number, fetch?: readonly FetchSector[]): number {
  const sector = fetch?.find((s) => (from - s.from + 720) % 360 < (s.to - s.from + 360) % 360);
  return sector ? waveOverFetch(windKn, sector.nm) : probableWaveHeight(windKn);
}

const RISE_TAU = hours(3);
/** How fast a sea goes down to the wind's (s): exported for a level that sets a swell to be seen at an hour. */
export const FALL_TAU = hours(6);

export const createSea = (waveHeight = 0): SeaState => ({ waveHeight });

export function stepSea(sea: SeaState, windKn: number, dt: number, windFrom = 0): void {
  const target = sea.fetch ? windSea(windKn, windFrom, sea.fetch) : probableWaveHeight(windKn);
  const tau = target > sea.waveHeight ? RISE_TAU : FALL_TAU;
  sea.waveHeight += (target - sea.waveHeight) * (1 - Maths.exp(-dt / tau));
}

/** WMO sea-state descriptions by wave height (m). */
export function seaDescription(h: number): string {
  if (h < 0.1) return "calm";
  if (h < 0.5) return "smooth";
  if (h < 1.25) return "slight";
  if (h < 2.5) return "moderate";
  if (h < 4) return "rough";
  if (h < 6) return "very rough";
  if (h < 9) return "high";
  if (h < 14) return "very high";
  return "phenomenal";
}
