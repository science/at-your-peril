/**
 * Courses in the words a captain uses: degrees, the 32 points by name or letters, "by" points,
 * and fractions of a point ("NW by N ¼ N", "east by south, a half south"). Uses the point names
 * and the size of a point from core/angles.ts.
 */
import { compassName, norm180, norm360, POINT } from "../core/angles.ts";

const WORD_LETTERS: Record<string, string> = {
  north: "n", south: "s", east: "e", west: "w",
  northeast: "ne", northwest: "nw", southeast: "se", southwest: "sw",
};
const CARDINAL_DEG: Record<string, number> = { n: 0, e: 90, s: 180, w: 270 };

/** "nnw" → 337.5, "nw by n" → 326.25, for every one of the 32 points. */
const POINTS = new Map<string, number>(
  Array.from({ length: 32 }, (_, i) => [compassName(i * POINT).toLowerCase(), i * POINT] as const),
);

const letters = (tok: string): string | null =>
  WORD_LETTERS[tok] ?? (/^[nsew]{1,3}$/.test(tok) ? tok : null);

const FRACTIONS: [string[], number][] = [
  [["three", "quarters"], 0.75], [["3", "quarters"], 0.75], [["¾"], 0.75], [["quarter"], 0.25], [["¼"], 0.25], [["half"], 0.5], [["½"], 0.5],
];

/** The point a fraction is counted toward, where it is more than a cardinal: "s by w", "southwest". Null for a cardinal alone, or a point no way from where it is counted. */
function fractionToward(toks: string[], i: number, from: number): { sign: number; end: number } | null {
  let name = letters(toks[i] ?? "") ?? "", end = i + 1;
  if (toks[end] === "by" && (letters(toks[end + 1] ?? "") ?? "").length === 1) { name += ` by ${letters(toks[end + 1]!)}`; end += 2; }
  const to = name.length > 1 ? POINTS.get(name) : undefined, sign = to === undefined ? 0 : Math.sign(norm180(to - from));
  return sign ? { sign, end } : null;
}

/** A compass expression starting at token i: its bearing and the index just past it. */
function compassAt(toks: string[], i: number): { deg: number; end: number } | null {
  let j = i;
  if (toks[j] === "due") j++;
  let name = "";
  while (j < toks.length && name.length < 3) {
    const l = letters(toks[j]!);
    if (!l || name.length + l.length > 3) break;
    name += l;
    j++;
  }
  let deg = POINTS.get(name);
  if (deg === undefined) return null;
  // "by" a cardinal point: "nw by n"
  if (toks[j] === "by" && toks[j + 1] && (letters(toks[j + 1]!) ?? "").length === 1) {
    const byName = `${name} by ${letters(toks[j + 1]!)}`;
    const by = POINTS.get(byName);
    if (by === undefined) return null;
    deg = by;
    j += 2;
  }
  // A fraction of a point towards another: "a quarter north", "½ s", "one half west", "one half s by w".
  let k = j;
  if (toks[k] === "and") k++;
  if (toks[k] === "a" || (toks[k] === "1" && /^(?:half|quarter)$/.test(toks[k + 1] ?? ""))) k++;
  for (const [words, frac] of FRACTIONS) {
    if (words.every((w, n) => toks[k + n] === w)) {
      const from = k + words.length, toward = letters(toks[from] ?? ""), far = fractionToward(toks, from, deg);
      if (far) return { deg: norm360(deg + far.sign * frac * POINT), end: far.end };
      if (toward && toward.length === 1) {
        const sign = Math.sign(norm180(CARDINAL_DEG[toward]! - deg)) || 1;
        return { deg: norm360(deg + sign * frac * POINT), end: from + 1 };
      }
    }
  }
  return { deg, end: j };
}

const DEGREES = /^(\d{1,3}(?:\.\d+)?)$/;

function degreesAt(toks: string[], i: number): { deg: number; end: number } | null {
  const m = DEGREES.exec(toks[i] ?? "");
  if (!m) return null;
  const v = Number(m[1]);
  if (v > 360) return null;
  const end = toks[i + 1] === "degrees" || toks[i + 1] === "degree" ? i + 2 : i + 1;
  return { deg: norm360(v), end };
}

/** The bearing if the whole text is one course, otherwise null. */
export function parseCourse(text: string): number | null {
  const toks = text.split(" ").filter(Boolean);
  if (toks.length === 0) return null;
  const c = degreesAt(toks, 0) ?? compassAt(toks, 0);
  return c && c.end === toks.length ? c.deg : null;
}

/** Words after a number that make it something other than a course. */
const NOT_A_COURSE_AFTER = new Set(["point", "points", "mile", "miles", "cable", "cables"]);
const NOT_A_COURSE_BEFORE = new Set(["no", "number", "buoy"]);

/** The one course mentioned anywhere in the text; null if none, or if two different ones. */
export function findCourse(text: string): number | null {
  const toks = text.split(" ").filter(Boolean);
  const found: number[] = [];
  for (let i = 0; i < toks.length;) {
    const d = degreesAt(toks, i);
    if (d) {
      const after = toks[d.end], before = toks[i - 1];
      const degreesTo = toks[i + 1] === "degrees" && (toks[i + 2] === "to" || /^(larboard|starboard|port)$/.test(toks[i + 2] ?? ""));
      if (!NOT_A_COURSE_AFTER.has(after ?? "") && !NOT_A_COURSE_BEFORE.has(before ?? "") && !degreesTo) found.push(d.deg);
      i = d.end;
      continue;
    }
    const c = compassAt(toks, i);
    if (c && c.end > i) { found.push(c.deg); i = c.end; continue; }
    i++;
  }
  const distinct = [...new Set(found.map((d) => Math.round(d * 1e6) / 1e6))];
  return distinct.length === 1 ? distinct[0]! : null;
}
