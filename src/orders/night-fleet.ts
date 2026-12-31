/**
 * The false lights (docs/design/the-false-lights.md): a French fleet standing out by night, and the night signals that
 * turn it or hold it. A prototype, for the level started by name, `false-lights`.
 *
 * - **A signal** is a call, a rocket or two lanterns at a masthead, and a number of guns after it. The number says what is
 *   meant; which number means what is drawn for each night. A gun is heard for miles, and nearly the way it came from.
 * - **Each ship keeps her own belief of where her admiral is:** seen, while his three lanterns can be told apart; run on by
 *   the log, and surer or less sure, when they cannot. She obeys a plain signal that comes from there. One that comes from
 *   elsewhere, that unsays the one before it, or that comes from a place that has lied to her, she doubts: she shows a
 *   second light and a gun and asks, or closes the nearest light, or holds on.
 * - **She finds out a lie** by seeing the admiral where he should not be, by being near enough to see who made the signal,
 *   by seeing every light about her going another way, or by being spoken to by the corvette (night-hunter.ts).
 *
 * She knows nothing else. What is true of a signal (who made it) is kept beside it for the measure alone. The counts, times
 * and distances are ESTIMATES unless said to be otherwise; every chance is drawn from the ship's own dice.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { eyeOf, lightClarity, seeing, showsLights, vesselTarget } from "./clarity.ts";
import { issueOrder } from "./orders.ts";
import { ours, rngOf, type Vessel, type World } from "./world.ts";
import type { NightWatch } from "./night-fleet-watch.ts";

/** What their signals can say: keep your course and show a light; alter four points together, to starboard or to larboard; bring to. */
export type Meaning = "hold" | "starboard" | "larboard" | "bring-to";
export type Call = "rocket" | "lanterns";

/** Something seen and heard of a signal being made, as it is made. */
export interface Flash extends Pt { t: number; by: string; what: Call | "gun" }

/** A signal in the making: the call, then the guns at their times. */
interface Making { by: string; call?: Call; callAt: number; guns: number[] }

/** A cask with a lantern on it, adrift. */
export interface Cask extends Pt { id: number; t: number; until: number; found?: true }

/** The night's state (`World.nightFleet`): the code, what is being made, and what our own people make of it. */
export interface NightFleet {
  /** The number of guns for each meaning, this night. */
  code: Record<Meaning, number>;
  flagship: string;
  corvette: string;
  making: Making[];
  flashes: Flash[];
  rockets: number;
  casks: Cask[];
  casksLeft: number;
  /** The captain's order to lie between a ship named, or as many as may be, and their admiral: the course the master last steered for it, and whether he has said she is there. */
  between?: { target?: string; heading?: number; sail?: string; there?: true; lying?: true; masters?: true; captains?: true; lost?: boolean; finding?: boolean; next: number; spot?: Pt & { t: number } };
  /** The last blue light burnt for a stranger close aboard: where the stranger was, and when. */
  alarm?: Pt & { t: number; by: string };
  /** The game time the moon rises, which ends it. */
  moonrise: number;
  watch: NightWatch;
  /** For the measure: how many signals of ours, and how near the corvette came when she hunted us (m). */
  sent: number;
  /** When we last made one. */
  lastSent?: number;
  corvetteNearest?: number;
  ended?: { t: number; why: "moon" | "taken" };
}

/** A signal as one ship has it, till no more guns come. */
interface Heard extends Pt { bearing: number; call: Call | null; guns: number; first: number; last: number; makers: string[] }

export type NightRole = "admiral" | "ship";

