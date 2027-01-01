/**
 * What is seen of the men upon the pilot's beach while they put their hurt into our boats (docs/design/the-wounded-first.md; the user, 2026-12-30: "this can be poignant in how it is relayed in the story of the
 * men loading the comrades into the boat ahead of themselves"), and where their officer is. Each thing is told once in the night, by somebody who can have seen it: from the deck with a glass while there is light, or by the
 * officer of a boat that has come from there. The words are in present/wounded-words.ts.
 */
import * as Maths from "../core/maths.ts";
import { boatName, boatOfficerName } from "./boats.ts";
import { boatOfficerOf, type Said } from "./boat-officer.ts";
import { momentOf } from "./clarity.ts";
import { outsideTheBar } from "./channel.ts";
import { shuttleOf, shuttles, soldiersGone, soldiersOf, type Ferried } from "./ferry.ts";
import { asksLeave, nobodyUp } from "./kergoat-leave.ts";
import { hurtKnown, hurtLeft, toldOfThem } from "./hurt-first.ts";
import { ours, type World } from "./world.ts";
import { DAYLIGHT_LUX, luxAt } from "../weather/light.ts";

export type BeachTold = "glass" | "waist" | "coat" | "lantern";
/** So many of the hurt are aboard (men) before it is told of the coat. */
const COAT_AT = 60;
/** So near the ship (m), a boat going in has their officer in her. */
const ALONGSIDE = 60;

const story = (what: string, significance: 1 | 3, data: Record<string, unknown> = {}): Said => ({ type: "FerryStory", significance, data: { what, ...data } });
export const lightOn = (world: World): boolean => luxAt(world.origin, momentOf(world)) >= DAYLIGHT_LUX;

/** The hurt and the sound, for the count of a load (present/service-answers.ts); nothing of a party that has none. */
export function hurtData(world: World, f: Ferried, load = 0): { hurt?: { load: number; aboard: number; left: number; shore: number } } {
  return f.hurt === undefined ? {} : { hurt: { load, aboard: f.hurtAboard ?? 0, left: hurtLeft(world), shore: hurtKnown(world) } };
}

/** The first load of them alongside: their officer is up the side before they are, and tells the captain how it is with them, and asks leave to bring them aboard (kergoat-leave.ts). The clock stops for it. `last`, there may be no other boat for him to go back in. */
export function theirOfficerComes(world: World, last: boolean): Said[] {
  if (!toldOfThem(world)) return [];
  const p = soldiersOf(world)!, f = p.ferried!;
  f.leader = "aboard";
  asksLeave(world, f, last || (outsideTheBar(world) && !f.seen));
  return [story("kergoat", 3, { count: p.count, hurt: f.hurt })];
}

/** He goes back to his men in the next boat in: she is going now, and it is told with the count. */
export function goesWithHer(f: Ferried): { with?: true } {
  if (f.leader !== "aboard") return {};
  f.leader = "ashore";
  return { with: true };
}
/** Or she goes at the captain's order, with no count to tell it by. */
export function goesByOrder(world: World, f: Ferried): Said[] {
  if (f.leader !== "aboard" || nobodyUp(f)) return [];
  const me = ours(world), by = (id: string, at: { x: number; y: number }) => (Maths.hypot(at.x - me.ship.x, at.y - me.ship.y) < ALONGSIDE ? id : undefined);
  const id = shuttles(f).map((x) => { const b = shuttleOf(f, x)!; return b.stage === "in" && !b.then ? by(x, b) : undefined; }).find(Boolean)
    ?? world.ships.slice(1).map((v) => { const l = boatOfficerOf(v)?.landing; return l && !l.done && !l.load && l.stage === "pulling" ? by(v.id, v.ship) : undefined; }).find(Boolean);
  if (!id) return [];
  f.leader = "ashore";
  return [story("goes", 1, { name: boatName(me.cls, id) })];
}
/** No boat goes in after this one, and nobody else is coming: he is come off with them. */
export function comesOff(world: World, f: Ferried, load: number, others: boolean): { comes?: true } {
  if (f.leader !== "ashore" || !load || others || !soldiersGone(world)) return {};
  f.leader = "aboard";
  return { comes: true };
}

/** After each step: the beach in the glass, with the first of them being put into a boat, while there is light to see it by. */
export function seenInGlass(world: World, f: Ferried): Said[] {
  if (f.seenDone?.includes("glass")) return [];
  const at = shuttles(f).find((x) => { const b = shuttleOf(f, x)!; return b.stage === "loading" && b.hurt; })
    ?? world.ships.slice(1).find((v) => { const l = boatOfficerOf(v)?.landing; return l?.how === "take-off" && l.stage === "beached" && l.hurt; })?.id;
  if (!at || outsideTheBar(world) || !lightOn(world)) return [];
  return tell(f, "glass", { name: boatName(ours(world).cls, at) });
}

/** With the count of a load of the hurt: one thing that was seen from that boat, if there is one untold. */
export function seenFromBoat(world: World, f: Ferried, id: string, hurt: number): Said[] {
  const done = f.seenDone ?? [], n = f.hurtAboard ?? 0;
  if (!hurt || n <= hurt) return []; // the first load has their officer's news with it
  const by = { by: boatOfficerName(ours(world).cls, id) };
  if (!done.includes("waist")) return tell(f, "waist", by);
  if (!done.includes("lantern") && f.leader === "ashore" && !lightOn(world)) return tell(f, "lantern", by);
  return !done.includes("coat") && n >= COAT_AT ? tell(f, "coat") : [];
}
function tell(f: Ferried, what: BeachTold, data: Record<string, unknown> = {}): Said[] {
  (f.seenDone ??= []).push(what);
  return [story(what, 1, data)];
}
