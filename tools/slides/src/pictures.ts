/**
 * What the slideshow knows of its pictures (tools/slides): which one a frame shows, how one gives way to the next, and where in
 * each lie the things that matter, its flames, and its paper. Pure. Places are fractions of the picture, from its top left.
 */
import type { EveningFrame, Thing } from "../../../src/exercise/evening.ts";

/** The parts of a frame the pictures are chosen by. The later ones are the inn's (docs/design/in-your-own-words.md). */
export interface Shown {
  beat: string;
  room?: EveningFrame["room"];
  things?: Thing[];
  where?: "cabin" | "inn";
  hour?: "day" | "evening" | "dusk" | "night" | number;
  harbour?: "flagship-lying" | "flagship-sailing" | "quiet";
  /** Which way the talk has gone, from the frame in which he leaves the table: step, stay, flag or hurt. */
  end?: string;
  /** Whether Mr Ashby has touched his wine. Left out, he has. */
  drank?: boolean;
}

/** The foot of a flame, its height, and half its width in heights of the picture. */
export interface Flame { x: number; y: number; tall: number; wide: number }
/** Light that comes and goes on what is about it. `by`: which of the page's two walks it follows. */
export interface Glow { x: number; y: number; reach: number; by: "candle" | "fire"; gain: number }

export interface Picture {
  aspect: number;
  /** Pictures of one place, object for object, melt into each other. */
  place: string;
  /** What must be seen whole, and never under words. */
  keep: { l: number; t: number; r: number; b: number };
  words: "below" | "right";
  /** Lines of words to leave room for, below the picture; or where they may begin across it, beside a sheet. */
  lines: number;
  from: number;
  flames?: Flame[];
  glows?: Glow[];
  /** Where the surgeon's list lies, by its corners, and the round shot that is on it. */
  slip?: { at: [number, number][]; shot?: { x: number; y: number; r: number } };
  /** What can be looked at, each by its own outline. */
  things?: Record<string, Outline>;
  /** The same place object for object when the light has gone: this one is mixed into it by degrees (stage.ts). */
  late?: string;
  /** The four corners of its paper, from the top left and round with the clock. */
  sheet?: [number, number][];
  /** What lies by for the sealing, and may be pressed: the letter, the wax, the seal. Its `sheet` may too. */
  press?: Outline[];
}

export type Outline = [number, number][];

const A = 16 / 9;
const box = (l: number, t: number, r: number, b: number): Outline => [[l, t], [r, t], [r, b], [l, b]];
const oval = (x: number, y: number, rx: number, ry = rx * A): Outline => Array.from({ length: 14 }, (_, i) => [x + rx * Math.cos((i * Math.PI) / 7), y + ry * Math.sin((i * Math.PI) / 7)]);
const corners = (...ps: [number, number][]): [number, number][] => ps.map(([x, y]) => [x / 2560, y / 1440]);

