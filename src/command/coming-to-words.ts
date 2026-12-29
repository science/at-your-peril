/**
 * Coming to an anchor by the helm, in the captain's words (T273; docs/design/anchoring.md): rounded up into the wind with the way she has (`readRoundUp`),
 * and moored with her head turned out, all of it by one order (`readMoor`). "Luff her up", with no more said, is a point nearer the wind, as it was.
 */
import type { DeckIntent, Intent } from "../orders/directive.ts";
import { parseCourse } from "./compass.ts";

const HER = "(?:her|us|ship|our ship)", WIND = "(?:(?:up into|right into|into|in|head to) wind|(?:up into|right into|into|in|up to|to) (?:wind's eye|eye of wind|eye of it))";
const ROUND_UP = new RegExp(`^(?:${[
  `round (?:${HER} )?(?:up|to)`, `round (?:${HER} )?(?:up |to )?${WIND}`,
  `(?:luff|bring|shoot|swing|run|steer|turn|put|throw|point|get|take|come|head|sail) (?:${HER} )?(?:up |round |around |right |to )?${WIND}`,
  `(?:bring|put|turn|get|swing|point|throw|lay) (?:her|our|ship's) head (?:up |round |right )?(?:into|to|in) (?:wind|wind's eye|eye of wind)`,
  `(?:luff|shoot|bring|put) (?:${HER} )?(?:up )?(?:all shaking|till she shakes|head to wind)`, "head (?:to|into) wind",
  // Not "helm's a-lee" nor "hard a-lee": those are the calls of a tack.
  "(?:put )?(?:(?:hard )?down with (?:your |our )?helm|(?:your |our )?helm (?:hard )?down)",
].join("|")})(?: (?:with|on|by) (?:way|speed) (?:she has|she's got|still on her|on her|she still has|we have))?(?: (?:and|to) (?:take|get|kill) (?:her )?way off(?: ${HER})?)?$`);

export const readRoundUp = (text: string): Extract<Intent, { kind: "round-up" }> | null => (ROUND_UP.test(text.replace(/\bthe /g, "").replace(/\s+/g, " ").trim()) ? { kind: "round-up" } : null);

const OUT = "(?:out|outward|outwards|seaward|to seaward|toward sea|towards sea|to sea|out to sea|pointed out|pointing out|turned out|facing out|out toward sea|out to seaward|toward way out|to way out)";
const COMES = `(?:moor|anchor|come to(?: an)? anchor|come to(?: an)?|bring her to(?: an)?(?: anchor)?|let go(?: anchor)?|drop anchor)(?: ${HER})?(?: here)?`;
const MOOR = [
  new RegExp(`^${COMES} (?:with )?(?:her |our |ship's )?(?:head|bow|bows|nose) (?:round |turned |pointed |pointing |facing |lying )?(?:(${OUT})|(?:to |to face )?(.+))$`),
  new RegExp(`^${COMES} (?:and|then|and then) (?:turn|bring|get|swing|cast|point) (?:her|our|ship's) head (?:round )?(?:(${OUT})|(?:to )?(.+))$`),
  new RegExp(`^${COMES} (?:(pointed out|pointing out|facing out|pointed to seaward|facing seaward|heading out)|(?:facing|heading|pointed|pointing) (?:to )?(.+))$`),
];

/** "Moor her with her head out", "anchor with her head to the north": brought to, the sail in, the sweeps out and her head turned. */
export function readMoor(said: string): Extract<DeckIntent, { kind: "anchor" }> | null {
  for (const re of MOOR) {
    const m = re.exec(said);
    if (!m) continue;
    if (m[1]) return { kind: "anchor", what: "moor", head: "out" };
    const deg = parseCourse(m[2]!.replace(/ (?:with|by|under) (?:our |her )?sweeps$/, ""));
    if (deg !== null) return { kind: "anchor", what: "moor", head: deg };
  }
  return null;
}

/** The same found among other words, once Jev has placed the order at the anchors. */
export function moorFound(clause: string): Extract<DeckIntent, { kind: "anchor" }> | null {
  const said = clause.replace(/\bthe /g, ""), whole = readMoor(said);
  if (whole) return whole;
  return /\b(?:head|bows?|nose)\b.*\b(?:out|seaward|offing|(?:to|toward|towards) sea)\b|\b(?:pointing|pointed|facing) (?:back )?(?:out|seaward|(?:to|toward|towards) sea)/.test(said) ? { kind: "anchor", what: "moor", head: "out" } : null;
}
