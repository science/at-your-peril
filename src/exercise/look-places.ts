/**
 * What there is to be seen in each harbour of the bay that is looked into from the sea (docs/design/the-captain-aloft.md, 5 and 6), and where she lies to see it. What lies in them is the week's: the same things in the same
 * words as the officers' look has them (week-day.ts). Where each stands is an ESTIMATE at every place but the batteries of Erquy, and was chosen on the surveyed ground (scripts in the plan's "As built"): ashore, on
 * ground that is seen from her masthead; in a road, where there is water.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo } from "../core/relative.ts";
import type { Pt } from "../core/shapes.ts";
import { numberWords } from "../core/words.ts";
import { place } from "../coast/places.ts";
import { SHIP_CLASSES } from "../ship/classes/index.ts";
import { heightsOf } from "../ship/heights.ts";
import type { HarbourLook, LookThing } from "../orders/harbour-look.ts";
import { DISTRICTS } from "./week-bay.ts";
import type { PatrolKind } from "./week-patrols.ts";
import type { Temptation } from "./week.ts";

/** What is so there at the hour of the look. `guns`: the battery stands, or has been destroyed. `soldiers`: nobody, a guard of thirty, a company. `lying`: what lies there that is worth a day, if anything does. */
export interface LookContents { guns: boolean; soldiers: 0 | 1 | 2; lying?: Temptation["kind"]; /** What keeps the place, and has run in under the land at the sight of her. */ patrols?: PatrolKind[] }

interface Works extends Pt { id: string; many: number; facing: number; told: string }
interface Place {
  /** Where she heaves to to look in, outside the reach of any gun, and so that the stream carries her past the best of it. */
  ship: Pt;
  /** And when the tide is well down, and her masthead with it, where the land is not so close before what she looks at. */
  shipLow?: Pt;
  /** Where the craft that keep the place run in to, if not half way to her. */
  keep?: Pt;
  works: readonly Works[];
  soldiers: Pt; houses: Pt; boats: Pt;
  /** Where a vessel lies, and how she heads, which is more or less across his line of sight; those with her lie astern of one another along that line. */
  berth: Pt & { heading: number };
  /** What there is on any day, when nothing lies there that is worth one. */
  houseWords: string; boatWords: string; fishing: number;
  quiet?: { glance: string; name: string; told: string; shape: string; many?: number };
}

const TWO = (where: string) => `Two guns behind a bank of earth ${where}, and both of them look at the sea.`;
/** Her rig, by her masts alone. A lug sail's yard comes down with it, so a lugger at anchor shows none. */
const LUGS = "Two masts over the land, and no yards across them: a lugger or a chasse-marée, by her rig.", MANY = "A number of masts over the land, close together, with yards across them.";
const coaster = (told: string) => ({ glance: "a mast", name: "the coaster", told, shape: "chasse-maree" });