const candle = (x: number, y: number, tall: number, wide = tall * 0.17): Flame => ({ x, y, tall, wide });
const cabin = (candleFlame: Flame, lantern: Flame, things: Picture["things"], stove = false): Picture => ({
  aspect: A, place: "cabin", keep: { l: 0.15, t: 0.04, r: 0.966, b: 0.968 }, words: "below", lines: 3.7, from: 0,
  flames: [candleFlame, lantern],
  glows: [
    { x: candleFlame.x, y: candleFlame.y + 0.08, reach: 0.34, by: "candle", gain: 0.2 },
    { x: lantern.x, y: lantern.y + 0.04, reach: 0.4, by: "fire", gain: 0.1 },
    ...(stove ? [{ x: 0.488, y: 0.53, reach: 0.12, by: "fire" as const, gain: 0.34 }] : []),
  ],
  things,
});
const COSTLY: NonNullable<Picture["things"]> = {
  hole: [[0.283, 0.2], [0.302, 0.11], [0.332, 0.19], [0.345, 0.3], [0.33, 0.42], [0.305, 0.4], [0.282, 0.31]], ball: oval(0.284, 0.754, 0.037),
  list: [[0.203, 0.757], [0.349, 0.752], [0.336, 0.945], [0.17, 0.97]], sword: [[0.423, 0.605], [0.5, 0.572], [0.64, 0.572], [0.8, 0.615], [0.888, 0.65], [0.88, 0.676], [0.77, 0.655], [0.6, 0.648], [0.43, 0.644]],
  ensign: [[0.645, 0.545], [0.72, 0.525], [0.8, 0.55], [0.95, 0.62], [0.95, 0.73], [0.935, 0.81], [0.893, 0.775], [0.84, 0.69], [0.885, 0.677], [0.888, 0.648], [0.8, 0.613], [0.66, 0.585]],
  stove: box(0.44, 0.38, 0.55, 0.62), wine: box(0.362, 0.53, 0.4, 0.678), watch: oval(0.391, 0.202, 0.017, 0.05),
  hat: [[0.655, 0.225], [0.695, 0.125], [0.74, 0.095], [0.785, 0.125], [0.812, 0.24], [0.735, 0.262]], spyglass: box(0.09, 0.56, 0.33, 0.605),
  log: [[0.722, 0.735], [0.745, 0.7], [0.875, 0.72], [0.985, 0.915], [0.985, 0.965], [0.785, 0.965]],
};
const CLEAN: NonNullable<Picture["things"]> = {
  list: [[0.212, 0.765], [0.341, 0.754], [0.336, 0.935], [0.169, 0.972]], sword: [[0.413, 0.62], [0.5, 0.58], [0.62, 0.58], [0.8, 0.615], [0.842, 0.634], [0.8, 0.648], [0.6, 0.645], [0.43, 0.65]],
  ensign: [[0.643, 0.55], [0.7, 0.53], [0.8, 0.55], [0.925, 0.59], [0.94, 0.68], [0.9, 0.705], [0.842, 0.66], [0.842, 0.63], [0.75, 0.605], [0.65, 0.59]],
  stove: box(0.44, 0.36, 0.55, 0.62), wine: box(0.366, 0.53, 0.4, 0.678), watch: oval(0.373, 0.222, 0.018, 0.055),
  hat: [[0.648, 0.23], [0.69, 0.125], [0.735, 0.1], [0.785, 0.135], [0.812, 0.25], [0.72, 0.265]], spyglass: box(0.09, 0.558, 0.318, 0.605),
  log: [[0.72, 0.735], [0.745, 0.702], [0.87, 0.715], [0.948, 0.9], [0.945, 0.955], [0.775, 0.955]],
};
const UNBOARDED: NonNullable<Picture["things"]> = {
  list: [[0.21, 0.775], [0.352, 0.757], [0.348, 0.925], [0.184, 0.965]], stove: box(0.45, 0.4, 0.55, 0.625), wine: box(0.366, 0.538, 0.402, 0.685), watch: oval(0.4, 0.232, 0.017, 0.05),
  hat: [[0.665, 0.24], [0.7, 0.13], [0.75, 0.09], [0.8, 0.125], [0.82, 0.23], [0.735, 0.262]], spyglass: box(0.1, 0.558, 0.325, 0.607),
  log: [[0.72, 0.735], [0.745, 0.7], [0.88, 0.715], [0.977, 0.9], [0.972, 0.955], [0.782, 0.955]],
};
const HOLED: NonNullable<Picture["things"]> = {
  hole: [[0.3, 0.2], [0.315, 0.13], [0.336, 0.24], [0.346, 0.3], [0.332, 0.41], [0.31, 0.35], [0.3, 0.29]], ball: oval(0.2915, 0.75, 0.035),
  list: [[0.223, 0.76], [0.354, 0.752], [0.347, 0.925], [0.189, 0.95]], stove: box(0.442, 0.43, 0.545, 0.62), wine: box(0.365, 0.535, 0.401, 0.683), watch: oval(0.393, 0.235, 0.015, 0.045),
  hat: [[0.66, 0.235], [0.698, 0.12], [0.745, 0.1], [0.79, 0.135], [0.812, 0.245], [0.735, 0.255]], spyglass: box(0.1, 0.558, 0.312, 0.602),
  log: [[0.716, 0.735], [0.745, 0.7], [0.87, 0.715], [0.962, 0.905], [0.958, 0.955], [0.775, 0.95]],
};

