/**
 * Lanterns on the cliff path while the boat is on the sand (docs/design/the-cliff-path.md; a prototype, in the level
 * `cliff-path` alone, `World.cliff`): the people who walk the path above the cove by night, what they see, and what they do.
 *
 * The path runs along the top of the shore, behind the head of the beach. Three kinds of party walk it:
 * - **the round** (`round`): four men and one lantern, between the watch-house on the east point and a post to the
 *   westward, back and forth all night, at a stroll;
 * - **an officer going to see that the posts are awake** (`officer`): on one night in two, once, from the westward, with one
 *   lantern or two, and quicker. One in three covers his light as he nears the cove, to take the watch-house by surprise;
 * - **a company sent to the cove** (`company`): on one night in two, within the hour after the friends' light has first been
 *   shown, because somebody ashore has seen it and told. Thirty men, two or three lanterns. Three in four cover the lanterns
 *   as they near the cove; all come down on to the sand.
 *
 * What they see is by the one rule of sight (clarity.ts, with night-sight.ts): the boat from above, a light shown toward
 * the beach. What our own people know of them is another file's (cliff-watch.ts). All the figures are ESTIMATES: no source was
 * found for the hours, the pace or the numbers of a night round on that coast. They were set before anything was played.
 */
import * as Maths from "../core/maths.ts";
import { chartedDepth, tideHeight } from "../coast/coast.ts";
import { shoreLine } from "../coast/fixture-bay.ts";
import { bearingTo, type Pt } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { eyeOf, lightClarity, seeingFrom, vesselTarget } from "./clarity.ts";
import { AIM_ARC } from "./lanterns.ts";
import { soldiersDown } from "./cliff-pickup.ts";
import { DT, ours, seedFor, type Vessel, type World } from "./world.ts";

export type PartyKind = "round" | "officer" | "company";
export interface CliffParty extends Pt {
  id: string;
  kind: PartyKind;
  men: number;
  lanterns: number;
  /** Where he turns or stops, along the path (m east): he walks from one to the other. */
  from: number;
  to: number;
  /** When he next sets out (game s), and how fast he walks (m/s). */
  starts: number;
  pace: number;
  /**
   * `waiting` at a post; `walking` the path; `to-beach`, going on to the head of the beach and down; `down`, on the sand;
   * `drawn`, gone to a noise along the shore; `gone`, done with for the night.
   */
  doing: "waiting" | "walking" | "to-beach" | "down" | "drawn" | "gone";
  /** How long he rests at each end (s), where the night's watch sets it (cliff-pickup.ts). */
  rest?: readonly [number, number];
  /** Whether he covers his lanterns as he nears the cove, and whether they are covered now. */
  covers?: true;
  dark?: true;
  /** On the sand since (s). */
  downAt?: number;
  /** A light seen off the beach that he has made up his mind about (s): he does not think of it again for a while. */
  thought?: number;
  /** The noise he last made up his mind about (when it ends): he does not think of the same one twice. */
  heard?: number;
  /** Come to where the noise was, and looking about since (s). */
  looks?: number;
  /** Out on the path at some time tonight; when he went down on to the sand (s); drawn off by a noise: for the letter afterwards. */
  walked?: true;
  wentDown?: number;
  wasDrawn?: true;
  /** He has seen the boat. */
  sawBoat?: true;
}

/** A passenger over the bow: who, when, and where he stepped on to the sand. */
export interface Landed extends Pt { who: string; t: number; taken?: true }

/** The jolly boat, sent along the shore to make a noise there. */
export interface Decoy extends Pt { side: "east" | "west"; stage: "alongside" | "going" | "lying" | "noise" | "back"; to: Pt; noisy?: true; until?: number }

export interface CliffNight {
  parties: CliffParty[];
  decoy: Decoy;
  landed: Landed[];
  /** The coast roused: when, by what, and when more soldiers can be at the cove. */
  roused?: { t: number; by: "boat" | "noise"; soldiers: number };
  /** A light shown from the ship toward the shore: when, how many, and the way it was aimed (deg). */
  shown?: { t: number; count: number; aim: number };
  /** Musketry on the beach that carries to the ship. */
  shots?: number;
  /** Men of the boat's hit. */
  hurt: number;
  boatTaken?: true;
  sand?: CliffSand;
  watch?: import("./cliff-watch.ts").CliffWatch;
  /** The pickup on a roused coast: the boat fetches people off, and does not land them (cliff-pickup.ts). */
  pickup?: import("./cliff-pickup.ts").PickupNight;
}
/** What the boat's officer has in his head on the beach (cliff-boat.ts). */
export interface CliffSand {
  /** Lying close since, when he last had cause to, and where she lies on her oars if she is not on the sand. */
  close?: { since: number; last: number; at?: Pt };
  /** Told by three lights to lie close: when. */
  warned?: number;
  /** Coming off with whoever is in her: since when. */
  off?: number;
  why?: "hailed" | "called" | "seen" | "coming";
  /** Whether his own signals have been made: that she is on the sand, and that all are out of her. */
  onSand?: number;
  allOut?: number;
}

