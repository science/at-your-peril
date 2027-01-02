/** What is said of a harbour looked into (docs/design/the-captain-aloft.md, 5): by the lookout as the captain comes up to him, by the glass, and when it is over. */
import { compassWords, describeRelative, norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import { clockTime } from "./text.ts";
import { lookBearing, makeOut, mastsOnly, nameNow, placeLies, thingsSeen, type LookThing } from "../orders/harbour-look.ts";
import { ours, type World } from "../orders/world.ts";
import { postOf } from "../orders/cabin.ts";

const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const listed = (xs: readonly string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** The lookout, when the captain is beside him: where the place is. What is there is for the captain's glass (the user, 2027-01-01). */
export function lookoutPoints(world: World): string | null {
  const l = world.look; if (!l || l.ended) return null;
  const way = describeRelative(placeLies(world));
  return thingsSeen(world).length ? `That's ${l.name}, sir, ${way}.` : `That's ${l.name}, sir, ${way}, but there's nothing to be seen of it from here.`;
}

/** Said once as he first goes up. */
export const HOW_TO_LOOK = "(Hold your glass on a thing ashore, and it comes clear to you; it has its name from then on.)";
/** For a captain who plays by words alone: the glass run along the shore, and the shapes of things upon it. What they are he has by holding it on one of them. */
export function sweepShore(world: World): string {
  const l = world.look!, me = ours(world).ship, mid = placeLies(world), from = (t: LookThing) => norm180(bearingTo(me, t) - me.heading - mid);
  const seen = [...new Set(thingsSeen(world).sort((a, b) => from(a.thing) - from(b.thing)).map((s) => nameNow(l, s.thing)))];
  return seen.length ? `Along the shore, from left to right: ${listed(seen)}.` : `There is nothing to be seen of ${l.name} from here.`;
}

/** The glass held on a thing ashore: what he makes of it, in his own eyes' words. */
export function glassOn(world: World, t: LookThing): string {
  const made = makeOut(world, t);
  if (made === "made-out") return `Through the glass: ${t.told}`;
  return made === "masts" ? `Through the glass: ${t.rig} ${(t.many ?? 1) > 1 ? "Their hulls are" : "Her hull is"} not to be seen from here.${postOf(world) === "masthead" ? " (From another place, or at another state of the tide, it may be.)" : " (There may be more to be seen from the masthead: go aloft.)"}` : "(It is not to be seen from here.)";
}

/** "What does the battery bear?" */
export const thingBears = (world: World, t: LookThing): string => { const b = lookBearing(world, t), n = nameNow(world.look!, t), many = /^(two|a number)/.test(n) || (/s$/.test(n) && !n.startsWith("the battery")); return `${cap(n)} ${many ? "bear" : "bears"} ${compassWords(b)}, ${b} degrees, sir.`; };

/** What came of the look, for its last page: what he made out, and nothing of what he did not, and whether they saw her. */
export function lookReport(world: World): string[] {
  if (world.look!.lost) return [`The ${ours(world).ship.name} is lost on the rocks off ${world.look!.name}, with her bottom stove in.`];
  const l = world.look!, of = (id: string) => l.things.find((t) => t.id === id)!, post = world.alarm?.posts.find((p) => p.id === l.post);
  return [
    l.found.length || l.rigs?.length ? `You looked into ${l.name} ${l.aloft > 0 ? `from the masthead of the ${ours(world).ship.name}` : "from the deck"}, and this is what you made out.` : `You looked toward ${l.name}, and made out nothing of what is there.`,
    ...l.found.flatMap((id) => ["", of(id).told]),
    ...l.things.flatMap((t) => (l.rigs?.includes(t.id) && !l.found.includes(t.id) ? ["", mastsOnly(world, t)!] : [])),
    ...(post?.alarmedAt !== undefined ? ["", `The smoke went up on ${post.name} at ${clockTime(post.alarmedAt).slice(0, 5)}, so they know that you were there.`] : []),
  ];
}
