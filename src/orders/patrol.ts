/**
 * The patrol lugger (docs/design/the-patrol-lugger.md): the commander of a French armed lugger that keeps the shore by
 * night. He beats up and down it under easy sail with her lights showing, so that their own batteries know her; now and
 * then he looks into the cove, or lies by. He works from his own ship's book alone (known.ts, as every commander reads):
 * what his people have made out by the rule of sight at night, with a lookout's time to be sure of it.
 *
 * - **A light, or a sail:** he goes to look. A strange hull made out, he puts out his own lights and closes her, heaves to
 *   some three cables off and shows the private signal of the night. A light in answer brings him within hail. No
 *   answer, a wrong answer to his hail, or a vessel that makes sail from him: an enemy.
 * - **A boat:** he goes for her in silence, till his master will take the lugger no further in; within a pistol shot she is his.
 * - **What he went to look at gone:** he searches where it was, dark, some ten minutes or a quarter of an hour; then he lights
 *   up again and goes back to his beat.
 * - **An enemy:** a gun, a blue light and two rockets (the blockaders' alarm off Wilmington, Wilkinson: SOURCED for 1863;
 *   the gun and the false fire are the period's). The coast is roused: the light on the beach goes out for the night and
 *   soldiers are sent down to it. He then keeps her in sight out of gunshot, and goes for any boat he sees.
 * - **Fired on, or run at, by the sloop** he runs along the shore: eight small guns against eighteen carronades.
 *
 * All of his times and distances are ESTIMATES: no order, beat or night signal of a French coastal patrol on this coast
 * was found (the plan, "Not found"). Every chance is drawn from his own dice.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, headingToMake, type Pt } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { depthAt } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { boatOfficerOf, type Said } from "./boat-officer.ts";
import { eyeOf, LANTERN_RANGE, lightClarity, seeing, vesselTarget } from "./clarity.ts";
import { AIM_ARC, lanternLit } from "./lanterns.ts";
import { knownOf } from "./known.ts";
import { issueOrder } from "./orders.ts";
import { settle, SETTLES_S } from "./patrol-shore.ts";
import { ours, rngOf, type Vessel, type World } from "./world.ts";

export type PatrolPhase = "beat" | "looking-in" | "lying-by" | "going-to-look" | "challenging" | "hailing" | "after-boat" | "searching" | "shadowing" | "running";

/** The shore he keeps: a point on it, the way it runs (deg), and the way out to sea from it (deg). */
export interface Beat extends Pt { along: number; seaward: number }

/** What he is after: what it was when last made out, and where and when. */
export interface Quarry extends Pt { id: string; what: "light" | "hull" | "boat"; t: number }

export interface Patrol {
  kind: "patrol";
  beat: Beat;
  phase: PatrolPhase;
  since: number;
  /** The leg he is on: which way along the shore, how far past the cove it ends and how far off the shore he keeps (m), and whether he looks in on the way. */
  leg: { side: 1 | -1; to: number; off: number; lookIn: boolean };
  /** When the phase in hand is over (game s), where it has an end. */
  until?: number;
  quarry?: Quarry;
  /** Searching: the points he looks at in turn. */
  points?: Pt[];
  /** He hailed her and was satisfied, or gave her up: he does not trouble her again. */
  satisfied?: true;
  steering?: number;
  sail?: string;
  heldTo?: true;
  nextLook: number;
}

/** A lantern signal of ours or our boat's, seen by whoever lies within its range and the arc of its aim (deg true; none, all round). */
export interface Shown extends Pt { t: number; count: number; aim?: number; height: number; from: "ship" | "boat" }

