/**
 * The pilotage trial (docs/design/the-coast.md, CS12; Decided here 16): the brig-sloop Albatross seven kilometres north
 * of the Cap d'Erquy at eight in the morning of 7 May 1796, two hours after high water at springs (12 m above datum),
 * low water at about a quarter past twelve (1 m). A moderate breeze from the north-west. She is to anchor in Erquy
 * roads, south-west of the cape, where she will lie afloat at low water.
 *
 * Between her and the roads lies the rocky plateau north of the cape: covered at high water, drying as the tide falls.
 * The old chart (the Neptune François, CS9) shows more of it drying than does, as it rounds its soundings to the shallow
 * side; the master, who goes by the chart and wants a fathom under her at the lowest of the next two hours, takes her
 * round its east side. Her cables are bent and the anchors cock-billed: the trial is the way in and the berth.
 */
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { createWorld, ours, type World } from "../orders/world.ts";
import { estimateWeatherliness } from "../orders/orders.ts";
import { tackleOf } from "../orders/anchors.ts";
import { placeAt } from "../coast/places.ts";
import { CABLE } from "../core/units.ts";
import { pilotageExercise } from "../exercise/exercise.ts";
import { computePar } from "../exercise/par.ts";
import type { Coast } from "../coast/coast.ts";
import { loadCoast } from "./coast-file.ts";
import { LOCAL_08 } from "./landing-level.ts";

const WIND = { from: 315, kn: 12 };
/** Where she starts, and the berth, about T74's post on the cape (m east and north of it). */
export const PILOTAGE_START = { dx: 0, dy: 7000 };
export const ERQUY_ROADS = { dx: -450, dy: -1000 };

export function pilotageTrial(seed = 1, opts: { par?: boolean } = {}, coast: Coast = loadCoast()): World {
  const world = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "topsails", heading: 180, speedKn: 4, wind: WIND, seed, waveHeight: 0.5,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", WIND.kn),
    origin: coast.origin, coast, t: 0, epoch: Date.UTC(1796, 4, 7, LOCAL_08.h, LOCAL_08.m),
  });
  const cape = placeAt(world, "cap-erquy"), me = ours(world);
  me.ship.x = cape.x + PILOTAGE_START.dx;
  me.ship.y = cape.y + PILOTAGE_START.dy;
  for (const a of tackleOf(me)) a.bent = true;
  world.exercise = pilotageExercise("pilotage", "Into Erquy roads", {
    berth: { id: "erquy-roads", name: "Erquy roads", aliases: ["the roads", "the berth", "the anchorage"], x: cape.x + ERQUY_ROADS.dx, y: cape.y + ERQUY_ROADS.dy },
    within: 2 * CABLE,
  }, world.t, "plain sail");
  world.aims = ["Bring her to an anchor in Erquy roads, to lie afloat at low water"];
  if (opts.par !== false) world.exercise.par = computePar(world).time;
  return world;
}
