/**
 * The raid's council (docs/design/batteries.md, model 8; BA8b): opened by the order to storm a battery, with the game
 * paused. The plan as it stands, with the level's defaults; each of its items changed by number (who leads, how many,
 * where, the work, when); the flaws the officers see in it (raid.ts, `flawsIn`, by their regard); "carry on" sends
 * the party (raid-ashore.ts), now or at the hour chosen. The words are the present layer's (present/raid-words.ts).
 *
 * Differs from the plan: the boats are not an item; the party goes in the cutter, which stands for all the boats that go, and is landed
 * in one trip of them (T77's errand lands any count).
 */
import * as Maths from "../core/maths.ts";
import { REACH } from "./battery-commander.ts";
import { DAYLIGHT_LUX, luxAt, skyLight } from "../weather/light.ts";
import { batteryBears, type Battery } from "./battery.ts";
import { boatAlongside, hoistOut } from "./boats.ts";
import { carronadeIn, shipCarronade } from "./boat-guns.ts";
import { placeFor, placeOf } from "./landing.ts";
import { beginRaid, boatCarries, loadsOf, marchFor, RAID_BOAT, soundBoats, tripCarries } from "./raid-ashore.ts";
import { flawsIn, marinesAmong, MOST_ROYALISTS, OURS_WITH_THEM, type FlawId, type RaidLeader, type RaidPlan, type RaidSituation, type RaidWork } from "./raid.ts";
import { awaited, guardAdded } from "./raid-warned.ts";
import { gunsLeftBy, type GunsLeft } from "./raid-hands.ts";
import { ours, type World } from "./world.ts";

export type CouncilItem = "leader" | "men" | "place" | "work" | "when" | "royalists" | "carronade";
const COUNCIL_ITEMS: readonly CouncilItem[] = ["leader", "men", "place", "work", "when"];
/** What may be settled: with royalists aboard (the-royalists.md, R4), how many of them go; and last, whether the launch ships her carronade (boat-guns.ts): both after the others, that those may keep their numbers. */
export const councilItems = (world: World): readonly CouncilItem[] => [...COUNCIL_ITEMS, ...(world.raidGround?.royalists ? ["royalists" as const] : []), ...(soundBoats(world).some((b) => b.carronade) ? ["carronade" as const] : [])];

export interface Council {
  plan: RaidPlan;
  /** The item whose options are offered, waiting for a number. */
  asking: CouncilItem | null;
  /** He has said himself how many of ours go: they are not made up again when the royalists' number is changed. */
  menSet?: true;
  /** He says why he would land at the place that he would: as the plan is first laid before the captain, and not again (`RaidGround.placeSaid`). */
  advises?: true;
  /** He says what the launch's carronade is and what room it takes: the same, once (`RaidGround.gunSaid`). */
  gunTold?: true;
  /** What the party as it now stands would leave the ship's guns, where he has not said it yet (`RaidGround.handsSaid`; T302). */
  handsTold?: GunsLeft;
}

/** The plan laid or changed: what it would leave the guns is to be said, if it is not what he last said. */
function guns(world: World): void {
  const c = world.council!, g = world.raidGround!, left = gunsLeftBy(world, c.plan), said = left.idle.length || left.short ? `${left.idle.join()}/${left.short}` : undefined;
  delete c.handsTold;
  if (said && said !== g.handsSaid) c.handsTold = left;
  if (said) g.handsSaid = said; else delete g.handsSaid;
}

/** The seamen whom the first lieutenant sends when there are no royalists. */
const PARTY = 30;

/**
 * Those of ours who go with so many royalists: enough to make the party what it would have been without them, and never fewer than the ten; the marines as far as there is room for them beside those.
 * If it is the sergeant who leads, he is one of them.
 */
