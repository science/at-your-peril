/**
 * Sea state as a single probable wave height, approaching the Beaufort table's value for the
 * current wind with a lag (seas build over hours and take longer to go down).
 */
import { hours } from "../core/units.ts";
import { probableWaveHeight } from "./beaufort.ts";

export interface SeaState {
  waveHeight: number; // m
}

const RISE_TAU = hours(3);
/** How fast a sea goes down to the wind's (s): exported for a level that sets a swell to be seen at an hour. */
export const FALL_TAU = hours(6);

export const createSea = (waveHeight = 0): SeaState => ({ waveHeight });

export function stepSea(sea: SeaState, windKn: number, dt: number): void {
  const target = probableWaveHeight(windKn);
  const tau = target > sea.waveHeight ? RISE_TAU : FALL_TAU;
  sea.waveHeight += (target - sea.waveHeight) * (1 - Math.exp(-dt / tau));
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
