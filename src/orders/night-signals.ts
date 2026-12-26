/**
 * Their night signals made back to them from our own deck (docs/design/the-false-lights.md): the rocket or the lanterns, the
 * guns after it, a gun put in on the tail of one of the admiral's, and a cask with a lantern on it. What it costs: rockets
 * and casks are few, and every light and gun shows us to all who are near.
 */
import { makeSignal, meaningOf, SIGNAL_ENDS, type Call, type Meaning } from "./night-fleet.ts";
import { ours, type World } from "./world.ts";

/** A gun stands ready with powder in it: so long to fire it on the word (s). ESTIMATE. */
export const READY_GUN = 5;
/** A cask with a lantern burns so long (s), and is got over the side in so long. ESTIMATES. */
export const CASK_BURNS = 2700;
/** A rocket or a hoist of lanterns wants so long to make ready (s). ESTIMATE. */
const READY_CALL = 5;

export type SignalAnswer =
  | { ok: true; call?: Call; guns: number; seconds: number; rockets: number; added?: "his" | "ours"; means?: Meaning }
  | { ok: false; why: "no fleet" | "busy" | "no rockets" | "not on the slate" | "nothing to add to"; means?: Meaning };

const busy = (world: World): boolean => world.nightFleet!.making.some((m) => m.by === ours(world).id);

/** Make a signal: by its call and guns, or by what it means on the slate (a turn by rocket, the rest by lanterns, as he makes them). */
export function counterfeit(world: World, o: { call?: Call; guns?: number; means?: Meaning }): SignalAnswer {
  const n = world.nightFleet;
  if (!n || n.ended) return { ok: false, why: "no fleet" };
  if (busy(world)) return { ok: false, why: "busy" };
  let { call, guns } = o;
  if (o.means) {
    const known = Object.entries(n.watch.learned).find(([, m]) => m === o.means);
    if (!known) return { ok: false, why: "not on the slate", means: o.means };
    guns = Number(known[0]);
    call ??= o.means === "hold" ? "lanterns" : "rocket";
  }
  if (call === "rocket" && n.rockets <= 0) return { ok: false, why: "no rockets" };
  if (call === "rocket") n.rockets--;
  n.sent++;
  const last = makeSignal(world, ours(world).id, call, guns ?? 0, call ? READY_CALL : READY_GUN);
  const means = o.means ?? (call && guns ? n.watch.learned[guns] : undefined);
  return { ok: true, ...(call ? { call } : {}), guns: guns ?? 0, seconds: last - world.t, rockets: n.rockets, ...(means ? { means } : {}) };
}

/** Guns put in on the tail of the last signal, his or ours, while they still count. */
export function addGuns(world: World, guns: number): SignalAnswer {
  const n = world.nightFleet;
  if (!n || n.ended) return { ok: false, why: "no fleet" };
  if (busy(world)) return { ok: false, why: "busy" };
  const l = n.watch.slate.at(-1);
  if (!l || l.guns === 0 && !l.call || world.t - l.lastGun > SIGNAL_ENDS - READY_GUN) return { ok: false, why: "nothing to add to" };
  if (l.by === "admiral") n.sent++;
  const last = makeSignal(world, ours(world).id, undefined, guns, READY_GUN), sum = l.guns + guns, means = l.call ? meaningOf(n, sum) && n.watch.learned[sum] : undefined;
  return { ok: true, guns, seconds: last - world.t, rockets: n.rockets, added: l.by === "admiral" ? "his" : "ours", ...(means ? { means } : {}) };
}

export function caskOver(world: World): { ok: true; left: number } | { ok: false; why: "no fleet" | "none" } {
  const n = world.nightFleet, me = ours(world).ship;
  if (!n || n.ended) return { ok: false, why: "no fleet" };
  if (n.casksLeft <= 0) return { ok: false, why: "none" };
  n.casksLeft--;
  n.casks.push({ id: 3 - n.casksLeft, x: me.x, y: me.y, t: world.t, until: world.t + CASK_BURNS });
  return { ok: true, left: n.casksLeft };
}
