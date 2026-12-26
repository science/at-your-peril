/**
 * The soundings as the captain has them at a glance (T220; the user's UAT, 2026-12-25: "the soundings themselves are not
 * reported in the leftmost box along with heading and speed"): the last cast that was called, with the ground the arming
 * brought up and how long ago; and beside it the depth that the chart gives where the master has her. The two together are
 * how a master feels his way in: where they part, she is not where he thinks. Never the water that is truly under her.
 */
import { chartSays } from "../coast/coast.ts";
import { withinWords } from "../core/words.ts";
import { doubtOf, reckonedOf } from "../orders/dead-reckoning.ts";
import { FATHOM } from "../orders/lead.ts";
import { ours, type World } from "../orders/world.ts";

/** The chart's depth is said when it is under this (fathoms): in soundings, by the hand line. */
const IN_SOUNDINGS = 20;

/** A depth in figures to the quarter, as it is read at a glance: "7¼ fathoms". */
function figures(fathoms: number): string {
  const q = Math.round(fathoms * 4), whole = Math.floor(q / 4), part = ["", "¼", "½", "¾"][q % 4]!;
  return `${whole || !part ? whole : ""}${part} fathom${q > 4 || q === 0 ? "s" : ""}`;
}

export function soundingLines(world: World): string[] {
  if (!world.coast) return [];
  const cast = ours(world).casts?.at(-1), out: string[] = [];
  if (cast) {
    const min = Math.floor((world.t - cast.t) / 60), when = min < 1 ? "just now" : min < 60 ? `${min} min ago` : `${Math.floor(min / 60)} h ${min % 60} min ago`;
    out.push(`Lead: ${cast.fathoms === null ? "no bottom" : figures(cast.fathoms)}${cast.fathoms !== null && cast.bottom && cast.bottom !== "unknown" ? `, ${cast.bottom}` : ""} (${when})`);
  }
  const chart = chartSays(world, reckonedOf(world)) / FATHOM;
  if (chart > 0 && chart < IN_SOUNDINGS) out.push(`Chart: ${figures(Math.max(1, Math.round(chart)))} where the master has her`);
  // How closely the master has her place, which the chart draws as a circle (the user, the same day).
  if (world.reckoned?.doubt && doubtOf(world) > 0) out.push(`Place: within ${withinWords(doubtOf(world))}`);
  return out;
}
