/**
 * The named places of the bay of Saint-Brieuc (the-coast.md; agreed with T88, the week): towns, harbours,
 * headlands and the lookout posts, by latitude and longitude, so every level and the week name them alike.
 *
 * The figures began as estimates from general knowledge (T88's, not from a source in our notes) and were settled
 * against the bay's grid (data/coast/saint-brieuc.bin): a lookout post stands on the highest ground within 500 m of
 * its estimate that lies within 300 m of the sea; Le Légué, estimated a kilometre inland, stands at the Gouët's
 * mouth. The rest are as estimated. test/coast/places.test.ts holds each to the grid.
 */
import { type LatLon, fromLatLon } from "../core/geo.ts";
import type { Pt } from "../core/shapes.ts";

export type PlaceKind = "post" | "harbour" | "town" | "fort";

export interface Place { id: string; name: string; kind: PlaceKind; lat: number; lon: number }

/** The name of the coast these places are on (data/coast/saint-brieuc.json): named only on its chart. */
export const BAY_OF_SAINT_BRIEUC = "the bay of Saint-Brieuc";

export const PLACES: readonly Place[] = [
  { id: "brehat", name: "Bréhat", kind: "post", lat: 48.8433, lon: -3.0 },
  { id: "plouezec", name: "the Pointe de Plouézec", kind: "post", lat: 48.7321, lon: -2.9419 },
  { id: "saint-quay", name: "Saint-Quay", kind: "post", lat: 48.6529, lon: -2.8283 },
  { id: "binic", name: "Binic", kind: "harbour", lat: 48.601, lon: -2.825 },
  { id: "roselier", name: "the Pointe du Roselier", kind: "post", lat: 48.5534, lon: -2.7184 },
  { id: "le-legue", name: "Le Légué", kind: "harbour", lat: 48.528, lon: -2.731 },
  { id: "saint-brieuc", name: "Saint-Brieuc", kind: "town", lat: 48.514, lon: -2.765 },
  { id: "dahouet", name: "Dahouët", kind: "harbour", lat: 48.58, lon: -2.568 },
  { id: "erquy", name: "Erquy", kind: "harbour", lat: 48.633, lon: -2.464 },
  { id: "cap-erquy", name: "the Cap d'Erquy", kind: "post", lat: 48.6435, lon: -2.4781 },
  { id: "frehel", name: "Cap Fréhel", kind: "post", lat: 48.6797, lon: -2.316 },
  { id: "fort-la-latte", name: "Fort-la-Latte", kind: "fort", lat: 48.6672, lon: -2.2904 },
  { id: "saint-cast", name: "Saint-Cast", kind: "post", lat: 48.6375, lon: -2.2568 },
];

/** The place named by its id; throws on an id not in the list, so a misspelt one is caught at once. */
export function place(id: string): Place {
  const p = PLACES.find((q) => q.id === id);
  if (!p) throw new Error(`no place "${id}" in the bay`);
  return p;
}

/** Where a place lies in a world's plane (m about its origin). */
export function placeAt(world: { origin: LatLon }, id: string): Pt {
  const p = place(id);
  return fromLatLon(world.origin, { lat: p.lat, lon: p.lon });
}
