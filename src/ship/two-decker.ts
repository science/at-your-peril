/**
 * A French ship of the line of 74 guns, as the picture draws her far off (docs/design/level-3-the-fight.md, "The fleet, and running down to it"). No class of ours has two gun decks and none
 * is sailed by the engine: this is the 32-gun frigate's shape made larger to a 74's length, breadth and height of mast, with a second tier of guns under the first. The dimensions are
 * those of the common French 74 (gundeck about 183 English feet, beam 48), her lower sills and her decks ESTIMATES.
 */
import type { BodyPt } from "./outline.ts";
import { hullOutline } from "./outline.ts";
import { shapeOf, type GunShape, type ShipShape } from "./shape.ts";
import { THAMES } from "./classes/thames.ts";

export const TWO_DECKER_ID = "two-decker";
const SIZE = { lwl: 53, beam: 14.6, draught: 7, truck: 56 };
/** The lower gun deck, the upper in the waist, and the quarterdeck, above the water; and how high over its deck a gun's bore is (m). */
const DECKS = { lower: 1.3, upper: 3.7, quarter: 5.8, rail: 7.1, bore: 0.8 };

export function twoDecker(): ShipShape {
  const s = shapeOf(THAMES), long = SIZE.lwl / s.hull.lwl, wide = SIZE.beam / s.hull.beam, tall = SIZE.truck / Math.max(...s.masts.map((m) => m.tops.at(-1)!));
  const gun = (g: GunShape, id: string, deck: number): GunShape => ({ ...g, id, x: g.x * long, y: g.y * wide, z: deck + DECKS.bore, deck, length: g.length * 1.15, bore: g.bore * 1.15 });
  const upper = s.guns.filter((g) => g.deckId === "upper");
  return {
    ...s, id: TWO_DECKER_ID,
    hull: {
      ...SIZE, outline: hullOutline(SIZE.lwl, SIZE.beam) as BodyPt[], deck: DECKS.upper, rail: DECKS.rail,
      raised: { deck: DECKS.quarter, rail: DECKS.rail, aftOf: s.hull.raised!.aftOf * long, foreOf: s.hull.raised!.foreOf * long }, open: false, look: { sheer: 0.25, tumblehome: 0.11, sides: "yellow" },
    },
    masts: s.masts.map((m) => ({ ...m, x: m.x * long, tops: m.tops.map((z) => z * tall), radius: m.radius * 1.4 })),
    bowsprit: { from: [s.bowsprit!.from[0] * long, DECKS.rail], to: [s.bowsprit!.to[0] * long, DECKS.rail + (s.bowsprit!.to[1] - s.bowsprit!.from[1]) * long] },
    sails: s.sails.map((x) => ({
      ...x, points: x.points.map(([a, b, c]) => [a * long, b * long, c * tall] as [number, number, number]), ...(x.pivot !== undefined ? { pivot: x.pivot * long } : {}),
      ...(x.yard ? { yard: { z: x.yard.z * tall, length: x.yard.length * long } } : {}), area: x.area * long * tall,
    })),
    guns: [
      ...upper.map((g) => gun(g, `lower-${g.id}`, DECKS.lower)), ...upper.map((g) => gun(g, g.id, DECKS.upper)),
      ...s.guns.filter((g) => g.deckId !== "upper").map((g) => gun(g, g.id, DECKS.quarter)),
    ],
    chase: [], boats: s.boats,
  };
}