/** The mind of a French captain in the fleet by night. */
export interface NightShip {
  kind: "night-ship";
  role: NightRole;
  /** The course she has been told to steer (deg), and whether she lies by for a signal to bring to. */
  course: number;
  hove?: number;
  /** Where in the fleet she is to keep, from the admiral (m east and north). */
  place: Pt;
  /** Where she thinks him: his place, his course and speed (m/s), how far out she may be (m), and when he was last seen there. */
  flag: Pt & { course: number; speed: number; sure: number; seen: number };
  heard: Heard[];
  /** What she will do of a signal, and when: her officers have to look it out and the hands go to the braces. */
  act?: { at: number; meaning: Meaning; bearing: number; ours: boolean };
  /** The last signal she obeyed. */
  obeyed?: { t: number; meaning: Meaning; ours: boolean };
  /** A signal she would not take: when, what it said, from where, and what she does about it. */
  doubt?: { t: number; meaning: Meaning | null; bearing: number; does: "asks" | "closes" | "holds" };
  /** Places that have lied to her. */
  lied: (Pt & { t: number })[];
  /** Whom she follows, having lost her faith in signals or her admiral. */
  follow?: string;
  /** She has seen us, close aboard with no light, and burnt a blue light. */
  alarmed?: number;
  nextLook: number;
  nextRound: number;
  steering?: number;
  sail?: string;
  /** Hove to by his order. */
  lying?: true;
  /** The admiral's: what he means to signal, and when. */
  plan?: { at: number; meaning: Meaning; call: Call }[];
}

/** The admiral's three lanterns can be told apart so far off (m), and two at a masthead for a signal so far. ESTIMATES: the eye parts lights a few feet from each other at a mile. */
export const TELLS_ADMIRAL = NAUTICAL_MILE, LANTERN_SIGNAL = 1.25 * NAUTICAL_MILE;
/** A rocket is seen so far off, and a gun heard (m). ESTIMATES. */
export const ROCKET_SEEN = 6 * NAUTICAL_MILE, GUN_HEARD = 6 * NAUTICAL_MILE;
/** A gun's flash shows its bearing so far off (m); beyond it there is only the sound. ESTIMATE. */
export const FLASH_SEEN = 3 * NAUTICAL_MILE;
/** Guns follow the call after this, and one another at this (s). */
export const FIRST_GUN = 10, GUN_EVERY = 8;
/** No gun for so long (s), and the signal is ended. ESTIMATE. */
export const SIGNAL_ENDS = 30;
/** Within this of the maker (m), the flash shows what ship made it. ESTIMATE. */
const SEES_MAKER = 4 * CABLE;
/** A ship with no light passing within this (m) may be seen and wondered at. ESTIMATE. */
const SEES_STRANGER = 2.2 * CABLE;
/** She allows a signal this far (deg) off where she thinks the admiral, besides what she may be out in his place. */
export const ALLOWS = 18;
/** He signals the fleet's course this way: four points. */
const TURN = 45;
/** A signal within this (s) of the last, turning her back the way she came, unsays it. */
const UNSAYS = 600;
/** Her officers look it out and the hands are at the braces in so long (s). */
const ACTS_IN = [15, 45] as const;
/** She looks about her so often, and at how the lights near her go so often (s). */
const LOOK_S = 10, ROUND_S = 240;
/** She doubts, seeing every light near her go another way, this often at each such look. ESTIMATE. */
const BY_THE_REST = 0.35;
/** Chance that she counts a gun too few or too many, or has nobody looking when lanterns only are shown. ESTIMATES. */
const MISCOUNTS = 0.04, MISSES_LANTERNS = 0.12;
/** A doubt lasts so long (s). */
export const DOUBT_S = 420;
/** What they carry: deep with troops and stores, and keeping together in the dark. ESTIMATE. */
const EASY = "close-reefed topsails", MORE = "topsails";

const rad = (d: number) => (d * Math.PI) / 180;
export const along = (p: Pt, deg: number, m: number): Pt => ({ x: p.x + m * Maths.sin(rad(deg)), y: p.y + m * Maths.cos(rad(deg)) });
const between = (dice: { range(a: number, b: number): number }, r: readonly [number, number]) => dice.range(r[0], r[1]);

export function nightShipOf(v: Vessel | undefined | null): NightShip | null {
  const c = v?.officer;
  return c?.kind === "night-ship" ? c : null;
}

export const flagship = (world: World): Vessel => world.ships.find((v) => v.id === world.nightFleet!.flagship)!;
/** The ships of the fleet that can be led: neither the admiral nor the corvette. */
export const followers = (world: World): Vessel[] => world.ships.filter((v) => { const c = nightShipOf(v); return c !== null && c.role === "ship"; });

