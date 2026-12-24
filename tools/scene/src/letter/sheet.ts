/** A sheet that lies on a painted desk, and what is written on it: where a place on the paper is in the painting, and back. Pure sums (test/scene/sheet.test.ts); paper.ts writes on it. */
export interface Spot { x: number; y: number }
/** Nine numbers, by rows: it takes a place, 0 to 1 across and down, from one flat thing to another seen aslant. */
export type Flat = readonly [number, number, number, number, number, number, number, number, number];
/** The sheet's height over its width, as it is when it is looked straight down on. */
export const RATIO = 1.6;

/** The four corners of each painted sheet, from its top left round by the right, 0 to 1 across and down the painting. They were measured on the paintings; those of the answer are where the sheet would end if its corners lay flat. */
const ANSWER = [{ x: 0.344, y: 0.176 }, { x: 0.641, y: 0.172 }, { x: 0.7025, y: 0.938 }, { x: 0.3125, y: 0.957 }] as const;
export const CORNERS: Record<string, readonly [Spot, Spot, Spot, Spot]> = { "letter-paper": [{ x: 0.3406, y: 0.179 }, { x: 0.6395, y: 0.1778 }, { x: 0.7012, y: 0.955 }, { x: 0.3133, y: 0.961 }], "letter-answer-hole": ANSWER, "letter-answer-whole": ANSWER };

/** From the sheet to the painting: the one flat thing that puts its four corners where they are. */
export function toPainting([a, b, c, d]: readonly [Spot, Spot, Spot, Spot]): Flat {
  const ux = b.x - c.x, uy = b.y - c.y, vx = d.x - c.x, vy = d.y - c.y, sx = a.x - b.x + c.x - d.x, sy = a.y - b.y + c.y - d.y, by = ux * vy - vx * uy, g = (sx * vy - vx * sy) / by, h = (ux * sy - sx * uy) / by;
  return [b.x - a.x + g * b.x, d.x - a.x + h * d.x, a.x, b.y - a.y + g * b.y, d.y - a.y + h * d.y, a.y, g, h, 1];
}
/** The way back. */
export function turned([a, b, c, d, e, f, g, h, i]: Flat): Flat {
  const k = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
  return [(e * i - f * h) / k, (c * h - b * i) / k, (b * f - c * e) / k, (f * g - d * i) / k, (a * i - c * g) / k, (c * d - a * f) / k, (d * h - e * g) / k, (b * g - a * h) / k, (a * e - b * d) / k];
}
export const put = (m: Flat, p: Spot): Spot => { const w = m[6] * p.x + m[7] * p.y + m[8]; return { x: (m[0] * p.x + m[1] * p.y + m[2]) / w, y: (m[3] * p.x + m[4] * p.y + m[5]) / w }; };
