/**
 * The soundings as the captain has them at a glance (T220; the user's UAT, 2026-12-25: "the soundings themselves are not
 * reported in the leftmost box along with heading and speed"): the last cast that was called, with the ground the arming
 * brought up and how long ago; and beside it the depth that the chart gives where the master has her. The two together are
 * how a master feels his way in: where they part, she is not where he thinks. Never the water that is truly under her.
 */
import { chartSays } from "../coast/coast.ts";
import { withinWords } from "../core/words.ts";
import { doubtOf, reckonedOf } from "../orders/dead-reckoning.ts";
import { FATHOM, feetUnder } from "../orders/lead.ts";
import { draughtOf } from "../orders/lighten.ts";
import { ENDS, groundWords } from "../orders/master-asks.ts";
import { bankSide, inFeet, waterAbout } from "../orders/on-the-ground.ts";
import { ours, type World } from "../orders/world.ts";

/** The chart's depth is said when it is under this (fathoms): in soundings, by the hand line. */
const IN_SOUNDINGS = 20;

/** A depth in figures to the quarter, as it is read at a glance: "7¼ fathoms". */
function figures(fathoms: number): string {
  const q = Math.round(fathoms * 4), whole = Math.floor(q / 4), part = ["", "¼", "½", "¾"][q % 4]!;
  return `${whole || !part ? whole : ""}${part} fathom${q > 4 || q === 0 ? "s" : ""}`;
}

/** Feet and inches in figures: "10 ft 10 in". */
function feet(m: number): string {
  const inches = Math.round(m / 0.0254);
  return `${Math.floor(inches / 12)} ft${inches % 12 ? ` ${inches % 12} in` : ""}`;
}

export function soundingLines(world: World): string[] {
  if (!world.coast) return [];
  const me = ours(world), cast = me.casts?.at(-1), out: string[] = [], a = me.ship.aground;
  // On the ground she is held, which is another thing than having nothing to spare (the user's UAT, 2026-12-28): where, on what, and the water about her.
  if (a) {
    const side = bankSide(world, me), w = waterAbout(world, me), other = side === "starboard" ? "larboard" : "starboard";
    out.push(`AGROUND ${ENDS[a.at] ?? ""}, on ${groundWords(a.bottom)}${a.bilged !== undefined ? ", bilged" : ""}${side ? `; the bank to ${side}` : ""}`);
    out.push(side ? `Water: ${inFeet(w[side])} ft to ${side}, ${inFeet(w[other])} ft to ${other}` : `Water: ${inFeet(w.ahead)} ft ahead, ${inFeet(w.astern)} ft astern`);
  }
  else if (cast) {
    const min = Math.floor((world.t - cast.t) / 60), when = min < 1 ? "just now" : min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ${min % 60} min ago`;
    const under = cast.fathoms === null ? null : feetUnder(cast.fathoms, draughtOf(ours(world)));
    out.push(`Lead: ${cast.fathoms === null ? "no bottom" : figures(cast.fathoms)}${cast.fathoms !== null && cast.bottom && cast.bottom !== "unknown" ? `, ${cast.bottom}` : ""}${under === null ? "" : under === 0 ? ", afloat, with nothing to spare under the keel" : `, ${under} ft under the keel`} (${when})`);
  }
  const chart = chartSays(world, reckonedOf(world)) / FATHOM;
  if (chart > 0 && chart < IN_SOUNDINGS) out.push(`Chart: ${figures(Math.max(1, Math.round(chart)))} where the master has her`);
  // What she draws, which a captain knows (the user, 2026-12-27): the lead is in fathoms and this in feet.
  if (cast || (chart > 0 && chart < IN_SOUNDINGS)) out.push(`She draws ${feet(draughtOf(ours(world)))}`);
  // How closely the master has her place, which the chart draws as a circle (the user, the same day).
  if (world.reckoned?.doubt && doubtOf(world) > 0) out.push(`Place: within ${withinWords(doubtOf(world))}`);
  return out;
}
