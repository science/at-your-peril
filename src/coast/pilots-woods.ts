/**
 * What grows about the pilot's bay (docs/design/the-pilots-channel.md, "The land"; T255; the user, 2026-12-27: "more trees near the cove, where the flash
 * of light comes from ... an abandoned line of coast"). Oak and holm-oak woods fill the valleys and come down to the head of the beach; thorn and gorse
 * stand about on the hill, bent over by the west wind. Nobody lives there: no house, no smoke, no field. It is for the eye alone: no rule of the game reads
 * it. The trees stand in the same places in every game, and so do their heights.
 *
 * Three rules are kept for the pilot's sake: the marks are to be seen from where he uses them; no other tree stands near the lone one, though there are
 * others to be taken for it farther off; and nothing stands between the friends' light and the sea. Figures are ESTIMATES.
 */
import * as Maths from "../core/maths.ts";
import { onTheLine, byTheLine, PILOTS_MARKS, valleyAt } from "./pilots-bay.ts";
import { fixedDraw } from "./period-chart.ts";
import type { Coast } from "./coast.ts";

export type TreeKind = "oak" | "holm" | "thorn" | "gorse";
export const TREE_KINDS: readonly TreeKind[] = ["oak", "holm", "thorn", "gorse"];
/** One tree: where its foot is (m, as the coast's), how tall it is (m), and what it is. */
export interface Tree { x: number; y: number; tall: number; kind: TreeKind }

/** So far between the places a wood's trees may stand in (m), and those of the open hill. */
const IN_WOOD = 16, ON_HILL = 56;
/** Nothing grows below this (m above low water): the beach. */
const ABOVE = 12.4;
/** Kept bare: either side of the line that the rock and the mill are seen along, and round each mark (m). */
const LINE_BARE = 60, BARE: Record<string, number> = { spire: 110, tree: 400, rock: 45, mill: 130 };
/** The wood goes up a valley's side so far from its floor (m), thinning over the last of it. */
const WOOD_TO = 210, THINS = 110;
/** A wood is this near the sea and no nearer on open ground (m): the wind will not let it. At the cove, which lies sheltered, it comes to the beach. */
const SEAWARD = 90;

/** The land's height at a place (m above low water). */
export function heightOf(c: Pick<Coast, "depth" | "cell" | "cols" | "rows" | "x0" | "y0">, x: number, y: number): number {
  const i = Math.floor((x - c.x0) / c.cell), j = Math.floor((y - c.y0) / c.cell);
  return i < 0 || j < 0 || i >= c.cols || j >= c.rows ? -50 : -c.depth[j * c.cols + i]! / 10;
}

/** A smooth patchiness from 0 to 1, a draw to every `step` metres. */
function patch(x: number, y: number, step: number, salt: number): number {
  const i = Math.floor(x / step), j = Math.floor(y / step), e = (f: number) => f * f * (3 - 2 * f), u = e(x / step - i), v = e(y / step - j), at = (a: number, b: number) => fixedDraw(a * 73 + 11, b * 151 + 7, salt);
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}

/** Whether anything may grow there for the marks' sake: `low`, gorse to a man's knee, may stand on the line behind the rock. */
function allowed(x: number, y: number, low: boolean): boolean {
  const { along, off } = byTheLine({ x, y }), edge = LINE_BARE + 70 * patch(x, y, 130, 61);
  if (along > 0 && along < 2400 && Math.abs(off) < edge && !(low && along > 760 && along < 2050)) return false;
  // Before the friends' light, which is shown from the head of the beach.
  if (Math.abs(x) < 45 && y > 5) return false;
  return PILOTS_MARKS.every((m) => Maths.hypot(x - m.x, y - m.y) > BARE[m.id]!);
}

