/**
 * A pace aside (docs/design/the-naval-view.md): his own masts stand between the captain and a third of the horizon, and in the glass a mast
 * five yards off fills the third of it. So does a man who must keep his place: a lookout, or one of a gun's crew serving it. With the glass
 * up he steps aside until it is clear, as anyone would. Pure.
 */
const MOST = 1.2;

/** What stands in his way: a mast or a man (body axes, m: `x` forward, `y` to starboard, half as broad as `r`). */
export interface InWay { x: number; y?: number; r: number }

/**
 * How far to step (m, + to his right as he looks) from `at` (body axes: x forward, y to starboard), looking `yaw` degrees off the bow through
 * a glass `half` degrees from its middle to its edge: the shortest step that clears it, or that clears the most of it. `now` is how far he
 * has stepped already: between two as good he stays on the side he is.
 */
export function paceAside(at: { x: number; y: number }, yaw: number, half: number, inWay: readonly InWay[], now = 0): number {
  const a = (yaw * Math.PI) / 180, k = Math.tan((half * Math.PI) / 180);
  const seen = inWay.map((m) => { const dx = m.x - at.x, dy = (m.y ?? 0) - at.y; return { along: dx * Math.cos(a) + dy * Math.sin(a), across: -dx * Math.sin(a) + dy * Math.cos(a), r: m.r }; }).filter((m) => m.along >= 0.5 && Math.abs(m.across) < m.along * k + m.r + MOST);
  // The share of the glass they fill between them, from so far aside, and a little for the walk.
  const cost = (s: number) => seen.reduce((sum, m) => sum + Math.max(0, Math.min(k, (m.across - s + m.r) / m.along) - Math.max(-k, (m.across - s - m.r) / m.along)) / (2 * k), 0) + 0.02 * Math.abs(s) + 0.02 * Math.abs(s - now);
  let best = 0;
  for (const m of seen) for (const side of [-1, 1]) { const s = Math.max(-MOST, Math.min(MOST, m.across + side * (m.along * k + m.r))); if (cost(s) < cost(best) - 1e-9) best = s; }
  return best;
}

/** How far he gets up, on a carronade's slide, to look through the glass (m): on the deck, the hammocks along her rail hide the hull of a ship within two cables. */
export const UP = 0.4;
