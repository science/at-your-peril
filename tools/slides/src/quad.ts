/** The place of a sheet of paper in a picture: from its four corners, the flat square it is (tools/slides). Pure. */

type Matrix = [number, number, number, number, number, number, number, number, number];

/** The unit square's corners taken to these four, from the top left and round with the clock (Heckbert, 1989). */
export function unitToQuad(q: [number, number][]): Matrix {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q as [[number, number], [number, number], [number, number], [number, number]];
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1, g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h, 1];
}

/** From a place in the picture to a place on the sheet, 0 to 1 across and down it. By rows. */
export function quadToUnit(q: [number, number][]): Matrix {
  const [a, b, c, d, e, f, g, h, i] = unitToQuad(q);
  const m: Matrix = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d];
  return m.map((v) => v / m[8]) as Matrix;
}

export function onto(m: Matrix, x: number, y: number): [number, number] {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
}
