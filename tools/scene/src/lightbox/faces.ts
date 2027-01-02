/**
 * The face of whoever speaks at the council, in the corner of the chart (docs/design/the-council.md, "On the chart"; T321): for each picture that a line calls for, a file, and how the head and shoulders are cut out of it.
 *
 * For the time being they are cut out of the oils, in an oval. In their place comes a sketch in pencil and watercolour on a torn scrap of paper (scrap.ts). The sketches have their files by name (`sketchOf`), and nothing else is needed for one
 * than that its file is there: `npx tsx tools/scene/sketches.ts <folder>` brings them in.
 */
/** Whether the men are sketched. It is turned for all of them at once, when the user has approved the whole set, and not before. `?sketches` on the page shows those that are there, to be looked at. */
export const SKETCHED: boolean = false;
/** The sketch that stands for a picture: "breakfast-ashby-plain" is "sketch-ashby-plain.webp". */
export const sketchOf = (picture: string): string => `${picture.replace(/^breakfast-/, "sketch-")}.webp`;
/** Whose picture it is: his scrap of paper is his own, whatever his mood. */
export const manOf = (picture: string): string => picture.split("-")[1]!;
/** How much higher than it is wide the corner is that a face stands in, turned over: its width for its height. */
export const ASPECT = 0.9;
/** `cut`: what is shown of it, from the left and the top and so wide and high, as shares of the whole. A sketch has none: it is laid whole on its scrap. */
export interface Face { file: string; cut?: { x: number; y: number; w: number; h: number } }
const oil = (name: string, x: number, y: number, h: number): Face => ({ file: `breakfast-${name}.webp`, cut: { x, y, w: (h * ASPECT * 9) / 16, h } });

export const FACES: Readonly<Record<string, Face>> = {
  "breakfast-ashby-amused": oil("ashby-amused", 0.108, 0.000, 0.889),
  "breakfast-ashby-counting": oil("ashby-counting", 0.104, 0.000, 0.889),
  "breakfast-ashby-plain": oil("ashby-plain", 0.113, 0.000, 0.889),
  "breakfast-ashby-troubled": oil("ashby-troubled", 0.104, 0.000, 0.889),
  "breakfast-doctor-plain": oil("doctor-plain", 0.208, 0.044, 0.722),
  "breakfast-kergoat-plain": oil("kergoat-plain", 0.221, 0.000, 0.704),
  "breakfast-lisle-crestfallen": oil("lisle-crestfallen", 0.375, 0.030, 0.970),
  "breakfast-lisle-eager": oil("lisle-eager", 0.487, 0.030, 0.970),
  "breakfast-lisle-stubborn": oil("lisle-stubborn", 0.498, 0.030, 0.970),
  "breakfast-lisle-telling": oil("lisle-telling", 0.377, 0.030, 0.970),
  "breakfast-penhallow-dividers": oil("penhallow-dividers", 0.135, 0.104, 0.896),
  "breakfast-penhallow-doubtful": oil("penhallow-doubtful", 0.098, 0.096, 0.896),
  "breakfast-penhallow-plain": oil("penhallow-plain", 0.104, 0.096, 0.896),
  "breakfast-penhallow-weather": oil("penhallow-weather", 0.219, 0.096, 0.896),
  "breakfast-rennie-grave": oil("rennie-grave", 0.233, 0.015, 0.704),
  "breakfast-rennie-plain": oil("rennie-plain", 0.221, 0.015, 0.704),
  "breakfast-renouf-amused": oil("renouf-amused", 0.121, 0.126, 0.867),
  "breakfast-renouf-plain": oil("renouf-plain", 0.117, 0.133, 0.867),
  "breakfast-renouf-remembering": oil("renouf-remembering", 0.094, 0.133, 0.867),
};
/** The face among the pictures that a line may be told over. */
export function faceOf(shows: readonly string[] | undefined, sketched = SKETCHED): (Face & { name: string; man: string }) | undefined {
  const name = shows?.find((s) => s in FACES); return name ? { name, man: manOf(name), ...(sketched ? { file: sketchOf(name) } : FACES[name]!) } : undefined;
}
