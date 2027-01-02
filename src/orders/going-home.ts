/**
 * The end of a day's business by the captain's word: "head to port", "head out to sea", "let's go home" (the user, 2027-01-01: "both should be basically saying "end the mission""). One
 * order for every level that has an end to be asked for. It cannot be taken back, so the first lieutenant asks once, with what is left undone, and a yes (or the order again) ends it.
 *
 * - On the French coast by night, in a raid, and with vessels come out to look at us, she is taken out to sea first, and the night or the day ends as the level has it (`seaFirst`).
 * - The first command: once she may go (`mayGoHome`). Working up: at any time. The anchorage: once the first lieutenant would offer it himself.
 * - Everywhere else there is no end to be asked for, and he says what ends it, or what stands in the way (present/going-home.ts).
 */
import { isInSight, leaveTheDayOffered, mayGoHome, nothingInSight, struckLeftNear } from "./convoy.ts";
import { noticed } from "./findings.ts";
import { spokenName } from "./known.ts";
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
  return {
    asked: "yes", prizes: String(c.vessels.filter((x) => x.state === "taken").length),
    ...(near ? { left: near.name, lee: near.lee ? "yes" : "no", cables: String(near.cables) } : {}),
    ...(struck.length ? { struck: known(struck), struckN: String(struck.length) } : {}),
    ...(fighting.length ? { unbeaten: known(fighting), unbeatenN: String(fighting.length) } : {}),
    ...(seen ? { seen: String(seen) } : {}), ...(nothingInSight(world) ? { lost: "yes" } : {}),
  };
}

/** What he would ask, if there is a day here that may be ended now. */
function question(world: World): Seen | null {
  const c = world.convoy, due = world.t;
  if (world.board) {
    const ex = world.exercise && !world.exercise.result && world.exercise.progress.started ? world.exercise.title : null;
    return noticed("make-for-port", { due, matter: "make-for-port", facts: { day: "yes", ...(ex ? { exercise: ex } : {}) }, proposal: { kind: "make-for-port", day: true } });
  }
  if (c?.stranger) return leaveTheDayOffered(world) === null ? null
    : noticed("leave-the-day", { due, matter: "leave-the-day", facts: { at: ours(world).crew.moored ? "anchor" : "sea" }, proposal: { kind: "leave-the-day" } });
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
