/**
 * The master's way out from among shoals (seed 30 of the landing, 2026-12-28). In two cables of water between a reef and the
 * land he asked "shoal water ahead, shall we heave to?", and half a minute after the yes, "she's setting down on shoal water, shall I
 * fill and stand off?", and so on by turns: seven yeses to each in half an hour, and the last put her on a rock.
 *
 * To heave to is no answer where there is a shoal under her lee as well. There he asks for the ship, and works her out
 * himself, by his way among the shoals (shoal-route.ts), to the nearest place with room to leeward, and heaves her to there.
 */
import * as Maths from "../core/maths.ts";
import { norm360 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { offWords } from "./bearing-words.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { servicePlace } from "./level-orders.ts";
import { leeRoomPoint } from "./pilotage.ts";
import { shoalRoute } from "./shoal-route.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** How often he thinks it out again (s): the chart searched, and a way laid, are slow work. */
const THINKS_EVERY = 60;
/** With this much nearer (m) to the place he would take her than this, she is there. */
const THERE = CABLE;

/** Where he would take her for room to leeward, as an order to make for it; null where she has it already, or there is no way there, or no place to name it from. */
export function wayOut(world: World): (OrderSpec & { kind: "make-for" }) | null {
  const me = ours(world);
  if (!world.coast || world.channel) return null;
  if (me.wayOut && world.t - me.wayOut.t < THINKS_EVERY && world.t >= me.wayOut.t) return me.wayOut.spec;
  const spec = thinkOut(world);
  me.wayOut = { t: world.t, spec };
  return spec;
}

function thinkOut(world: World): (OrderSpec & { kind: "make-for" }) | null {
  const place = servicePlace(world), s = ours(world).ship;
  if (!place) return null;
  const to = leeRoomPoint(world, ours(world), { x: s.x, y: s.y });
  if (Maths.hypot(to.x - s.x, to.y - s.y) < THERE || !shoalRoute(world, ours(world), s, to)) return null;
  // Named from the place in his orders, and so in the frame of his chart.
  const r = reckonedOf(world), dx = to.x - s.x + r.x - place.x, dy = to.y - s.y + r.y - place.y;
  const nm = Math.max(0.05, Math.round((Maths.hypot(dx, dy) / NAUTICAL_MILE) * 20) / 20), bearing = norm360(Math.round((Maths.atan2(dx, dy) * 180) / Math.PI));
  return { kind: "make-for", target: place.id, name: `${offWords({ bearing, nm })} of ${place.name}`, off: { bearing, nm } };
}
