/**
 * The raid's council (docs/design/batteries.md, model 8; BA8b): opened by the order to storm a battery, with the game
 * paused. The plan as it stands, with the level's defaults; each of its items changed by number (who leads, how many,
 * where, the work, when); the flaws the officers see in it (raid.ts, `flawsIn`, by their regard); "carry on" sends
 * the party (raid-ashore.ts), now or at the hour chosen. The words are the present layer's (present/raid-words.ts).
 *
 * Differs from the plan: the boats are not an item; the party goes in the cutter, whatever its number, and is landed
 * in one trip (T77's errand lands any count).
 */
import { REACH } from "./battery-commander.ts";
import { DAYLIGHT_LUX, luxAt, skyLight } from "../weather/light.ts";
import { batteryBears, type Battery } from "./battery.ts";
import { placeFor, placeOf } from "./landing.ts";
import { beginRaid, boatCarries, marchFor, RAID_BOAT } from "./raid-ashore.ts";
import { flawsIn, type FlawId, type RaidLeader, type RaidPlan, type RaidSituation, type RaidWork } from "./raid.ts";
import { ours, type World } from "./world.ts";

export type CouncilItem = "leader" | "men" | "place" | "work" | "when";
export const COUNCIL_ITEMS: readonly CouncilItem[] = ["leader", "men", "place", "work", "when"];

export interface Council {
  plan: RaidPlan;
  /** The item whose options are offered, waiting for a number. */
  asking: CouncilItem | null;
}

/** The boat the party goes in. */
/** Time to look ahead for the dark (s), and the step to look in. */
const DARK_WITHIN = 24 * 3600, DARK_STEP = 300;

/** The battery named (by a word of its name), else the one the level's orders are for, else the nearest to us. */
function batteryFor(world: World, words?: string): Battery | null {
  const all = world.batteries ?? [];
  if (words) {
    // By any name it has on the chart, the whole of it before a part: "the battery on the point" is the gun there, and was answered with the battery on the cape (misread-orders.md).
    const bare = (n: string) => n.toLowerCase().replace(/\bthe /g, ""), said = bare(words), called = (b: Battery) => [b.name, ...(b.aliases ?? [])].map(bare);
    const named = all.find((b) => called(b).includes(said)) ?? all.find((b) => called(b).some((n) => n.includes(said) || said.includes(n)));
    if (named) return named;
  }
  const ordered = world.raidLevel && all.find((b) => b.id === world.raidLevel!.battery);
  if (ordered) return ordered;
  const me = ours(world).ship;
  return all.slice().sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0] ?? null;
}

/** The places the party may land at: the level's, out of every battery's guns first (underTheGuns), then the shortest climb. */
function placesFor(world: World, b: Battery): string[] {
  const climbs = world.raidGround?.climbS ?? {};
  return Object.keys(climbs).filter((id) => placeOf(world, id)).sort((p, q) => {
    const arc = (id: string) => (underTheGuns(world, placeOf(world, id)!) ? 1 : 0);
    return arc(p) - arc(q) || climbs[p]! - climbs[q]!;
  });
}

/** The first moment from now that it is dark (game time), or null within a day. */
export function nextDark(world: World): number | null {
  const epoch = world.epoch ?? 0;
  for (let t = world.t; t <= world.t + DARK_WITHIN; t += DARK_STEP) if (luxAt(world.origin, epoch + t * 1000) < DAYLIGHT_LUX) return t;
  return null;
}

/** The first moment from now that it is day (game time), or null if it is not within a day, or not by `by` where that is all that is asked. */
export function nextDay(world: World, by = Infinity): number | null {
  const epoch = world.epoch ?? 0, last = Math.min(by, world.t + DARK_WITHIN);
  for (let t = world.t; t <= last; t += DARK_STEP) if (luxAt(world.origin, epoch + t * 1000) >= DAYLIGHT_LUX) return t;
  return null;
}

/** The boat the party goes in: the one on the boat rope, else the first cutter. */
function raidBoat(world: World): string {
  return ours(world).boatRope?.vessel ?? RAID_BOAT;
}

/** The party's sizes offered: twenty, thirty, forty, as many as the boat carries; if fewer than twenty, all she carries. */
function menFor(world: World, boat: string): number[] {
  const most = boatCarries(world, boat), sizes = [20, 30, 40].filter((n) => n <= most);
  return sizes.length ? sizes : [most];
}

/**
 * Open the council on the battery named (or the nearest), with the work asked for (spike, unless "destroy"), and the
 * landing place named if the level has it (by its words as said, "cove under cape"), else the first of `placesFor`.
 */
