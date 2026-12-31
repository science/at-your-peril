/**
 * Yawing to fire (T97, the user's decision 2026-12-18; docs/review/vigilante-fight-analysis.md, "Ranging up from his
 * quarter"). Chasing an enemy who lies forward of her broadside, a period captain yawed: he put the helm over until his
 * broadside bore, fired, and came back to his course, losing ground by it (the Endymion "kept her position by yawing"
 * on the President's quarter, Roosevelt ch. VIII; Douglas held that a broadside so fired did little).
 *
 * "Yaw" has the master turn her until the vessel lies abeam on the side she is on, the guns firing as they bear on her,
 * and put the helm over at once when every gun of that side loaded at the order has fired (the user, 2026-12-18: "90
 * seconds would likely lose all the ground gained in a chase"): back to the course or the wind she was steering, hove
 * to again, the chase taken up again, or within a station he cons, his station (as his turn from a rake, T20). Under
 * any other order in hand the helm is the captain's after it. Held abeam no more than YAW_HOLD_S, and never brought to
 * bear in YAW_LIMIT_S, he brings her back and says why.
 */
import * as Maths from "../core/maths.ts";
import { compassName, courseName, norm180, norm360 } from "../core/angles.ts";
import { dodgeWithin } from "../crew/station.ts";
import { fireAsTheyBear, setGunTarget, targetOf, withinWill } from "./firing.ts";
import { reachWords } from "./gun-range.ts";
import { gunsOf } from "./guns.ts";
import type { GunSide } from "../ship/guns.ts";
import { issueOrders } from "./orders.ts";
import { atQuarters } from "./quarters.ts";
import { trackedVessel } from "./tracked.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The most she is held abeam waiting for the guns to fire (s; ESTIMATE): a gun that has not fired by then will not. */
export const YAW_HOLD_S = 30;
/** The most the yaw is held with her never brought to bear (s; ESTIMATE). */
export const YAW_LIMIT_S = 120;

/** The yaw in hand (`Vessel.yaw`): at whom, the side, the guns loaded at the order and those fired, and what she goes back to. */
export interface YawTask {
  target: string;
  side: GunSide;
  guns: string[];
  fired: string[];
  from: number;
  abeamAt?: number;
  conned: boolean;
  back?: { spec: OrderSpec; words: string };
}
/** Her broadside bears within this of abeam (deg): the guns' training either side of square (GunKind.train). */
const BEARS_WITHIN = 25;

/**
 * What a turn for the minute comes back to, with no station conned: lying to, the course she was steering, or full and
 * by. Null under any other order in hand (a chase, a route, laying her aboard): the turn is then the captain's helm.
 */
export function turnBack(v: Vessel): { spec: OrderSpec; words: string } | null {
  const { crew } = v, spec = v.order?.spec;
  if (crew.station?.conned) return null;
  // In the minute of a turn (from a rake, or a yaw), the order queued after it, not the turn's heading (the agent's UAT,
  // 2026-12-19: "come back to ENE", the turn's heading, and the chase lost).
  const next = spec?.kind === "steer" && spec.forS !== undefined && v.queue?.after === v.order!.id ? v.queue.specs[0] : undefined;
  if (next) return backTo(next);
  if (crew.manoeuvre?.kind === "heave-to" || spec?.kind === "heave-to") return { spec: { kind: "heave-to" }, words: "heave her to again" };
  if (spec && spec.kind !== "steer" && spec.kind !== "full-and-by") return null;
  if (spec?.kind === "steer" && spec.seaward) return backTo(spec);
  if (spec?.kind === "steer" && spec.distanceNm !== undefined) return null;
  const helm = crew.helm.order;
  if (helm.kind === "course") return { spec: { kind: "steer", heading: Math.round(helm.heading) }, words: `come back to ${courseName(helm.heading)}` };
  if (helm.kind === "wind") return { spec: { kind: "full-and-by" }, words: "bring her to the wind again" };
  return null;
}

/** The words for going back to an order queued after a turn; null for one not gone back to so (a route, laying her aboard). */
function backTo(next: OrderSpec): { spec: OrderSpec; words: string } | null {
  if (next.kind === "heave-to") return { spec: next, words: "heave her to again" };
  if (next.kind === "full-and-by") return { spec: next, words: "bring her to the wind again" };
  if (next.kind === "steer" && next.forS === undefined && next.distanceNm === undefined) return { spec: next, words: `come back to ${courseName(next.heading)}` };
  if (next.kind === "steer" && next.seaward && next.forS === undefined) return { spec: next, words: "stand out to sea again" };
  if (next.kind === "make-for" || next.kind === "chase") return { spec: next, words: "take up the chase again" };
  return null;
}