const TABLE: Pick<Picture, "aspect" | "place" | "keep" | "words" | "lines" | "from"> = {
  aspect: A, place: "inn", keep: { l: 0.04, t: 0.135, r: 0.98, b: 0.94 }, words: "below", lines: 9, from: 0,
};
const FIRE: Glow = { x: 1.0, y: 0.42, reach: 0.34, by: "fire", gain: 0.2 };
const CHAIR: Outline = [[0.76, 0.445], [0.785, 0.41], [0.9, 0.41], [0.942, 0.44], [0.915, 0.65], [0.932, 0.8], [0.93, 0.885], [0.83, 0.8], [0.83, 0.715], [0.77, 0.69]];
/** The glass of the window, from its head to its sill. */
export const WINDOW = box(0.05, 0.0, 0.755, 0.555);
const SEEN: NonNullable<Picture["things"]> = {
  window: WINDOW, flagship: [[0.18, 0.335], [0.194, 0.2], [0.25, 0.2], [0.3, 0.23], [0.319, 0.36], [0.306, 0.43], [0.188, 0.43]], hulk: [[0.553, 0.41], [0.594, 0.4], [0.625, 0.227], [0.638, 0.227], [0.668, 0.4], [0.664, 0.455], [0.556, 0.455]],
  sloop: [[0.507, 0.355], [0.522, 0.338], [0.548, 0.336], [0.558, 0.36], [0.553, 0.382], [0.51, 0.382]], settle: [[0, 0.5], [0.04, 0.53], [0.06, 0.63], [0.12, 0.65], [0.118, 0.8], [0.09, 1], [0, 1]], chair: CHAIR,
  hat: [[0.484, 0.74], [0.525, 0.66], [0.565, 0.605], [0.61, 0.595], [0.655, 0.65], [0.688, 0.745], [0.6, 0.752]], gloves: [[0.682, 0.755], [0.72, 0.705], [0.8, 0.7], [0.83, 0.735], [0.8, 0.77], [0.69, 0.792]],
  glass: [[0.673, 0.565], [0.726, 0.565], [0.722, 0.66], [0.705, 0.68], [0.718, 0.73], [0.68, 0.73], [0.692, 0.68], [0.678, 0.65]],
  wine: [[0.336, 0.655], [0.419, 0.655], [0.408, 0.79], [0.386, 0.82], [0.412, 0.92], [0.35, 0.92], [0.372, 0.82], [0.35, 0.79]],
  candle: [[0.446, 0.53], [0.473, 0.53], [0.475, 0.77], [0.504, 0.8], [0.46, 0.825], [0.418, 0.8], [0.445, 0.77]],
};
/** His letter, where he laid it down. */
const LAID: NonNullable<Picture["things"]> = { paper: [[0.515, 0.76], [0.638, 0.735], [0.665, 0.775], [0.782, 0.86], [0.625, 0.94], [0.505, 0.82]] };
const without = (...ids: string[]) => Object.fromEntries(Object.entries(SEEN).filter(([k]) => !ids.includes(k)));
const byCandle = (f: Flame, things = SEEN): Picture => ({ ...TABLE, flames: [f], glows: [{ x: f.x, y: f.y + 0.14, reach: 0.36, by: "candle", gain: 0.2 }, FIRE], things });
const onTable = (f: Flame, more: Partial<Picture> = {}): Picture => ({
  aspect: A, place: "packet", keep: { l: 0.07, t: 0.04, r: 0.905, b: 0.735 }, words: "below", lines: 3.7, from: 0,
  flames: [f], glows: [{ x: f.x + 0.06, y: 0.36, reach: 0.62, by: "candle", gain: 0.2 }],
  press: [[[0.332, 0.457], [0.63, 0.39], [0.692, 0.64], [0.378, 0.727]], [[0.735, 0.63], [0.888, 0.46], [0.908, 0.5], [0.765, 0.68]], [[0.688, 0.32], [0.725, 0.298], [0.798, 0.465], [0.793, 0.53], [0.745, 0.54], [0.7, 0.41]]], ...more,
});
const PACKET_FLAME = candle(0.2262, 0.176, 0.122, 0.021);

/** The cabin three weeks after, by daylight. */
const MORNING: Picture = { aspect: A, place: "morning", keep: { l: 0.15, t: 0.04, r: 0.966, b: 0.968 }, words: "below", lines: 4.7, from: 0 };
/** One of the sealing's pictures as it is on each of the four days (painted.ts): with the shot or without, with the colours or without. */
const daysOf = (name: string, p: Picture): Record<string, Picture> => Object.fromEntries(["", "-clean", "-unboarded", "-unboarded-hole"].map((d) => [name + d, p]));

/** The table with his glass drunk from, and with it full (painted.ts). */
const glassOf = (name: string, p: Picture, late?: string): Record<string, Picture> => ({ [name]: { ...p, ...(late ? { late } : {}) }, [`${name}-full`]: { ...p, ...(late ? { late: `${late}-full` } : {}) } });

