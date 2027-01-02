/**
 * Our boats at the ship's side with shot coming, and a boat left dry on the sand beside the ship, who is on it herself (an independent player's nights, 2027-01-01: the cutter's crew sat in her on dry sand for seven hours, and lost eight men there to the
 * field-piece that was laid on the ship).
 *
 * - **Nobody sits in an idle boat under fire** (the user, 2027-01-01), dry or afloat. One with work in hand keeps her people, and so does one that men are getting into or out of, or sitting in to go. Of the others the officer or coxswain in her has her people up the ship's side without waiting to be told, and the captain is told of it once. They are in the ship then, at
 *   their stations if she is at quarters, and share what befalls her. They stay there, though the boat floats (the user, 2027-01-01: "Stay aboard"), till the captain wants her, by any order that wants people in
 *   her, or the gun is done: knocked out, or not fired for so long that her officer believes it (`QUIET`). Sent down by the captain while she is dry, they stay.
 * - **She goes nowhere over dry sand.** An order to send her away, veer her astern or haul her up from there is answered with what stands in the way and kept (`BoatsState.whenAfloat`) till she floats with her
 *   people in her. It is then carried out as it was given (the session, on `BoatAfloat`). Her davits lift her off the sand as well as out of the water, so she may be hoisted in.
 *
 * No battery aims at a boat: what strikes her was laid on the ship.
 */
import { depthAt } from "../coast/coast.ts";
import { LAUNCH } from "./boat-at-work.ts";
import type { BoatWant } from "./boat-errand.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { boatInPlace, boatName, boatOfficerName, boatParty, boatVessel, musterBoatCrew, SITS_IN } from "./boats.ts";
import { hasWork, inPlace, peopleIn } from "./berths.ts";
import type { DeckIntent } from "./directive.ts";
import { wayOpens } from "./channel-lead.ts";
import { inLaunch } from "./launch-full.ts";
import { partyOf, releaseParty } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { leaveSeats, seatedIn } from "./seats.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** From the first shot till her people are up the side (s), and from the word till they are down in her again. ESTIMATES. */
const UP_IN = 30, DOWN_IN = 120;
/** Not fired for so long (s), a gun has left off: in the dark it fires every three minutes or so, and this is four or five rounds that have not come. ESTIMATE. */
const QUIET = 15 * 60;

/** No water to float her where she lies, or where she would be lowered, beside a ship that is on the ground herself. */
export function grounded(world: World, id: string): boolean {
  const me = ours(world).ship;
  return !!me.aground && depthAt(world, boatVessel(world, id)?.ship ?? me) < SITS_IN;
}
/** When there will be water under her (game time, s), to the minute; null, not within the next two tides. */
export function floatsNext(world: World, id: string): number | null {
  const at = boatVessel(world, id)?.ship ?? ours(world).ship;
  for (let t = world.t; t < world.t + 26 * 3600; t += 60) if (depthAt(world, at, t) >= SITS_IN) return t;
  return null;
}

/** Her people have come up out of her, and she lies at the side with nobody in her. */
export const crewOut = (world: World, id: string): boolean => !!ours(world).boats.crewOut?.[id];
/** Nobody is in this boat of ours: her people are up out of her, or she lies on her painter. */
export function nobodyIn(world: World, v: Vessel): boolean {
  const o = boatOfficerOf(v);
  return crewOut(world, v.id) || (o?.duty === "in-tow" && !o.send && !(v.id === LAUNCH && inLaunch(world) > 0));
}

/** Her people are to go down into her again. */
function callDown(world: World, id: string, why: "quiet" | "silenced" | "wanted"): void {
  const x = ours(world).boats.crewOut?.[id];
  if (x && x.back === undefined) Object.assign(x, { back: world.t + DOWN_IN, why });
}
/** The captain orders her manned, dry as she is or afloat: her people go down into her, and stay there. */
export function sitInHer(world: World, id: string): void {
  const b = ours(world).boats;
  callDown(world, id, "wanted");
  if (!b.sitsByWord?.includes(id)) (b.sitsByWord ??= []).push(id);
}
/** Ordered manned with a gun firing at the ship, and not at the side yet: her people stay in her. Any other order of her ends that. */
export function mannedUnderFire(world: World, id: string): void {
  const b = ours(world).boats;
  if (underFire(world) && !b.sitsByWord?.includes(id)) (b.sitsByWord ??= []).push(id);
}
export function notByWord(world: World, id: string): void {
  const b = ours(world).boats;
  if (!b.sitsByWord?.includes(id)) return;
  b.sitsByWord = b.sitsByWord.filter((x) => x !== id);
  if (!b.sitsByWord.length) delete b.sitsByWord;
}
function backIn(world: World, id: string): void {
  const me = ours(world), b = me.boats, was = b.crewOut![id]!;
  delete b.crewOut![id];
  if (!Object.keys(b.crewOut!).length) delete b.crewOut;
  if (was.party && atQuarters(world, me) && !partyOf(me, boatParty(id))) { musterBoatCrew(world, id, false); delete b.boats[id]!.readied; }
}