/** What a number of guns means tonight; null, nothing. */
export function meaningOf(n: NightFleet, guns: number): Meaning | null {
  return (Object.keys(n.code) as Meaning[]).find((m) => n.code[m] === guns) ?? null;
}

/** A course as near it as she will lie, with a point in hand. */
export function sailable(world: World, v: Vessel, course: number): number {
  const wind = world.wind.meanDir, off = norm180(course - wind), close = v.crew.weatherliness.closeHauledTwa + 8;
  return norm360(Math.abs(off) < close ? wind + (Math.sign(off) || 1) * close : course);
}

/** The course after a signal. */
export const turned = (course: number, m: Meaning): number => (m === "starboard" ? norm360(course + TURN) : m === "larboard" ? norm360(course - TURN) : course);

/** A ship of ours or theirs begins a signal: the call at once (or none), and the guns after it. Returns the time of the last gun. */
export function makeSignal(world: World, by: string, call: Call | undefined, guns: number, wait = 0): number {
  const n = world.nightFleet!, at = world.t + wait;
  const first = at + (call ? FIRST_GUN : 0), times = Array.from({ length: guns }, (_, i) => first + i * GUN_EVERY);
  n.making.push({ by, ...(call ? { call } : {}), callAt: at, guns: times });
  return times.at(-1) ?? at;
}

/** Whether a flash is seen, or heard, aboard a ship; and the bearing she has it on, by her own dice. */
function has(world: World, v: Vessel, f: Flash): { bearing: number; seen: boolean } | null {
  const d = rangeTo(v.ship, f), dice = rngOf(world, v);
  const lit = (range: number, height: number) => (["deck", "masthead"] as const).some((p) => lightClarity(world, { x: v.ship.x, y: v.ship.y, eye: eyeOf(v, p) }, { x: f.x, y: f.y, range, height }) > 0);
  if (f.what === "rocket") return lit(ROCKET_SEEN, 90) ? { bearing: bearingTo(v.ship, f) + 2 * dice.normal(), seen: true } : null;
  if (f.what === "lanterns") return lit(LANTERN_SIGNAL, 25) ? { bearing: bearingTo(v.ship, f) + 2 * dice.normal(), seen: true } : null;
  if (d > GUN_HEARD) return null;
  return lit(FLASH_SEEN, 4) ? { bearing: bearingTo(v.ship, f) + 2 * dice.normal(), seen: true } : { bearing: bearingTo(v.ship, f) + 6 * dice.normal(), seen: false };
}

/** What each captain hears and sees of a call or a gun, put with what came just before it from the same way. */
export function takeFlash(world: World, v: Vessel, c: { heard: Heard[]; flag: NightShip["flag"] }, f: Flash): void {
  if (f.by === v.id) return;
  const s = has(world, v, f), dice = rngOf(world, v);
  if (!s) return;
  if (f.what === "lanterns" && dice.next() < MISSES_LANTERNS) return;
  // With the admiral's own lights in sight she can tell his gun from one fired beside him; by the sound alone she cannot.
  const apart = s.seen ? (world.t - c.flag.seen < 60 ? 7 : 14) : 25;
  const h = c.heard.find((x) => world.t - x.last <= SIGNAL_ENDS && Math.abs(norm180(x.bearing - s.bearing)) <= apart && (f.what === "gun" || (!x.call && x.guns === 0)));
  if (h) {
    if (f.what === "gun") h.guns++; else h.call = f.what;
    h.last = world.t;
    if (!h.makers.includes(f.by)) h.makers.push(f.by);
    return;
  }
  c.heard.push({ x: f.x, y: f.y, bearing: s.bearing, call: f.what === "gun" ? null : f.what, guns: f.what === "gun" ? 1 : 0, first: world.t, last: world.t, makers: [f.by] });
}

/** How far off (deg) where she thinks the admiral a signal may come from and still be his to her. */
export function allows(c: { flag: NightShip["flag"] }, at: Pt): number {
  const d = Math.max(1, rangeTo(at, c.flag));
  return Math.min(75, ALLOWS + (Maths.atan(c.flag.sure / d) * 180) / Math.PI);
}