export const PICTURES: Record<string, Picture> = {
  "cabin-costly": { ...cabin(candle(0.2232, 0.557, 0.052), candle(0.6785, 0.127, 0.028), COSTLY), slip: { at: corners([555, 1100], [885, 1090], [850, 1330], [452, 1385]), shot: { x: 0.2848, y: 0.75, r: 0.066 } } },
  "cabin-clean": { ...cabin(candle(0.2228, 0.558, 0.042), candle(0.672, 0.133, 0.033), CLEAN, true), slip: { at: corners([547, 1108], [870, 1095], [845, 1320], [440, 1385]) } },
  "cabin-unboarded": { ...cabin(candle(0.2395, 0.578, 0.04), candle(0.68, 0.138, 0.035), UNBOARDED), slip: { at: corners([575, 1108], [898, 1088], [868, 1305], [475, 1380]) } },
  "cabin-unboarded-hole": { ...cabin(candle(0.2345, 0.563, 0.062), candle(0.6815, 0.131, 0.026), HOLED), slip: { at: corners([590, 1085], [903, 1082], [872, 1312], [485, 1352]), shot: { x: 0.2918, y: 0.748, r: 0.0625 } } },
  "cabin-paper": {
    aspect: A, place: "sheet", keep: { l: 0.044, t: 0.022, r: 0.572, b: 0.984 }, words: "right", lines: 18, from: 0.772,
    glows: [{ x: 0.67, y: 0.02, reach: 0.75, by: "candle", gain: 0.13 }], sheet: corners([136, 56], [1450, 50], [1448, 1392], [122, 1392]),
  },
  ...daysOf("cabin-folded", onTable(PACKET_FLAME)), ...daysOf("cabin-wax", onTable(PACKET_FLAME)), ...daysOf("cabin-sealed", onTable(PACKET_FLAME)),
  ...daysOf("cabin-cover", {
    aspect: A, place: "cover", keep: { l: 0.04, t: 0.06, r: 0.96, b: 0.825 }, words: "below", lines: 3.7, from: 0,
    flames: [candle(0.156, 0.182, 0.103, 0.02)], glows: [{ x: 0.2, y: 0.36, reach: 0.6, by: "candle", gain: 0.18 }], sheet: corners([654, 368], [1874, 368], [1879, 1166], [655, 1168]),
    press: [[[0.835, 0.62], [0.973, 0.395], [0.988, 0.43], [0.863, 0.68]], [[0.776, 0.24], [0.818, 0.228], [0.877, 0.452], [0.872, 0.525], [0.817, 0.53]]],
  }),
  "cabin-morning": MORNING, "cabin-morning-mended": MORNING, "cabin-morning-away": MORNING, "cabin-morning-mended-away": MORNING,
  "cabin-answer": {
    aspect: A, place: "answer", keep: { l: 0.06, t: 0.016, r: 0.674, b: 0.985 }, words: "right", lines: 18, from: 0.712,
    sheet: corners([190, 30], [1612, 40], [1640, 1412], [165, 1408]),
  },
  "cabin-answer-over": {
    aspect: A, place: "answer-over", keep: { l: 0.036, t: 0.016, r: 0.674, b: 0.985 }, words: "right", lines: 18, from: 0.712,
    sheet: corners([190, 30], [1612, 40], [1640, 1412], [165, 1408]),
  },
  "inn-outside": { aspect: A, place: "street", keep: { l: 0.06, t: 0.06, r: 0.93, b: 0.93 }, words: "below", lines: 3.7, from: 0, glows: [{ x: 0.82, y: 0.25, reach: 0.12, by: "fire", gain: 0.3 }, { x: 0.845, y: 0.62, reach: 0.1, by: "candle", gain: 0.25 }] },
  ...glassOf("inn-day", { ...TABLE, glows: [FIRE], things: SEEN }, "inn-dusk"),
  ...glassOf("inn-sailing", { ...TABLE, glows: [FIRE], things: SEEN }),
  ...glassOf("inn-letter", { ...TABLE, glows: [FIRE], things: { ...SEEN, ...LAID } }, "inn-dusk-letter"),
  ...glassOf("inn-dusk", byCandle(candle(0.4596, 0.553, 0.045))),
  ...glassOf("inn-dusk-letter", byCandle(candle(0.4596, 0.553, 0.045), { ...SEEN, ...LAID })),
  "inn-end-step": byCandle(candle(0.4594, 0.55, 0.043), { ...without("hat"), paper: [[0.432, 0.79], [0.45, 0.745], [0.492, 0.735], [0.502, 0.79], [0.46, 0.81]], chair: [[0.77, 0.68], [0.815, 0.62], [0.815, 0.415], [0.9, 0.4], [0.98, 0.42], [0.95, 0.65], [0.955, 0.92], [0.86, 0.86], [0.83, 0.72]] }),
  // The words have her topsails loosed, and the picture has not: the window is not pointed out.
  "inn-end-flag": byCandle(candle(0.4594, 0.553, 0.043), { ...without("hat", "gloves", "window", "flagship"), chair: [[0.735, 0.44], [0.8, 0.42], [0.91, 0.44], [0.912, 0.84], [0.88, 0.845], [0.84, 0.72], [0.74, 0.7]] }),
  "inn-end-hurt": byCandle(candle(0.4594, 0.632, 0.038), { ...without("hat"), chair: [[0.768, 0.67], [0.825, 0.62], [0.83, 0.42], [0.88, 0.415], [0.955, 0.44], [0.935, 0.65], [0.94, 0.89], [0.835, 0.82], [0.83, 0.71]] }),
  "inn-end-stay": { aspect: A, place: "window", keep: { l: 0.035, t: 0.05, r: 0.98, b: 0.975 }, words: "below", lines: 9, from: 0, flames: [candle(0.158, 0.142, 0.06)] },
};

