/**
 * Our boats on the night of the cliff path (docs/design/the-cliff-path.md): the cutter's officer on the sand, and the
 * jolly boat that can make a noise farther along the shore.
 *
 * The officer has four people to land, and does not leave the beach without doing it unless he is called off or driven off.
 * - They go over the bow one at a time, three minutes each. He makes one flash to seaward from a dark lantern when she takes
 *   the sand, and two when the last is out of her.
 * - A lantern in his own sight and near him: everyone lies down by the boat, and nothing is done till it has been out of sight five
 *   minutes. The points shut in the path on either side, so the ship sees one long before he does.
 * - Three lights from the ship, danger: the same, till one light, or for twenty-five minutes.
 * - One light, come off: she shoves off with whoever is still in her. Those ashore go up with their friends.
 * - Soldiers on the sand near him, or a musket fired: off at once.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, type Pt } from "../core/relative.ts";
import { depthAt } from "../coast/coast.ts";
import { eyeOf, LANTERN_RANGE, lightClarity } from "./clarity.ts";
import { pull, type BoatOfficer } from "./boat-officer.ts";
import { boatVessel } from "./boats.ts";
import { lanternOf, NOISE_HEARD, rouse, signalSeen, type CliffSand } from "./cliff.ts";
import { errandBoat, PER_HEAD, PULL_PLAIN } from "./landing.ts";
import { fetching, sentryBy } from "./cliff-pickup.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { DT, ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** Out of sight this long, a lantern is past (s). Told to lie close, he does it at most so long (s). ESTIMATES. */
const PAST = 300, WARNED_S = 1500;
/** A lantern so near is his concern (m): a boat at work is made out from the cliff at 250 at the most, and he allows for being wrong. Farther off he goes on with his work. ESTIMATE. */
const NEAR_HIM = 700;
/** Men on the sand without a light are made out so near (m). To get her off the sand, everyone at her sides (s). ESTIMATES. */
const MEN_SEEN = 80, SHOVE_S = 45;

const dist = (a: Pt, b: Pt) => Maths.hypot(a.x - b.x, a.y - b.y);
/** The people still in her, by name. */
export function aboardHer(world: World): string[] { return world.shoreParties?.find((p) => p.id === world.service?.party && p.where === "boat")?.names ?? []; }

/** Whether her people are moving about her: at work on the beach, and not lying close. */
export function working(boat: Vessel | null, sand: CliffSand | undefined): boolean {
  const l = boat?.officer?.kind === "boat" ? boat.officer.landing : undefined;
  return !!l?.at && !sand?.close;
}

/** The officer's mind on the night, before his errand's own step; true if it is all he does this step. */
export function boatOnCliffNight(world: World, boat: Vessel, o: BoatOfficer): boolean {
  const n = world.cliff!, l = o.landing;
  if (!l || (l.how !== "land" && !n.pickup)) return false;
  if (l.stage === "embarking" || l.stage === "clearing") { delete n.sand; if (n.pickup) delete n.pickup.lay; if (n.watch) { delete n.watch.sandTold; delete n.watch.outTold; } return false; } // a fresh trip
  const b = (n.sand ??= {}), s = boat.ship, eye = { x: s.x, y: s.y, eye: eyeOf(boat, "deck") }, onSand = l.stage === "beached" || l.stage === "hauling" || l.stage === "waiting-flood";
  if (onSand && b.onSand === undefined) b.onSand = world.t;
  // What he sees: our lights, a lantern on the path, men on the sand, muskets.
  if (n.shown && world.t - n.shown.t < 1 && signalSeen(world, eye)) {
    if (n.shown.count === 1) callOff(world, b, "called"); else if (n.shown.count === 3) b.warned = world.t;
  }
  if (b.warned !== undefined && world.t - b.warned > WARNED_S) delete b.warned;
  const lantern = n.parties.some((p) => { const f = lanternOf(world, p); return f && dist(p, s) < NEAR_HIM && lightClarity(world, eye, f) > 0; });
  if (n.parties.some((p) => p.sawBoat)) callOff(world, b, "seen");
  else if (n.parties.some((p) => p.doing === "down" && dist(p, s) < (p.dark ? MEN_SEEN : 4 * MEN_SEEN))) callOff(world, b, "coming");
  if (lantern || b.warned !== undefined || (n.pickup && sentryBy(world, s))) { b.close ??= { since: world.t, last: world.t }; b.close.last = world.t; }
  else if (b.close && world.t - b.close.last > PAST) delete b.close;
  if (n.pickup) return fetching(world, boat, o, b, onSand);
  if (b.off !== undefined) return comeOff(world, boat, o, b, onSand);
  if (l.done) {
    if (b.allOut === undefined) { b.allOut = world.t; stepAshore(world, boat, world.shoreParties!.find((p) => p.id === world.service!.party)!.names ?? [], Infinity); }
    return false;
  }
  if (!b.close) { if (onSand) putAshore(world, boat, l); return false; }
  // Lying close: on the sand, nothing is done; on the water, she lies on her oars where she is.
  if (onSand) { if (l.until !== undefined) l.until += DT; return false; }
  const at = (b.close.at ??= { x: s.x, y: s.y });
  pull(world, boat, o, at, dist(at, s));
  return true;
}