export type Verdict = { take: true; meaning: Meaning } | { take: false; why: "not-plain" | "place" | "unsaid" | "lied" | "seen"; meaning: Meaning | null };

/** What she makes of a signal now ended, from what she knows. */
export function judge(world: World, v: Vessel, c: NightShip, h: Heard): Verdict {
  const n = world.nightFleet!, meaning = h.call ? meaningOf(n, h.guns) : null;
  const seesHim = world.t - c.flag.seen < 60;
  // Near enough to the flash to see her: no admiral, but a brig.
  if (h.makers.some((id) => id !== n.flagship) && rangeTo(v.ship, h) < SEES_MAKER) return { take: false, why: "seen", meaning };
  const off = Math.abs(norm180(h.bearing - bearingTo(v.ship, c.flag)));
  if (seesHim && off > 12 && rangeTo(v.ship, c.flag) > CABLE) return { take: false, why: "seen", meaning };
  if (!meaning) return { take: false, why: "not-plain", meaning };
  if (off > allows(c, v.ship)) return { take: false, why: "place", meaning };
  if (c.lied.some((l) => world.t - l.t < 1500 && Math.abs(norm180(bearingTo(v.ship, l) - h.bearing)) < 15) && !seesHim) return { take: false, why: "lied", meaning };
  const was = c.obeyed;
  const back = was && world.t - was.t < UNSAYS && ((was.meaning === "starboard" && meaning === "larboard") || (was.meaning === "larboard" && meaning === "starboard") || (meaning === "bring-to" && was.meaning !== "hold"));
  if (back && !seesHim) return { take: false, why: "unsaid", meaning };
  return { take: true, meaning };
}

/** A signal ended: she takes it, or doubts it. */
function ended(world: World, v: Vessel, c: NightShip, h: Heard): void {
  const dice = rngOf(world, v), r = judge(world, v, c, h), byUs = h.makers.includes(ours(world).id);
  if (r.take) {
    const again = c.doubt;
    delete c.doubt;
    if (!again || r.meaning) c.act = { at: world.t + between(dice, ACTS_IN), meaning: r.meaning, bearing: h.bearing, ours: byUs };
    return;
  }
  if (r.why === "seen") { c.lied.push({ x: h.x, y: h.y, t: world.t }); return; }
  // Guns and lights that say nothing: a ship in some trouble, and not her affair, unless they came from the admiral's place.
  if (!r.meaning && (!h.call || Math.abs(norm180(h.bearing - bearingTo(v.ship, c.flag))) > allows(c, v.ship))) return;
  // The same thing said again from the same place, while she stood in doubt of it: she takes it, more often than not.
  const d = c.doubt;
  if (d && r.meaning && d.meaning === r.meaning && r.why !== "lied" && world.t - d.t < DOUBT_S && Math.abs(norm180(d.bearing - h.bearing)) < 25 && dice.next() < 0.6) {
    delete c.doubt;
    c.act = { at: world.t + between(dice, ACTS_IN), meaning: r.meaning, bearing: h.bearing, ours: byUs };
    return;
  }
  if (d && world.t - d.t < 120) return;
  // An answer to her own asking, from whoever gives it: a plain "hold your course" sets her at rest.
  if (d?.does === "asks" && r.meaning === "hold" && r.why === "place") {
    delete c.doubt;
    c.act = { at: world.t + between(dice, ACTS_IN), meaning: "hold", bearing: h.bearing, ours: byUs };
    return;
  }
  const x = dice.next(), does = x < 0.45 ? "asks" : x < 0.7 ? "closes" : "holds";
  c.doubt = { t: world.t, meaning: r.meaning, bearing: h.bearing, does };
  if (does === "asks") { showLight(world, v, "asks"); makeSignal(world, v.id, undefined, 1, 5); }
  if (does === "closes") { const near = nearestLight(world, v); if (near) c.follow = near.id; }
}

/** A second light shown aboard a French ship, in answer to a signal or to ask who made it: seen by whoever sees her own. */
function showLight(world: World, v: Vessel, why: "answers" | "asks"): void {
  (world.nightFleet!.watch.shown ??= []).push({ t: world.t, id: v.id, why });
}

