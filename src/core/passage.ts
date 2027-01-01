/**
 * How a vessel goes along a line on the chart (docs/design/the-chart-book.md, 4): her speed at each angle from the wind, and how she must head for what she makes
 * good. Pure. Read by the page's Passage tool, which lays a passage off, and by the road home with the news, which carries one out (src/exercise/news-road.ts).
 */
export interface Sailing {
  /** How near the wind she lies, and what she makes good there (degrees from the wind). */
  lies: number; made: number;
  /** From full and by round to before the wind: the angle, and her speed through the water (kn). */
  speeds: [number, number][];
}

/** Her speed at an angle from the wind (kn), between the figures on either side. */
export function speedAt(c: Sailing, twa: number): number {
  const s = c.speeds;
  if (!s.length) return 0;
  if (twa <= s[0]![0]) return s[0]![1];
  const k = s.findIndex(([a]) => a >= twa);
  if (k < 0) return s.at(-1)![1];
  const [a0, v0] = s[k - 1]!, [a1, v1] = s[k]!;
  return v0 + ((v1 - v0) * (twa - a0)) / (a1 - a0);
}

/** How she must head to make good a track so far from the wind: her leeway is the whole of it close-hauled and none by a broad reach. */
export function heads(c: Sailing, track: number): number {
  const leeway = c.made - c.lies;
  let twa = track;
  for (let i = 0; i < 20; i++) twa = track - Math.max(0, leeway * (1 - (twa - c.lies) / (112.5 - c.lies)));
  return twa;
}
