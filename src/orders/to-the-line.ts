/**
 * Pulled to the line before any sail is set (docs/design/the-pilots-channel.md, "Out of the pool under sail"; the newcomer's play, fault 7).
 *
 * Sail set on her in the pilot's channel with no way on her, her head falls off to leeward while she gathers it, and she drives fifteen to
 * sixty metres that way. The lee sand is within eighty. Measured over eight winds (wind W by S, nine knots): from thirty metres to windward of
 * the line she always went out clear; from the line itself not always; from forty to leeward one time in three she went on the sand. Pulled up to
 * the line by the sweeps first, and the sail set when she was moving, she went out clear every time.
 *
 * - **Asked** (`questionLine`) of an order that would set sail on her there, the sweeps being manned and she to leeward; once in a night.
 * - **Yes** (`pullToTheLine`): the master pulls her up to it, and the sail and whatever was ordered with it wait. It is an aim in hand (kept.ts), about
 *   `LINE`, seen done here (`lineAim`): on the line with way on her he gives the orders. Another course ordered, or the sweeps laid in, ends it, and he says so.
 * - **Any other answer** sets the sail as ordered.
 */
import { byTheLine } from "../coast/pilots-bay.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import { lightsOut, marksSeen, channelStage, sailsSet } from "./channel.ts";
import { ofKind } from "./findings.ts";
import { aimAbout, dropAim, keepAim, type KeptAim } from "./kept.ts";
import { issueOrder, issueOrders } from "./orders.ts";
import { sweepsOut } from "./sweeps.ts";
import type { GameEvent, OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** What the aim is about. */
export const LINE = "line";

/** So far to windward of the line (m) he would have her before sail is set; and with way enough on her already, so far to leeward will do. Measured: above. */
const TO_WINDWARD = 20, UNDER_WAY_ROOM = 10;
/** Way enough for her to answer her helm as the sails fill (m/s). Under the sweeps she makes a knot and three quarters. */
const WAY_ENOUGH = 1 * KNOT;
/** Less wind than this across the channel (m/s) sets her nowhere. ESTIMATE. */
const ACROSS = 1.5;
/** The courses he pulls her up on: to windward of the way out by so much (deg), and by half as much when she is nearly there (m). As tried. */
const POINTS_UP = 22.5, NEARLY = 20;

/** She lies so far to leeward of the line (m; less than nothing, to windward), on that side of it. Null with no wind across it. */
function toLeeward(world: World): { off: number; side: "east" | "west" } | null {
  const c = world.channel!, w = world.wind, across = Math.sin(((w.meanDir + w.veer - c.line) * Math.PI) / 180) * w.meanSpeed;
  if (Math.abs(across) < ACROSS) return null;
  const { off } = byTheLine(ours(world).ship);
  return across > 0 ? { off, side: "east" } : { off: -off, side: "west" };
}

const setsSail = (x: OrderSpec): boolean => x.kind === "make-sail" ? x.preset !== "bare poles" : x.kind === "carry-sail" || x.kind === "under-way" || (x.kind === "handle-sail" && x.work === "set");
const outOf = (world: World): number => norm360(world.channel!.line + 180);
/** Room enough for her to pay off in. */
const roomEnough = (world: World, off: number): boolean => off <= (ours(world).ship.u >= WAY_ENOUGH ? UNDER_WAY_ROOM : -TO_WINDWARD);

/** Sail ordered on her in the channel, on her way out, where she would fall off on to the lee sand: he asks to pull her to the line first. */
export function questionLine(world: World, specs: OrderSpec[]): GameEvent | null {
  const c = world.channel, o = world.officers, v = ours(world), stage = channelStage(world);
  if (!c || c.lineAsked || !o.enabled || world.forecast || (stage !== "pool" && stage !== "line")) return null;
  if (!specs.some(setsSail) || sailsSet(v) || v.ship.aground || !sweepsOut(v)) return null;
  // On her way out: her head, or the course ordered, nearer the way out than the way in. And he knows where she lies: by the marks, by the lights, or by her berth in the pool.
  const course = specs.find((x) => x.kind === "steer") ?? null, head = course?.kind === "steer" ? course.heading : v.ship.heading;
  if (Math.abs(norm180(head - outOf(world))) > 90 || !(stage === "pool" || marksSeen(world) || lightsOut(world))) return null;
  const lee = toLeeward(world);
  if (!lee || roomEnough(world, lee.off)) return null;
  c.lineAsked = true;
  const his = ofKind("line-first"), facts = { side: lee.side, ...(lee.off > UNDER_WAY_ROOM ? { off: "yes" } : {}) };
  const proposal: OrderSpec = { kind: "steer", heading: pullOn(world, lee) };
  o.inquiry = { ...his, facts, proposal, at: world.t, matter: "line-first|", orders: specs };
  return { t: world.t, type: "Inquiry", significance: 2, data: { ...his, facts, proposal } };
}

/** The course he pulls her up to the line on. */
function pullOn(world: World, lee: { off: number; side: "east" | "west" }): number {
  const up = lee.off > NEARLY - TO_WINDWARD ? POINTS_UP : POINTS_UP / 2;
  return norm360(outOf(world) + (lee.side === "east" ? -up : up));
}

/** Yes: she is pulled up to the line, and the orders wait. */
export function pullToTheLine(world: World, then: OrderSpec[]): void {
  const lee = toLeeward(world), heading = lee ? pullOn(world, lee) : outOf(world);
  issueOrder(world, { kind: "steer", heading }, ours(world));
  keepAim(world, { about: LINE, want: "on-the-line", owner: "master", heading, then });
}

/** So near the way out (deg), a course ordered is the course for when she is on the line, and no order to leave off pulling her up to it. */
const THE_WAY_OUT = 12;
/** Being pulled up, an order for the way out or for more sail waits with the rest. False if she is not, or the order is another: that ends it (`lineAim`). */
export function waitsOnTheLine(world: World, specs: OrderSpec[]): boolean {
  const aim = aimAbout(world, LINE);
  if (!aim || !specs.every((x) => setsSail(x) || (x.kind === "steer" && Math.abs(norm180(x.heading - outOf(world))) <= THE_WAY_OUT))) return false;
  aim.then = [...(aim.then ?? []).filter((x) => !specs.some((y) => y.kind === x.kind && x.kind !== "handle-sail")), ...specs];
  return true;
}

/** Each step (seeing-done.ts): on the line with way on her, the orders that waited are given. */
export function lineAim(world: World, aim: KeptAim): GameEvent[] {
  const v = ours(world), helm = v.crew.helm.order, lee = toLeeward(world);
  const say = (type: string, data: Record<string, unknown> = {}): GameEvent[] => [{ t: world.t, type, significance: 2, data }];
  if (v.crew.moored && helm.kind === "course" && helm.heading === aim.heading && sweepsOut(v)) return []; // the anchor is not up yet
  if (v.ship.aground || sailsSet(v)) { dropAim(world, LINE); return []; }
  if (!sweepsOut(v) || helm.kind !== "course" || helm.heading !== aim.heading) { dropAim(world, LINE); return say("LineHeld"); }
  if (!lee || (lee.off <= -TO_WINDWARD && v.ship.u >= WAY_ENOUGH)) {
    dropAim(world, LINE);
    const then = aim.then ?? [], out = outOf(world);
    issueOrders(world, then.some((x) => x.kind === "steer" || x.kind === "under-way") ? then : [...then, { kind: "steer", heading: out }], v);
    return say("OnTheLine", { out });
  }
  const heading = pullOn(world, lee);
  if (heading !== aim.heading) { issueOrder(world, { kind: "steer", heading }, v); aim.heading = heading; }
  return [];
}