/** Whether an outline holds this place, and how large it is. */
function holds(at: Outline, x: number, y: number): { inside: boolean; area: number } {
  let inside = false, area = 0;
  at.forEach(([ax, ay], i) => { const [bx, by] = at[(i + 1) % at.length]!; if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * (bx - ax)) inside = !inside; area += ax * by - bx * ay; });
  return { inside, area: Math.abs(area) };
}
/** Whether a press here is on the letter that is being sealed, or on what it is sealed with. */
export const pressed = (id: string, x: number, y: number): boolean => [PICTURES[id]?.sheet ?? [], ...(PICTURES[id]?.press ?? [])].some((at) => holds(at, x, y).inside);

/** The thing whose outline holds this place in the picture, of those there are words for: the smallest, where one lies on another. */
export function thingAt(id: string, x: number, y: number, among?: readonly string[]): string | null {
  let best: string | null = null, least = Infinity;
  for (const [name, at] of Object.entries(PICTURES[id]?.things ?? {})) {
    if (among && !among.includes(name)) continue;
    const { inside, area } = holds(at, x, y);
    if (inside && area < least) { best = name; least = area; }
  }
  return best;
}

const cabinOf = (r: Shown["room"]) => (r?.ensign ? (r.hole ? "cabin-costly" : "cabin-clean") : r?.hole ? "cabin-unboarded-hole" : "cabin-unboarded");

/** The picture for a frame, of those there are. `step`: how many of the sealing's steps have been done. */
export function pictureOf(f: Shown, there: readonly string[], step = 0): string {
  const first = (...ids: string[]) => ids.find((id) => there.includes(id)) ?? ids.at(-1)!;
  if (f.where === "inn") {
    if (f.beat === "outside") return first("inn-outside", "inn-day");
    if (f.end) return first(`inn-end-${f.end}`, "inn-dusk", "inn-day");
    if (f.beat === "done") return first("inn-dusk", "inn-day");
    const laid = !!f.things?.some((t) => t.id === "paper");
    // His glass is full until he drinks.
    const wine = (...ns: string[]) => first(...ns.flatMap((n) => (f.drank === false ? [`${n}-full`, n] : [n])));
    // By whatever light there is: the dusk is mixed into the day's picture (hours.ts).
    if (f.harbour === "flagship-sailing") return wine("inn-sailing", "inn-day");
    return wine(...(laid ? ["inn-letter"] : []), "inn-day");
  }
  switch (f.beat) {
    case "below": case "about": return cabinOf(f.room);
    case "answer": return step ? "cabin-answer" : first(f.room?.hole ? "cabin-morning-mended" : "cabin-morning", "cabin-answer");
    case "done": return first(f.room?.hole ? "cabin-morning-mended-away" : "cabin-morning-away", "cabin-answer");
    case "seal": {
      const day = cabinOf(f.room).slice("cabin".length).replace("-costly", ""), of = (n: string) => [n + day, n];
      return step ? first(...[of("cabin-folded"), of("cabin-wax"), [], of("cabin-cover")][step - 1] ?? [], ...of("cabin-sealed")) : "cabin-paper";
    }
    default: return "cabin-paper";
  }
}

/** From one picture to another: one melting into the next, or through the dark when he has moved. */
export function wayTo(from: string, to: string): { dark: boolean; seconds: number } {
  if (from === to) return { dark: false, seconds: 0 };
  const a = PICTURES[from]?.place, b = PICTURES[to]?.place;
  // He has gone, and his chair is not where it was: not one melting through the other.
  if (to.startsWith("inn-end") && b === "inn") return { dark: true, seconds: 2.8 };
  if (a === b) return { dark: false, seconds: a === "packet" ? 2.6 : 6 };
  return { dark: true, seconds: b === "window" ? 6.5 : 3.4 };
}
