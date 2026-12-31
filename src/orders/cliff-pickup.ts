/**
 * The pickup on a coast the week has roused (docs/design/the-pickup-watched.md; a prototype, in the level `pickup-watched`
 * alone, `CliffNight.pickup`): how many soldiers are about the cove for so much alarm at Erquy, what the four people hidden
 * there would sensibly do, and the boat's officer fetching them off the sand. The parties on the path walk, see and fire as in
 * cliff.ts, and our people watch them as in cliff-watch.ts.
 *
 * All the figures are ESTIMATES, each chosen for what the officer commanding the district would do with the men he has. They
 * were set before anything was played or measured, and none was changed for what the measuring showed.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, type Pt } from "../core/relative.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { shoreLine } from "../coast/fixture-bay.ts";
import { pull, type BoatOfficer } from "./boat-officer.ts";
import { BEACH_HEAD, EAST_POST, lanternOf, PACE, rouse, WAY_DOWN, WEST_POST, type CliffParty, type CliffSand } from "./cliff.ts";
import { eyeOf, lightClarity, seeingFrom, vesselTarget } from "./clarity.ts";
import { errandBoat, PER_HEAD } from "./landing.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { GROUP_EVERY } from "./lanterns.ts";
import { coveWatch, ROUSED, UNEASY, type CoveWatch } from "./cove-watch.ts";
import { DT, ours, seedFor, type GameEvent, type Vessel, type World } from "./world.ts";

/** A sergeant and eleven men at the head of the beach, with a fire till they lie down to sleep. */
export interface Picket extends Pt { men: number; /** When the fire is let die (s). */ fireOut: number; /** Where in his walk the sentry on the sand was at the game's beginning (m along it, there and back). */ beat: number; roused?: true; drawn?: number }

/** The people to be fetched, together: `hidden` among the rocks, `coming` down the sand, `flat` on it, `at-boat`, or `back` to the rocks. */
export interface Waiting extends Pt {
  doing: "hidden" | "coming" | "flat" | "at-boat" | "back";
  /** Safe in the ship, and in the boat now, by name; and taken by the soldiers. */
  saved: string[];
  inBoat: string[];
  taken: string[];
  /** Lying flat since a lantern was last in sight (s). */
  flatAt?: number;
  /** The showings of their light that nobody answered, as far as they have been counted. */
  showings: number;
}

export interface PickupNight {
  attention: number;
  watch: CoveWatch;
  picket?: Picket;
  people: Waiting;
  /** When day broke with the boat still in (s). */
  day?: number;
  /** When a company was sent for, because of the light (s). */
  sent?: number;
  /** The soldiers who come after a shot are on their way. */
  coming?: true;
  told?: { fire?: true; fireOut?: true; signs?: true };
  /** How often the boat's officer has lain still for a lantern with his boat on the sand, this trip; and whether he does now. */
  lay?: { times: number; now?: true };
}

/** Where they lie: among the rocks at the head of the beach, on the side away from the path down. */
export const ROCKS: Pt = { x: 160, y: -675 };
/** The picket's place, by the path down to the sand. */
const hut = (): Pt => ({ x: WAY_DOWN - 20, y: -690 }); // a function: cliff.ts and this file import each other
const PICKET_MEN = 12, COMPANY_MEN = 30;
/** The fire is let die between half past nine and half past eleven (s after 08:00). */
const FIRE_OUT = [13.5 * 3600, 15.5 * 3600] as const;
/** A small fire on the ground is seen so far (m), as a hand lantern is. */
const FIRE_SEEN = 2 * NAUTICAL_MILE;
/** The fire out, they wait so long before they dare a light (s), screened from the land; and then show it at every other time. */
const DARES = 1200;
/** On foot in the dark down the sand and up it (m/s). A lantern in sight within so far (m) sends them flat, till it has been gone so long (s). */
const SAND = 0.9, NEAR_THEM = 500, FLAT_FOR = 120;
/** Soldiers on the sand are made out so near without a light (m). At the boat within so far (m). */
const MEN_SEEN = 80, AT_BOAT = 25;
/** The sand of the cove, end to end (m east and west of its middle): the sentry on it walks it all, there and back. */
const SAND_END = 700;
/** So far up from the water he walks (m). */
const ABOVE_WATER = 5;
/** A sentry over a sleeping picket: once a minute he looks out over the beach, this often to any purpose; and hears people working at a boat within so far (m), this often. */
const LOOKS = 1 / 3, HEARS = 200, HEARD = 1 / 6;
/** The picket is under arms and running so long after its sentry calls (s). */
const TURNS_OUT = 60;
/** So long from the tale of a light being told to a company setting out (s), by men two miles off. */
const SENT_AFTER = [600, 1800] as const;
/** Caught on the open sand by soldiers, each is taken so often. The rocks searched after an alarm, they are found so often, all together. */
const TAKEN = 1 / 2, FOUND = 1 / 5;
/** The boat gone without them, they show their light again so long after (s). */
const SHOWN_AGAIN = 1200;
const SHOVE_S = 45;

