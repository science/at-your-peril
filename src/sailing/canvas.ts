/**
 * Canvas that splits (docs/design/working-the-sails.md, section 4; research:
 * docs/references/sail-handling.md, section 4).
 *
 * Canvas out but not drawing flogs: let fly, spilled while it is clewed up, shivering, or hanging
 * in its gear. Up to a limit of apparent wind at the sail's height it takes no harm; above it, it
 * may split, at a rate that rises as a spar's does when overloaded (about ten minutes of grace at
 * 10 % over, a minute at 30 % over). Light canvas (royals, topgallants, staysails, the jib,
 * studding sails, a boat's lugs) is safe let fly to about 22 knots, heavy canvas (topsails, courses,
 * the spanker, a lugger's lugs) to about 28. Shivering, the sheets home, it shakes less: 5 knots more. In its gear the clewlines
 * and buntlines hold the folds: 17 knots more, so canvas in its gear holds through force 6 even going to windward. A spilled sail being clewed up flogs at a
 * shivering sail's risk, more for a poor crew, who do not clew up the weather clew first.
 *
 * Canvas that draws splits from pressure, rated at its spar section: none within the section's
 * rating, and above it faster than the spar carries away, so an overpressed sail usually splits
 * first and its spar is saved. Flogging canvas above its limit adds a jerking load to its spar.
 *
 * Every limit here is an estimate from the research, tuned in R4.
 */
import * as Maths from "../core/maths.ts";
import type { Rng } from "../core/rng.ts";
import type { CrewSkill, SailSpec, SailState, ShipClass, ShipState, TrimMode } from "../ship/types.ts";
import { carryAwayRate } from "./rig-loads.ts";

/** How canvas that is out but not drawing is flogging. */
export type Flogging = "let-fly" | "spilled" | "shivering" | "gear";

/** The canvas's state for the splitting roll: its stress ratio (1 = at its limit) and hazard (per second). */
export interface CanvasStrain {
  flogging: Flogging | null;
  /** Flogging: apparent wind at the sail over its limit. Drawing: its spar section's stress. */
  ratio: number;
  rate: number;
}

const LET_FLY_LIMIT_KN = { light: 22, heavy: 28 } as const;
const SHIVERING_MARGIN_KN = 5;
const GEAR_MARGIN_KN = 17;
/** Overpressed, drawing canvas splits this many times as readily as its spar carries away. */
const CANVAS_PRESSURE = 3;
/** Flogging above its limit loads the spar with this share of the force the sail draws full… */
export const FLOGGING_LOAD = 1 / 3;
/** …rising to it over this much excess of wind over the limit. */
const FLOGGING_LOAD_RAMP = 0.2;

/**
 * What a sail is cut from. A lugger's lugs are her working sails, and a small vessel's working sails were of the
 * heaviest canvas (Steel 1794: a sloop's or a smack's mainsail and a smack's foresail No. 1 or 2, a ship's topsails
 * No. 2 or 3); a boat's lug was of the lightest (No. 7 or 8). docs/references/sail-handling.md, section 4 (T181).
 */
export function canvasWeight(spec: SailSpec, cls: ShipClass): "light" | "heavy" {
  if (spec.studding) return "light";
  if (spec.lug) return cls.boat ? "light" : "heavy";
  if (spec.kind === "fore-aft") return spec.trim === "spanker" ? "heavy" : "light";
  const level = cls.sections.find((s) => s.id === spec.section)?.level ?? 0;
  return level >= 2 ? "light" : "heavy";
}

/** How a sail is flogging, if it is out and not drawing (null if furled, gone, split, or drawing). */
export function floggingOf(st: SailState, mode: TrimMode): Flogging | null {
  if (st.lost || st.split || st.stage === "furled") return null;
  if (st.stage === "gear") return "gear";
  if (st.stage === "flying") return st.letFly ? "let-fly" : "spilled";
  return mode === "luff" ? "shivering" : null;
}

/** Apparent wind (kn) at the sail above which canvas flogging this way may split. */
export function floggingLimit(spec: SailSpec, cls: ShipClass, how: Flogging, crew: CrewSkill): number {
  const base = LET_FLY_LIMIT_KN[canvasWeight(spec, cls)];
  switch (how) {
    case "let-fly": return base;
    case "shivering": return base + SHIVERING_MARGIN_KN;
    case "gear": return base + GEAR_MARGIN_KN;
    // A well-drilled crew clews up the weather clew first and adds no risk; a poor one adds some.
    case "spilled": return (base + SHIVERING_MARGIN_KN) * Math.min(1, 0.8 + 0.4 * crew.training);
  }
}

/** Hazard (per second) of flogging canvas splitting at a ratio of wind to its limit. */
export function floggingRate(ratio: number): number {
  return carryAwayRate(ratio);
}

/** Hazard (per second) of drawing canvas splitting at its spar section's stress. */
export function pressureRate(sectionStress: number): number {
  return CANVAS_PRESSURE * carryAwayRate(sectionStress);
}

/**
 * Holed canvas keeps less of its strength (T105 item 4, the user's decision 2026-12-18; ESTIMATES): each tenth of it
 * holed takes three tenths of its strength, down to a fifth at most. A course holed by a fifth draws on in force 3 and
 * splits in a breeze, as Douglas says of shot-torn canvas, rather than at a fixed count of hits.
 */
const HOLED_WEAKENS = 3, HOLED_LEAST = 0.2;
export function holedStrength(holes: number): number {
  return Math.max(HOLED_LEAST, 1 - HOLED_WEAKENS * holes);
}

/** The share of FLOGGING_LOAD a flogging sail puts on its spar at a ratio of wind to its limit. */
export function floggingLoadShare(ratio: number): number {
  return Math.max(0, Math.min(1, (ratio - 1) / FLOGGING_LOAD_RAMP));
}

/** Roll for each sail at risk; any that goes is split. Returns the ids of the sails split. */
export function canvasCheck(ship: ShipState, canvas: Record<string, CanvasStrain>, dt: number, rng: Rng): string[] {
  const out: string[] = [];
  for (const [id, c] of Object.entries(canvas)) {
    const st = ship.sails[id];
    if (!st || st.split || st.lost || c.rate <= 0) continue;
    if (rng.chance(1 - Maths.exp(-c.rate * dt), `sail.split.${id}`)) {
      st.split = true;
      st.letFly = false;
      out.push(id);
    }
  }
  return out;
}
