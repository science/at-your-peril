/**
 * The bay as the week sees it (docs/design/the-week.md, model 2; WK2): the six districts along the bay of
 * Saint-Brieuc, the places in each (T74's ids in `src/coast/places.ts`),
 * the stations the ship may lie at, and the master's reckoning of a day's passage between them by the day's wind.
 */
import * as Maths from "../core/maths.ts";
import { PILOTS_ORIGIN } from "../coast/pilots-bay.ts";
import type { LatLon } from "../core/geo.ts";
import type { DayWeather, Week } from "./week.ts";

export type DistrictId = "brehat" | "saint-quay" | "saint-brieuc" | "erquy" | "frehel" | "saint-cast";

export interface District {
  id: DistrictId;
  name: string;
  /** Its lookout post (a place id), its batteries (T85's ids), its harbours (place ids). */
  post: string;
  batteries: string[];
  harbours: string[];
  /** The station off it: where the ship lies when she is off this district, a few miles out. */
  off: LatLon;
}

/** West to east (Decided here, 1). The cove is in Erquy's district, below the cape. */
export const DISTRICTS: readonly District[] = [
  { id: "brehat", name: "Bréhat", post: "brehat", batteries: ["brehat"], harbours: ["brehat"], off: { lat: 48.9, lon: -2.98 } },
  { id: "saint-quay", name: "Saint-Quay", post: "plouezec", batteries: ["saint-quay"], harbours: ["saint-quay", "binic"], off: { lat: 48.68, lon: -2.76 } },
  { id: "saint-brieuc", name: "Saint-Brieuc", post: "roselier", batteries: ["roselier"], harbours: ["le-legue"], off: { lat: 48.6, lon: -2.69 } },
  { id: "erquy", name: "Erquy", post: "cap-erquy", batteries: ["erquy"], harbours: ["erquy", "dahouet"], off: { lat: 48.69, lon: -2.49 } },
  { id: "frehel", name: "Fréhel", post: "frehel", batteries: ["la-latte"], harbours: [], off: { lat: 48.73, lon: -2.32 } },
  { id: "saint-cast", name: "Saint-Cast", post: "saint-cast", batteries: [], harbours: ["saint-cast"], off: { lat: 48.69, lon: -2.22 } },
];

/** Where each battery stands, by its id: a place's id (T227; Bréhat's and Saint-Quay's are named for the place itself). */
export const BATTERY_PLACES: Readonly<Record<string, string>> = {
  brehat: "brehat", "saint-quay": "saint-quay", roselier: "roselier", erquy: "cap-erquy", "la-latte": "fort-la-latte",
};

/** The cove below the Cap d'Erquy, where the passengers were landed and will be taken off: the raid level's cove under the cape. */
export const COVE_AT: LatLon = { lat: 48.6388, lon: -2.4842 };

/** The pilot's bay (T279; docs/design/the-night-joined.md, "Where the bay lies"): on the empty beach between Dahouët and Erquy, over three miles from the guns at Erquy and seven or more from any others. */
export const PILOTS_BAY_AT: LatLon = PILOTS_ORIGIN;

/** The cove of this week: where it is, in words too, and where she rides out a westerly blow, for the pilot's bay is all sand and no anchorage. */
export interface Cove { at: LatLon; where: string; rides: string; ridesLong: string; pilots: boolean }
const CAPE_COVE: Cove = { at: COVE_AT, where: "under the Cap d'Erquy", rides: "in the cove", ridesLong: "in the cove, under the land", pilots: false };
const PILOTS_COVE: Cove = { at: PILOTS_BAY_AT, where: "on the empty shore between Dahouët and Erquy", rides: "under the land", ridesLong: "close under the land", pilots: true };
/** The pilot's bay in a week that follows his channel's night, which is known by the soldiers (the book of them is kept even when none came) or by the ship seen upon the sands; and the cove under the cape in any other. Both are in Erquy's district. */
export const coveOf = (week: Pick<Week, "royalists" | "alarmed">): Cove => (week.royalists || week.alarmed ? PILOTS_COVE : CAPE_COVE);