const at = (x: number): Pt => ({ x, y: shoreLine(x) - 700 });
/** The post to the westward, and the watch-house's door on the east point's root (m east). */
export const WEST_POST = -2600, EAST_POST = 900;
/** Where the path down to the sand leaves it (m east), and where the head of the beach is (m north). */
export const WAY_DOWN = -150, BEACH_HEAD = -650;
/** Lanterns are covered from here (m east), by the root of the west point, four cables from the way down; so often by a company, and by an officer. */
const COVERS = -900, COMPANY_COVERS = 3 / 4, OFFICER_COVERS = 1 / 3;
export const PACE: Record<PartyKind, number> = { round: 0.8, officer: 0.95, company: 1.1 };
/** On the sand, and running at a boat seen (m/s). */
const SAND_PACE = 0.9, RUNS = 2.2;
/** They wade so far out past the water's edge, and take her with their hands from so near (m). */
const WADES = 30, TAKES = 10;
/** A horn lantern with a candle in it, carried (m): a mile and a half. */
export const HAND_LANTERN = 1.5 * NAUTICAL_MILE;
/** The round rests at each post so long (s). */
const RESTS = [1200, 2400] as const;
/** So often an officer goes round, and a company is sent; and the longest after the friends' light first shows that each sets out (s). */
const OFFICER_NIGHTS = 1 / 2, COMPANY_NIGHTS = 1 / 2, TOLD_AFTER = 3600, OFFICER_BY = 7200;
/** A light seen close off the beach is taken for a fisherman's as often as not: else he goes down to look. Thought of again after so long (s). */
const GOES_DOWN = 1 / 2, THINKS_AGAIN = 900;
/** A party that finds nothing on the beach stays so long (s): one that looks in, and a company that has been told. */
const LOOKS_FOR = 420, COMPANY_STAYS = 3600;
/** A noise of musketry along the shore is heard so far (m). A company goes to it so often, on the path; and so often, once its lanterns are covered. */
export const NOISE_HEARD = 1.5 * NAUTICAL_MILE;
const COMPANY_GOES = 3 / 4, COMPANY_GOES_LATE = 1 / 4;
/** Drawn to a noise, he goes at a trot (m/s), and looks about there so long (s). */
const TROTS = 1.8, FINDS_NOTHING = 900;
/** The coast roused, more soldiers are at the cove so long after (s): the patrol lugger's figures. */
const MORE_S = [2400, 3900] as const;
/** On foot in the dark up the sand (m/s), and clear of the beach so long after that (s). */
const UP_THE_SAND = 0.9, CLEAR_AFTER = 180;
/** A passenger on the sand or just off it when soldiers come down is taken so often. */
const TAKEN = 1 / 2;
/** Muskets by night at a boat: fired so often (s); the chance that a volley hits one of her people, within so many metres. */
const VOLLEY_S = 20, HITS: readonly (readonly [number, number])[] = [[50, 0.5], [100, 0.2], [200, 0.05]];

const dice = (world: World, key: string) => new Rng(seedFor(world.rng, `cliff:${key}`));
const dist = (a: Pt, b: Pt) => Maths.hypot(a.x - b.x, a.y - b.y);

/** The night's people, drawn as it begins: `lightFrom` is when the friends' light first shows. */
export function drawCliff(world: World, lightFrom: number): CliffParty[] {
  const d = dice(world, "night"), east = d.next() < 0.5, x = east ? EAST_POST : WEST_POST;
  const out: CliffParty[] = [{ id: "round", kind: "round", men: 4, lanterns: 1, from: x, to: east ? WEST_POST : EAST_POST, starts: world.t + d.range(0, 3000), pace: PACE.round, doing: "waiting", ...at(x) }];
  const officer = d.next() < OFFICER_NIGHTS, whenO = lightFrom + d.range(0, OFFICER_BY), lamps = d.next() < 0.5 ? 1 : 2;
  const company = d.next() < COMPANY_NIGHTS, whenC = lightFrom + d.range(0, TOLD_AFTER), many = d.next() < 0.5 ? 2 : 3;
  const hidesO = d.next() < OFFICER_COVERS, hidesC = d.next() < COMPANY_COVERS;
  if (officer) out.push({ id: "officer", kind: "officer", men: 3, lanterns: lamps, from: WEST_POST, to: EAST_POST, starts: whenO, pace: PACE.officer, doing: "waiting", ...(hidesO ? { covers: true as const } : {}), ...at(WEST_POST) });
  if (company) out.push({ id: "company", kind: "company", men: 30, lanterns: many, from: WEST_POST, to: WAY_DOWN, starts: whenC, pace: PACE.company, doing: "waiting", ...(hidesC ? { covers: true as const } : {}), ...at(WEST_POST) });
  return out;
}

