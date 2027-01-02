/**
 * The end of a day's business by the captain's word: "head to port", "head out to sea", "let's go home" (the user, 2027-01-01: "both should be basically saying "end the mission""). One
 * order for every level that has an end to be asked for. It cannot be taken back, so the first lieutenant asks once, with what is left undone, and a yes (or the order again) ends it.
 *
 * - On the French coast by night, in a raid, and with vessels come out to look at us, she is taken out to sea first, and the night or the day ends as the level has it (`seaFirst`).
 * - The first command: once she may go (`mayGoHome`). Working up: at any time. The anchorage: once the first lieutenant would offer it himself.
 * - Everywhere else there is no end to be asked for, and he says what ends it, or what stands in the way (present/going-home.ts).
 */
import { isInSight, leaveTheDayOffered, makeForPortOffered, mayGoHome, nothingInSight, struckLeftNear } from "./convoy.ts";
import { noticed } from "./findings.ts";
import { knownOf, spokenName } from "./known.ts";
import { askNow, type Seen } from "./officers.ts";
import { ours, type World } from "./world.ts";

/** Home is out to sea first: the order is to take her off this coast, and what is left there is asked about by that order (session.ts). */
export const seaFirst = (world: World): boolean => !!world.service || (!!world.raidLevel && !world.raidLevel.ended) || (!!world.sortie && !world.sortie.watch.over);

/** In the open sea "head out to sea" is to go home too, where there is a day to be ended, or something else that ends it: in the levels with neither, there is only no land to stand off from. */
export const seaIsHome = (world: World): boolean => !seaFirst(world) && !!(world.board || world.exercise || world.picket || (world.convoy && !world.convoy.stranger));

const andList = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** What is left undone in the first command, as he knows it, for his question. */
function convoyFacts(world: World): Record<string, string> {
  const c = world.convoy!, near = struckLeftNear(world);
  const named = (id: string) => { const n = spokenName(world, id)?.replace(/^(?:the|a) .*/, ""); return n ? `the ${n}` : null; };
  const names = (p: (x: (typeof c.vessels)[number]) => boolean) => c.vessels.filter(p).map((x) => named(x.id));
  const struck = names((x) => x.state === "struck" && x.id !== near?.id), fighting = names((x) => x.role === "escort" && x.state !== "taken" && !world.ships.find((v) => v.id === x.id)?.rulings?.beaten);
  const seen = c.vessels.filter((x) => x.role === "merchant" && !["taken", "struck", "escaped"].includes(x.state ?? "") && isInSight(world, x.id)).length;
  const known = (xs: (string | null)[]) => andList(xs.filter((x): x is string => !!x));
  const lost = nothingInSight(world), nothing = lost && !c.vessels.some((x) => x.state === "taken" || x.state === "struck" || world.ships.find((v) => v.id === x.id)?.rulings?.beaten);
  return {
    asked: "yes", prizes: String(c.vessels.filter((x) => x.state === "taken").length),
    ...(near ? { left: near.name, lee: near.lee ? "yes" : "no", cables: String(near.cables) } : {}),
    ...(struck.length ? { struck: known(struck), struckN: String(struck.length) } : {}),
    ...(fighting.length ? { unbeaten: known(fighting), unbeatenN: String(fighting.length) } : {}),
    ...(seen ? { seen: String(seen) } : {}), ...(lost ? { lost: "yes" } : {}),
    ...(nothing ? { nothing: "yes", ...(c.endsAt - world.t >= LATE ? { time: "yes" } : {}) } : {}),
  };
}

/** Nothing seen of the convoy this long (s), and he offers to give up the search: half an hour after he has said where to look for them (`CONVOY_LOST_S`), so that it has been looked for there. */
const SEARCHED = 5400;
/** So near the fog (s) the day is as good as over, and he lets it end. */
const LATE = 1800;

/**
 * His own offer to give up the search, from the moment that the last of them is lost, due when they have been looked for long enough; null while any is in sight, when he offers to go home
 * anyhow, or where none of them was ever seen. A prize was the last seen of the convoy when she was taken, and not since, though she is in company: with no word of when, he counts from the
 * day's start (nought).
 */
export function searchOffer(world: World): Seen | null {
  const c = world.convoy;
  if (!c || !nothingInSight(world) || makeForPortOffered(world) || c.endsAt - world.t < LATE) return null;
  const last = Math.max(0, ...c.vessels.map((x) => (x.state === "taken" ? x.takenAt : knownOf(ours(world), x.id)?.last.t) ?? 0));
  return searchEnded(world, last + SEARCHED, { since: String(Math.max(3, Math.round((world.t - last) / 1800))) });
}
/** One question, whether he offers it or the captain's order raises it: a no to either is a no to both. */
const searchEnded = (world: World, due: number, more: Record<string, string> = {}): Seen =>
  noticed("give-up-search", { due, matter: "search", facts: { ...convoyFacts(world), ...more }, proposal: { kind: "make-for-port" } });

/** What he would ask, if there is a day here that may be ended now. */
function question(world: World): Seen | null {
  const c = world.convoy, due = world.t;
  if (world.board) {
    const ex = world.exercise && !world.exercise.result && world.exercise.progress.started ? world.exercise.title : null;
    return noticed("make-for-port", { due, matter: "make-for-port", facts: { day: "yes", ...(ex ? { exercise: ex } : {}) }, proposal: { kind: "make-for-port", day: true } });
  }
  if (c?.stranger) return leaveTheDayOffered(world) === null ? null
    : noticed("leave-the-day", { due, matter: "leave-the-day", facts: { at: ours(world).crew.moored ? "anchor" : "sea" }, proposal: { kind: "leave-the-day" } });
  if (c && nothingInSight(world)) return searchEnded(world, due);
  return mayGoHome(world) ? noticed("make-for-port", { due, matter: "make-for-port", facts: convoyFacts(world), proposal: { kind: "make-for-port" } }) : null;
}

/** He asks, and it stands till it is answered; false if there is nothing here to ask, or nobody to ask it. Told no, he waits as long before offering it of himself as if he had offered it now. */
export function askToGoHome(world: World): boolean {
  const ask = world.officers.enabled ? question(world) : null;
  if (!ask) return false;
  askNow(world, ask);
  world.officers.inquiry!.offered = true;
  return true;
}
