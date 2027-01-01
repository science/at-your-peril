/**
 * Where a boat lies at the ship's side (docs/design/berths.md; the user, 2026-12-31: "at anchor it should be possible to pull up boats on both sides of the ship and load them, and likely load two boats on each
 * side at a time without much difficulty"). Riding to her anchor, or fast on the ground, she has four places: abreast the main mast and forward of it, on either side. Under way or hove to there is one for a
 * boat on the boat rope, under the lee, and boats at their work come to the other side (boat-at-work.ts).
 *
 * A place is found here and nowhere else. `Vessel.boatRope` is the boat made fast first, and `Vessel.berths` those besides her: they are read by `ropeOf` and `ropesOf`, and changed by `makeFast` and `castOff`.
 */
import { norm180 } from "../core/angles.ts";
import type { Pt } from "../core/shapes.ts";
import { landAfterOf, laterOf, setLandAfter, toHoistIn, toVeer, type LandAfter } from "../crew/boats.ts";
import { AT_WORK } from "./boat-at-work.ts";
import { boatOfficerOf, ridingToAnchor, veerAstern } from "./boat-officer.ts";
import { ALONGSIDE_GAP, boatVessel, type BoatRope } from "./boats.ts";
import { soldiersOf } from "./ferry.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The forward places lie so far forward of the main mast (m), clear of a boat abreast of it. ESTIMATE: half the length of each, and a fathom and a half between them. */
export const FORWARD = 8.5;
/** Two boats on one side this near each other (m, fore and aft) are in one place. */
const ONE_PLACE = 6;

export const ropesOf = (v: Vessel): BoatRope[] => [...(v.boatRope ? [v.boatRope] : []), ...(v.berths ?? [])];
export const ropeOf = (v: Vessel, id: string | undefined): BoatRope | undefined => (v.boatRope?.vessel === id ? v.boatRope ?? undefined : v.berths?.find((r) => r.vessel === id));
/** She is made fast at the side in her place, and is not still being hauled in to it. */
export const inPlace = (v: Vessel, id: string | undefined): boolean => { const r = ropeOf(v, id); return !!r && !r.to; };

export function makeFast(v: Vessel, rope: BoatRope): void {
  castOff(v, rope.vessel);
  if (!v.boatRope) v.boatRope = rope; else (v.berths ??= []).push(rope);
}
export function castOff(v: Vessel, id: string): void {
  if (v.berths) v.berths = v.berths.filter((r) => r.vessel !== id);
  if (v.boatRope?.vessel === id) v.boatRope = v.berths?.shift() ?? null;
  if (!v.berths?.length) delete v.berths;
}

/** Boats may lie on both sides of her, two on a side. */
export const manyBerths = (world: World): boolean => ridingToAnchor(ours(world));
export const leeOf = (world: World): 1 | -1 => (norm180(world.wind.meanDir - ours(world).ship.heading) > 0 ? -1 : 1); // the wind on the starboard side: the lee is larboard

/** The boats of ours at the side but for one, with where they lie or are being hauled to. */
function there(world: World, but: string): Pt[] {
  const ropes = ropesOf(ours(world)).filter((r) => r.vessel !== but).map((r) => r.to ?? r);
  return [...ropes, ...AT_WORK.flatMap((id) => { const side = id === but ? undefined : boatOfficerOf(boatVessel(world, id))?.work?.side; return side ? [side.to ?? side] : []; })];
}
/** A place at the side by which side of her and how far forward. */
export type Place = readonly [hand: 1 | -1, x: number];
/** The first of these places that is free, for a boat so broad. */
export function firstFree(world: World, id: string, beam: number, places: readonly Place[]): Pt | null {
  const taken = there(world, id), y = ours(world).cls.hull.beam / 2 + beam / 2 + ALONGSIDE_GAP;
  const at = places.find(([hand, x]) => !taken.some((t) => (Math.sign(t.y) || 1) === hand && Math.abs(t.x - x) < ONE_PLACE));
  return at ? { x: at[1], y: at[0] * y } : null;
}
/** The place for a boat to be made fast in; null when there is none free. One coming in under her own sail or oars is given a place under the lee, where her line is hove to her, if there is one. */
export function berthFor(world: World, id: string, beam: number, comesIn = false): Pt | null {
  const lee = leeOf(world);
  if (manyBerths(world)) return firstFree(world, id, beam, comesIn ? [[lee, 0], [lee, FORWARD], [-lee as 1 | -1, 0], [-lee as 1 | -1, FORWARD]] : [[lee, 0], [-lee as 1 | -1, 0], [lee, FORWARD], [-lee as 1 | -1, FORWARD]]);
  const y = ours(world).cls.hull.beam / 2 + beam / 2 + ALONGSIDE_GAP;
  // One place, on the boat rope; and one of the boats at their work under the lee is in it, wherever along the side she lies.
  return there(world, id).some((t) => (Math.sign(t.y) || 1) === lee) || ropesOf(ours(world)).some((r) => r.vessel !== id) ? null : { x: 0, y: lee * y };
}
/** There is a place free for her at the side, or she has one. */
export const roomFor = (world: World, id: string): boolean => !!ropeOf(ours(world), id) || berthFor(world, id, boatVessel(world, id)?.cls.hull.beam ?? 0) !== null;