function callOff(world: World, b: CliffSand, why: NonNullable<CliffSand["why"]>): void { if (b.off === undefined) { b.off = world.t; b.why = why; } }

/** One over the bow every three minutes, and up the sand with a friend. The errand's own clock says when the last is out. */
function putAshore(world: World, boat: Vessel, l: NonNullable<BoatOfficer["landing"]>): void {
  const n = world.cliff!, names = aboardHer(world);
  if (l.until === undefined) return;
  const left = Math.max(0, Math.ceil((l.until - world.t) / PER_HEAD.passengers - 1e-9)), all = world.shoreParties!.find((p) => p.id === world.service!.party)!;
  const out = all.count - left - n.landed.filter((x) => names.includes(x.who)).length;
  stepAshore(world, boat, names, out);
}

/** So many more of them on the sand, where she lies. */
function stepAshore(world: World, boat: Vessel, names: readonly string[], most: number): void {
  const n = world.cliff!, dry = names.filter((x) => !n.landed.some((y) => y.who === x));
  for (const who of dry.slice(0, Math.max(0, Math.min(dry.length, most)))) n.landed.push({ who, t: world.t, x: boat.ship.x, y: boat.ship.y });
}

/** Off the sand with whoever is in her: those ashore are ashore, and the rest go back to the ship. */
function comeOff(world: World, boat: Vessel, o: BoatOfficer, b: CliffSand, onSand: boolean): boolean {
  const n = world.cliff!, l = o.landing!, party = world.shoreParties!.find((p) => p.id === world.service!.party)!;
  if (!l.done) {
    if (!onSand) { if (l.stage !== "standing-out" && l.stage !== "shoving-off") { l.stage = "standing-out"; cut(world, b, l, []); } return false; }
    const out = n.landed.filter((x) => party.names!.includes(x.who));
    if (out.length === party.count) return false; // the last is over the bow already
    if (l.until !== undefined) l.until += DT; // nobody more goes
    const afloat = l.dry === undefined && depthAt(world, boat.ship) > boat.cls.hull.draught;
    if (world.t - b.off! < SHOVE_S || !afloat) return false;
    if (out.length) { party.names = party.names!.filter((x) => !out.some((y) => y.who === x)); party.count = party.names.length; }
    l.stage = "shoving-off";
    cut(world, b, l, out.map((x) => x.who));
    delete l.until;
  }
  return false;
}

/** The friends wait so long before they show their light again (s). ESTIMATE. */
const SHOWN_AGAIN = 1200;
/** The errand broken off: what her officer will report; and the friends go up with whoever is ashore, and come down no more tonight. */
function cut(world: World, b: CliffSand, l: NonNullable<BoatOfficer["landing"]>, out: string[]): void {
  l.gaveUp = true;
  l.cut = { why: b.why!, out };
  for (const lt of world.lanterns ?? []) {
    if (out.length) { lt.met ??= world.t; continue; }
    // Nobody landed: if they are still there they show their light again, as at first, when they see nobody about.
    delete lt.answered; delete lt.answer; delete lt.watch;
    lt.looked = world.t;
    lt.hushed = Math.max(lt.hushed ?? 0, world.t + SHOWN_AGAIN);
  }
}