export function openCouncil(world: World, opts: { battery?: string; work?: RaidWork; place?: string } = {}): { ok: true } | { ok: false; why: "no battery" | "no ground" | "raid on" } {
  const b = batteryFor(world, opts.battery);
  if (!b) return { ok: false, why: "no battery" };
  if ((world.raid && world.raid.stage !== "over") || world.raidDue) return { ok: false, why: "raid on" };
  const places = placesFor(world, b), named = opts.place ? placeFor(world, opts.place)?.id : undefined;
  const place = named && places.includes(named) ? named : places[0];
  if (!place) return { ok: false, why: "no ground" };
  const boat = raidBoat(world), sizes = menFor(world, boat);
  world.council = {
    plan: { battery: b.id, leader: "first-lieutenant", men: sizes.includes(30) ? 30 : sizes.at(-1)!, marines: world.raidGround?.marines ?? 0, boats: [boat], place, work: opts.work ?? "spike" },
    asking: null,
  };
  return { ok: true };
}

/** The options for an item, in the order they are offered. */
export function councilOptions(world: World, item: CouncilItem): (string | number)[] {
  const c = world.council!, b = batteryFor(world, undefined);
  switch (item) {
    case "leader": return ["first-lieutenant", "second-lieutenant", ...(world.raidGround?.marines && !world.raidGround.sergeantLost ? ["sergeant"] : [])];
    case "men": return menFor(world, c.plan.boats[0] ?? RAID_BOAT);
    case "place": return placesFor(world, (world.batteries ?? []).find((x) => x.id === c.plan.battery) ?? b!);
    case "work": return ["spike", "destroy"];
    case "when": return nextDark(world) === null ? ["now"] : ["now", "dark"];
  }
}

/** A number typed at the council: an item (its options then offered), or an option of the item asked. */
export function councilPick(world: World, n: number): { asking: CouncilItem } | { set: CouncilItem } | { refused: true } {
  const c = world.council!;
  if (!c.asking) {
    const item = COUNCIL_ITEMS[n - 1];
    if (!item) return { refused: true };
    c.asking = item;
    return { asking: item };
  }
  const item = c.asking, value = councilOptions(world, item)[n - 1];
  if (value === undefined) return { refused: true };
  c.asking = null;
  const p = c.plan;
  if (item === "leader") p.leader = value as RaidLeader;
  else if (item === "men") p.men = value as RaidPlan["men"];
  else if (item === "place") p.place = value as string;
  else if (item === "work") p.work = value as RaidWork;
  else if (value === "now") delete p.at;
  else p.at = nextDark(world)!;
  return { set: item };
}

/** Whether a place lies in any battery's arc within its reach: the boats under its guns. */
export function underTheGuns(world: World, place: { x: number; y: number }): boolean {
  return (world.batteries ?? []).some((x) => batteryBears(x, place) && Math.hypot(place.x - x.x, place.y - x.y) <= REACH);
}

/** What the beats would read of the world at the plan's hour, as the officers judge it at the council. */
export function planSituation(world: World, plan: RaidPlan): RaidSituation {
  const b = (world.batteries ?? []).find((x) => x.id === plan.battery)!, g = world.raidGround!;
  const ms = (world.epoch ?? 0) + (plan.at ?? world.t) * 1000;
  const dark = luxAt(world.origin, ms) < DAYLIGHT_LUX;
  const place = placeOf(world, plan.place)!;
  return {
    climbS: g.climbS[plan.place]!, inArc: underTheGuns(world, place), dark, moon: dark && skyLight(world.origin, ms).moon.altitude > 0,
    guard: b.gunners - b.down, alarmed: !!b.alarm, slackened: false, drawing: false, marchS: marchFor(g, plan.place), covered: false, boatsS: 0,
  };
}

/** The flaws the officers see in the plan as it stands, each said by one who thinks well enough of his captain. */
export function councilFlaws(world: World): { who: string; flaw: FlawId }[] {
  const plan = world.council!.plan;
  return flawsIn(plan, planSituation(world, plan), world.raidGround?.regard ?? {});
}

/** "Carry on": the party sent now, or at the hour chosen; the council closed. */
export function carryOn(world: World): { ok: true; waiting?: true } {
  const plan = world.council!.plan;
  delete world.council;
  if (plan.at !== undefined && plan.at > world.t) {
    world.raidDue = { plan, at: plan.at };
    return { ok: true };
  }
  // No boat alongside (the T90 UAT): they go down into one as soon as one is, rather than the council sitting on.
  if (!beginRaid(world, plan)) { world.raidDue = { plan, at: world.t }; return { ok: true, waiting: true }; }
  return { ok: true };
}

/** Give the raid up at the council. */
export function belayCouncil(world: World): void {
  delete world.council;
}
