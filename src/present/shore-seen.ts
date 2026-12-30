/**
 * "What's that on the land, to the left?" (docs/review/mission-2-rehearsal.md: "Nothing in sight, sir", with a mill in plain view): the land and how far off it is, and in
 * the pilot's channel his marks on the side asked after. One that the captain has taken the bearing of is given with it; one that he has not is only named, for it is his to
 * find (decisions.md, T255). By docs/references/period-language.md.
 */
import { compassWords, norm180 } from "../core/angles.ts";
import { whereAnswer } from "../orders/land-watch.ts";
import { ours, type World } from "../orders/world.ts";
import { marksSeen } from "../orders/channel.ts";
import { landmarksSeen } from "./landmarks.ts";

const list = (xs: string[]): string => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
/** Nearer than this to right ahead or right astern (deg), it is on either side. */
const AHEAD = 10;

export function shoreSeenAnswer(world: World, side?: "larboard" | "starboard"): string {
  if (!world.coast) return "There's no land in sight, sir.";
  const heading = ours(world).ship.heading, seen = landmarksSeen(world);
  // The white rock by a glimpse (rock-glimpse.ts): said only because he has asked what is there.
  if (seen?.length && !marksSeen(world)) return `There's something pale on the shore, sir, just now. I'd take it for ${seen[0]!.name}. ${whereAnswer(world, "land")}`;
  if (world.sky?.dark || seen?.length === 0) return `It's too dark to make out anything upon the land, sir. ${whereAnswer(world, "land")}`;
  const there = (seen ?? []).filter((m) => { const r = norm180((Math.atan2(m.dx, m.dy) * 180) / Math.PI - heading), off = Math.min(Math.abs(r), 180 - Math.abs(r)); return !side || off <= AHEAD || (r > 0) === (side === "starboard"); });
  const land = whereAnswer(world, "land");
  if (!there.length) return `${side ? `Nothing upon the land to ${side} that I'd put a name to, sir. ` : ""}${land}`;
  const found = there.filter((m) => m.taken), rest = there.filter((m) => !m.taken), where = side ? ` to ${side}` : "";
  const known = found.length ? `${list(found.map((m) => `${m.name}, bearing ${compassWords(m.taken!.bearing)} when you had it`))}` : "";
  const unknown = rest.length ? `${list(rest.map((m) => m.name))}` : "";
  return known && !unknown ? `That's ${known}, sir.` : `${known ? `There's ${known}, sir. And of` : "Of"} the pilot's marks${known ? "" : ", sir,"} you should have ${unknown}${where}. A glass will tell you which is which. (what does ${rest[0]!.name} bear?)`;
}