/** How high the ground stands above the water there now (m). */
export const groundAt = (world: World, p: Pt): number => -chartedDepth(world, p) - tideHeight(world, world.t, p);
/** The party's lantern as a light, or null if none shows: out on the path or the sand, and uncovered. */
export function lanternOf(world: World, p: CliffParty): (Pt & { range: number; height: number }) | null {
  return p.dark || p.doing === "waiting" || p.doing === "gone" ? null : { x: p.x, y: p.y, range: HAND_LANTERN, height: groundAt(world, p) + 1.2 };
}
const eyeOn = (world: World, p: CliffParty) => ({ x: p.x, y: p.y, eye: groundAt(world, p) + 1.6 });

/** Whether a party makes out the boat herself: people working about her show at a boat's range, and lying close at less. */
function seesBoat(world: World, p: CliffParty, boat: Vessel, working: boolean): boolean {
  const t = vesselTarget(boat);
  return seeingFrom(world, eyeOn(world, p), { ...t, night: { boat: true, still: !working && t.night?.boat === true && !!t.night.still } }).hull > 0;
}

/** One step of the people ashore. `boat` is ours if she is about the beach, and `working` whether her people are moving about. */
export function stepParties(world: World, boat: Vessel | null, working: boolean): void {
  const n = world.cliff!;
  for (const p of n.parties) {
    if (p.doing === "gone") continue;
    if (p.doing === "waiting") { if (world.t < p.starts) continue; p.doing = "walking"; p.walked = true; }
    walk(world, p, boat);
    if (p.doing === "walking") { hearNoise(world, p); seeLight(world, p); }
    if (Math.floor(world.t) === world.t && boat && !p.sawBoat && dist(p, boat.ship) < 400 && seesBoat(world, p, boat, working)) sees(world, p);
    if (p.sawBoat && boat) fires(world, p, boat);
  }
}

function toward(p: CliffParty, to: Pt, speed: number): boolean {
  const d = dist(p, to), step = speed * DT;
  if (d <= step) { p.x = to.x; p.y = to.y; return true; }
  p.x += ((to.x - p.x) / d) * step; p.y += ((to.y - p.y) / d) * step;
  return false;
}

function walk(world: World, p: CliffParty, boat: Vessel | null): void {
  const n = world.cliff!;
  switch (p.doing) {
    case "walking": case "to-beach": case "drawn": {
      const goal = p.doing === "to-beach" ? WAY_DOWN : p.doing === "drawn" ? n.decoy.to.x : p.to, speed = p.doing === "drawn" ? TROTS : p.pace, way = Math.sign(goal - p.x);
      const x = Math.abs(goal - p.x) <= speed * DT ? goal : p.x + way * speed * DT;
      Object.assign(p, at(x));
      if (p.covers && p.doing === "walking" && x >= COVERS) p.dark = true;
      if (x !== goal) return;
      if (p.doing === "to-beach" || (p.kind === "company" && p.doing === "walking")) goDown(world, p);
      else if (p.doing === "walking" && p.kind === "round") { [p.from, p.to] = [p.to, p.from]; p.doing = "waiting"; p.starts = world.t + dice(world, `rest:${Math.round(world.t)}`).range(...(p.rest ?? RESTS)); }
      else if (p.doing === "walking") p.doing = "gone"; // into the watch-house for the night
      else if (p.doing === "drawn") {
        // Nothing there but the sea: he looks about, and goes back to what he was at.
        p.looks ??= world.t;
        if (world.t - p.looks > FINDS_NOTHING) { delete p.looks; p.doing = "walking"; }
      }
      return;
    }
    case "down": {
      // Down on to the sand; then to the boat if he has seen her, else down to the water's edge, and along it.
      const edge = { x: 0, y: -50 * tideHeight(world, world.t, p) - 10 };
      if (boat && p.sawBoat && p.kind === "company") { toward(p, boat.ship, RUNS); p.y = Math.min(p.y, edge.y + WADES); return; }
      if (p.y > BEACH_HEAD - 1 || toward(p, { x: WAY_DOWN, y: BEACH_HEAD }, SAND_PACE)) if (dist(p, edge) > 20) toward(p, edge, SAND_PACE);
      if (world.t - p.downAt! > (p.kind === "company" ? COMPANY_STAYS : LOOKS_FOR) && !p.sawBoat) {
        if (p.kind === "company") p.doing = "gone"; else { Object.assign(p, at(WAY_DOWN)); p.doing = "walking"; }
        delete p.downAt;
      }
    }
  }
}