function oursWith(world: World, royalists: number, boat: string, leader: RaidLeader): { men: number; marines: number } {
  const lent = world.raidGround?.marines ?? 0, sizes = menFor(world, boat, 0), alone = Math.max(sizes[0]!, ...sizes.filter((n) => n <= PARTY));
  if (!royalists) return { men: alone, marines: lent };
  const own = Math.max(OURS_WITH_THEM, Math.min(alone + lent, boatCarries(world, boat)) - royalists), marines = Math.max(leader === "sergeant" ? Math.min(1, lent) : 0, marinesAmong(lent, own));
  return { men: own - marines, marines };
}

/** The party of ours made up again, the royalists or the leader being changed: but for the seamen, where he has said himself how many. */
function makeUp(world: World): void {
  const c = world.council!, p = c.plan, boat = p.boats[0] ?? RAID_BOAT, own = oursWith(world, p.royalists ?? 0, boat, p.leader);
  p.marines = own.marines;
  // Without them the party goes in the cutter and the launch, and no more of ours than those have room for.
  p.men = c.menSet ? Math.min(p.men, menFor(world, boat).at(-1)!) : own.men;
}

/** The royalists who may go: those aboard, and as many as fill the boats at the most. */
export const royalistsToGo = (world: World): number => Math.min(world.raidGround?.royalists ?? 0, MOST_ROYALISTS);

/** So many royalists to go, or all of them, or half: as many as may at the most; ours made up to suit. How many go. */
export function royalistsGo(world: World, said: number | "all" | "half"): number {
  const c = world.council!, aboard = world.raidGround?.royalists ?? 0, n = Math.min(said === "all" ? aboard : said === "half" ? Math.round(aboard / 2) : said, royalistsToGo(world));
  c.asking = null;
  if (n) c.plan.royalists = n;
  else delete c.plan.royalists;
  if (aboard) makeUp(world);
  guns(world);
  return n;
}

/**
 * The most of the royalists who go with ours in one trip of the boats: what the first lieutenant advises. A second trip leaves the first of them for
 * an hour on an open beach going in and the last of them for as long coming off, and costs far more than it wins (batteries.md, "Royalists in the raid").
 */
export const inOneTrip = (world: World): number => Math.max(0, Math.min(royalistsToGo(world), tripCarries(world) - OURS_WITH_THEM));

/** The launch to have her carronade in the bow, or not: the party made up again to the room that is left. As many of the royalists as went in one trip go so still; a number that he has named himself he keeps. */
export function gunGoes(world: World, on: boolean): void {
  const c = world.council!, p = c.plan, filled = p.royalists === inOneTrip(world);
  c.asking = null;
  if (on) p.carronade = true;
  else delete p.carronade;
  if (p.royalists && filled) p.royalists = inOneTrip(world);
  makeUp(world);
  guns(world);
}

/** The trips the boats make to land the party as it stands. */
export const councilTrips = (world: World, plan: RaidPlan): number => (plan.royalists ? loadsOf(world, plan).length : 1);

/** Of the royalists: all who may go; as many as go in one trip of the boats, if that is fewer; half; none. */
function royalistSizes(world: World, plan: RaidPlan): number[] {
  const all = royalistsToGo(world), room = tripCarries(world) - plan.men - plan.marines;
  return [...new Set([all, ...(room > 0 && room < all ? [room] : []), ...(all >= 30 ? [Math.round(all / 2)] : []), 0])];
}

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
  return all.slice().sort((a, b) => Maths.hypot(a.x - me.x, a.y - me.y) - Maths.hypot(b.x - me.x, b.y - me.y))[0] ?? null;
}

/**
 * The places the party may land at: the level's, with no picket on them first (raid-warned.ts), then the shortest climb. It was those out of every battery's guns first, and so the
 * strand, which cost twice the men that the cove does, and carried the battery no oftener (batteries.md, "With the coast's guns able to fire"; the user, 2026-12-29).
 */
