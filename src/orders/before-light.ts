/**
 * The boats before the friends' light (T287; the user, 2026-12-30). The four go to be met, and the count holds the captain to it: "we can't risk the gold and the comte if our friends
 * are not at the shore to meet us". They will sit in the boat, but she does not leave the side with them till the light is seen or a boat of ours has met their friends; and an order
 * given again does not move him, for he is no officer of the captain's.
 *
 * A boat with her crew alone may go in as early as the captain likes. When the friends have come down she meets them, the soldiers get into her at once, and the first lieutenant
 * tells it: the captain has won the time till the light could have been seen from the ship. The four go in on the next trip. That the boats may be sent so early is the captain's to find,
 * and no officer speaks of it.
 */
import { landAfterOf, landsAfter } from "../crew/boats.ts";
import type { Said } from "./boat-officer.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { boatInPlace, boatName, shoreBoat } from "./boats.ts";
import type { DeckIntent } from "./directive.ts";
import { shuttleOf, shuttles, soldiersOf } from "./ferry.ts";
import { noticed } from "./findings.ts";
import { onErrand, partyFor, type ShoreParty } from "./landing.ts";
import { goneHome, lastSeenLantern } from "./lanterns.ts";
import type { Seen } from "./officers.ts";
import { seatedIn } from "./seats.ts";
import { ours, type World } from "./world.ts";

/** A hail, the word given and answered, and the friends down to the water's edge (s). ESTIMATE. */
const PARLEY = 120;

const fourOf = (world: World): ShoreParty | undefined => world.shoreParties?.find((p) => p.kind === "passengers");

/** Their friends are known to be on the beach: the light seen from the ship, or answered, or met by a boat of ours. */
export const friendsKnown = (world: World): boolean => !!lastSeenLantern(world) || (world.lanterns ?? []).some((l) => l.answered !== undefined);

/** The four ordered ashore in the pilot's channel with nobody known to be there for them: they will not go. */
export function fourRefuse(world: World, order: DeckIntent): boolean {
  if (order.kind !== "land" || !world.channel || !world.lanterns?.length || friendsKnown(world)) return false;
  const party = partyFor(world, "land", order.party);
  return !!party && party.kind === "passengers" && party.id === world.service?.party && !world.service.ended;
}

/** The boat has the four in her, or is to have them. */
export const hasFour = (world: World, boat: string): boolean => {
  const b = ours(world).boats;
  return seatedIn(world)?.boat === boat || b.seatAfter?.boat === boat || landAfterOf(b, boat)?.how === "land";
};

/** After each step: a boat of ours that lies off the beach meets the friends when they have come down, and the soldiers come to her. */
export function meetFriends(world: World): Said[] {
  const p = soldiersOf(world), f = p?.ferried, l = world.lanterns?.[0];
  if (!p || !f || !l || !world.channel || p.place || p.where !== "ashore" || f.downAt !== undefined) return [];
  const cutter = world.ships.slice(1).find((v) => boatOfficerOf(v)?.landing?.early), id = cutter?.id ?? shuttles(f).find((x) => shuttleOf(f, x)!.waits);
  if (!id || world.t < l.from || goneHome(l, world.t)) { delete f.parley; return []; }
  f.parley ??= world.t + PARLEY;
  if (world.t < f.parley) return [];
  delete f.parley;
  f.contact = world.t;
  l.answered ??= world.t; l.answer ??= 1;
  p.place = world.service!.place;
  return [{ type: "BoatMet", significance: 2, data: { name: boatName(ours(world).cls, id), ...(world.sky?.dark ? { dark: true } : {}) } }];
}

/** The friends met by a boat of ours, and the four aboard yet: the first lieutenant asks once whether they are to go in with the cutter. */
export function fourNextChecks(world: World): Seen[] {
  const f = soldiersOf(world)?.ferried, four = fourOf(world), me = ours(world);
  // The light seen and answered first, the captain knew as much already, and gives his own order.
  if (f?.contact === undefined || world.lanterns?.[0]?.answered !== f.contact || !world.service || world.service.ended || four?.where !== "ship" || onErrand(world, "land") || !!landsAfter(me.boats)) return [];
  const boat = shoreBoat(world), here = !!boatInPlace(world, boat);
  return [noticed("four-next", { due: world.t, matter: "the passengers", facts: { name: boatName(me.cls, boat), ...(here ? { here: "yes" } : {}) }, proposal: { kind: "four-in", boat } })];
}