/** He goes down on to the beach. Friends and passengers not yet clear of it are taken, or not. */
function goDown(world: World, p: CliffParty): void {
  p.doing = "down";
  p.downAt = world.t;
  p.wentDown ??= world.t;
  const n = world.cliff!;
  if (n.pickup) { if (p.kind === "company") soldiersDown(world); return; }
  // The friends cover their light and lie among the rocks while a round looks in; for a company they are gone for the night.
  for (const l of world.lanterns ?? []) if (p.kind === "company") l.met ??= world.t; else l.hushed = world.t + LOOKS_FOR + 600;
  if (p.kind !== "company") return;
  const d = dice(world, `taken:${Math.round(world.t)}`);
  for (const who of n.landed) if (!who.taken && world.t < clearAt(who) && d.next() < TAKEN) { who.taken = true; n.shots = world.t; }
}
/** From the water's edge now to the top of the beach and clear of it, on foot (s). */
export const offTheSand = (world: World): number => Math.max(0, -50 * tideHeight(world, world.t, { x: 0, y: BEACH_HEAD }) - BEACH_HEAD) / UP_THE_SAND + CLEAR_AFTER;
/** When a passenger is off the sand and away inland. */
export const clearAt = (l: Landed): number => l.t + Math.max(0, l.y - BEACH_HEAD) / UP_THE_SAND + CLEAR_AFTER;

/** A noise of fighting along the shore: he goes to it, or holds to what he was sent for. */
function hearNoise(world: World, p: CliffParty): void {
  const n = world.cliff!, c = n.decoy;
  if (c.stage !== "noise" || p.heard === c.until || dist(p, c) > NOISE_HEARD) return;
  p.heard = c.until!;
  if (p.kind === "company" && dice(world, `drawn:${Math.round(world.t)}`).next() >= (p.dark ? COMPANY_GOES_LATE : COMPANY_GOES)) return;
  p.doing = "drawn";
  p.wasDrawn = true;
  delete p.dark;
}

/** A light shown toward the beach, seen from the cliff: a fisherman's, or a reason to go down and look. */
function seeLight(world: World, p: CliffParty): void {
  const s = world.cliff!.shown;
  if (!s || world.t - s.t > 5 || p.kind === "company" || (p.thought !== undefined && world.t - p.thought < THINKS_AGAIN)) return;
  if (!signalSeen(world, eyeOn(world, p))) return;
  p.thought = world.t;
  if (dice(world, `light:${p.id}:${Math.round(world.t)}`).next() < GOES_DOWN) p.doing = "to-beach";
}
/** Whether the ship's signal toward the shore is seen from there: in the arc of its aim, and within its carry. */
export function signalSeen(world: World, eye: Pt & { eye: number }): boolean {
  const s = world.cliff!.shown, me = ours(world);
  if (!s || Math.abs(norm180(bearingTo(me.ship, eye) - s.aim)) > AIM_ARC) return false;
  return lightClarity(world, eye, { x: me.ship.x, y: me.ship.y, range: 2.5 * NAUTICAL_MILE, height: eyeOf(me, "deck") }) > 0;
}

/** He has seen the boat: a musket fired, and the coast roused. */
function sees(world: World, p: CliffParty): void {
  p.sawBoat = true;
  world.cliff!.shots = world.t;
  rouse(world, "boat");
  if (p.kind === "company" && p.doing !== "down") p.doing = "to-beach";
}
export function rouse(world: World, by: "boat" | "noise"): void {
  const n = world.cliff!;
  n.roused ??= { t: world.t, by, soldiers: world.t + dice(world, `more:${Math.round(world.t)}`).range(...(n.pickup?.watch.more ?? MORE_S)) };
}

/** Muskets at the boat while she is in sight of him; and the boat taken, if a company reaches her on the sand. */
function fires(world: World, p: CliffParty, boat: Vessel): void {
  const n = world.cliff!, d = dist(p, boat.ship);
  if (p.kind === "company" && d < TAKES && boat.officer?.kind === "boat" && boat.officer.landing?.at && !n.boatTaken) { n.boatTaken = true; n.shots = world.t; return; }
  if (world.t % VOLLEY_S >= DT || d > 200) return;
  n.shots = world.t;
  const odds = HITS.find(([m]) => d <= m)?.[1] ?? 0;
  if (dice(world, `volley:${p.id}:${Math.round(world.t)}`).next() < odds * Math.min(1, p.men / 10)) n.hurt++;
}
