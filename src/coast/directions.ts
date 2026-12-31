/**
 * Sailing directions for the captain (T104, docs/design/sailing-directions.md): the book in the cabin, for the coast she
 * is on. Faden's *Petit Neptune Français* (London, 1793, the English edition) verbatim where he gives directions; where
 * he is silent, the game's own, in his manner, from another source the story gives (the notes of the Jersey pilots).
 *
 * Each set carries the route a test sails by it (`test/coast/directions.test.ts`): legs the captain could follow by
 * compass and eye, the berth they bring her to, and a level and a wind it can be sailed in. The route is the test's
 * reading of the text, not a thing the captain sees.
 */
import * as Maths from "../core/maths.ts";
import { CABLE } from "../core/units.ts";
import { chartSays, type Bottom, type Coastal } from "./coast.ts";
import { BAY_OF_SAINT_BRIEUC, placeAt } from "./places.ts";

/** Faden's fathom: five French feet (pied du roi, 0.32484 m). */
export const FRENCH_FATHOM = 5 * 0.32484;
/** The English fathom: six feet (as `FATHOM` in lead.ts and ground-tackle.ts, which this layer may not import). */
const ENGLISH_FATHOM = 1.8288;

/** Faden's own note on his soundings, from the Advertisement at the head of the book, verbatim. */
export const FADEN_FATHOMS =
  "All the soundings in the following Directions are in French fathoms, each of five French feet; the proportion of the French foot to the English foot being nearly as 14 to 15.";

/** Where a set's words come from: Faden's page (the book's own number), or the game's own, as from a source the story gives. */
export type DirectionsSource = { kind: "faden"; page: number } | { kind: "game"; as: string };

/** Until its mark bears so from her (deg true, within half a point), or she is within so many metres of it. */
export type Until = { mark: string; bears: number } | { mark: string; within: number };

/**
 * One leg as the text gives it: a course steered; a mark kept on a bearing, steered in upon (a line by compass); or the
 * coast ranged along at a distance, the land on one side.
 */
export type Leg =
  | { kind: "steer"; course: number; until: Until }
  | { kind: "line"; mark: string; bears: number; until: Until }
  | { kind: "range"; side: "starboard" | "larboard"; off: number; course: number; until: Until };

export interface Route {
  /** When to sail it (Greenwich time, as Date.UTC's arguments: the month from 0), for tides it serves; and a wind it can be sailed in (from, kn). */
  when: [number, number, number, number, number][];
  wind: { from: number; kn: number };
  /** Where she begins: `metres` from the mark, the mark bearing `bears` from her, on `heading`. */
  start: { mark: string; bears: number; metres: number; heading: number };
  legs: Leg[];
  /**
   * The berth: the depth the text gives (in the set's fathoms, least and most; at low water springs if `lowWater`) and
   * the bottom; and where it lies, `metres` from a mark that bears `bears` from it, for the master's reading of our chart.
   */
  berth?: { fathoms: [number, number]; bottom: Bottom; lowWater?: true; near?: { mark: string; bears: number; metres: number } };
}

export interface DirectionsSet {
  id: string;
  title: string;
  coast: string;
  source: DirectionsSource;
  /** The fathoms its soundings are in. */
  fathoms: "french" | "english";
  /** The words, paragraph by paragraph, headings in capitals as the book prints them. */
  text: string[];
  route: Route;
}

