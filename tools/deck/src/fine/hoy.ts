/**
 * The dockyard hoy as the new view draws her (docs/design/the-naval-view.md). The game holds her as an object with a footprint and a
 * height, and sends no shape for her, so the page keeps one of its own, to the game's own size: a bluff single-masted vessel with a gaff
 * mainsail on a boom, a foresail on her stay and a jib. The frame says nothing of how her sails are trimmed; they are drawn to the wind.
 */
import type { ShipShape } from "../../../../src/ship/shape.ts";

const HALF: readonly (readonly [number, number])[] = [[8.6, 0], [8.35, 0.95], [7.6, 1.75], [6.2, 2.45], [4, 2.85], [1, 2.95], [-2.5, 2.9], [-5.5, 2.6], [-7.6, 2.05], [-8.6, 1.5]];

export const HOY: ShipShape = {
  id: "hoy",
  hull: {
    lwl: 17.2, beam: 5.9, draught: 1.9, deck: 0.95, rail: 1.75, open: false,
    outline: [...HALF, ...HALF.slice(1).reverse().map(([x, y]) => [x, -y] as const)].map(([x, y]) => [x, y]),
  },
  masts: [{ id: "main", x: 2.4, rake: 1.5, tops: [12.6, 18], radius: 0.19 }],
  bowsprit: { from: [7.4, 1.75], to: [14.2, 3.5] },
  sails: [
    { id: "mainsail", mast: "main", group: "spanker", kind: "fore-aft", points: [[2.1, 0, 2.9], [1.85, 0, 11], [-4.6, 0, 14.6], [-9.4, 0, 3.3]], area: 88 },
    { id: "foresail", mast: "main", group: "head", kind: "fore-aft", points: [[8.3, 0, 2.3], [2.7, 0, 11.6], [3, 0, 2.6]], area: 25 },
    { id: "jib", mast: "bowsprit", group: "head", kind: "fore-aft", points: [[13.8, 0, 3.5], [2.9, 0, 15.4], [5.6, 0, 3.4]], area: 40 },
  ],
  guns: [], chase: [], boats: [],
};

/** How she trims to the wind (deg off her bow, + starboard): each boom and sheet off to leeward, further the more it draws aft; + is to larboard. */
export function hoyTrim(windFrom: number): Record<string, number> {
  const off = Math.abs(windFrom), side = windFrom >= 0 ? 1 : -1, out = Math.max(8, Math.min(72, (off - 30) * 0.55));
  return { spanker: side * out, head: side * Math.min(35, out * 0.7) };
}
