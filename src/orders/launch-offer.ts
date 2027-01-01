/**
 * The launch offered for the soldiers in the pilot's pool (docs/design/all-her-boats.md; the user, 2026-12-30: "Basically as soon as the cutter casts off to land, he can suggest that he could put the launch in
 * the water to move soldiers faster. It takes a while to put in the water especially if it wasn't readied in advance").
 *
 * The first lieutenant speaks of her at one moment and once in the night: when the cutter casts off with the four in her, the launch being aboard, or lying in the water with nothing to do, and there being
 * time for her to bring any of them off. He says how long she will take, and that is by how the captain has left her: on the booms, cleared away, or in the water. He says nothing if the captain has given
 * her that work himself or taken her from it, or if she is wanted for an anchor.
 */
import { boatOfficerOf } from "./boat-officer.ts";
import { boatVessel } from "./boats.ts";
import { outsideTheBar } from "./channel.ts";
import { ferryLeft, carriesOff, LAUNCH, shuttleOf, soldiersGone, soldiersOf } from "./ferry.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { awayIn, tripsFor } from "./trips.ts";
import { ours, type World } from "./world.ts";

/** The cutter has cast off with the four, and has not put them ashore. */
const fourAway = (world: World): boolean => world.ships.some((v) => {
  const l = boatOfficerOf(v)?.landing;
  return v.id !== LAUNCH && l?.how === "land" && (l.stage === "clearing" || l.stage === "pulling") && world.shoreParties?.some((p) => p.id === l.party && p.kind === "passengers" && p.where === "boat");
});

export function launchChecks(world: World): Seen[] {
  const f = soldiersOf(world)?.ferried, me = ours(world), b = me.boats.boats[LAUNCH];
  if (!world.channel || !f || !b?.vessel || b.stage === "stove" || f.launchAsked || f.launchNo || me.boats.keptBack?.includes(LAUNCH) || shuttleOf(f, LAUNCH) || me.quarters || outsideTheBar(world) || !ferryLeft(world) || soldiersGone(world) || !fourAway(world)) return [];
  // In the water, and about something else.
  const duty = boatOfficerOf(boatVessel(world, LAUNCH))?.duty;
  if (duty && duty !== "in-tow") return [];
  const s = awayIn(world), trips = tripsFor(world)?.boats.find((x) => x.id === LAUNCH)?.trips;
  if (trips === undefined || trips < 1) return [];
  const lies = duty ? "tow" : boatVessel(world, LAUNCH) ? "side" : me.boats.work?.boat === LAUNCH ? "hand" : b.stage === "cleared away" ? "cleared" : "booms";
  return [noticed("launch-offered", { matter: "the launch", facts: { lies, seconds: String(Math.round(s)), count: String(carriesOff(world, LAUNCH)) }, proposal: { kind: "send-early", order: { kind: "take-off", boat: LAUNCH, party: soldiersOf(world)!.id } } })];
}
