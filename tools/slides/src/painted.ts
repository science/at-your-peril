/**
 * Pictures made from other pictures by painting something out (tools/slides/develop.ts): the round shot on a day when none came aboard,
 * the colours when nobody was boarded, his letter once he has put it away. Pure. Places are fractions of the picture.
 */
export interface Paint {
  /** What is painted over, and how soft its edge is. */
  shape: [number, number][];
  soft: number;
  /** With the dark of the room; or with a piece of the picture itself, or of another, drawn from one place to another: left, top, width, height; `flip`, as in a glass. */
  fill: "dark" | { from?: string; flip?: boolean; of: [number, number, number, number]; to: [number, number, number, number] };
  /** How much of what is under it it hides; all, if it is left out. */
  over?: number;
}
/** Something pressed into the wax: lines of it, each lit on one side and dark on the other. */
export interface Pressed { lines: [number, number][][]; wide: number }
const px = (...ps: [number, number][]): [number, number][] => ps.map(([x, y]) => [x / 2560, y / 1440]);
const box = (x: number, y: number, w: number, h: number): [number, number, number, number] => [x / 2560, y / 1440, w / 2560, h / 1440];

/** Beside the candle: the bulkhead and the table to the right of the shot, drawn out to the left over it. */
const SHOT: Paint = { shape: px([-60, -60], [424, -60], [428, 200], [416, 400], [300, 440], [-60, 440]), soft: 0.004, fill: { of: box(420, 0, 40, 460), to: box(-20, 0, 460, 460) } };
const COLOURS: Paint = { shape: px([1910, -60], [1880, 130], [1960, 192], [2140, 246], [2300, 300], [2395, 335], [2460, 385], [2476, 430], [2495, 520], [2620, 640], [2620, -60]), soft: 0.003, fill: "dark" };
const SHOT_ABOVE: Paint = { shape: px([-60, -60], [345, -60], [345, 200], [300, 250], [-60, 290]), soft: 0.006, fill: "dark" };
const COLOURS_ABOVE: Paint = { shape: px([2050, -60], [2220, 150], [2350, 265], [2420, 330], [2475, 360], [2475, 440], [2510, 540], [2620, 640], [2620, -60]), soft: 0.003, fill: "dark" };
/** The bare table, a little nearer than the folded letter. */
const LETTER: Paint = { shape: px([1160, 1070], [1420, 1070], [1420, 1200], [1160, 1200]), soft: 0.004, fill: { of: box(1130, 1212, 320, 190), to: box(1130, 1040, 320, 190) } };

