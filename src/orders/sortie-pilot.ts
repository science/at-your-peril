/**
 * The pilot minds the ground while she chases (docs/design/called-on-deck.md). Told to go after a vessel, the master steers for
 * her and looks at nothing else; beating up to Binic, that is on to the Roches de Saint-Quay inside twenty minutes. With a
 * Jersey pilot at his elbow he would never stand so far: shoal water within half a mile on the course she steers, he puts her
 * on the course nearest it that is clear, says so, and goes after the chase again when he can. Any order of the captain's
 * ends it. In this level alone (`World.sortie`): the ordinary levels' chases are as they were.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { bearingTo, type Pt } from "../core/relative.ts";
import { believedDepth } from "./pilotage.ts";
import { issueOrders } from "./orders.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** The chase he has turned from, and the order he turned her with. */
export interface GroundMinded { spec: OrderSpec; own: number; heading: number; since: number}

/** So much under her keel, and a fathom (m); looked for so far ahead on her course (m). ESTIMATES. */
const SPARE = 1.8, AHEAD = [150, 300, 450, 600, 750, 900];
/** Turning her, he would sooner have so much (m), and not be calling the next shoal a minute after. ESTIMATE. */
const EASY = 4;
/** He stands clear at least so long before he goes after her again (s). ESTIMATE. */
const CLEAR_S = 180;

const clearOn = (world: World, heading: number, spare = SPARE): boolean => {
  const me = ours(world), rad = (heading * Math.PI) / 180;
  return AHEAD.every((m) => believedDepth(world, me, { x: me.ship.x + m * Maths.sin(rad), y: me.ship.y + m * Maths.cos(rad) }, world.t).depth > me.cls.hull.draught + spare);
};

/** One look at the ground ahead of her, every five seconds. */
export function mindTheGround(world: World): GameEvent[] {
  const s = world.sortie!, me = ours(world), o = me.order, g = s.ground;
  if (g) {
    if (!o || (o.id !== g.own && !(o.spec.kind === "steer" && o.spec.heading === g.heading))) { delete s.ground; return []; } // the captain has given her another
    const her = "target" in g.spec ? world.ships.find((v) => v.id === (g.spec as { target: string }).target) : undefined;
    if (!her) { delete s.ground; return []; }
    if (world.t - g.since >= CLEAR_S && clearOn(world, layFor(world, her.ship))) { delete s.ground; issueOrders(world, [g.spec], me); }
    else if (!clearOn(world, me.ship.heading) && !(me.crew.manoeuvre && !me.crew.manoeuvre.done)) turnClear(world, g.spec, g);
    return [];
  }
  if (!o || o.status !== "active" || !(o.spec.kind === "chase" || o.spec.kind === "keep-station")) return [];
  if ((me.crew.manoeuvre && !me.crew.manoeuvre.done) || me.ship.aground || clearOn(world, me.ship.heading)) return [];
  if (!turnClear(world, o.spec)) return [];
  const first = !s.groundTold || world.t - s.groundTold > 900;
  if (first) s.groundTold = world.t;
  return first ? [{ t: world.t, type: "SeaMeeting", significance: 2, data: { who: "pilot", what: "ground" } }] : [];
}

/** The course she would steer for a point: straight, or close-hauled on the nearer tack. */
function layFor(world: World, to: Pt): number {
  const me = ours(world), wind = world.wind.meanDir, close = me.crew.weatherliness.closeHauledTwa, want = bearingTo(me.ship, to), off = norm180(want - wind);
  return Math.abs(off) >= close ? want : norm360(wind + (Math.sign(off) || 1) * close);
}

/** The course nearest hers, and not in the wind's eye, that is clear: she is put on it. */
function turnClear(world: World, spec: OrderSpec, was?: GroundMinded): boolean {
  const s = world.sortie!, me = ours(world), wind = world.wind.meanDir, close = me.crew.weatherliness.closeHauledTwa, now = me.ship.heading;
  const other = norm360(wind + (norm180(now - wind) >= 0 ? -close : close));
  const beating = Math.abs(norm180(now - wind)) < close + 12;
  const tries = [...(beating ? [other] : []), ...[20, -20, 40, -40, 60, -60, 80, -80, 110, -110, 140, -140, 180].map((d) => norm360(now + d))];
  const lies = tries.filter((x) => Math.abs(norm180(x - wind)) >= close - 1), h = lies.find((x) => clearOn(world, x, EASY)) ?? lies.find((x) => clearOn(world, x));
  if (h === undefined) return false;
  const eye = norm180(wind - now), turn = norm180(h - now), through = Math.sign(eye) === Math.sign(turn) && Math.abs(eye) < Math.abs(turn);
  issueOrders(world, [...(through ? [{ kind: "tack" } as const] : []), { kind: "steer", heading: Math.round(h) }], me);
  s.ground = { spec: was?.spec ?? spec, own: me.order!.id, heading: Math.round(h), since: world.t };
  return true;
}
