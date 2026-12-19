/**
 * How the captain's seamanship and the crew's skill change the way the ship sails.
 * Neutral (no change from calibration) for an average ship's company (all 0.5).
 */
import type { CrewSkill } from "../ship/types.ts";

export interface HandlingModifiers {
  /** Multiplier on sail force: sails well set and kept drawing. */
  efficiency: number;
  /** Degrees added to the closest the square yards are braced (negative = sharper). */
  squareLimitDelta: number;
  /** Degrees by which the trim misses the best brace. */
  trimError: number;
  /** Multiplier on how fast yards are braced and sheets trimmed. */
  handling: number;
  /**
   * Degrees by which the sail force leans forward of the sail's normal: well-set, well-trimmed
   * canvas has a better lift-to-drag ratio. Matters most close-hauled, where the side force is
   * large; hardly at all off the wind.
   */
  forceLead: number;
}

/** A slack ship's careless trim (T120, orders/disguise.ts: SLACK_EFFICIENCY and SLACK_TRIM, kept here below the orders). */
export const SLACK_EFFICIENCY = 0.95, SLACK_TRIM = 4;

export function handlingModifiers(crew: CrewSkill): HandlingModifiers {
  return {
    efficiency: (1 + 0.12 * (crew.master - 0.5)) * (crew.slack ? SLACK_EFFICIENCY : 1),
    squareLimitDelta: -3 * (crew.seamanship - 0.5) || 0,
    trimError: 8 * Math.max(0, 0.5 - crew.master) + (crew.slack ? SLACK_TRIM : 0),
    handling: (1 + 0.8 * (crew.training - 0.5)) * (crew.hands ?? 1),
    forceLead: 4 * (crew.master - 0.5) || 0,
  };
}
