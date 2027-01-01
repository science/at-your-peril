/** How a signal flag is sewn, by its colours and its pattern (`FLAGS`, orders/signals.ts): for the god view and the deck page alike. */

/** One piece of a signal flag: a polygon (x from the hoist, y from the head, in the flag's own units) and its colour's name. */
export interface FlagPart { color: string; poly: number[] }

/**
 * A signal flag `w` by `h` as coloured polygons, the later laid over the earlier. A pendant is twice
 * as long and tapers to a point at the fly. A flag "stopped" (the weft) is gathered in the middle.
 */
export function flagParts(design: { colors: string[]; pattern: string; pendant?: boolean }, w: number, h: number): FlagPart[] {
  const c0 = design.colors[0] ?? "white", c1 = design.colors[1] ?? c0;
  const rect = (x0: number, y0: number, x1: number, y1: number) => [x0, y0, x1, y0, x1, y1, x0, y1];
  if (design.pendant) {
    if (design.colors.length < 2) return [{ color: c0, poly: [0, 0, 2 * w, h / 2, 0, h] }];
    return [
      { color: c0, poly: [0, 0, w, h / 4, w, (3 * h) / 4, 0, h] },
      { color: c1, poly: [w, h / 4, 2 * w, h / 2, w, (3 * h) / 4] },
    ];
  }
  const field: FlagPart = { color: c0, poly: rect(0, 0, w, h) };
  const t = Math.min(w, h) / 4; // the breadth of a cross, a stripe or a border
  switch (design.pattern) {
    // The ensign hoisted union down (T44): its canton at the lower corner by the staff.
    case "ensign-inverted": return [field, { color: c1, poly: rect(0, h / 2, w / 2, h) }];
    case "stopped": return [{ color: c0, poly: [0, 0, w / 2, h / 2, 0, h] }, { color: c0, poly: [w, 0, w / 2, h / 2, w, h] }];
    case "vertical-halves": return [{ color: c0, poly: rect(0, 0, w / 2, h) }, { color: c1, poly: rect(w / 2, 0, w, h) }];
    case "quartered": return [
      { color: c0, poly: rect(0, 0, w / 2, h / 2) }, { color: c1, poly: rect(w / 2, 0, w, h / 2) },
      { color: c1, poly: rect(0, h / 2, w / 2, h) }, { color: c0, poly: rect(w / 2, h / 2, w, h) },
    ];
    case "horizontal-stripes": {
      const n = design.colors.length;
      return design.colors.map((color, i) => ({ color, poly: rect(0, (i * h) / n, w, ((i + 1) * h) / n) }));
    }
    case "cross": return [field, { color: c1, poly: rect((w - t) / 2, 0, (w + t) / 2, h) }, { color: c1, poly: rect(0, (h - t) / 2, w, (h + t) / 2) }];
    case "vertical-stripe": return [field, { color: c1, poly: rect(w / 3, 0, (2 * w) / 3, h) }];
    case "centre": return [field, { color: c1, poly: rect(w / 3, h / 3, (2 * w) / 3, (2 * h) / 3) }];
    case "border": return [{ color: c1, poly: rect(0, 0, w, h) }, { color: c0, poly: rect(t, t, w - t, h - t) }];
    case "diagonal": return [field, { color: c1, poly: [w, 0, w, h, 0, h] }];
    case "saltire": return [
      field,
      { color: c1, poly: [0, 0, t, 0, w, h - t, w, h, w - t, h, 0, t] },
      { color: c1, poly: [w, 0, w, t, t, h, 0, h, 0, h - t, w - t, 0] },
    ];
    default: return [field];
  }
}