/** What is wanted of her has water for it only later: none under her, or none on the way to the bar, where she is to go with her light. */
export function wantsWater(world: World, id: string, want: BoatWant, order: object): boolean {
  return grounded(world, id) || (want === "bar" && opensFor(world, order, 0) === null);
}
const opensFor = (world: World, order: object, within?: number): number | null => wayOpens(world, (order as Extract<DeckIntent, { kind: "guide" }>).want, within);
/** When there will be water for it (game time, s). */
export function waterAt(world: World, id: string, want: BoatWant, order: object): number | null {
  const under = grounded(world, id) ? floatsNext(world, id) : world.t, way = want === "bar" ? opensFor(world, order) : world.t;
  return under === null || way === null ? null : Math.max(under, way);
}

/** An order of her kept till there is water for it, and her people are in her. */
export function keepTillAfloat(world: World, id: string, want: BoatWant, order: DeckIntent): void {
  const dry = wantsWater(world, id, want, order);
  (ours(world).boats.whenAfloat ??= {})[id] = { want, order, ...(dry ? { dry } : {}) };
  if (!dry && want !== "tow") callDown(world, id, "wanted");
}
export function dropTillAfloat(world: World, id: string): BoatWant | null {
  const b = ours(world).boats, had = b.whenAfloat?.[id];
  if (!had) return null;
  delete b.whenAfloat![id];
  if (!Object.keys(b.whenAfloat!).length) delete b.whenAfloat;
  return had.want as BoatWant;
}

/** The guns ashore that have fired at the ship. */
const firing = (world: World) => (world.batteries ?? []).filter((b) => b.fired !== undefined);
const quiet = (world: World, b: { silenced?: number; fired?: number }): boolean => b.silenced !== undefined || world.t - b.fired! >= QUIET;
/** A gun ashore is firing at the ship. */
const underFire = (world: World): boolean => firing(world).some((b) => !quiet(world, b));
/** Shot is coming at the ship, and has been for long enough for a man to have got out of a boat. */
const shotComing = (world: World): boolean => firing(world).some((b) => !quiet(world, b) && world.t >= b.opened! + UP_IN);

/** What is firing, as it is spoken of: the field-piece, or a battery. */
const gunSaid = (world: World): string => (firing(world).every((b) => b.field) ? "that gun" : "that battery");

/** After each step. */
export function stepDryBoats(world: World): GameEvent[] {
  const me = ours(world), b = me.boats, t = world.t, out: GameEvent[] = [], shot = shotComing(world);
  if (!me.ship.aground && !shot && !b.crewOut && !b.whenAfloat && !b.sitsByWord) return out;
  const ids = Object.keys(b.boats), name = (id: string) => boatName(me.cls, id), dry = new Set(me.ship.aground ? ids.filter((id) => grounded(world, id)) : []);
  if (b.sitsByWord) { b.sitsByWord = b.sitsByWord.filter((id) => (dry.has(id) || crewOut(world, id) || underFire(world)) && b.boats[id]!.stage !== "stowed" && b.boats[id]!.stage !== "stove"); if (!b.sitsByWord.length) delete b.sitsByWord; }
  const up: string[] = [];
  if (shot) for (const id of ids) {
    if (!boatInPlace(world, id) || crewOut(world, id) || b.sitsByWord?.includes(id) || boatOfficerOf(boatVessel(world, id)) || b.work?.boat === id) continue;
    if (dry.has(id) && (seatedIn(world, id)?.going ?? -1) >= 0) leaveSeats(world, id); // those for the shore first: she can take them nowhere
    if (peopleIn(world, id) || (!dry.has(id) && hasWork(world, id))) continue;
    const party = !!partyOf(me, boatParty(id));
    (b.crewOut ??= {})[id] = { at: t, ...(party ? { party: true } : {}) };
    if (party) releaseParty(me, boatParty(id));
    up.push(id);
  }
  if (up.length) out.push({ t, type: "BoatCrewUp", significance: 1, data: { names: up.map(name), gun: gunSaid(world), ...(up.length === 1 ? { officer: boatOfficerName(me.cls, up[0]!) } : {}) } });
  const over = b.crewOut && !shot ? (firing(world).every((x) => x.silenced !== undefined) ? "silenced" as const : "quiet" as const) : null;
  const down: { name: string; why: string }[] = [];
  for (const [id, x] of Object.entries(b.crewOut ?? {})) {
    if (!inPlace(me, id)) { delete b.crewOut![id]; if (!Object.keys(b.crewOut!).length) delete b.crewOut; continue; } // hoisted in, or veered astern with nobody in her
    if (boatOfficerOf(boatVessel(world, id))) { backIn(world, id); continue; } // manned for an errand she was given some other way
    if (over) callDown(world, id, over);
    if (x.back !== undefined && t >= x.back) { backIn(world, id); down.push({ name: name(id), why: x.why! }); }
  }
  if (down.length) out.push({ t, type: "BoatCrewDown", significance: 1, data: { names: down.map((x) => x.name), why: down[0]!.why, gun: gunSaid(world) } });
  for (const [id, x] of Object.entries(b.whenAfloat ?? {})) {
    if (x.want === "bar" && t % 30 !== 0) continue; // the whole way is looked along
    if (wantsWater(world, id, x.want as BoatWant, x.order)) continue;
    if (crewOut(world, id) && x.want !== "tow") { callDown(world, id, "wanted"); continue; }
    dropTillAfloat(world, id);
    out.push({ t, type: "BoatAfloat", significance: 1, data: { name: name(id), ...(x.dry ? { dry: true } : {}), order: x.order } });
  }
  return out;
}
