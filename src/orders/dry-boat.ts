/**
 * A boat left dry on the sand beside the ship, who is on it herself (an independent player's nights, 2027-01-01: the cutter's crew sat in her on dry sand for seven hours, and lost eight men there to the
 * field-piece that was laid on the ship).
 *
 * - **With shot coming her people do not sit in her.** The officer or coxswain in her has them up the ship's side without waiting to be told, and the captain is told of it once. They are in the ship then, at
 *   their stations if she is at quarters, and share what befalls her. When there is water under the boat they go down into her again; and at the captain's word before that, and then they stay.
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
import { inPlace, peopleIn, ropeOf } from "./berths.ts";
import type { DeckIntent } from "./directive.ts";
import { inLaunch } from "./launch-full.ts";
import { partyOf, releaseParty } from "./parties.ts";
import { atQuarters } from "./quarters.ts";
import { leaveSeats, seatedIn } from "./seats.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** From the first shot till her people are up the side (s), and from the water coming under her till they are down in her again. A gun that has not fired for so long has left off. ESTIMATES. */
const UP_IN = 30, DOWN_IN = 120, LEFT_OFF = 600;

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

/** The captain orders her manned, dry as she is: her people are in her, and stay there. */
export function sitInHer(world: World, id: string): void {
  const b = ours(world).boats;
  if (crewOut(world, id)) backIn(world, id);
  if (!b.sitsByWord?.includes(id)) (b.sitsByWord ??= []).push(id);
}
function backIn(world: World, id: string): void {
  const me = ours(world), b = me.boats, was = b.crewOut![id]!;
  delete b.crewOut![id];
  if (!Object.keys(b.crewOut!).length) delete b.crewOut;
  if (was.party && atQuarters(world, me) && !partyOf(me, boatParty(id))) { musterBoatCrew(world, id, false); delete b.boats[id]!.readied; }
}

/** An order of her kept till she floats. */
export function keepTillAfloat(world: World, id: string, want: BoatWant, order: DeckIntent): void {
  (ours(world).boats.whenAfloat ??= {})[id] = { want, order };
}
export function dropTillAfloat(world: World, id: string): BoatWant | null {
  const b = ours(world).boats, had = b.whenAfloat?.[id];
  if (!had) return null;
  delete b.whenAfloat![id];
  if (!Object.keys(b.whenAfloat!).length) delete b.whenAfloat;
  return had.want as BoatWant;
}

/** Shot is coming at the ship: a gun ashore has been firing at her, and for long enough for a man to have got out of a boat. */
const shotComing = (world: World): boolean => !!world.batteries?.some((b) => b.opened !== undefined && world.t >= b.opened + UP_IN && b.guns.some((g) => (g.readyAt ?? -Infinity) > world.t - LEFT_OFF));

/** After each step. */
export function stepDryBoats(world: World): GameEvent[] {
  const me = ours(world), b = me.boats, t = world.t, out: GameEvent[] = [];
  if (!me.ship.aground && !b.crewOut && !b.whenAfloat && !b.sitsByWord) return out;
  const ids = Object.keys(b.boats), name = (id: string) => boatName(me.cls, id), dry = new Set(me.ship.aground ? ids.filter((id) => grounded(world, id)) : []);
  if (b.sitsByWord) { b.sitsByWord = b.sitsByWord.filter((id) => dry.has(id) && ropeOf(me, id)); if (!b.sitsByWord.length) delete b.sitsByWord; }
  const up: string[] = [], down: string[] = [];
  if (dry.size && shotComing(world)) for (const id of dry) {
    if (!boatInPlace(world, id) || crewOut(world, id) || b.sitsByWord?.includes(id) || boatOfficerOf(boatVessel(world, id)) || b.work?.boat === id) continue;
    if ((seatedIn(world, id)?.going ?? -1) >= 0) leaveSeats(world, id); // those for the shore first
    if (peopleIn(world, id)) continue;
    const party = !!partyOf(me, boatParty(id));
    (b.crewOut ??= {})[id] = { at: t, ...(party ? { party: true } : {}) };
    if (party) releaseParty(me, boatParty(id));
    up.push(id);
  }
  if (up.length) out.push({ t, type: "BoatCrewUp", significance: 1, data: { names: up.map(name), ...(up.length === 1 ? { officer: boatOfficerName(me.cls, up[0]!) } : {}) } });
  for (const [id, x] of Object.entries(b.crewOut ?? {})) {
    if (!inPlace(me, id)) { delete b.crewOut![id]; if (!Object.keys(b.crewOut!).length) delete b.crewOut; continue; } // hoisted in
    if (dry.has(id)) { delete x.back; continue; }
    x.back ??= t + DOWN_IN;
    if (t >= x.back) { backIn(world, id); down.push(id); }
  }
  const go = Object.entries(b.whenAfloat ?? {}).filter(([id]) => !dry.has(id) && !crewOut(world, id)).map(([id, x]) => ({ boat: id, order: x.order }));
  for (const x of go) dropTillAfloat(world, x.boat);
  const afloat = [...new Set([...down, ...go.map((x) => x.boat)])];
  if (afloat.length) out.push({ t, type: "BoatAfloat", significance: 1, data: { names: afloat.map(name), manned: down.map(name), go } });
  return out;
}