/** The night's state shared between the patrol, the friends ashore, our boat and our watch (`World.patrol`). */
export interface PatrolNight {
  /** The lugger's id. */
  id: string;
  /** He has given the alarm: when, what for, and when the soldiers reach the beach. */
  roused?: { t: number; by: "ship" | "boat" | "shore"; soldiers: number; counselled?: true; /** Given too far off for us to have heard or seen it: nobody aboard knows. */ unheard?: true };
  /** An alarm that has died down: when it was given, whether soldiers are left on the beach, whether the friends have come down again since, and whether they were roused then too and are gone for good (patrol-shore.ts). */
  before?: { t: number; guard: boolean; again?: true; over?: true };
  /** The hour the friends will show their light again if the beach was not clear at the first (game s), agreed beforehand. */
  second?: number;
  /** The watch-house on the point (patrol-shore.ts). */
  house?: import("./patrol-shore.ts").WatchHouse;
  /** The places the orders give her to lie in, and whether the officers have told what each would cost (patrol-counsel.ts). */
  berths?: import("./patrol-counsel.ts").Berth[];
  berthsTold?: true;
  /** His challenge, or his hail, waiting for our answer: when it was made, and the answer he has seen or heard. */
  challenge?: { t: number; how: "lights" | "hail"; answer?: { t: number; good: boolean } };
  /** The lights shown over the side or from the boat, the last few. */
  shown: Shown[];
  /** The boat taken by him: when, and whether the passengers were in her. */
  taken?: { t: number; boat: string; laden: boolean; /** Our people saw or heard it. */ seen?: true };
  /** For the measure: how near the lugger passed the ship at the nearest (m), and when he first made out our ship and our boat. */
  nearest?: number;
  shipSeen?: number;
  boatSeen?: number;
  /** Our watch's reckoning of her (patrol-watch.ts). */
  watch?: import("./patrol-watch.ts").PatrolWatch;
  /** The passengers ashore: when, and whether the soldiers were on them. */
  landed?: { t: number; overtaken: boolean };
}

/** He looks about him this often (s). */
const LOOK_S = 10;
/** The offing he keeps, drawn for each leg (nm from the shore line). ESTIMATE. */
export const OFFING = [0.6, 1.3] as const;
/** How far past the cove a leg ends, drawn for each (nm). ESTIMATE: the user's "out of sight and back at no hour one can set a watch by". */
export const LEG = [1, 3.5] as const;
/** He looks into the cove on one pass in three, so far off its mouth (m), and lies there so long (s). ESTIMATES. */
export const LOOKS_IN = 1 / 3;
const LOOK_IN_OFF = 1000, LOOK_IN_S = [180, 420] as const;
/** At a leg's end he lies by one time in two, so long (s). ESTIMATE. */
const LIES_BY = 1 / 2, LIE_BY_S = [300, 1200] as const;
/** He heaves to this far off a strange vessel, and closes to this to hail (m). ESTIMATES. */
export const CHALLENGE_AT = 3 * CABLE, HAIL_AT = 1.2 * CABLE;
/** Drawn this much further off him than where he challenged (m), she is making off. ESTIMATE. */
const DRAWN_OFF = 2 * CABLE;
/** How long he waits for an answer to his lights, and to his hail (s). ESTIMATES. */
export const ANSWER_WITHIN = 120, HAIL_WITHIN = 90;
/** Good French satisfies him this often, poor French this often. ESTIMATES. */
export const SATISFIED = { fluent: 1 / 2, poor: 1 / 6 } as const;
/** He searches so long where he lost a thing (s). ESTIMATE. */
export const SEARCH_S = [600, 900] as const;
/** A boat within this of her is hers (m): half a pistol shot, under fifty muskets. ESTIMATE. */
export const TAKES_BOAT = 60;
/** His master will not take her in to less than this under her keel (m). ESTIMATE. */
const UNDER_KEEL = 1.5;
/** After the alarm he keeps this far from her (m), and runs if she comes nearer than the first. ESTIMATE: out of carronade shot. */
const SHADOW = [5 * CABLE, 8 * CABLE] as const;
/** The soldiers are on the beach this long after the alarm (s). ESTIMATE: turned out from Erquy, two miles and a half by the cliffs. */
export const SOLDIERS_S = [2400, 3900] as const;
/** The passengers are clear of the beach and away inland this long after they land (s). ESTIMATE. */
export const CLEAR_INLAND_S = 900;
/** He takes a fresh steer when the heading moves this far (deg). */
const STEER_STEP = 5;
const EASY = "reefed lugs", ALL = "plain sail";

export function patrolOf(v: Vessel | undefined | null): Patrol | null {
  const c = v?.officer;
  return c?.kind === "patrol" ? c : null;
}

/** The patrol lugger herself, while the level has one. */
export const patrolVessel = (world: World): Vessel | null => (world.patrol && world.ships.find((v) => v.id === world.patrol!.id)) || null;