const dice = (world: World, key: string) => new Rng(seedFor(world.rng, `pickup:${key}`));
const dist = (a: Pt, b: Pt) => Maths.hypot(a.x - b.x, a.y - b.y);
const names = (world: World) => world.shoreParties!.find((p) => p.id === world.service!.party)!.names!;

/** The night's people for so much alarm, drawn as it begins. */
export function drawPickup(world: World, attention: number): { parties: CliffParty[]; pickup: PickupNight } {
  const d = dice(world, "night"), watch = coveWatch(attention), length = EAST_POST - WEST_POST, parties: CliffParty[] = [];
  // Set going evenly along the path, as an officer would post them, and each a little out of his time.
  const first = d.next();
  for (let i = 0; i < watch.rounds; i++) {
    const s = ((first + i / watch.rounds) % 1) * 2 * length, east = s < length, x = east ? WEST_POST + s : EAST_POST - (s - length);
    parties.push({ id: i ? `round-${i + 1}` : "round", kind: "round", men: watch.men, lanterns: 1, from: east ? WEST_POST : EAST_POST, to: east ? EAST_POST : WEST_POST, starts: world.t + d.range(0, 300), pace: PACE.round, doing: "walking", walked: true, rest: watch.rest, x, y: shoreLine(x) - 700 });
  }
  const picket = d.next() < watch.picket, fireOut = d.range(...FIRE_OUT);
  return { parties, pickup: { attention, watch, ...(picket ? { picket: { ...hut(), men: PICKET_MEN, fireOut, beat: dice(world, "beat").next() * 4 * SAND_END } } : {}), people: { ...ROCKS, doing: "hidden", saved: [], inBoat: [], taken: [], showings: 0 } } };
}

/** The picket's fire, as a light: while it burns, and they are by it. */
export function fireOf(world: World): (Pt & { height: number; range: number }) | null {
  const p = world.cliff?.pickup?.picket;
  return p && !p.roused && world.t < p.fireOut ? { x: p.x, y: p.y, height: 9, range: FIRE_SEEN } : null;
}

/** Each step: the picket, the friends' light, those who tell of it, the soldiers after a shot, and the four people. */
export function stepPickup(world: World): void {
  const n = world.cliff!, k = n.pickup!, boat = errandBoat(world), l = boatOfficerOf(boat)?.landing;
  if (!world.service?.ended) {
    if (Math.floor(world.t) === world.t) { theirLight(world, k); soldiersAfter(world, k); if (Math.round(world.t) % 60 === 0) sentries(world, k, l?.at ? boat : null); }
    people(world, k, l?.at && !n.sand?.off ? boat : null);
  }
}
/** What the deck is told of it, once a second. */
export const stepPickupWatch = (world: World): GameEvent[] => told(world, world.cliff!.pickup!);