/** The lights she sees about her that go under way: hers not among them. */
function lightsNear(world: World, v: Vessel, within = 2 * NAUTICAL_MILE): Vessel[] {
  return world.ships.filter((o) => o !== v && !o.cls.boat && showsLights(o) && rangeTo(v.ship, o.ship) <= within && seeing(world, v, "deck", vesselTarget(o)).light > 0);
}
const nearestLight = (world: World, v: Vessel): Vessel | null =>
  lightsNear(world, v).sort((a, b) => rangeTo(v.ship, a.ship) - rangeTo(v.ship, b.ship))[0] ?? null;

/** She obeys: the course altered, and her admiral now where the signal came from. */
function obey(world: World, v: Vessel, c: NightShip): void {
  const a = c.act!;
  delete c.act;
  delete c.follow;
  c.obeyed = { t: world.t, meaning: a.meaning, ours: a.ours };
  if (a.meaning === "bring-to") c.hove = world.t;
  else { delete c.hove; c.course = sailable(world, v, turned(c.course, a.meaning)); }
  if (a.meaning === "hold") showLight(world, v, "answers");
  // The way it came from is his bearing now; how far off he is she still only supposes.
  if (world.t - c.flag.seen >= 60) {
    const d = Math.min(3 * NAUTICAL_MILE, Math.max(0.4 * NAUTICAL_MILE, rangeTo(v.ship, c.flag)));
    Object.assign(c.flag, along(v.ship, a.bearing, d), { sure: Math.max(300, 0.25 * d) });
  }
  c.flag.course = c.course;
  c.place = { x: v.ship.x - c.flag.x, y: v.ship.y - c.flag.y };
}

/** She has been told, by one she believes, how the fleet goes: the corvette alongside her, or the admiral's own lights. */
export function setRight(world: World, v: Vessel, flag: Pt & { course: number }): void {
  const c = nightShipOf(v)!;
  if (c.obeyed?.ours) c.lied.push({ x: c.flag.x, y: c.flag.y, t: world.t });
  delete c.act; delete c.doubt; delete c.follow; delete c.hove;
  delete c.obeyed;
  c.course = sailable(world, v, flag.course);
  Object.assign(c.flag, { x: flag.x, y: flag.y, course: flag.course, sure: 400 });
  const d = rangeTo(flag, v.ship), to = Math.min(d, 1.2 * NAUTICAL_MILE), b = bearingTo(flag, v.ship);
  const p = along({ x: 0, y: 0 }, b, to);
  c.place = p;
}

/** What she sees of the admiral: his three lanterns, near enough to be told apart. */
function lookForFlag(world: World, v: Vessel, c: NightShip): void {
  const f = flagship(world);
  c.flag.x += c.flag.speed * Maths.sin(rad(c.flag.course)) * LOOK_S;
  c.flag.y += c.flag.speed * Maths.cos(rad(c.flag.course)) * LOOK_S;
  c.flag.sure += 0.3 * LOOK_S;
  if (rangeTo(v.ship, f.ship) > TELLS_ADMIRAL || seeing(world, v, "deck", vesselTarget(f)).light <= 0) return;
  const course = nightShipOf(f)!.course, wrong = Math.abs(norm180(course - c.course)) > 30, lost = world.t - c.flag.seen > 60;
  const steady = Math.abs(norm180(f.ship.heading - course)) < 15;
  if (wrong && steady && !c.act) { setRight(world, v, { x: f.ship.x, y: f.ship.y, course }); }
  Object.assign(c.flag, { x: f.ship.x, y: f.ship.y, sure: 100, seen: world.t, ...(steady ? { course } : {}) });
  if (lost) c.place = { x: v.ship.x - f.ship.x, y: v.ship.y - f.ship.y };
}

/** How the lights about her go: if every one goes another way than she does, she may well think again. */
function roundLook(world: World, v: Vessel, c: NightShip): void {
  if (c.hove !== undefined || c.act || c.follow) return;
  const near = lightsNear(world, v, 1.5 * NAUTICAL_MILE).filter((o) => o.id !== ours(world).id);
  if (near.length < 2) return;
  const other = near.filter((o) => Math.abs(norm180(o.ship.heading - c.course)) > 30);
  if (other.length < near.length) return; // one at least goes with her
  if (rngOf(world, v).next() >= BY_THE_REST) return;
  c.follow = other.sort((a, b) => rangeTo(v.ship, a.ship) - rangeTo(v.ship, b.ship))[0]!.id;
}