const rad = (d: number) => (d * Math.PI) / 180;
const along = (p: Pt, deg: number, m: number): Pt => ({ x: p.x + m * Maths.sin(rad(deg)), y: p.y + m * Maths.cos(rad(deg)) });
const dist = (a: Pt, b: Pt) => Maths.hypot(a.x - b.x, a.y - b.y);
const between = (dice: { range(a: number, b: number): number }, [a, b]: readonly [number, number]) => dice.range(a, b);
/** A point on his beat: so far along the shore from the cove, so far off it (m). */
const onBeat = (b: Beat, s: number, off: number): Pt => along(along(b, b.along, s), b.seaward, off);
/** How far along the shore from the cove, and how far off it, a point lies (m). */
export function placeOnBeat(b: Beat, p: Pt): { s: number; off: number } {
  const dx = p.x - b.x, dy = p.y - b.y;
  return { s: dx * Maths.sin(rad(b.along)) + dy * Maths.cos(rad(b.along)), off: dx * Maths.sin(rad(b.seaward)) + dy * Maths.cos(rad(b.seaward)) };
}

function drawLeg(v: Vessel, world: World, side: 1 | -1): Patrol["leg"] {
  const dice = rngOf(world, v);
  return { side, to: between(dice, LEG) * NAUTICAL_MILE, off: between(dice, OFFING) * NAUTICAL_MILE, lookIn: dice.next() < LOOKS_IN };
}

/** He is given the lugger, standing along the shore on her beat, toward the cove from `side` of it. */
export function makePatrol(world: World, v: Vessel, beat: Beat, from: 1 | -1): Patrol {
  v.lights = "shown";
  v.officer = { kind: "patrol", beat, phase: "beat", since: world.t, leg: drawLeg(v, world, from === 1 ? -1 : 1), nextLook: 0 };
  world.patrol = { id: v.id, shown: [] };
  return v.officer;
}

function turnTo(world: World, c: Patrol, phase: PatrolPhase): void {
  c.phase = phase;
  c.since = world.t;
  delete c.until;
  delete c.steering;
  delete c.heldTo;
}

function carry(world: World, v: Vessel, c: Patrol, plan: string): void {
  if (c.sail === plan) return;
  c.sail = plan;
  issueOrder(world, { kind: "make-sail", preset: plan }, v);
}

/** A ship he has spoken and still makes out lies on his course: he goes a cable clear of her, by the side he is on. */
function clearOf(world: World, v: Vessel, c: Patrol, h: number): number {
  const me = ours(world), d = dist(v.ship, me.ship);
  if (!c.satisfied || d > 4 * CABLE || makesOut(world, v, me) !== "hull") return h;
  const to = bearingTo(v.ship, me.ship), off = norm180(h - to), need = (Maths.asin(Math.min(1, CABLE / Math.max(d, CABLE))) * 180) / Math.PI;
  return Math.abs(off) >= need ? h : to + (off < 0 ? -need : need);
}

/** He steers for a mark, laid off for the stream as he has known it all his life, and as near it as she will lie. */
function steerFor(world: World, v: Vessel, c: Patrol, to: Pt): void {
  delete c.heldTo;
  const s = v.ship, stream = streamAt(world, s), want = headingToMake(bearingTo(s, to), Math.max(s.u, 2 * KNOT), stream);
  const wind = world.wind.meanDir + world.wind.veer, off = norm180(want - wind), close = v.crew.weatherliness.closeHauledTwa;
  // In the dead angle he lies up on the tack nearer his mark, and goes about when the other becomes the nearer by a good deal.
  let h = want;
  if (Math.abs(off) < close) {
    const now = Math.sign(norm180(s.heading - wind)) || 1, side = Math.abs(off) < 25 && c.steering !== undefined ? now : Math.sign(off) || 1;
    h = wind + side * close;
  }
  // His own course never carries him on to the ground: out to sea first.
  if (shoalOn(world, v, h)) h = c.beat.seaward;
  h = Math.round(norm360(clearOf(world, v, c, h)));
  if (c.steering !== undefined && Math.abs(norm180(h - c.steering)) < STEER_STEP) return;
  c.steering = h;
  issueOrder(world, { kind: "steer", heading: h }, v);
}

function lieBy(world: World, v: Vessel, c: Patrol): void {
  if (c.heldTo) return;
  c.heldTo = true;
  delete c.steering;
  issueOrder(world, { kind: "heave-to" }, v);
}