/** Which side she lies on, in words: under the lee, when there is the one place there; and at anchor "to starboard" or "to larboard". */
export function sideOf(world: World, id: string): string {
  const r = ropeOf(ours(world), id), at = r ? r.to ?? r : boatOfficerOf(boatVessel(world, id))?.work?.side;
  return !at || !manyBerths(world) ? "under our lee" : at.y < 0 ? "to larboard" : "to starboard";
}
/** A boat that has the place another waits for. */
export const inHerPlace = (world: World, id: string): string | null =>
  ropesOf(ours(world)).find((r) => r.vessel !== id)?.vessel ?? AT_WORK.find((x) => x !== id && boatOfficerOf(boatVessel(world, x))?.work?.side) ?? null;

/** People are in her or getting in or out of her, or her officer has yet to report whom he has: she is not to be moved, cast off or hoisted in till that is done. */
export function peopleIn(world: World, id: string): boolean {
  return ours(world).boats.seats?.boat === id || !!soldiersOf(world)?.ferried?.sides?.[id] || !!world.landingsDue?.some((d) => d.boat === id);
}
/** She lies there with nothing in hand, so that she can be veered astern for another. */
export function mayBeMoved(world: World, id: string): boolean {
  const me = ours(world);
  return inPlace(me, id) && !boatOfficerOf(boatVessel(world, id)) && me.boats.work?.boat !== id && !peopleIn(world, id);
}
/** Work waits for her: people to go down into her, an errand to go on when she is ready, or the hands to hoist her in or veer her astern. */
export function hasWork(world: World, id: string): boolean {
  const b = ours(world).boats, f = soldiersOf(world)?.ferried;
  return !!b.whenAfloat?.[id] || !!landAfterOf(b, id) || !!laterOf(b, id) || b.seatAfter?.boat === id || toHoistIn(b).includes(id) || toVeer(b).includes(id) || f?.boat === id;
}
/** The boat to be veered astern for one that comes in, when there is no place free: one with nothing in hand, and with no work waiting for her if there is such a one. */
export function givesWay(world: World, comer: string): string | null {
  const idle = ropesOf(ours(world)).map((r) => r.vessel).filter((id) => id !== comer && mayBeMoved(world, id));
  // Under way the place is under the lee, and a boat at her work who lies there cannot be moved.
  if (!manyBerths(world) && AT_WORK.some((id) => { const side = id === comer ? undefined : boatOfficerOf(boatVessel(world, id))?.work?.side; return side && Math.sign(side.y) === leeOf(world); })) return null;
  return idle.find((id) => !hasWork(world, id)) ?? idle[0] ?? null;
}

/** From where she lies to her place at the side: from under the stern by way of the quarter, and to the other side of the ship round her stern, not through her. */
export function hauledFrom(ship: Vessel, at: Pt, to: Pt): { x: number; y: number; to: Pt; via?: Pt; then?: Pt[] } {
  const half = ship.cls.hull.lwl / 2, aft = -(half + ROUND_HER), crosses = at.x >= -half && Math.abs(at.y) > 1 && Math.sign(at.y) !== Math.sign(to.y);
  if (crosses) return { x: at.x, y: at.y, to, via: { x: aft, y: at.y }, then: [{ x: aft, y: to.y }] };
  return { x: at.x, y: at.y, to, ...(at.x < -half ? { via: { x: at.x, y: to.y } } : {}) };
}
/** So far clear of her stern (m). */
const ROUND_HER = 5;

/** The anchor up, or the ship off the ground, there is one place again: of the boats at the side those with nobody in them and nothing in hand drop astern on their painters, but for one. */
export function oneBerth(world: World): void {
  const me = ours(world);
  if (!me.berths || manyBerths(world)) return;
  const all = ropesOf(me).map((r) => r.vessel), stays = all.find((id) => !mayBeMoved(world, id)) ?? all.find((id) => hasWork(world, id)) ?? all[0]!;
  for (const id of all) if (id !== stays && mayBeMoved(world, id)) {
    const land = landAfterOf(me.boats, id);
    if (veerAstern(world, id).ok) { (me.boats.veered ??= []).push({ boat: id }); if (land) waitsAstern(world, id, land); }
  }
}
/** Lying there for people to go in her, she is hauled up again for them when there is room. */
export function waitsAstern(world: World, id: string, land: LandAfter): void {
  setLandAfter(ours(world).boats, land);
  boatOfficerOf(boatVessel(world, id))!.send = { stay: true };
}