/** Where the ship may be at the end of a day: the offing, out of sight of every post, or off a district. */
export type Station = "offing" | DistrictId;

/** The offing: north of the bay's mouth, out of sight of the land, over fifteen miles from every post (Decided here, 1). */
export const OFFING: LatLon = { lat: 49.08, lon: -2.62 };

export function stationAt(s: Station): LatLon {
  return s === "offing" ? OFFING : DISTRICTS.find((d) => d.id === s)!.off;
}

export function districtOf(id: DistrictId): District {
  return DISTRICTS.find((d) => d.id === id)!;
}

/** The distance (nm) and true course (deg) from one place to another, on the plane of the bay. */
export function passageLine(a: LatLon, b: LatLon): { nm: number; course: number } {
  const north = (b.lat - a.lat) * 60, east = (b.lon - a.lon) * 60 * Maths.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return { nm: Maths.hypot(north, east), course: ((Maths.atan2(east, north) * 180) / Math.PI + 360) % 360 };
}

/** Her speed through the water with the wind free, by its force (kn; ESTIMATE for a brig-sloop under working sail). */
const FREE_KN: Record<number, number> = { 0: 0, 1: 2, 2: 3, 3: 4.5, 4: 6, 5: 7, 6: 7 };
/** Six points off the wind is as close as she lies; to windward of that she makes good this share of her speed, tacking. */
const CLOSE = 67.5, TO_WINDWARD = 0.4;

/** The master's reckoning of a passage in the day's wind: its miles and hours, and whether she must beat to windward for it. */
export interface Passage { nm: number; course: number; hours: number; beating: boolean }

/** A passage by the master's reckoning: free, at her speed; to windward, by tacking. */
export function passage(from: Station, to: Station, w: DayWeather): Passage {
  return from === to ? { nm: 0, course: 0, hours: 0, beating: false } : passageFrom(stationAt(from), stationAt(to), w);
}
/** The same from any spot of the bay to another, for a ship that has been stopped on her way. */
export function passageFrom(from: LatLon, to: LatLon, w: DayWeather): Passage {
  const { nm, course } = passageLine(from, to);
  const off = Math.abs(((course - w.from + 540) % 360) - 180), beating = off < CLOSE;
  const kn = FREE_KN[Math.max(0, Math.min(6, w.force))]! * (beating ? TO_WINDWARD : 1);
  return { nm, course, hours: nm / kn, beating };
}

/** The roads under Mont Orgueil; and the corner of Jersey that she must be round before she can stand to the westward, clear of the rocks off La Rocque and to the north of the Minquiers. */
const GOREY: LatLon = { lat: 49.195, lon: -2.02 }, THE_CORNER: LatLon = { lat: 49.09, lon: -2.04 };
/** She weighs so long before eight, with the wind to serve her (h; ESTIMATE). */
const WEIGHED = 3;
/** Where she is at eight, having weighed from Gorey before it was light: round the corner in any wind, for with a poor one she weighs the earlier, and some of the way to the offing in a good one. */
export function outOfGorey(w: DayWeather): LatLon {
  const on = Math.max(0, WEIGHED - passageFrom(GOREY, THE_CORNER, w).hours), part = Math.min(0.8, on / passageFrom(THE_CORNER, OFFING, w).hours);
  return { lat: THE_CORNER.lat + (OFFING.lat - THE_CORNER.lat) * part, lon: THE_CORNER.lon + (OFFING.lon - THE_CORNER.lon) * part };
}

/** The hours alone of a passage. */
export function passageHours(from: Station, to: Station, w: DayWeather): number {
  return passage(from, to, w).hours;
}

/** The hours of a winter's day's passage: from the morning's choice at eight to the light going at about half past four. */
export const DAY_HOURS = 8.5;

/** The stations she can reach by the evening from where she lies, in the day's wind. */
export function reachable(from: Station, w: DayWeather): Station[] {
  return (["offing", ...DISTRICTS.map((d) => d.id)] as Station[]).filter((s) => passageHours(from, s, w) <= DAY_HOURS);
}