const dark = (v: Vessel) => { v.lights = "darkened"; };
const lit = (v: Vessel) => { v.lights = "shown"; };

/** What his people have made out just now of a vessel in his book: her hull, or only her light; null if neither. */
function makesOut(world: World, v: Vessel, her: Vessel): "hull" | "light" | null {
  const k = knownOf(v, her.id);
  if (!k || (!k.deck && !k.masthead)) return null;
  const t = vesselTarget(her), seen = [seeing(world, v, "deck", t), seeing(world, v, "masthead", t)];
  return seen.some((s) => s.hull > 0) ? "hull" : seen.some((s) => s.light > 0) ? "light" : null;
}

/** Whether a lantern signal is seen from `at`: within its carry, the arc of its aim, and nothing between. */
export function shownSeen(world: World, at: Pt & { eye: number }, l: Shown): boolean {
  if (l.aim !== undefined && Math.abs(norm180(bearingTo(l, at) - l.aim)) > AIM_ARC) return false;
  return lightClarity(world, at, { x: l.x, y: l.y, range: LANTERN_RANGE, height: l.height }) > 0;
}

/** A light shown over our side or from our boat, kept for whoever may see it. */
export function noteShown(world: World, l: Omit<Shown, "t">): void {
  const n = world.patrol!;
  n.shown = [...n.shown.filter((x) => world.t - x.t < 60), { ...l, t: world.t }];
}

/** Whether our deck sees her lights, or her signal, from where she is. */
function deckSees(world: World, v: Vessel): boolean {
  const me = ours(world);
  return lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, { x: v.ship.x, y: v.ship.y, range: LANTERN_RANGE, height: eyeOf(v, "deck") }) > 0;
}
const relOf = (world: World, p: Pt) => norm180(bearingTo(ours(world).ship, p) - ours(world).ship.heading);
/** How far off a gun, a hail, or musketry is heard on a quiet night (m). ESTIMATES. */
const GUN_HEARD = 6 * NAUTICAL_MILE, HAIL_HEARD = 2 * CABLE, SHOTS_HEARD = 1.5 * NAUTICAL_MILE;

/** What he sees: our boat first, then our ship, then a light he cannot account for. */
function look(world: World, v: Vessel, c: Patrol): Quarry | null {
  const n = world.patrol!, me = ours(world), eye = { x: v.ship.x, y: v.ship.y, eye: eyeOf(v, "deck") };
  for (const b of world.ships.slice(1)) {
    if (!b.cls.boat || boatOfficerOf(b)?.wrecked !== undefined || !makesOut(world, v, b)) continue;
    n.boatSeen ??= world.t;
    return { id: b.id, what: "boat", x: b.ship.x, y: b.ship.y, t: world.t };
  }
  if (!c.satisfied) {
    const what = makesOut(world, v, me);
    if (what) {
      if (what === "hull") n.shipSeen ??= world.t;
      return { id: me.id, what, x: me.ship.x, y: me.ship.y, t: world.t };
    }
  }
  // A light from the ship he has spoken is hers, and nothing to look into.
  const l = n.shown.find((x) => world.t - x.t < LOOK_S && !(c.satisfied && x.from === "ship") && shownSeen(world, eye, x));
  if (l) return { id: `light:${l.from}`, what: "light", x: l.x, y: l.y, t: world.t };
  const shore = (world.lanterns ?? []).find((x) => lanternLit(x, world.t) && lightClarity(world, eye, { x: x.x, y: x.y, range: LANTERN_RANGE, height: x.height }) > 0);
  return shore ? { id: "light:shore", what: "light", x: shore.x, y: shore.y, t: world.t } : null;
}

/** The alarm: a gun, a blue light and two rockets, seen and heard for miles; the coast is roused. */
function giveAlarm(world: World, v: Vessel, by: "ship" | "boat"): Said[] {
  const n = world.patrol!;
  if (n.roused) return [];
  n.roused = { t: world.t, by, soldiers: world.t + between(rngOf(world, v), SOLDIERS_S) };
  delete n.challenge;
  lit(v);
  const heard = dist(v.ship, ours(world).ship) < GUN_HEARD;
  if (!heard) n.roused.unheard = true;
  return heard
    ? [{ type: "NightPatrol", significance: 3, data: { what: "alarm", who: "officer-of-the-watch", rel: relOf(world, v.ship), by } }] : [];
}