function placesFor(world: World, b: Battery): string[] {
  const climbs = world.raidGround?.climbS ?? {};
  return Object.keys(climbs).filter((id) => placeOf(world, id)).sort((p, q) => {
    const picket = (id: string) => (world.raidGround?.warned?.picket.place === id ? 1 : 0);
    return picket(p) - picket(q) || climbs[p]! - climbs[q]!;
  });
}

/** The place he would land them at himself, and the other that the plan might have. */
export const placesHeWould = (world: World): readonly string[] => placesFor(world, (world.batteries ?? []).find((b) => b.id === world.council!.plan.battery)!);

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
  return boatAlongside(world) ?? RAID_BOAT;
}

/** The seamen offered: twenty, thirty, forty, as many as there is room for beside the marines; and all there is room for, where that is none of these. With royalists the party goes in every boat, and the marines stay in the ship if he sends seamen enough. */
function menFor(world: World, boat: string, royalists = world.council?.plan.royalists ?? 0): number[] {
  const carries = royalists ? tripCarries(world) : boatCarries(world, boat);
  const most = Math.max(0, Math.min(40, carries - (world.raidGround?.marines ?? 0)));
  return [...[20, 30, 40].filter((n) => n < most), most];
}

/**
 * Open the council on the battery named (or the nearest), with the work asked for (spike, unless "destroy"), and the
 * landing place named if the level has it (by its words as said, "cove under cape"), else the first of `placesFor`.
 */
export function openCouncil(world: World, opts: { battery?: string; work?: RaidWork; place?: string; royalists?: number | "all" | "half" } = {}): { ok: true } | { ok: false; why: "no battery" | "no ground" | "raid on" } {
  const b = batteryFor(world, opts.battery);
  if (!b) return { ok: false, why: "no battery" };
  if ((world.raid && world.raid.stage !== "over") || world.raidDue) return { ok: false, why: "raid on" };
  const places = placesFor(world, b), named = opts.place ? placeFor(world, opts.place)?.id : world.raidLevel?.toward; // where he has had her taken, if he names none now
  const place = named && places.includes(named) ? named : places[0];
  if (!place) return { ok: false, why: "no ground" };
  const boat = raidBoat(world);
  world.council = {
    plan: { battery: b.id, leader: "first-lieutenant", ...oursWith(world, 0, boat, "first-lieutenant"), boats: [boat], place, work: opts.work ?? "spike", ...(carronadeIn(world) ? { carronade: true as const } : {}) },
    asking: null,
  };
  const g = world.raidGround!;
  if (places.length > 1 && !g.placeSaid) g.placeSaid = world.council.advises = true;
  if (!g.gunSaid && councilItems(world).includes("carronade")) g.gunSaid = world.council.gunTold = true;
  if (g.royalists) royalistsGo(world, opts.royalists ?? inOneTrip(world));
  else guns(world);
  return { ok: true };
}

/** The options for an item, in the order they are offered. */
export function councilOptions(world: World, item: CouncilItem): (string | number)[] {
  const c = world.council!, b = batteryFor(world, undefined);
  switch (item) {
    case "leader": return ["first-lieutenant", "second-lieutenant", ...(world.raidGround?.marines && !world.raidGround.sergeantLost ? ["sergeant"] : [])];
    case "men": {
      const sizes = menFor(world, c.plan.boats[0] ?? RAID_BOAT), few = OURS_WITH_THEM - (c.plan.leader === "sergeant" ? 1 : 0);
      return c.plan.royalists ? [few, ...sizes] : sizes;
    }
    case "royalists": return royalistSizes(world, c.plan);
    case "place": return placesFor(world, (world.batteries ?? []).find((x) => x.id === c.plan.battery) ?? b!);
    case "work": return ["spike", "destroy"];
    case "carronade": return ["aboard", "shipped"];
    case "when": return nextDark(world) === null ? ["now"] : ["now", "dark"];
  }
}