export const DIRECTIONS: readonly DirectionsSet[] = [
  {
    id: "fresnaye",
    title: "Cape Frehel and La Fresnaye bay",
    coast: BAY_OF_SAINT_BRIEUC,
    source: { kind: "faden", page: 41 },
    fathoms: "french",
    text: [
      "CAPE FREHEL, and LIGHT-HOUSE.",
      "About 4 leagues WNW of St. Malo is Cape Frehel. It is a very high and steep land, on which stands a remarkable light-house; at the pitch of the Cape is a thick rock, separated from it but little less than a musquet-shot. Within this Cape, about a league to the E by S, lies another, which forms the entrance of the Bay de la Fresnaye, and is called Point la Latte, from a castle of that name on its extreme point.",
      "BAYE DE LA FRESNAYE.",
      "When you come from Cape Frehel, and are bound to La Fresnaye bay, either to wait for the tide to go up to St. Malo, or to take a pilot, you must range along the coast, leaving it two cables length on your starboard side; and thus you pursue your course till you are within the castle of La Latte, and have its bridge quite open; then the castle will bear N N W. This is a very good road, where you anchor in 8 or 9 fathoms, coarse gravel.",
      "The tides there are east and west, as on all the coast as far as Granville.",
    ],
    route: {
      // On the flood, coming to the berth about two hours before high water: his 8 or 9 French fathoms are our depth
      // then. At low water springs our berth has about 2½ English fathoms, and the rock half a mile off the point of La
      // Latte all but dries, which he does not mention (put to the coordinator, T104).
      when: [[1796, 4, 7, 16, 0]],
      wind: { from: 270, kn: 12 },
      start: { mark: "frehel", bears: 135, metres: 1500, heading: 90 },
      legs: [{ kind: "range", side: "starboard", off: 2 * CABLE, course: 90, until: { mark: "fort-la-latte", bears: 337.5 } }],
      berth: { fathoms: [8, 9], bottom: "gravel", near: { mark: "fort-la-latte", bears: 337.5, metres: 1100 } },
    },
  },
  {
    // The game's own (T104, the user's choice): Faden is silent on Erquy. Written from the coast model, in his manner,
    // as the notes of d'Auvergne's Jersey pilots; the way in is the pilotage trial's normal way, between the plateau's
    // heads (2.2 m at datum within 75 m of the line, drying within 150 m) and wide round the rocks off the cape's west
    // side, then in on the town's bearing south of them; not the smart way across the plateau (ways.ts).
    id: "erquy",
    title: "Erquy road",
    coast: BAY_OF_SAINT_BRIEUC,
    source: { kind: "game", as: "Remarks from the notes of the Jersey pilots" },
    fathoms: "english",
    text: [
      "ERQUY ROAD.",
      "The Cape of Erquy is a high bluff land, with a battery on its pitch; the town of Erquy lies within it, about a third of a league to the S E. Off the north side of the Cape a great flat of rocks and sand runs out near two miles and a half into the sea, and dries in many places at low water. The French charts mark more of it dry than is so; but let no stranger attempt to cross it.",
      "When you come from the northward, bound into Erquy road, bring the pitch of the Cape to bear S by W, and stand in upon it with the lead going. You pass between the heads of the flat, which dry close on either hand; therefore keep the Cape exactly on that bearing. There is but a fathom at low water spring tides in the narrowest of it, and it is not to be attempted but between half flood and half ebb. Keep this course till you are within seven cables of the Cape; then steer S W by W till the Cape bears E, that you may be without the rocks which lie off its western side; then steer S till the town of Erquy bears E, and stand in for the town till the Cape bears N N E. There you anchor in 2 or 3 fathoms at low water, fine sand. The road is sheltered from the north and east, but open to the westerly winds.",
      "The soundings in these remarks are in English fathoms.",
    ],
    route: {
      // The pilotage trial's morning, two hours after high water at springs, the tide falling; and the raid's afternoon.
      when: [[1796, 4, 7, 8, 10], [1796, 2, 17, 13, 10]],
      wind: { from: 315, kn: 12 },
      start: { mark: "cap-erquy", bears: 180, metres: 7000, heading: 180 },
      legs: [
        { kind: "line", mark: "cap-erquy", bears: 191.25, until: { mark: "cap-erquy", within: 7 * CABLE } },
        { kind: "steer", course: 236.25, until: { mark: "cap-erquy", bears: 90 } },
        { kind: "steer", course: 180, until: { mark: "erquy", bears: 90 } },
        { kind: "line", mark: "erquy", bears: 90, until: { mark: "cap-erquy", bears: 22.5 } },
      ],
      berth: { fathoms: [2, 3], bottom: "fine sand", lowWater: true },
    },
  },
  {
    // Faden's warning more than directions: a course "more to the north" than the coast's WNW, for the Bouillons and
    // the Léjon. The text is 21's, read from the page images (docs/references/faden-extracts.md; the Horaine's "N E ¼ N"
    // is the image's, the text layer drops the quarter). It gives no berth: the test sails one point more northerly than
    // WNW until Bréhat bears WSW, and she must keep good water and pass well north of the Léjon as our chart has it.
    id: "brehat",
    title: "From Cape Frehel to the Isles of Bréhat",
    coast: BAY_OF_SAINT_BRIEUC,
    source: { kind: "faden", page: 41 },
    fathoms: "french",
    text: [
      "ISLES DE BRÉHAT.",
      "From Cape Frehel to the north end of the Isles of Bréhat the coast lies WNW 8 leagues; but you must go more to the north, because of the rocks called Les Bouillons and Le Lejon, which lie in the fair-way near 4 leagues off Cape Frehel, and above 2 leagues from land; they are for the most part under water.",
      "Between Cape Frehel and Bréhat are the rivers and harbours of St. Brieuc and Benic.",
      "The great isle of Bréhat is about a league in length NNE and SSW. Coming from the east you see on this isle two mills, and a house between them, situated on a mountain; you may anchor almost quite round the island, though there are several clusters of rocks above water. The harbour of Bréhat, called La Chambre, (the chamber,) on the south side of the island, is very difficult to enter, on account of the numbers of rocks which are there; and all such as are unacquainted with the place ought not to think of going thither. At the north-eastern point, a small distance from the island, are likewise several dangers under water, which stretch a large league in the sea. About 1½ league N E ¼ N is a very dangerous rock under water, named the Horaine.",
      "A large league west of the Isles of Bréhat, and above two leagues wide of the continent, are the rocks called Les Epées (the swords), a great part of which are above water. You may sail quite round them; but between them and the main land are numbers of sunken rocks which are very dangerous.",
    ],
    route: {
      when: [[1796, 4, 7, 12, 0]],
      wind: { from: 200, kn: 12 },
      start: { mark: "frehel", bears: 180, metres: 1852, heading: 304 },
      legs: [{ kind: "steer", course: 303.75, until: { mark: "brehat", bears: 247.5 } }],
    },
  },
];