/** Whether the water ahead of her toward a mark is too shoal for his master. */
const shoalAhead = (world: World, v: Vessel, to: Pt): boolean =>
  [100, 200, 300].some((m) => depthAt(world, along(v.ship, bearingTo(v.ship, to), m)) < v.cls.hull.draught + UNDER_KEEL);

/** Whether a course runs her into water too shoal within a cable and a half. */
const shoalOn = (world: World, v: Vessel, heading: number): boolean =>
  [100, 200, 280].some((m) => depthAt(world, along(v.ship, heading, m)) < v.cls.hull.draught + UNDER_KEEL);

/** He loses what he was after, or finds nothing: he looks for it, dark, round where it was. */
function search(world: World, v: Vessel, c: Patrol): void {
  const q = c.quarry, dice = rngOf(world, v);
  turnTo(world, c, "searching");
  c.until = world.t + between(dice, SEARCH_S);
  dark(v);
  if (!q) return;
  c.points = [{ x: q.x, y: q.y }];
  for (let i = 0; i < 3; i++) {
    const p = along(q, dice.range(0, 360), dice.range(2, 5) * CABLE), at = placeOnBeat(c.beat, p);
    c.points.push(at.off < 700 ? along(p, c.beat.seaward, 700 - at.off) : p);
  }
}

/** Back to his beat, lit, on a leg away from where he is or on past the cove. */
function resume(world: World, v: Vessel, c: Patrol): void {
  const at = placeOnBeat(c.beat, v.ship), side = Math.abs(at.s) > LEG[1] * NAUTICAL_MILE ? (at.s > 0 ? -1 : 1) : rngOf(world, v).next() < 0.5 ? 1 : -1;
  turnTo(world, c, "beat");
  c.leg = drawLeg(v, world, side as 1 | -1);
  delete c.quarry;
  delete c.points;
  lit(v);
}