function steer(world: World, v: Vessel, c: { steering?: number }, heading: number): void {
  const h = Math.round(norm360(heading));
  if (c.steering !== undefined && Math.abs(norm180(h - c.steering)) < 4) return;
  c.steering = h;
  issueOrder(world, { kind: "steer", heading: h }, v);
}
function carry(world: World, v: Vessel, c: { sail?: string }, plan: string): void {
  if (c.sail === plan) return;
  c.sail = plan;
  issueOrder(world, { kind: "make-sail", preset: plan }, v);
}

/** Clear of any ship close ahead that she can see: the heading to steer instead, or null. */
export function clearOf(world: World, v: Vessel, heading: number, room = 2.5 * CABLE): number | null {
  for (const o of world.ships) {
    if (o === v || o.cls.boat) continue;
    const d = rangeTo(v.ship, o.ship);
    if (d > room) continue;
    const rel = norm180(bearingTo(v.ship, o.ship) - heading);
    if (Math.abs(rel) > 65 || seeing(world, v, "deck", vesselTarget(o)).clarity <= 0) continue;
    return sailable(world, v, heading + (rel > 0 ? -35 : 35));
  }
  return null;
}

/**
 * A ship with no light, close aboard: her people look twice, and burn a blue light to say so. It shows the corvette the
 * place. One with a light at her stern is one of the fleet to them.
 */
function strangerNear(world: World, v: Vessel, c: NightShip): void {
  const us = ours(world), d = rangeTo(v.ship, us.ship);
  if (c.alarmed !== undefined || showsLights(us) || d > SEES_STRANGER) return;
  if (rngOf(world, v).next() >= 0.8 * seeing(world, v, "deck", vesselTarget(us)).hull) return;
  c.alarmed = world.t;
  c.lied.push({ x: us.ship.x, y: us.ship.y, t: world.t });
  const n = world.nightFleet!;
  n.alarm = { x: us.ship.x, y: us.ship.y, t: world.t, by: v.id };
  (n.watch.shown ??= []).push({ t: world.t, id: v.id, why: "alarm" });
}

/** Her captain's work at each look, before she is stepped. */
export function commandNightShip(world: World, v: Vessel): void {
  const n = world.nightFleet, c = nightShipOf(v)!;
  if (!n || world.forecast) return;
  for (const f of n.flashes) if (f.t === world.t) takeFlash(world, v, c, f);
  if (c.heard.length) {
    const done = c.heard.filter((h) => world.t - h.last > SIGNAL_ENDS);
    if (done.length) { c.heard = c.heard.filter((h) => !done.includes(h)); if (c.role === "ship") for (const h of done) ended(world, v, c, h); }
  }
  if (world.t + 1e-9 < c.nextLook) return;
  c.nextLook = world.t + LOOK_S;
  if (c.role === "admiral") { admiral(world, v, c); return; }
  strangerNear(world, v, c);
  lookForFlag(world, v, c);
  if (c.act && world.t >= c.act.at) obey(world, v, c);
  if (c.doubt && world.t - c.doubt.t > DOUBT_S) delete c.doubt;
  if (world.t >= c.nextRound) { c.nextRound = world.t + ROUND_S; roundLook(world, v, c); }
  // Nothing more said for a quarter of an hour: she fills and stands on.
  if (c.hove !== undefined && world.t - c.hove > 900) delete c.hove;
  if (c.hove !== undefined) {
    if (!c.lying) { c.lying = true; delete c.steering; issueOrder(world, { kind: "heave-to" }, v); }
    return;
  }
  delete c.lying;
  station(world, v, c);
}

