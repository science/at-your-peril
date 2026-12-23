/** Shapes made from others for the inn's harbour (T208): a ship laid up in ordinary, the sheer hulk, and a ship's cutter. */
import type { ShipShape } from "../../../../src/ship/shape.ts";

const bare = (s: ShipShape, id: string): ShipShape => ({ ...s, id, masts: [], sails: [], guns: [], chase: [], boats: [] });
/** Laid up: her masts, yards, guns and boats out of her. */
export function ORDINARY(s: ShipShape): ShipShape { const o = bare(s, "ordinary"); delete o.bowsprit; return o; }
/** An old ship cut down a deck, to carry the sheers. */
export function HULK(s: ShipShape): ShipShape {
  const k = 0.88, h = s.hull, o = bare(s, "sheerhulk"); delete o.bowsprit;
  o.hull = { lwl: h.lwl * k, beam: h.beam * k, draught: h.draught * 0.7, deck: 5.0, rail: 6.4, open: false, outline: h.outline.map(([x, y]) => [x * k, y * k] as [number, number]) };
  return o;
}
const HALF: readonly (readonly [number, number])[] = [[4.1, 0], [3.8, 0.35], [3.1, 0.68], [2.0, 0.92], [0.5, 1.02], [-1.2, 0.99], [-2.7, 0.84], [-3.7, 0.62], [-4.1, 0.5]];
/** A cutter of 27 feet, pulling eight oars. */
export const CUTTER_SHAPE: ShipShape = { id: "cutter", hull: { lwl: 8.2, beam: 2.04, draught: 0.5, deck: 0.1, rail: 0.62, open: true, outline: [...HALF, ...HALF.slice(1).reverse().map(([x, y]) => [x, -y] as const)].map(([x, y]) => [x, y]) }, masts: [], sails: [], guns: [], chase: [], boats: [] };