/** One look about him and what he does of it, before she is stepped; what our deck sees or hears of it is told. */
export function commandPatrol(world: World, v: Vessel): Said[] {
  const c = patrolOf(v)!, n = world.patrol;
  if (!n || world.forecast) return [];
  const me = ours(world), d = dist(v.ship, me.ship);
  n.nearest = Math.min(n.nearest ?? Infinity, d);
  if (world.t + 1e-9 < c.nextLook) return [];
  c.nextLook = world.t + LOOK_S;
  const said: Said[] = [], dice = rngOf(world, v);
  const seen = look(world, v, c);
  // The alarm given from the shore: he makes for the cove, as after his own.
  if (n.roused?.by === "shore" && c.phase !== "after-boat" && c.phase !== "running" && c.phase !== "shadowing" && c.phase !== "searching") turnTo(world, c, "shadowing");
  // Fired on, he runs for it, and gives the alarm.
  if (world.lastGun && world.t - world.lastGun.t <= LOOK_S && dist(world.lastGun, v.ship) < 2 * NAUTICAL_MILE && c.phase !== "running") {
    said.push(...giveAlarm(world, v, "ship"));
    turnTo(world, c, "running");
  }
  if (seen) {
    // A boat before all else: the lugger can take her, and cannot take the sloop.
    if (seen.what === "boat" && c.phase !== "running") {
      if (c.phase !== "after-boat") { turnTo(world, c, "after-boat"); if (!n.roused) dark(v); delete n.challenge; }
      c.quarry = seen;
    } else if (n.roused) { if (seen.id === me.id) c.quarry = seen; }
    else if (c.phase === "beat" || c.phase === "looking-in" || c.phase === "lying-by" || c.phase === "searching") {
      turnTo(world, c, "going-to-look");
      if (seen.what === "hull") dark(v);
      c.quarry = seen;
    } else if (c.phase === "going-to-look" && (seen.id === me.id || c.quarry?.what === "light")) {
      if (seen.what === "hull") dark(v);
      c.quarry = seen;
    } else if (seen.id === me.id && c.quarry) Object.assign(c.quarry, seen);
  }
  const q = c.quarry, last = q ? world.t - q.t : Infinity;
  switch (c.phase) {
    case "beat": {
      carry(world, v, c, EASY);
      const at = placeOnBeat(c.beat, v.ship);
      if (c.leg.lookIn) {
        const mouth = onBeat(c.beat, 0, LOOK_IN_OFF);
        if (Math.abs(at.s) < NAUTICAL_MILE) {
          if (dist(v.ship, mouth) > 300) { steerFor(world, v, c, mouth); break; }
          c.leg.lookIn = false;
          turnTo(world, c, "looking-in");
          c.until = world.t + between(dice, LOOK_IN_S);
          break;
        }
      }
      if (at.s * c.leg.side >= c.leg.to - 200) {
        const side = -c.leg.side as 1 | -1;
        c.leg = drawLeg(v, world, side);
        if (dice.next() < LIES_BY) { turnTo(world, c, "lying-by"); c.until = world.t + between(dice, LIE_BY_S); }
        break;
      }
      // A mile ahead of him along his line, so that he comes on to it and keeps it.
      steerFor(world, v, c, onBeat(c.beat, Math.min(at.s * c.leg.side + NAUTICAL_MILE, c.leg.to) * c.leg.side, c.leg.off));
      break;
    }
    case "looking-in":
    case "lying-by":
      lieBy(world, v, c);
      if (world.t >= c.until!) turnTo(world, c, "beat");
      break;
    case "going-to-look": {
      carry(world, v, c, ALL);
      if (last > 90 && dist(v.ship, q!) < 2 * CABLE || last > 1200) { search(world, v, c); break; }
      if (q!.what === "hull" && last <= LOOK_S && dist(v.ship, q!) <= CHALLENGE_AT) {
        // He has had one alarm of an enemy off this shore tonight, and asks no questions of a strange hull.
        if (n.before) { said.push(...giveAlarm(world, v, "ship")); turnTo(world, c, "shadowing"); break; }
        turnTo(world, c, "challenging");
        c.until = world.t + ANSWER_WITHIN;
        n.challenge = { t: world.t, how: "lights" };
        if (deckSees(world, v)) said.push({ type: "NightPatrol", significance: 3, data: { what: "challenge", who: "officer-of-the-watch", rel: relOf(world, v.ship), range: d, riding: !!me.crew.moored } });
        lieBy(world, v, c);
        break;
      }
      // A light on the shore he looks at from the cove's mouth.
      if (shoalAhead(world, v, q!)) { if (last > 60) search(world, v, c); else lieBy(world, v, c); break; }
      steerFor(world, v, c, q!);
      break;
    }
    case "challenging": {
      lieBy(world, v, c);
      const answered = n.challenge?.answer;
      if (answered) { turnTo(world, c, "hailing"); break; }
      if (makesOut(world, v, me) === null && last > 30) { delete n.challenge; search(world, v, c); break; }
      // No answer; or she draws away from him instead of giving one.
      if (world.t >= c.until! || d > CHALLENGE_AT + DRAWN_OFF) { said.push(...giveAlarm(world, v, "ship")); turnTo(world, c, "shadowing"); }
      break;
    }
    case "hailing": {
      const ch = n.challenge;
      if (ch?.how !== "hail") {
        carry(world, v, c, EASY);
        if (last > 60 && makesOut(world, v, me) === null) { delete n.challenge; search(world, v, c); break; }
        if (d > HAIL_AT) { if (world.t - c.since > 900) { said.push(...giveAlarm(world, v, "ship")); turnTo(world, c, "shadowing"); } else steerFor(world, v, c, me.ship); break; }
        n.challenge = { t: world.t, how: "hail" };
        c.until = world.t + HAIL_WITHIN;
        lieBy(world, v, c);
        said.push({ type: "NightPatrol", significance: 3, data: { what: "hail", who: "officer-of-the-watch", rel: relOf(world, v.ship) } });
        break;
      }
      lieBy(world, v, c);
      if (ch.answer?.good) {
        said.push({ type: "NightPatrol", significance: 2, data: { what: "satisfied", who: "officer-of-the-watch" } });
        delete n.challenge;
        c.satisfied = true;
        resume(world, v, c);
      } else if (ch.answer || world.t >= c.until!) { said.push(...giveAlarm(world, v, "ship")); turnTo(world, c, "shadowing"); }
      break;
    }
    case "after-boat": {
      carry(world, v, c, ALL);
      const b = world.ships.find((x) => x.id === q!.id);
      if (b && last <= LOOK_S && dist(v.ship, b.ship) <= TAKES_BOAT) { said.push(...takeBoat(world, v, b)); search(world, v, c); break; }
      if (last > 120) { if (n.roused) turnTo(world, c, "shadowing"); else search(world, v, c); break; }
      // She is in where he cannot follow: he has seen a boat of the enemy's go in, and says so with a gun.
      if (shoalAhead(world, v, q!)) { said.push(...giveAlarm(world, v, "boat")); lieBy(world, v, c); if (world.t - c.since > 900) turnTo(world, c, "shadowing"); break; }
      steerFor(world, v, c, q!);
      break;
    }
    case "searching": {
      carry(world, v, c, EASY);
      if (world.t >= c.until!) { if (n.roused) turnTo(world, c, "shadowing"); else resume(world, v, c); break; }
      const p = c.points?.[0];
      if (!p || shoalAhead(world, v, p)) { c.points = c.points?.slice(1); if (!c.points?.length) lieBy(world, v, c); break; }
      if (dist(v.ship, p) < CABLE) { c.points = c.points!.slice(1); break; }
      steerFor(world, v, c, p);
      break;
    }
    case "shadowing": {
      // Nothing seen of her for so long, he takes her to be gone, and goes back to his beat.
      if (world.t - Math.max(q?.t ?? 0, c.since) > SETTLES_S) { settle(world); resume(world, v, c); break; }
      lit(v);
      carry(world, v, c, ALL);
      // Off the cove, or off the sloop while he has her: near enough to see a boat go by, and out of her shot.
      const known = q?.id === me.id && last < 900, at = placeOnBeat(c.beat, v.ship);
      if (known && dist(v.ship, q!) < SHADOW[0]) { steerFor(world, v, c, along(v.ship, bearingTo(q!, v.ship), NAUTICAL_MILE)); break; }
      if (known && dist(v.ship, q!) > SHADOW[1]) { steerFor(world, v, c, q!); break; }
      if (!known && Maths.hypot(at.s, at.off - LOOK_IN_OFF) > 600) { steerFor(world, v, c, onBeat(c.beat, 0, LOOK_IN_OFF)); break; }
      lieBy(world, v, c);
      break;
    }
    case "running": {
      carry(world, v, c, ALL);
      const at = placeOnBeat(c.beat, v.ship), away = placeOnBeat(c.beat, me.ship).s > at.s ? -1 : 1;
      if (d > 2.5 * NAUTICAL_MILE) { lieBy(world, v, c); if (world.t - c.since > 1800) turnTo(world, c, "shadowing"); break; }
      steerFor(world, v, c, onBeat(c.beat, at.s + away * 2 * NAUTICAL_MILE, Math.max(1400, Math.min(at.off, 3000))));
      break;
    }
  }
  return said;
}