/** They show no light with men awake at the head of the beach, and are sparing of it with men asleep there. Each showing left unanswered may be told of. */
function theirLight(world: World, k: PickupNight): void {
  const l = world.lanterns?.[0], p = k.people;
  if (!l || l.met !== undefined) return;
  const cover = (until: number) => { l.hushed = Math.max(l.hushed ?? 0, until); };
  if (world.cliff!.parties.some((x) => x.doing === "down")) cover(world.t + SHOWN_AGAIN);
  if (k.picket && !k.picket.roused && world.t < k.picket.fireOut + DARES) cover(k.picket.fireOut + DARES);
  if (world.t < l.from || l.answered !== undefined) return;
  const group = Math.floor((world.t - l.from) / GROUP_EVERY), into = world.t - l.from - group * GROUP_EVERY;
  if (k.picket && group % 2 === 1 && into < 1) cover(world.t + 60);
  if (into !== 30 || (l.hushed !== undefined && l.hushed > world.t - 30)) return;
  p.showings++;
  const d = dice(world, `showing:${p.showings}`);
  if (k.sent !== undefined || d.next() >= k.watch.told) return;
  k.sent = world.t + d.range(...SENT_AFTER);
  const covers = d.next() < 3 / 4;
  world.cliff!.parties.push({ id: "company", kind: "company", men: COMPANY_MEN, lanterns: d.next() < 0.5 ? 2 : 3, from: WEST_POST, to: WAY_DOWN, starts: k.sent, pace: PACE.company, doing: "waiting", ...(covers ? { covers: true as const } : {}), x: WEST_POST, y: shoreLine(WEST_POST) - 700 });
}

/** A shot fired, or a noise made: those who come are at the cove when the coast has had time to send them. */
function soldiersAfter(world: World, k: PickupNight): void {
  const n = world.cliff!;
  if (!n.roused || k.coming || world.t < n.roused.soldiers - 600) return;
  k.coming = true;
  // The last ten minutes of their way, at the double.
  const pace = 1.8, x = WAY_DOWN - pace * 600;
  n.parties.push({ id: "after", kind: "company", men: COMPANY_MEN, lanterns: 3, from: WEST_POST, to: WAY_DOWN, starts: world.t, pace, doing: "walking", walked: true, x, y: shoreLine(x) - 700 });
}

/**
 * The sentry at the water's edge (the-pickup-watched.md, "The sentry put right"): where he is now, on his walk from one end
 * of the sand to the other and back, following the tide. He carries no light. Null with no picket, or the picket roused.
 */
export function beachSentry(world: World): Pt | null {
  const p = world.cliff?.pickup?.picket;
  if (!p || p.roused) return null;
  const s = (p.beat + PACE.round * world.t) % (4 * SAND_END), x = s < 2 * SAND_END ? s - SAND_END : 3 * SAND_END - s;
  return { x, y: -50 * tideHeight(world, world.t, { x, y: BEACH_HEAD }) - ABOVE_WATER };
}
/** The walk that has him at an easting now, and going east (for tests). */
export const beatAt = (world: World, x: number): number => (((x + SAND_END - PACE.round * world.t) % (4 * SAND_END)) + 4 * SAND_END) % (4 * SAND_END);
/** Whether he is near enough to be made out by somebody on the sand. */
export const sentryBy = (world: World, at: Pt): boolean => { const s = beachSentry(world); return s !== null && dist(s, at) < MEN_SEEN; };

/** The picket's two sentries, once a minute: one over the sleeping men, whom the fire blinds while it burns, and one at the water's edge. */
function sentries(world: World, k: PickupNight, boat: Vessel | null): void {
  const p = k.picket;
  if (!p || p.roused || !boat) return;
  if (world.t >= p.fireOut) sentry(world, k, boat, { x: p.x, y: p.y, eye: 11 }, "sentry");
  const s = beachSentry(world);
  if (s) sentry(world, k, boat, { ...s, eye: 2 }, "beach");
}
/** One of them: he sees her, or hears people at work at her, and calls the picket out. */
function sentry(world: World, k: PickupNight, boat: Vessel, at: Pt & { eye: number }, key: string): void {
  const p = k.picket!, n = world.cliff!, d = dice(world, `${key}:${Math.round(world.t)}`), t = vesselTarget(boat), busy = !n.sand?.close;
  const sees = seeingFrom(world, at, { ...t, night: { boat: true, still: !busy } }).hull > 0;
  if (!(sees && d.next() < LOOKS) && !(busy && dist(at, boat.ship) < HEARS && d.next() < HEARD)) return;
  p.roused = true;
  n.shots = world.t;
  rouse(world, "boat");
  n.parties.push({ id: "picket", kind: "company", men: p.men, lanterns: 1, from: WAY_DOWN - 1, to: WAY_DOWN, starts: world.t + TURNS_OUT, pace: PACE.company, doing: "waiting", dark: true, sawBoat: true, x: WAY_DOWN - 1, y: shoreLine(WAY_DOWN) - 700 });
}