/** Each harbour, in the coast's plane (m east and north of its origin). */
export const LOOK_PLACES: Readonly<Record<string, Place>> = {
  brehat: {
    ship: { x: -22400, y: 18600 }, shipLow: { x: -22300, y: 18600 }, keep: { x: -23500, y: 16600 }, works: [{ id: "battery", x: -25700, y: 16400, many: 2, facing: 40, told: TWO("on the rise over the ledge") }],
    soldiers: { x: -25550, y: 16850 }, houses: { x: -26000, y: 15900 }, boats: { x: -25100, y: 16350 }, berth: { x: -25150, y: 14700, heading: 300 },
    houseWords: "Low houses of grey stone in small fields with walls round them, and smoke at three or four of the chimneys.", boatWords: "The pilots' boats, drawn up on the shingle with their masts out.", fishing: 5,
    quiet: coaster("A coaster in the road to the south of the island, with her topmast down and nobody about her deck."),
  },
  "saint-quay": {
    ship: { x: -9200, y: -3000 }, works: [{ id: "battery", x: -13100, y: -5050, many: 2, facing: 70, told: TWO("on the point beyond the houses") }],
    soldiers: { x: -13000, y: -6000 }, houses: { x: -13150, y: -5700 }, boats: { x: -12700, y: -6000 }, berth: { x: -12026, y: -5984, heading: 300 },
    houseWords: "A row of houses over the strand, with washing out at the back of one of them.", boatWords: "A row of fishing boats, drawn up behind the mole.", fishing: 8,
    quiet: coaster("A coaster with her hatches off, discharging salt into a cart."),
  },
  binic: {
    ship: { x: -7700, y: -9000 }, works: [], soldiers: { x: -12500, y: -11000 }, houses: { x: -12800, y: -11200 }, boats: { x: -12560, y: -11060 }, berth: { x: -12480, y: -11300, heading: 190 },
    houseWords: "A street of houses running down to the sand, and two or three of them large enough for shipowners.", boatWords: "Fishing boats on the sand.", fishing: 6,
    quiet: { glance: "a number of masts", name: "the Newfoundland ships", told: "Seven Newfoundland ships, laid up on the sand in a row, with no sails bent and nobody aboard them.", shape: "gun-brig", many: 7 },
  },
  "le-legue": {
    ship: { x: -1550, y: -13100 }, works: [{ id: "battery", x: -5016, y: -16290, many: 2, facing: 20, told: "Two guns on the point of the Roselier, and not large ones. Both of them look at the sea." }],
    soldiers: { x: -5050, y: -17850 }, houses: { x: -5400, y: -18950 }, boats: { x: -5100, y: -18550 }, berth: { x: -4900, y: -18300, heading: 265 },
    houseWords: "A quay along the river with warehouses behind it, and the town on the hill a long way up.", boatWords: "Some lighters, moored along the quay.", fishing: 4,
    quiet: { ...coaster("Two coasters in the river, moored along the quay."), glance: "two masts", name: "the coasters", many: 2 },
  },
  erquy: {
    ship: { x: 8500, y: -8500 }, works: [
      { id: "battery", x: 12507, y: -6278, many: 2, facing: 300, told: TWO("on the cape, over the cove") },
      { id: "town-battery", x: 12357, y: -6678, many: 1, facing: 250, told: "One gun by itself above the town, and it looks at the cove." },
    ],
    soldiers: { x: 13400, y: -7500 }, houses: { x: 13641, y: -7395 }, boats: { x: 13100, y: -7400 }, berth: { x: 12400, y: -7310, heading: 330 },
    houseWords: "The village, close above the strand, with a church behind it.", boatWords: "Fishing boats on the strand.", fishing: 7,
    quiet: coaster("A coaster, with all her sails loosed to dry."),
  },
  dahouet: {
    ship: { x: 1800, y: -11500 }, works: [], soldiers: { x: 5750, y: -13500 }, houses: { x: 5950, y: -13300 }, boats: { x: 5600, y: -13300 }, berth: { x: 5474, y: -13334, heading: 210 },
    houseWords: "A few houses at the head of a creek between two cliffs.", boatWords: "A dozen fishing boats up the creek.", fishing: 12,
    quiet: coaster("A coaster below the boats, made fast to the rocks."),
  },
  "saint-cast": {
    ship: { x: 29500, y: -3100 }, works: [{ id: "battery", x: 26373, y: -3645, many: 2, facing: 30, told: "Fort-la-Latte on its rock, with two guns on the wall. Both of them look at the sea." }],
    soldiers: { x: 27700, y: -6550 }, houses: { x: 27600, y: -6650 }, boats: { x: 27300, y: -6750 }, berth: { x: 27200, y: -5900, heading: 300 },
    houseWords: "A few houses behind the beach, and a path going up from them.", boatWords: "Fishing boats hauled up on the beach, and nets drying over them.", fishing: 7,
  },
};

const BRIG = "Two tall masts over the land, with yards across both of them: a brig.";
const LYING: Readonly<Record<Temptation["kind"], readonly { glance: string; name: string; told: string; shape: string; rig?: string; astern: number }[]>> = {
  privateer: [{ glance: "two masts in the road", name: "the lugger", told: "A lugger at anchor, painted black, with ports in her side and her sails bent. She's a privateer, and could be out of there in ten minutes.", shape: "lugger", astern: 0 }],
  "gun-boat": [{ glance: "two masts in the road", name: "the gun-boat", told: "A gun-boat at her moorings, with one long gun in her bows and her people sitting about the deck.", shape: "chasse-maree", astern: 0 }],
  convoy: [
    { glance: "a ship's masts in the road", name: "the corvette", told: "A corvette at single anchor with her topgallant yards across: eight ports in the side that she shows, so sixteen guns. She is there to guard the coasters.", shape: "brig-corvette", rig: BRIG, astern: 0 },
    ...[1, 2, 3].map((k) => ({ glance: "a coaster's masts", name: ["the first coaster", "the second coaster", "the third coaster"][k - 1]!, told: ["A coaster at anchor, deep with whatever she carries.", "Another coaster, astern of the first, as deep as she is.", "A third, the smallest of them, with a boat alongside."][k - 1]!, shape: "chasse-maree", astern: k * 50 })),
  ],
};
/** The craft that keep the coast, as they are to be seen: run in close under the land, and lying to there. */
const KEEPS: Readonly<Record<PatrolKind, { glance: string; name: string; told: string }>> = {
  "chasse-maree": { glance: "two masts close in", name: "the chasse-marée", told: "A chasse-marée, close in under the land with her sails lowered, and a dozen men in her looking at us over the side." },
  lugger: { glance: "two masts close in", name: "the guard lugger", told: "An armed lugger, run in under the land and lying to there, with her people at the guns." },
  "gun-brig": { glance: "two tall masts close in", name: "the gun-brig", told: "A gun-brig, close in with her ports open. She has come as near to us as she means to." },
};
/** They lie so far out from the shore toward her, of the whole way, and so far from one another (m). */
const KEPT_OFF = 0.5, APART = 160;
/** How tall she stands (m): what shows over the land is her masts. */
const truckOf = (shape: string): number => heightsOf(SHIP_CLASSES.find((c) => c.id === shape)!).truck;