/** Our boat under her guns at half a pistol shot: she is taken, and whoever is in her. */
function takeBoat(world: World, v: Vessel, b: Vessel): Said[] {
  const n = world.patrol!, o = boatOfficerOf(b), me = ours(world);
  const party = world.shoreParties?.find((p) => p.where === "boat" && p.boat === b.id);
  n.taken = { t: world.t, boat: b.id, laden: !!party };
  if (o) o.wrecked = world.t; // she is out of our hands
  const near = dist(b.ship, me.ship) < SHOTS_HEARD;
  if (o && near) o.wreckTold = world.t;
  if (near) n.taken.seen = true;
  return [
    ...(near ? [{ type: "NightPatrol", significance: 3 as const, data: { what: "boat-taken", who: "officer-of-the-watch", rel: relOf(world, b.ship) } }] : []),
    ...giveAlarm(world, v, "boat"),
  ];
}

const DOING: Record<PatrolPhase, string> = {
  beat: "on her beat", "looking-in": "looking into the cove", "lying-by": "lying by", "going-to-look": "going to look", challenging: "challenging", hailing: "closing to hail",
  "after-boat": "after the boat", searching: "searching", shadowing: "shadowing", running: "running",
};
/** What her commander is about, for the god view: the phase, what he is after, and her lights. */
export function patrolDoing(world: World, v: Vessel): string {
  const c = patrolOf(v)!, q = c.phase === "going-to-look" ? c.quarry : undefined;
  return `${DOING[c.phase]}${q ? ` at a ${q.what === "light" ? "light" : "sail"}` : ""}; ${v.lights === "darkened" ? "dark" : "lit"}${world.patrol?.roused ? "; the coast roused" : ""}`;
}