/** A number typed at the council: an item (its options then offered), or an option of the item asked. */
export function councilPick(world: World, n: number): { asking: CouncilItem } | { set: CouncilItem } | { refused: true } {
  const c = world.council!;
  delete c.advises;
  delete c.gunTold;
  delete c.handsTold;
  if (!c.asking) {
    const item = councilItems(world)[n - 1];
    if (!item) return { refused: true };
    c.asking = item;
    return { asking: item };
  }
  const item = c.asking, value = councilOptions(world, item)[n - 1];
  if (value === undefined) return { refused: true };
  c.asking = null;
  const p = c.plan;
  if (item === "leader") { p.leader = value as RaidLeader; if (p.royalists) makeUp(world); }
  else if (item === "men") { p.men = value as RaidPlan["men"]; c.menSet = true; }
  else if (item === "royalists") royalistsGo(world, value as number);
  else if (item === "place") p.place = value as string;
  else if (item === "work") p.work = value as RaidWork;
  else if (item === "carronade") gunGoes(world, value === "shipped");
  else if (value === "now") delete p.at;
  else p.at = nextDark(world)!;
  if (item !== "royalists" && item !== "carronade") guns(world);
  return { set: item };
}

/** Whether a place lies in any battery's arc within its reach: the boats under its guns. */
export function underTheGuns(world: World, place: { x: number; y: number }): boolean {
  return (world.batteries ?? []).some((x) => batteryBears(x, place) && Maths.hypot(place.x - x.x, place.y - x.y) <= REACH);
}

/** What the beats would read of the world at the plan's hour, as the officers judge it at the council. */
export function planSituation(world: World, plan: RaidPlan): RaidSituation {
  const b = (world.batteries ?? []).find((x) => x.id === plan.battery)!, g = world.raidGround!;
  const ms = (world.epoch ?? 0) + (plan.at ?? world.t) * 1000;
  const dark = luxAt(world.origin, ms) < DAYLIGHT_LUX;
  const place = placeOf(world, plan.place)!;
  return {
    climbS: g.climbS[plan.place]!, inArc: underTheGuns(world, place), dark, moon: dark && skyLight(world.origin, ms).moon.altitude > 0,
    guard: b.gunners - b.down + guardAdded(world, b), alarmed: !!b.alarm, ...(awaited(g) ? { watchful: true } : {}), ...(g.weary ? { weary: g.weary } : {}), slackened: false, drawing: false, marchS: marchFor(g, plan.place), covered: false, boatsS: 0,
    ...(plan.royalists ? { trips: councilTrips(world, plan) } : {}),
  };
}

/** The flaws the officers see in the plan as it stands, each said by one who thinks well enough of his captain. */
export function councilFlaws(world: World): { who: string; flaw: FlawId }[] {
  const plan = world.council!.plan;
  return flawsIn(plan, planSituation(world, plan), world.raidGround?.regard ?? {});
}

/** "Carry on": the party sent now, or at the hour chosen; the council closed. */
export function carryOn(world: World): { ok: true; waiting?: true; /** The boat now being hoisted out for them. */ out?: string } {
  const plan = world.council!.plan;
  delete world.council;
  shipCarronade(world, !!plan.carronade);
  if (plan.at !== undefined && plan.at > world.t) {
    world.raidDue = { plan, at: plan.at };
    return { ok: true };
  }
  // No boat alongside (the T90 UAT): they go down into one as soon as one is, rather than the council sitting on.
  // And one is got out for them, if none is coming (the raid played on the page, 2026-12-30: told that there was none on the boat rope, she lay four hours at anchor with nobody saying more).
  if (!beginRaid(world, plan)) {
    world.raidDue = { plan, at: world.t };
    const me = ours(world), boat = plan.boats[0]!;
    return { ok: true, waiting: true, ...(!boatAlongside(world) && !me.boats.work && hoistOut(world, boat).ok ? { out: boat } : {}) };
  }
  return { ok: true };
}

/** Give the raid up at the council. */
export function belayCouncil(world: World): void {
  delete world.council;
}
