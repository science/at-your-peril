/**
 * The captain's night orders (the overnight direction, 2026-12-17; night-and-boats.md, "Decided here"): while he is
 * below, the officer of the watch sends down to call him when one of the things he named happens, and the clock
 * stops for it. A captain left his orders in the night order book in these words: "call me if a light is seen, if
 * the wind shifts, or if we shoal to ten fathoms". On deck he sees for himself, and nothing is sent.
 *
 * The defaults stand from the start of every game (`NIGHT_ORDERS`): a light seen (a shore light, or a vessel's
 * lights, or a vessel sighted by day), the land made out, shoal water at ten fathoms or less, the wind shifting two
 * points or freshening a force since he went below, a boat back alongside or overdue. Each is called once for each
 * time he goes below, the shoal water again each time she shoals another two fathoms.
 */
import { beaufortForce } from "../weather/beaufort.ts";
import { toKnots } from "../core/units.ts";
import { norm180 } from "../core/angles.ts";
import { seesOut, stationOf } from "./cabin.ts";
import type { GameEvent } from "./types.ts";
import type { World } from "./world.ts";

export type CallFor = "light" | "sail" | "land" | "shoal" | "wind" | "boat";

export interface NightOrders {
  /** Call him for these. */
  for: CallFor[];
  /** The depth to call him at (fathoms). */
  shoal: number;
  /** What he has been called for since he last went below, and the depth he was last called at. */
  called?: { since: number; for: CallFor[]; shoaled?: number };
}

export const NIGHT_ORDERS: NightOrders = { for: ["light", "sail", "land", "shoal", "wind", "boat"], shoal: 10 };

/** A shoaling called again only when she has shoaled this much more (fathoms). */
const SHOALED_MORE = 2;
/** The wind's shift since he went below that calls him (deg): two points. */
const WIND_SHIFT = 22.5;

/** The night orders in force. */
export function nightOrdersOf(world: World): NightOrders {
  return world.nightOrders ?? NIGHT_ORDERS;
}

/**
 * After a step: the call sent below for the first of this step's events his orders name, if he is below or on his
 * way down. Significance 3, so that the clock stops whatever its rate.
 */
export function callTheCaptain(world: World, events: GameEvent[]): GameEvent[] {
  const c = stationOf(world);
  if (seesOut(world) || (c.moving && c.moving.to !== "below")) return [];
  const orders = nightOrdersOf(world);
  // When he left the deck: the cabin keeps the wind and the log as they were then.
  const went = c.wind?.t ?? c.log?.t ?? 0;
  if (!world.nightOrders || !world.nightOrders.called || world.nightOrders.called.since !== went) {
    world.nightOrders = { ...orders, called: { since: went, for: [] } };
  }
  const called = world.nightOrders.called!;
  const call = (why: CallFor | "clear", data: Record<string, unknown>): GameEvent[] => {
    if (why !== "shoal" && why !== "clear") called.for.push(why);
    return [{ t: world.t, type: "CaptainCalled", significance: 3, data: { why, ...data } }];
  };
  const wants = (why: CallFor) => orders.for.includes(why) && (why === "shoal" || !called.for.includes(why));
  for (const e of events) {
    const d = (e.data ?? {}) as Record<string, unknown>;
    // Clear of a danger and standing on, she waits for his orders: he is called for it whatever his night orders name (course-again.ts).
    if ((e.type === "Inquiry" || e.type === "Remark") && d.kind === "course-again") return call("clear", {});
    // The call carries the watch's report of the light, flashes and all, and the report is not told as well (found
    // playing the landing from the chart: the light was said twice at once).
    if (e.type === "ShoreLight" && !d.again && wants("light")) { d.inCall = true; return call("light", { rel: d.rel, flashes: d.flashes }); }
    if (e.type === "Sighted" && wants("sail")) return call("sail", { id: d.id, rel: d.rel, light: d.light === true });
    if (e.type === "LandSighted" && wants("land")) return call("land", {});
    if ((e.type === "BoatAlongside" || e.type === "BoatOverdue") && wants("boat")) return call("boat", { name: d.name, overdue: e.type === "BoatOverdue" });
    if (e.type === "Sounding" && typeof d.fathoms === "number" && d.fathoms <= orders.shoal && wants("shoal")) {
      if (called.shoaled !== undefined && d.fathoms > called.shoaled - SHOALED_MORE) continue;
      called.shoaled = d.fathoms;
      return call("shoal", { fathoms: d.fathoms });
    }
  }
  const wind = world.cabin?.wind;
  if (wind && wants("wind")) {
    const force = beaufortForce(toKnots(world.wind.meanSpeed)), from = world.wind.meanDir;
    const shifted = Math.abs(norm180(from - wind.from)) >= WIND_SHIFT;
    if (force > wind.force || shifted) return call("wind", { force, from, shifted });
  }
  return [];
}

/** "Night orders": the orders in the night order book, in the captain's words. */
export function nightOrdersWords(world: World): string {
  const o = nightOrdersOf(world);
  const words: Record<CallFor, string> = {
    light: "if a light is seen ashore", sail: "if a sail or a ship's light is seen", land: "when the land is made out",
    shoal: `if we shoal to ${o.shoal} fathoms`, wind: "if the wind shifts two points or freshens", boat: "when a boat comes alongside or is overdue",
  };
  const list = o.for.map((f) => words[f]);
  const said = list.length > 1 ? `${list.slice(0, -1).join(", ")}, or ${list.at(-1)}` : list[0] ?? "for nothing";
  return `NIGHT ORDERS: The officer of the watch is to call me ${said}.`;
}