/** How long the jolly boat is getting to her place off the point (s): four oars, not muffled. */
export const pullTo = (world: World, to: Pt): number => dist(world.cliff!.decoy, to) / (PULL_PLAIN * 0.8);
/** Off the points, on either side: where the jolly boat makes her noise. */
export const NOISY: Record<"east" | "west", Pt> = { west: { x: -1300, y: 650 }, east: { x: 1400, y: 650 } };
/** The noise lasts so long (s): a blue light, muskets, men shouting. */
const NOISE_S = 600;

export type DecoyAnswer = "away" | "at once" | "on her way" | "back" | "no boat";
/** The jolly boat sent along the shore: to lie there till a light is shown her (`ready`), or to make her noise as soon as she is there. */
export function sendDecoy(world: World, side: "east" | "west" | undefined, ready: boolean): DecoyAnswer {
  const c = world.cliff!.decoy;
  if (c.stage === "noise" || c.stage === "back") return "back";
  if (c.stage === "lying" && (!side || side === c.side) && !ready) { makeNoise(world); return "at once"; }
  const on = c.stage === "going";
  if (side) c.side = side;
  c.to = { ...NOISY[c.side] };
  if (ready) delete c.noisy; else c.noisy = true;
  c.stage = "going";
  return on ? "on her way" : "away";
}
function makeNoise(world: World): void { const c = world.cliff!.decoy; c.stage = "noise"; c.until = world.t + NOISE_S; rouse(world, "noise"); }

/** One step of the jolly boat. */
export function stepDecoy(world: World): GameEvent[] {
  const c = world.cliff!.decoy, me = ours(world).ship, goal = c.stage === "back" ? me : c.to;
  const tell = (what: string, stop: boolean): GameEvent[] => [{ t: world.t, type: "CliffNight", significance: 2, data: { what, who: "first-lieutenant", stop, side: c.side } }];
  if (c.stage === "alongside") { c.x = me.x; c.y = me.y; return []; }
  if (c.stage === "noise") { if (world.t >= c.until!) c.stage = "back"; return []; }
  if (c.stage === "lying") return [];
  const d = dist(c, goal), step = PULL_PLAIN * 0.8 * DT;
  if (d > (c.stage === "back" ? 30 : step)) { c.x += ((goal.x - c.x) / d) * step; c.y += ((goal.y - c.y) / d) * step; return []; }
  if (c.stage === "back") { c.stage = "alongside"; delete c.noisy; return tell("jolly-back", false); }
  if (c.noisy) { makeNoise(world); return dist(c, me) < NOISE_HEARD * 2 ? tell("noise", true) : []; }
  c.stage = "lying";
  return [];
}

/** Called off while she is under our side, loading or just clear of it: she is told by word of mouth, and shows nobody a light. False if she is gone in. */
export function hailBack(world: World): boolean {
  const boat = errandBoat(world), o = boat?.officer?.kind === "boat" ? boat.officer : null, l = o?.landing;
  if (!l || (l.stage !== "embarking" && l.stage !== "clearing")) return false;
  const b = (world.cliff!.sand = { off: world.t, why: "hailed" as const });
  l.stage = "standing-out";
  cut(world, b, l, []);
  return true;
}

/** Lights shown toward the shore: for the boat, and for whoever on the cliff is in the arc of them. False with no light seen there to aim at. */
export function lightToShore(world: World, count: number): boolean {
  const aim = lastSeenLantern(world)?.watch?.bearing ?? (world.shorePlaces?.[0] ? bearingTo(ours(world).ship, world.shorePlaces[0]) : undefined);
  if (aim === undefined) return false;
  world.cliff!.shown = { t: world.t, count, aim };
  return true;
}
/** Whether the boat's flash to seaward is seen from our deck. */
export function flashSeen(world: World): boolean {
  const b = errandBoat(world), me = ours(world);
  return !!b && !!boatVessel(world, b.id) && lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, { x: b.ship.x, y: b.ship.y, range: LANTERN_RANGE, height: eyeOf(b, "deck") + 0.5 }) > 0;
}