/** What the four do: they come down when the boat is on the sand and nobody is by, lie flat for a lantern, and run for whichever is nearer when soldiers come. */
function people(world: World, k: PickupNight, boat: Vessel | null): void {
  const p = k.people, n = world.cliff!, eye = { x: p.x, y: p.y, eye: Math.max(1, -depthAt(world, p)) + 1.6 };
  const down = n.parties.filter((x) => x.doing === "down" && dist(x, p) < (x.dark ? MEN_SEEN : 6 * MEN_SEEN));
  const lantern = n.parties.some((x) => { const f = lanternOf(world, x); return f !== null && dist(x, p) < NEAR_THEM && lightClarity(world, eye, f) > 0; });
  const walk = (to: Pt, speed: number) => { const d = dist(p, to), s = speed * DT; if (d <= s) { p.x = to.x; p.y = to.y; return true; } p.x += ((to.x - p.x) / d) * s; p.y += ((to.y - p.y) / d) * s; return false; };
  if (p.doing === "at-boat") { if (!boat) p.doing = "back"; return; }
  if (down.length && p.doing !== "hidden") {
    const nearest = Math.min(...down.map((x) => dist(x, p)));
    if (boat && dist(p, boat.ship) < nearest) { if (dist(p, boat.ship) < AT_BOAT || walk(boat.ship, 2 * SAND)) arrive(world, p); return; }
    p.doing = "back";
  }
  if (p.doing === "back") { if (walk(ROCKS, down.length ? 2 * SAND : SAND)) p.doing = "hidden"; else if (boat && !down.length && !lantern) p.doing = "coming"; return; }
  if (lantern || sentryBy(world, p)) p.flatAt = world.t;
  const quiet = !down.length && (p.flatAt === undefined || world.t - p.flatAt > FLAT_FOR);
  if (p.doing === "hidden") { if (boat && quiet && !(fireOf(world))) p.doing = "coming"; return; }
  if (!boat) { p.doing = "back"; return; }
  if (!quiet) { p.doing = "flat"; return; }
  p.doing = "coming";
  if (dist(p, boat.ship) < AT_BOAT || walk(boat.ship, SAND)) arrive(world, p);
}
/** At the water's edge: the boat's own work of taking them in goes by the errand's clock from here. */
function arrive(world: World, p: Waiting): void {
  p.doing = "at-boat";
  world.shoreParties!.find((x) => x.id === world.service!.party)!.place = world.service!.place;
}
/** They are not at the water's edge: the boat waits for them. */
function notThere(world: World): void { world.shoreParties!.find((x) => x.id === world.service!.party)!.place = "rocks"; }

/** Soldiers go down on the sand: whoever is caught in the open is taken, or not; and after an alarm they search the rocks. */
export function soldiersDown(world: World): void {
  const n = world.cliff!, k = n.pickup!, p = k.people, d = dice(world, `taken:${Math.round(world.t)}`), left = names(world).filter((x) => !p.inBoat.includes(x));
  const caught = p.doing === "coming" || p.doing === "flat" || p.doing === "back" ? left.filter(() => d.next() < TAKEN) : p.doing === "hidden" && n.roused && d.next() < FOUND ? left : [];
  if (!caught.length) return;
  p.taken.push(...caught);
  const party = world.shoreParties!.find((x) => x.id === world.service!.party)!;
  party.names = party.names!.filter((x) => !caught.includes(x));
  party.count = party.names.length;
}

