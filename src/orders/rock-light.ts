/**
 * A lantern on the white rock (docs/design/the-pilots-channel.md, "A light on the rock"; the user, 2026-12-29: "ask the soldiers to put a lantern on the rock for us ... basically an
 * easter egg (has to be invented by the captain), but would make it much easier to get out of the channel"). The rock stands on the pilot's own line, a third of a mile behind the
 * pool: a light on it is one mark of the two that the dark has taken, and with the jolly boat's at the bar it makes the pair.
 *
 * - **Nobody speaks of it.** No officer, no help, no word of what to do next. Asked for, it is done.
 * - **The lantern and the word go in the next boat** that goes in to the beach. One that has left the ship already has neither.
 * - **Two of the men carry it round** by the sand and set it in the lee of the rock, dark to the land. It burns till morning.
 *
 * Figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { byTheLine } from "../coast/pilots-bay.ts";
import { boatVessel, shoreBoat } from "./boats.ts";
import { rockLit } from "./channel.ts";
import { atFerry, flatDries, onFlat, shuttleOf, shuttles, soldiersOf } from "./ferry.ts";
import { friendsGone } from "./lanterns.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** From the beach to the rock over wet sand with a lantern under a coat, and the lighting of it (s). ESTIMATE: a quarter of an hour. */
const ROUND_TO_IT = 900;
/** So near the ship (m), a boat can have the lantern put into her. */
const ALONGSIDE = 60;

export type RockAnswer = "none" | "nobody" | "no-water" | "asked" | "burning" | { goes: "boat" | "none-going" };

/** The captain asks for it. */
export function askRockLight(world: World): RockAnswer {
  const c = world.channel;
  if (!c) return "none";
  if (rockLit(world)) return "burning";
  if (c.rock) return "asked";
  if (world.t >= flatDries(world)) return "no-water";
  const p = soldiersOf(world);
  if (friendsGone(world) || !p || (p.where !== "ashore" && !world.shoreParties?.some((x) => x.kind === "passengers" && x.where === "ship"))) return "nobody";
  c.rock = { asked: world.t, with: [] };
  const f = p.ferried;
  return { goes: atFerry(f) ? "boat" : "none-going" };
}

/** Each step: the lantern into a boat alongside, and out of her at the beach; and the light when it is first seen. */
export function stepRock(world: World): GameEvent[] {
  const r = world.channel?.rock;
  if (!r || r.seen) return [];
  if (r.burns === undefined) {
    const me = ours(world).ship, f = soldiersOf(world)?.ferried, id = shoreBoat(world), vessel = boatVessel(world, id);
    for (const b of [...(vessel ? [{ id, x: vessel.ship.x, y: vessel.ship.y }] : []), ...shuttles(f).map((x) => ({ id: x, x: shuttleOf(f, x)!.x, y: shuttleOf(f, x)!.y }))]) {
      if (Maths.hypot(b.x - me.x, b.y - me.y) <= ALONGSIDE) { if (!r.with.includes(b.id)) r.with.push(b.id); }
      else if (r.with.includes(b.id) && onFlat(world, b)) { r.burns = world.t + ROUND_TO_IT; break; }
    }
    return [];
  }
  if (!rockLit(world)) return [];
  r.seen = true;
  return [{ t: world.t, type: "JollyBoat", significance: 2, data: { what: "rock", ...(byTheLine(ours(world).ship).along < 0 ? { out: true } : {}) } }];
}