/** What she is yawed at: a vessel, or the mark that the guns are laid on (a cask at anchor is no vessel, and is turned to in the same way). */
function yawedAt(world: World, id: string, us: Vessel): { x: number; y: number; mark?: true } | null {
  const her = trackedVessel(world, id, us);
  if (her) return her;
  const at = gunsOf(us).target === id && world.objects.some((o) => o.id === id) ? targetOf(world, id) : null;
  return at && { x: at.x, y: at.y, mark: true };
}

/** Yaw to bring the broadside to bear on vessel `id`, or on the mark the guns are laid on, the guns firing as they bear: the master's answer. */
export function yaw(world: World, id: string): string {
  const us = ours(world);
  if (!atQuarters(world)) return "We're not at quarters, sir: the guns would not fire. Beat to quarters first.";
  const her = yawedAt(world, id, us);
  if (!her) return "I can't see her, sir.";
  const rel = relOf(us, her), on: GunSide = rel >= 0 ? "starboard" : "larboard", off: GunSide = on === "starboard" ? "larboard" : "starboard";
  // All but right ahead, it is the side whose guns are out, with no word of the other.
  const near = Math.abs(rel) < NEARLY_AHEAD && !yawGuns(us, on).length && yawGuns(us, off).length ? off : on;
  if (Math.abs(Math.abs(rel) - 90) <= BEARS_WITHIN) return `${her.mark ? "It" : "She"} bears on our ${near} broadside already, sir.`;
  // The side she lies on first; if that side cannot fire on her by a yaw, the other broadside, loaded and run out, by the
  // wider turn (the coordinator's default 3, from the agent's UAT, 2026-12-19). Refused only when neither will do.
  const first = yawFor(world, us, her, rel, near);
  if (typeof first === "string") {
    const other = yawFor(world, us, her, rel, near === "starboard" ? "larboard" : "starboard");
    if (typeof other === "string") return first;
    return begin(world, us, id, other, `${first.replace(/: [^:]*$/, "")}, so `);
  }
  return begin(world, us, id, first, "");
}

/** Whether a yaw would bring a broadside to bear on her now: loaded guns, a head that she will lie, and she within reach. */
export function yawServes(world: World, id: string): boolean {
  const us = ours(world), her = atQuarters(world) ? yawedAt(world, id, us) : null;
  return !!her && (["starboard", "larboard"] as const).some((side) => typeof yawFor(world, us, her, relOf(us, her), side) !== "string");
}

/** So near ahead (deg), either side will do. */
const NEARLY_AHEAD = 20;
/** The guns of a side loaded and run out. */
const yawGuns = (us: Vessel, side: GunSide): string[] => { const st = gunsOf(us); return (us.cls.armament ?? []).filter((g) => g.side === side && st.state[g.id]?.loaded && st.state[g.id]?.stage === "run-out").map((g) => g.id); };

/** The yaw that brings `side`'s broadside to bear on her: the heading and the guns, or why it will not serve. */
function yawFor(world: World, us: Vessel, her: { x: number; y: number; mark?: true }, rel: number, side: GunSide): { heading: number; side: GunSide; guns: string[] } | string {
  const heading = Math.round(norm360(us.ship.heading + rel - (side === "starboard" ? 90 : -90)));
  const twa = Math.abs(norm180(world.wind.meanDir + world.wind.veer - heading));
  if (twa < us.crew.weatherliness.closeHauledTwa) return `She'll not lie ${compassName(heading)} with the wind where it is, sir: the ${side} broadside won't come to bear on ${her.mark ? "it" : "her"} by a yaw.`;
  const guns = yawGuns(us, side);
  if (!guns.length) return `None of the ${side} guns is loaded and run out, sir: a yaw would fire nothing.`;
  // Beyond every gun of that side the gun captains would not fire (the agent's UAT, 2026-12-19): no yaw for nothing.
  const range = Maths.hypot(her.x - us.ship.x, her.y - us.ship.y), spec = (id: string) => us.cls.armament!.find((g) => g.id === id)!;
  if (!guns.some((id) => withinWill(spec(id), range))) return `${her.mark ? "It's" : "She's"} ${reachWords(range)} off, sir, beyond the reach of our ${side} guns: a yaw would fire nothing.`;
  return { heading, side, guns };
}