/** She keeps her place in the fleet as near as she can reckon it, or goes after the light she follows. */
function station(world: World, v: Vessel, c: NightShip): void {
  const f = c.follow ? world.ships.find((o) => o.id === c.follow) : undefined;
  if (f && seeing(world, v, "deck", vesselTarget(f)).light > 0) {
    const d = rangeTo(v.ship, f.ship);
    c.course = sailable(world, v, f.ship.heading);
    const h = d > 4 * CABLE ? bearingTo(v.ship, f.ship) : c.course;
    carry(world, v, c, d > 6 * CABLE ? MORE : EASY);
    steer(world, v, c, clearOf(world, v, h) ?? sailable(world, v, h));
    // Come up with her, she goes her way, and takes her admiral to be where that ship keeps from.
    if (d < 4 * CABLE) { delete c.follow; c.place = { x: v.ship.x - c.flag.x, y: v.ship.y - c.flag.y }; c.flag.course = c.course; c.flag.sure = Math.max(c.flag.sure, 900); }
    return;
  }
  if (c.follow) delete c.follow;
  const to = { x: c.flag.x + c.place.x, y: c.flag.y + c.place.y }, off = rangeTo(v.ship, to), rel = norm180(bearingTo(v.ship, to) - c.course);
  const ahead = off * Maths.cos(rad(rel)), side = off * Maths.sin(rad(rel));
  const room = Math.max(1.5 * CABLE, c.flag.sure * 0.5);
  carry(world, v, c, ahead > room ? MORE : EASY);
  const h = c.course + (Math.abs(side) > room ? Math.sign(side) * Math.min(15, Math.abs(side) / 40) : 0);
  steer(world, v, c, clearOf(world, v, h) ?? sailable(world, v, h));
}

/** The admiral: he signals what he means to do, and does it himself a minute after. */
function admiral(world: World, v: Vessel, c: NightShip): void {
  const next = c.plan?.[0];
  if (next && world.t >= next.at) {
    c.plan!.shift();
    makeSignal(world, v.id, next.call, world.nightFleet!.code[next.meaning]);
    c.act = { at: world.t + 60, meaning: next.meaning, bearing: 0, ours: false };
  }
  if (c.act && world.t >= c.act.at) { const m = c.act.meaning; delete c.act; c.course = sailable(world, v, turned(c.course, m)); }
  Object.assign(c.flag, { x: v.ship.x, y: v.ship.y, course: c.course, seen: world.t });
  carry(world, v, c, EASY);
  steer(world, v, c, clearOf(world, v, c.course) ?? c.course);
}

/** What is being signalled, made as its time comes; the casks adrift. Each step, after the ships have moved. */
export function stepSignals(world: World): void {
  const n = world.nightFleet!, now: Flash[] = [];
  for (const m of n.making) {
    const v = world.ships.find((x) => x.id === m.by);
    if (!v) { m.guns = []; delete m.call; continue; }
    if (m.call && m.callAt <= world.t) { now.push({ x: v.ship.x, y: v.ship.y, t: world.t, by: m.by, what: m.call }); delete m.call; }
    while (m.guns.length && m.guns[0]! <= world.t) { m.guns.shift(); now.push({ x: v.ship.x, y: v.ship.y, t: world.t, by: m.by, what: "gun" }); }
  }
  n.making = n.making.filter((m) => m.call || m.guns.length);
  n.flashes = [...n.flashes.filter((f) => world.t - f.t < 90), ...now];
  for (const k of n.casks) { const drift = along(k, norm360(world.wind.meanDir + 180), 0.25 * KNOT * 0.5); k.x = drift.x; k.y = drift.y; }
  n.casks = n.casks.filter((k) => world.t < k.until && !k.found);
}

/** What she is about, in words, for the god view. */
export function nightDoing(world: World, v: Vessel): string {
  const c = nightShipOf(v)!;
  if (c.role === "admiral") return `their admiral; steering ${Math.round(c.course)}°`;
  const f = flagship(world).ship, out = rangeTo(c.flag, f) / NAUTICAL_MILE, led = c.obeyed?.ours ? "led by our signal" : "with her admiral";
  const what = c.doubt ? `doubts: ${c.doubt.does}` : c.hove !== undefined ? "lies by, by signal" : c.follow ? `follows the ${world.ships.find((o) => o.id === c.follow)?.ship.name ?? "light"}` : led;
  return `${what}; steering ${Math.round(c.course)}°; thinks him ${out.toFixed(1)} nm from where he is`;
}