const SOLDIERS = [undefined, { many: 30, name: "the soldiers", told: "Thirty men or so, drawn up in two ranks with an officer before them, and all of them looking at us." }, { many: 80, name: "the soldiers", told: "A whole company, eighty men at the least, drawn up in the field and looking at us." }] as const;

/** The harbour as it is to be seen, for `World.look`. `alarmAt`: when its post gives the alarm (s). */
export function harbourLook(harbour: string, c: LookContents, alarmAt: number): HarbourLook {
  const p = LOOK_PLACES[harbour]!, { ship } = p, things: LookThing[] = [], faces = (q: Pt) => Math.round(bearingTo(q, ship));
  for (const w of p.works) things.push({ id: w.id, kind: "works", x: w.x, y: w.y, glance: w.many === 1 ? "another bank of earth, by itself" : "a bank of earth", name: w.many === 1 ? "the town gun" : `the battery of ${numberWords(w.many)} guns`, told: c.guns ? w.told : "A heap of earth, with a gun lying on its side in it. They've done nothing to it since.", tall: 4, heading: w.facing, many: c.guns ? w.many : 0 });
  const men = SOLDIERS[c.soldiers];
  if (men) things.push({ id: "soldiers", kind: "men", x: p.soldiers.x, y: p.soldiers.y, glance: "some men on the shore", name: men.name, told: men.told, tall: 2, heading: faces(p.soldiers), many: men.many });
  things.push({ id: "houses", kind: "houses", x: p.houses.x, y: p.houses.y, glance: "some houses", name: "the houses", told: p.houseWords, tall: 7, heading: faces(p.houses), many: 6 });
  things.push({ id: "boats", kind: "boats", x: p.boats.x, y: p.boats.y, glance: "some boats", name: "the boats", told: p.boatWords, tall: 2, heading: faces(p.boats), many: p.fishing });
  const astern = (m: number) => ({ x: p.berth.x - m * Maths.sin((p.berth.heading * Math.PI) / 180), y: p.berth.y - m * Maths.cos((p.berth.heading * Math.PI) / 180) });
  const vessel = (id: string, v: { glance: string; name: string; told: string; shape: string; rig?: string }, m: number, many?: number) => things.push({ id, kind: "vessel", ...astern(m), glance: v.glance, name: v.name, told: v.told, rig: v.rig ?? (many && many > 2 ? MANY : LUGS), tall: truckOf(v.shape), shape: v.shape, heading: p.berth.heading, ...(many ? { many } : {}) });
  if (c.lying) LYING[c.lying].forEach((v, i) => vessel(i ? `vessel-${i + 1}` : "vessel", v, v.astern));
  else if (p.quiet) vessel("vessel", p.quiet, 0, p.quiet.many);
  const off = p.works[0] ?? p.boats, out = p.keep ?? { x: off.x + KEPT_OFF * (ship.x - off.x), y: off.y + KEPT_OFF * (ship.y - off.y) }, along = ((bearingTo(off, ship) + 90) * Math.PI) / 180;
  (c.patrols ?? []).forEach((k, i) => things.push({ id: `patrol-${i + 1}`, kind: "vessel", x: out.x + APART * i * Maths.sin(along), y: out.y + APART * i * Maths.cos(along), ...KEEPS[k], rig: k === "gun-brig" ? BRIG : LUGS, tall: truckOf(k), shape: k, heading: Math.round(bearingTo(ship, off)) }));
  return { place: harbour, name: place(harbour).name, things, post: DISTRICTS.find((d) => d.harbours.includes(harbour))!.post, alarmAt, found: [], bearings: {}, aloft: 0 };
}
