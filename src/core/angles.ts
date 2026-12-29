/**
 * Angles and bearings. The single source for all angle conversions (see CLAUDE.md, DRY).
 * Conventions: headings and bearings are degrees true, 0 = north, clockwise.
 * Relative bearings are signed: + = starboard, - = larboard.
 */

export const POINT = 11.25; // degrees in one point of the 32-point compass
export const DEG = Math.PI / 180;

export const toRad = (deg: number): number => deg * DEG;
export const toDeg = (rad: number): number => rad / DEG;

/** Wrap to [0, 360). */
export function norm360(deg: number): number {
  // Within a turn either way `%` gives the angle back as it is; skipped, for on fractions it is a slow call (T16).
  const d = deg < 360 && deg > -360 ? deg : deg % 360;
  return d < 0 ? d + 360 : d === 0 ? 0 : d; // avoid -0
}

/** Wrap to (-180, 180]. */
export function norm180(deg: number): number {
  const d = norm360(deg);
  return d > 180 ? d - 360 : d;
}

/** Shortest signed turn from a to b, in (-180, 180]. */
export const angleDiff = (a: number, b: number): number => norm180(b - a);

export const degToPoints = (deg: number): number => deg / POINT;
export const pointsToDeg = (points: number): number => points * POINT;

const POINT_NAMES = [
  "N", "N by E", "NNE", "NE by N", "NE", "NE by E", "ENE", "E by N",
  "E", "E by S", "ESE", "SE by E", "SE", "SE by S", "SSE", "S by E",
  "S", "S by W", "SSW", "SW by S", "SW", "SW by W", "WSW", "W by S",
  "W", "W by N", "WNW", "NW by W", "NW", "NW by N", "NNW", "N by W",
];

/** Name of the nearest of the 32 compass points. */
export function compassName(deg: number): string {
  return POINT_NAMES[Math.round(norm360(deg) / POINT) % 32]!;
}

/** "north-north-west": a bearing as the lookout says it. */
export function compassWords(deg: number): string {
  const name = compassName(deg);
  const word: Record<string, string> = { N: "north", S: "south", E: "east", W: "west" };
  // "northeast by east", as the game writes "northeast" (T53, the user, 2026-12-14).
  if (name.includes(" by ")) { const [a, b] = name.split(" by "); return `${a!.split("").map((c) => word[c]).join("")} by ${word[b!]}`; }
  return name.length === 3 ? `${word[name[0]!]}-${word[name[1]!]}${word[name[2]!]}` : name.split("").map((c) => word[c]).join("");
}

/** The half points of a quadrant, from the meridian (north or south, M) towards east or west (P). */
const HALF_POINTS = ["M ½ P", "M by P ½ P", "MMP ½ P", "MP ½ M", "MP ½ P", "MP by P ½ P", "PMP ½ P", "P ½ M"] as const;

/** Name of the nearest half point: "SE ½ S". For a bearing to be steered or looked along, where a whole point is too coarse. */
export function halfPointName(deg: number): string {
  const half = Math.round(norm360(deg) / (POINT / 2)) % 64;
  if (half % 2 === 0) return POINT_NAMES[half / 2]!;
  const north = half < 16 || half > 48, east = half < 32, off = half < 16 ? half : half < 32 ? 32 - half : half < 48 ? half - 32 : 64 - half;
  return HALF_POINTS[(off - 1) / 2]!.replace(/M/g, north ? "N" : "S").replace(/P/g, east ? "E" : "W");
}

/** "southeast half south": the nearest half point as it is said. */
export function halfPointWords(deg: number): string {
  const [point, by] = halfPointName(deg).split(" ½ ") as [string, string?];
  const whole = compassWords(POINT_NAMES.indexOf(point as (typeof POINT_NAMES)[number]) * POINT);
  return by ? `${whole} half ${{ N: "north", S: "south", E: "east", W: "west" }[by]}` : whole;
}

/** Whether a course is a half point and nothing else, as only one ordered so is. */
const isHalf = (deg: number): boolean => { const h = norm360(deg) / (POINT / 2); return Math.abs(h - Math.round(h)) < 1e-6 && Math.round(h) % 2 === 1; };

/** A course as it was ordered: "SE ½ S" where it is a half point, and otherwise the nearest whole one. */
export const courseName = (deg: number): string => (isHalf(deg) ? halfPointName(deg) : compassName(deg));
/** The same as it is said: "southeast half south". */
export const courseWords = (deg: number): string => (isHalf(deg) ? halfPointWords(deg) : compassWords(deg));

/** Her head by name: by the course ordered while she is on it, for a half point would else be said as a whole one; `course`, null with none. */
export const headName = (heading: number, course: number | null): string => courseName(onHalf(heading, course));
/** The same as it is said. */
export const headWords = (heading: number, course: number | null): string => courseWords(onHalf(heading, course));
const onHalf = (heading: number, course: number | null): number => (course !== null && isHalf(course) && Math.abs(norm180(course - heading)) <= POINT / 2 ? course : Math.round(norm360(heading) / POINT) * POINT);

/** Degrees for a compass point name ("SE by E", or as charts write it, "SEbE"; any case) or a number of degrees; null if neither. */
export function parseCompass(text: string): number | null {
  const t = text.trim().toLowerCase();
  if (/^-?\d+(\.\d+)?$/.test(t)) return norm360(Number(t));
  const i = POINT_NAMES.findIndex((n) => n.toLowerCase() === t || n.toLowerCase().replace(" by ", "b") === t);
  return i < 0 ? null : i * POINT;
}

/** Bearing of `absBearing` relative to a ship heading `heading`; + = starboard. */
export const relativeBearing = (heading: number, absBearing: number): number =>
  norm180(absBearing - heading);

const NUMBER_WORDS = ["", "a point", "two points", "three points"];

/** A relative bearing to the nearest of eight: "ahead", "on the starboard bow", "on the larboard beam", "astern". */
export function quarterOf(rel: number): string {
  const a = Math.abs(norm180(rel)), side = norm180(rel) >= 0 ? "starboard" : "larboard";
  if (a < 22.5) return "ahead";
  if (a > 157.5) return "astern";
  return `on the ${side} ${a < 67.5 ? "bow" : a <= 112.5 ? "beam" : "quarter"}`;
}

/**
 * Describe a relative bearing in sea language, to the nearest point:
 * "right ahead", "two points on the starboard bow", "a point abaft the larboard beam", ...
 */
export function describeRelative(rel: number): string {
  const pts = Math.round(Math.abs(norm180(rel)) / POINT); // 0..16
  const side = norm180(rel) >= 0 ? "starboard" : "larboard";
  if (pts === 0) return "right ahead";
  if (pts === 16) return "right astern";
  if (pts === 4) return `on the ${side} bow`;
  if (pts === 8) return `on the ${side} beam`;
  if (pts === 12) return `on the ${side} quarter`;
  if (pts < 4) return `${NUMBER_WORDS[pts]} on the ${side} bow`;
  if (pts < 8) return `${NUMBER_WORDS[8 - pts]} before the ${side} beam`;
  if (pts < 12) return `${NUMBER_WORDS[pts - 8]} abaft the ${side} beam`;
  return `${NUMBER_WORDS[16 - pts]} on the ${side} quarter`;
}