/** Everything that grows there and could be seen from the water, from the south-west corner on. */
export function pilotsTrees(c: Coast): Tree[] {
  const trees: Tree[] = [], h = (x: number, y: number) => heightOf(c, x, y);
  const nearSea = (x: number, y: number) => [[0, 1], [0.7, 0.7], [-0.7, 0.7]].some(([e, n]) => h(x + e! * SEAWARD, y + n! * SEAWARD) < ABOVE);
  const put = (step: number, salt: number, of: (x: number, y: number, up: number, draw: number, size: number) => Omit<Tree, "x" | "y"> | null) => {
    for (let j = 0; j * step < 3300; j++) for (let i = 0; i * step < 7900; i++) {
      const x = Math.round(-3950 + (i + fixedDraw(i, j, salt)) * step), y = Math.round(-2250 + (j + fixedDraw(i, j, salt + 1)) * step), up = h(x, y);
      if (up < ABOVE) continue;
      const t = of(x, y, up, fixedDraw(i, j, salt + 2), fixedDraw(i, j, salt + 3));
      if (t && allowed(x, y, t.tall < 2.2)) trees.push({ x, y, ...t });
    }
  };
  put(IN_WOOD, 41, (x, y, _up, draw, size) => {
    const v = valleyAt(x, y), cove = Math.abs(x) < 420 && y > -350;
    if (v.off > WOOD_TO + (cove ? 60 : 0) || (!cove && nearSea(x, y))) return null;
    const thick = Math.min(1, (WOOD_TO - v.off) / THINS) * (0.35 + 1.1 * patch(x, y, 95, 45)) + (cove ? 0.25 : 0);
    if (draw > thick) return null;
    // Tall in the bottom, low and close at the top of the slope and by the sea.
    const shelter = Math.max(0.5, 1 - v.off / 330) * (cove && y > -20 ? 0.75 : 1);
    return { kind: patch(x, y, 60, 46) > 0.56 ? "holm" : "oak", tall: Math.round((6.5 + 6.5 * size) * shelter * 10) / 10 };
  });
  put(ON_HILL, 51, (x, y, up, draw, size) => {
    const grows = patch(x, y, 210, 55);
    // Here and there a thorn or a pine has got up to a tree's height, and may be taken for the lone one by a captain who looks for it in the wrong place.
    if (draw < 0.035 && up > 22 && grows > 0.4) return { kind: "thorn", tall: Math.round((6 + 4 * size) * 10) / 10 };
    if (draw < 0.10 + 0.30 * grows) return { kind: "thorn", tall: Math.round((2.2 + 2.2 * size) * 10) / 10 };
    return draw < 0.35 + 0.6 * grows ? { kind: "gorse", tall: Math.round((1 + 1.1 * size) * 10) / 10 } : null;
  });
  return trees.filter((t) => shows(c, t) && !behindTheLone(c, t));
}

/** Where she may lie when she looks at the land: along the way she beats, the line in, and the pool. */
export const LOOKS_FROM: readonly { x: number; y: number }[] = [{ x: 300, y: 4200 }, { x: -1900, y: 3800 }, onTheLine(-2100), onTheLine(-900), onTheLine(0)];
/** The eye above low water at the least of the tide she can be there in (m). */
const EYE = 11;

/** Whether the line from an eye on the water to a point on the land clears the ground, and what grows if `over` gives its height. */
export function clearSight(c: Coast, from: { x: number; y: number }, to: { x: number; y: number; up: number }, over?: (x: number, y: number) => number, eye = EYE): boolean {
  const d = Maths.hypot(to.x - from.x, to.y - from.y), n = Math.floor(d / 40);
  for (let k = 1; k < n; k++) {
    const f = k / n, x = from.x + (to.x - from.x) * f, y = from.y + (to.y - from.y) * f, up = heightOf(c, x, y);
    if (up > 10 && up + (over?.(x, y) ?? 0) > eye + (to.up - eye) * f) return false;
  }
  return true;
}

/**
 * The lone tree stands against the sky and by itself: from where he begins, where he goes about, where the user lay hove to and could not find it
 * (2026-12-29), and the entry, within this angle of it (degrees) no other tree is to be seen at all, and no bush higher than its foot. The head is bare to
 * the wind, and so is the moor behind it.
 */
const ALONE = 4.3, BUSH = 4.5;
/** The page draws the ground up to this much lower than the game has it (m; tools/deck/src/fine/ground.ts), and more shows over it. */
const ROUGH = 3.5;
const LOOKS_FOR_IT = [LOOKS_FROM[0]!, LOOKS_FROM[1]!, onTheLine(-3783, -71), LOOKS_FROM[2]!];
function behindTheLone(c: Coast, t: Tree): boolean {
  const lone = PILOTS_MARKS.find((m) => m.id === "tree")!, foot = heightOf(c, lone.x, lone.y);
  return LOOKS_FOR_IT.some((p) => {
    const way = (q: { x: number; y: number }) => (Maths.atan2(q.x - p.x, q.y - p.y) * 180) / Math.PI, far = (q: { x: number; y: number }) => Maths.hypot(q.x - p.x, q.y - p.y);
    const up = heightOf(c, t.x, t.y) + t.tall;
    return Math.abs(way(t) - way(lone)) < ALONE && ((up - EYE) / far(t) > (foot + 1 - EYE) / far(lone) || (t.tall > BUSH && clearSight(c, p, { x: t.x, y: t.y, up: up + ROUGH })));
  });
}

/** Its top is to be seen from somewhere: those behind the hill are left out, which is most of them. */
const shows = (c: Coast, t: Tree): boolean => { const up = heightOf(c, t.x, t.y) + t.tall; return LOOKS_FROM.some((p) => clearSight(c, p, { x: t.x, y: t.y, up })); };
