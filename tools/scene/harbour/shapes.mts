/**
 * The ships in the inn's window (T208), written to a file for the page, which does not load the game's classes:
 *   npx tsx tools/scene/harbour/shapes.mts
 * The frigate and the Pelican are the game's own. The game has no ship of the line, so the Ramillies, a 74 of two gundecks, is made here from
 * the frigate's shape, by the usual size of her class (a gundeck of 168 feet, 47 feet broad, her main truck some 190 feet above the water).
 */
import { writeFileSync } from "node:fs";
import { ALBATROSS } from "../../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../../src/ship/classes/apollo.ts";
import { scaledShape, shapeOf, type ShipShape } from "../../../src/ship/shape.ts";

const K = 1.25, UP = 2.7;
function seventyFour(): ShipShape {
  const s = scaledShape(shapeOf(APOLLO), K, "ramillies"), h = s.hull, raised = h.raised!;
  // Her sides are a deck higher than a frigate's; what stands on the rail goes up with it.
  const rail = 8.8, foot = rail + 1.3;
  h.deck = 4.75; h.rail = rail; h.raised = { ...raised, deck: 6.95, rail };
  s.bowsprit = { from: [s.bowsprit!.from[0], s.bowsprit!.from[1] + UP], to: [s.bowsprit!.to[0], s.bowsprit!.to[1] + UP] };
  for (const q of s.sails) {
    if (q.mast === "bowsprit") q.points = q.points.map((p, i) => [p[0], p[1], i === 1 ? p[2] : p[2] + UP]);
    else q.points = q.points.map((p) => [p[0], p[1], Math.max(p[2], foot + (q.id === "spanker" ? 0.6 : 0))]);
  }
  s.sails = s.sails.filter((q) => q.kind !== "studding");
  const half = (x: number) => { const o = h.outline.filter((p) => p[1] >= 0).sort((a, b) => a[0] - b[0]); for (let i = 1; i < o.length; i++) if (x <= o[i]![0]) { const a = o[i - 1]!, b = o[i]!; return a[1] + ((b[1] - a[1]) * (x - a[0])) / Math.max(1e-6, b[0] - a[0]); } return 0; };
  // Fourteen of a side on the upper deck; the lower deck's fourteen are drawn on her side (tools/scene/src/harbour/fleet.ts).
  s.guns = (["larboard", "starboard"] as const).flatMap((side) => Array.from({ length: 14 }, (_, i) => { const x = 20.4 - i * 3.0; return { id: `upper-${side}-${i + 1}`, x, y: (side === "starboard" ? 1 : -1) * (half(x) - 1.8), z: 5.55, side, deckId: "upper" as const, deck: h.deck, carronade: false, length: 2.77, bore: 0.13 }; }));
  s.chase = [];
  return s;
}
const plain = (s: ShipShape): ShipShape => ({ ...s, sails: s.sails.filter((q) => q.kind !== "studding"), chase: [] });
/** The Pelican refits: her topmasts are struck, her topsail and topgallant yards down on deck, and her jib-boom in. */
function struck(s: ShipShape): ShipShape {
  const b = s.bowsprit!, k = 0.55;
  return { ...s, masts: s.masts.map((m) => ({ ...m, tops: [m.tops[0]!, m.tops[0]! + 1.6] })), bowsprit: { from: b.from, to: [b.from[0] + (b.to[0] - b.from[0]) * k, b.from[1] + (b.to[1] - b.from[1]) * k] }, sails: s.sails.filter((q) => q.id.endsWith("course") || q.id === "spanker") };
}
const round = (_: string, v: unknown): unknown => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);
const out = { flagship: seventyFour(), frigate: plain(shapeOf(APOLLO)), pelican: struck(plain(shapeOf(ALBATROSS))) };
writeFileSync(new URL("../public/harbour/shapes.json", import.meta.url), JSON.stringify(out, round));
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.hull.lwl.toFixed(1)} m, ${v.sails.length} sails`).join("\n"));