/** The officer's mind when he goes to fetch them; true if it is all he does this step. `call` is what he has seen (cliff-boat.ts). */
export function fetching(world: World, boat: Vessel, o: BoatOfficer, b: CliffSand, onSand: boolean): boolean {
  const n = world.cliff!, k = n.pickup!, p = k.people, l = o.landing!, s = boat.ship;
  if (p.doing !== "at-boat") notThere(world);
  if (onSand && l.until !== undefined) {
    const count = names(world).length, left = Math.max(0, Math.ceil((l.until - world.t) / PER_HEAD.passengers - 1e-9));
    p.inBoat = names(world).slice(0, count - left);
  }
  if (onSand) { const y = (k.lay ??= { times: 0 }); if (b.close && !y.now) { y.now = true; y.times++; } else if (!b.close) delete y.now; }
  if (l.done) { if (b.allOut === undefined) { b.allOut = world.t; p.inBoat = [...names(world)]; } return false; }
  if (b.off !== undefined) {
    if (!onSand) { if (l.stage !== "standing-out" && l.stage !== "shoving-off") { l.stage = "standing-out"; cutShort(world, b, o); } return false; }
    if (l.until !== undefined) l.until += DT;
    const afloat = l.dry === undefined && depthAt(world, s) > boat.cls.hull.draught;
    if (world.t - b.off < SHOVE_S || !afloat) return false;
    l.stage = "shoving-off";
    cutShort(world, b, o);
    delete l.until;
    return false;
  }
  if (!b.close) return false;
  if (onSand) { if (l.until !== undefined) l.until += DT; return false; }
  const at = (b.close.at ??= { x: s.x, y: s.y });
  pull(world, boat, o, at, dist(at, s));
  return true;
}

/** Off without all of them: those in her come home, and the rest go back to the rocks and show their light again when they dare. */
function cutShort(world: World, b: CliffSand, o: BoatOfficer): void {
  const p = world.cliff!.pickup!.people, party = world.shoreParties!.find((x) => x.id === world.service!.party)!, l = o.landing!;
  l.gaveUp = true;
  l.cut = { why: b.why!, out: [...p.inBoat] };
  party.names = party.names!.filter((x) => !p.inBoat.includes(x));
  party.count = party.names.length;
  if (p.doing === "at-boat") p.doing = "back";
  notThere(world);
  for (const lt of world.lanterns ?? []) {
    delete lt.answered; delete lt.answer; delete lt.watch;
    lt.looked = world.t;
    lt.hushed = Math.max(lt.hushed ?? 0, world.t + SHOWN_AGAIN);
  }
}

/** The boat home: whoever is in her is safe. */
export function boatHome(world: World): void {
  const p = world.cliff!.pickup!.people;
  p.saved.push(...p.inBoat.filter((x) => !p.saved.includes(x)));
  p.inBoat = [];
}

/** What the deck sees of the picket: a fire that does not move, and that it has gone out; and, as the night begins, what the week's signs come to. */
function told(world: World, k: PickupNight): GameEvent[] {
  const t = (k.told ??= {}), me = ours(world), out: GameEvent[] = [];
  const tell = (what: string, who: string, stop: boolean, data: Record<string, unknown> = {}) => out.push({ t: world.t, type: "CliffNight", significance: 2, data: { what, who, stop, ...data } });
  if (!t.signs) { t.signs = true; tell("signs", "first-lieutenant", true, { level: k.attention < UNEASY ? "ordinary" : k.attention < ROUSED ? "uneasy" : "roused" }); }
  const p = k.picket;
  if (!p || world.service?.ended) return out;
  const fire = fireOf(world), rel = bearingTo(me.ship, p) - me.ship.heading, eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "masthead") };
  if (fire && !t.fire && lightClarity(world, eye, fire) > 0) { t.fire = true; tell("fire", "officer-of-the-watch", true, { rel: ((rel + 540) % 360) - 180 }); }
  if (t.fire && !fire && !t.fireOut) { t.fireOut = true; tell("fire-out", "officer-of-the-watch", true, { rel: ((rel + 540) % 360) - 180 }); }
  return out;
}

/** How long they want to come down from the rocks to the water's edge (s). */
export const downTheSand = (world: World): number => Math.max(0, -50 * tideHeight(world, world.t, { x: 0, y: BEACH_HEAD }) - BEACH_HEAD) / SAND;