/** The yaw begun: the guns laid on her, the helm put over, and the master's answer, `why` said before it when the other side would not serve. */
function begin(world: World, us: Vessel, id: string, plan: { heading: number; side: GunSide; guns: string[] }, why: string): string {
  const { heading, side, guns } = plan;
  setGunTarget(world, id);
  fireAsTheyBear(world);
  const conned = dodgeWithin(us.crew, heading, world.t, YAW_LIMIT_S);
  const back = conned ? null : turnBack(us) ?? chaseAgain(us);
  if (!conned) issueOrders(world, [{ kind: "steer", heading, forS: YAW_LIMIT_S }, ...(back ? [back.spec] : [])]);
  us.yaw = { target: id, side, guns, fired: [], from: world.t, conned, ...(back ? { back } : {}) };
  const then = conned ? "take up our station on her again" : back ? back.words : "give you back the helm";
  return why ? `Aye aye, sir. ${why}I'll yaw her to ${compassName(heading)} to bring the ${side} broadside to bear instead, and as soon as the guns have fired, ${then}.`
    : `Aye aye, sir: I'll yaw her to ${compassName(heading)} to bring the ${side} broadside to bear, and as soon as the guns have fired, ${then}.`;
}

/** Her bearing from us, relative to our head (deg, + to starboard). */
function relOf(us: Vessel, her: { x: number; y: number }): number {
  return norm180((Maths.atan2(her.x - us.ship.x, her.y - us.ship.y) * 180) / Math.PI - us.ship.heading);
}

/** Chasing her (make for, intercept): the chase taken up again after the yaw. */
export function chaseAgain(v: Vessel): { spec: OrderSpec; words: string } | null {
  const spec = v.order?.spec;
  return spec && (spec.kind === "make-for" || spec.kind === "chase") ? { spec, words: "take up the chase again" } : null;
}

/**
 * The yaw in hand, each step: the guns loaded at the order that have fired; she come abeam; and when every one has
 * fired, or YAW_HOLD_S after she came abeam, or she is lost, or YAW_LIMIT_S with her never brought to bear, he puts the
 * helm over at once for what she was doing, and says why.
 */
export function stepYaw(world: World, v: Vessel): GameEvent[] {
  const y = v.yaw;
  if (!y) return [];
  const st = gunsOf(v);
  for (const id of y.guns) if (!y.fired.includes(id) && !st.state[id]?.loaded) y.fired.push(id);
  const her = yawedAt(world, y.target, v);
  if (her && Math.abs(Math.abs(relOf(v, her)) - 90) <= BEARS_WITHIN && (relOf(v, her) >= 0) === (y.side === "starboard")) y.abeamAt ??= world.t;
  const t = world.t;
  const why = !her ? "lost" : y.fired.length === y.guns.length ? "fired"
    : y.abeamAt !== undefined && t >= y.abeamAt + YAW_HOLD_S ? "unfired" : t >= y.from + YAW_LIMIT_S ? "never" : null;
  if (!why) return [];
  delete v.yaw;
  let back: string;
  if (y.conned) {
    if (v.crew.station?.dodge) v.crew.station.dodge.until = t;
    back = "take up our station on her again";
  } else if (y.back) {
    issueOrders(world, [y.back.spec], v);
    back = y.back.words;
  } else {
    issueOrders(world, [{ kind: "steer", heading: Math.round(norm360(v.ship.heading)) }], v);
    back = "steady her as she goes: the helm's yours";
  }
  return [{ t, type: "YawDone", significance: 1, data: { why, side: y.side, fired: y.fired.length, of: y.guns.length, back } }];
}

/** The master's words as the yaw ends. */
export function yawDoneWords(d: { why: string; side: string; fired: number; of: number; back: string }): string {
  const then = `I'll ${d.back}.`;
  switch (d.why) {
    case "fired": return `The ${d.side} guns have fired, sir. ${capital(then)}`;
    case "unfired": return `${d.fired ? `Only ${d.fired} of the ${d.side} guns would fire` : `None of the ${d.side} guns would fire`}, sir, and I'll not hold her off her course for them. ${capital(then)}`;
    case "lost": return `I've lost sight of her, sir. ${capital(then)}`;
    default: return `She won't come to bear, sir. ${capital(then)}`;
  }
}
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