/** The sets for a coast, by its name. */
export function directionsFor(coast: string): DirectionsSet[] {
  return DIRECTIONS.filter((d) => d.coast === coast);
}

/** Where the set comes from, as the book's reader sees it: "Faden, Le Petit Neptune Français, 1793, p. 41". */
export function sourceWords(d: DirectionsSet): string {
  return d.source.kind === "faden" ? `Faden, Le Petit Neptune Français, 1793, p. ${d.source.page}` : d.source.as;
}

/** The set's paragraphs as the captain reads them: Faden's with his own note on French fathoms at the head. */
export function readDirections(d: DirectionsSet): string[] {
  return [...(d.source.kind === "faden" ? [`(${FADEN_FATHOMS} About eight of ours to nine of his.)`] : []), ...d.text];
}

/** Fathoms to the half, as the master says them: "2", "2½", "½". */
const halves = (n: number) => { const h = Math.round(n * 2) / 2, whole = Math.floor(h); return `${whole || h % 1 === 0 ? whole : ""}${h % 1 ? "½" : ""}`; };

/**
 * The master on a set in French fathoms (the user's choice, T104): its depths in ours, and what its road leaves at low
 * water springs by our chart (its soundings, like many of the period's, are not reduced to low water). Null for a set
 * in English fathoms. "His 8 or 9 French fathoms are 7 or 8 of ours, sir. At low water springs our chart gives his road
 * but 2½ fathoms."
 */
export function masterOnDepths(world: Coastal & { origin: { lat: number; lon: number } }, d: DirectionsSet): string | null {
  if (d.fathoms !== "french" || !d.route.berth) return null;
  const [least, most] = d.route.berth.fathoms, ours = (n: number) => Math.round((n * FRENCH_FATHOM) / ENGLISH_FATHOM);
  const said = [`His ${least} or ${most} French fathoms are ${ours(least)} or ${ours(most)} of ours, sir.`];
  const near = d.route.berth.near;
  if (near) {
    const m = placeAt(world, near.mark), b = (near.bears * Math.PI) / 180;
    const lw = chartSays(world, { x: m.x - Maths.sin(b) * near.metres, y: m.y - Maths.cos(b) * near.metres }) / ENGLISH_FATHOM;
    if (Number.isFinite(lw)) said.push(lw <= 0 ? "At low water springs our chart gives his road dry." : `At low water springs our chart gives his road but ${halves(lw)} fathom${halves(lw) === "1" || halves(lw) === "½" ? "" : "s"}.`);
  }
  return said.join(" ");
}

/** A sounding in the set's own fathoms, in metres. */
export function fathomsOf(set: DirectionsSet, n: number): number {
  return n * (set.fathoms === "french" ? FRENCH_FATHOM : ENGLISH_FATHOM);
}