const ALL = { of: [0, 0, 1, 1] as [number, number, number, number], to: [0, 0, 1, 1] as [number, number, number, number] };
/** The wine in his glass, as it is in the picture in which he has not drunk it. */
const WINE: Paint = { shape: px([1727, 811], [1862, 811], [1824, 958], [1812, 964], [1771, 964], [1759, 958]), soft: 0.0012, fill: { from: "inn-end-hurt", ...ALL } };
/** The newspaper put back under the letter at dusk, where it lay by day; and the letter over it again. */
const letterAt = (dx = 0, dy = 0) => px(...([[133, 133], [310, 95], [440, 87], [470, 113], [491, 182], [738, 300], [734, 322], [484, 384], [358, 408], [250, 323], [242, 296], [185, 261]] as [number, number][]).map(([x, y]): [number, number] => [1200 + x + dx, 980 + y + dy]));
const NEWS: Paint[] = [
  { shape: px(...([[84, 200], [105, 176], [250, 172], [470, 126], [494, 130], [816, 288], [826, 322], [700, 360], [362, 424], [334, 412], [84, 235]] as [number, number][]).map(([x, y]): [number, number] => [1200 + x, 980 + y])), soft: 0.002, fill: { from: "inn-dusk", ...ALL } },
  { shape: letterAt(5, 7), soft: 0.004, fill: "dark", over: 0.42 }, { shape: letterAt(), soft: 0.0007, fill: { from: "inn-dusk-letter", ...ALL } },
];
/** The spectacles, where the page's words lie: gone into the dark of the table. */
const SPECTACLES: Paint = { shape: px([1850, 545], [2010, 535], [2250, 590], [2350, 690], [2340, 770], [2180, 790], [1990, 730], [1850, 665]), soft: 0.009, fill: "dark" };
/** The back of Sir Edmund's sheet: the folds and the broken seal the other way about, and the table where the seal was. */
const OVER: Paint[] = [
  SPECTACLES,
  { shape: px([1600, 590], [1730, 590], [1730, 870], [1620, 870]), soft: 0.002, fill: { of: box(1655, 880, 110, 290), to: box(1622, 585, 110, 290) } },
  { shape: px([196, 41], [900, 36], [1614, 24], [1618, 400], [1630, 700], [1642, 1180], [1639, 1394], [1000, 1407], [172, 1413], [168, 1100], [174, 862], [150, 832], [118, 792], [95, 725], [106, 680], [128, 640], [158, 611], [182, 600], [190, 300]), soft: 0.0009, fill: { from: "cabin-answer", flip: true, of: box(0, 0, 1808, 1440), to: box(0, 0, 1808, 1440) } },
];
/** The device of his seal: an anchor. */
const DEVICE: Pressed = { wide: 5, lines: (() => {
  const c = [1326, 799], at = (x: number, y: number): [number, number] => [(c[0]! + 0.98 * x - 0.16 * y) / 2560, (c[1]! + 0.12 * x + 0.8 * y) / 1440], bow = (r: number, a: number, b: number, y: number, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return at(r * Math.cos(t), y + r * Math.sin(t)); });
  return [[at(0, -26), at(0, 34)], [at(-17, -16), at(17, -16)], bow(7, 0, 2 * Math.PI, -33), bow(29, 0.25, Math.PI - 0.25, 5), [at(-36, 14), at(-28, 5), at(-20, 15)], [at(36, 14), at(28, 5), at(20, 15)]];
})() };

const packet = (name: string, shot: Paint, colours: Paint): [string, { from: string; paint: Paint[] }][] => [
  [`${name}-clean`, { from: name, paint: [shot] }], [`${name}-unboarded`, { from: name, paint: [shot, colours] }], [`${name}-unboarded-hole`, { from: name, paint: [colours] }],
];
export const PAINTED: Record<string, { from: string; paint: Paint[]; pressed?: Pressed }> = Object.fromEntries([
  ...["cabin-folded", "cabin-wax"].flatMap((n) => packet(n, SHOT, COLOURS)),
  ["cabin-sealed", { from: "cabin-sealed", paint: [], pressed: DEVICE }], ...packet("cabin-sealed", SHOT, COLOURS).map(([n, p]): [string, { from: string; paint: Paint[]; pressed: Pressed }] => [n, { ...p, pressed: DEVICE }]),
  ...["inn-day", "inn-sailing", "inn-letter", "inn-dusk"].map((n): [string, { from: string; paint: Paint[] }] => [`${n}-full`, { from: n, paint: [WINE] }]),
  ["cabin-answer", { from: "cabin-answer", paint: [SPECTACLES] }], ["cabin-answer-over", { from: "cabin-answer", paint: OVER }],
  ["inn-dusk-letter", { from: "inn-dusk-letter", paint: NEWS }], ["inn-dusk-letter-full", { from: "inn-dusk-letter", paint: [...NEWS, WINE] }],
  ...packet("cabin-cover", SHOT_ABOVE, COLOURS_ABOVE),
  ["cabin-morning", { from: "mix/morning-clean", paint: [] }], ["cabin-morning-mended", { from: "mix/morning-costly", paint: [] }],
  ["cabin-morning-away", { from: "mix/morning-clean", paint: [LETTER] }], ["cabin-morning-mended-away", { from: "mix/morning-costly", paint: [LETTER] }],
]);
