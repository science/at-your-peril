/**
 * What the page tells an officer who has nothing else before him (docs/design/all-on-the-page.md, P6): what he is to do now, which orders he may give and by what key,
 * and how things stand. Pure, read from the `Run`, and nothing in it that he has not seen or been told.
 */
import { ashoreCount, bowToSea, inHand, lantern, looking, nextOver, offSquare, type Passenger, type Run } from "../../../src/exercise/cutter/run.ts";
import type { Stroke } from "../../../src/exercise/cutter/boat.ts";

/** An order he may give now: the key as it is printed, and what it does. `hold`: for as long as it is held. */
export interface Offer { key: string; words: string; hold?: true }
export const STROKES: readonly { stroke: Stroke; words: string; key: string }[] = [{ stroke: "back", words: "Back together", key: "Space" }, { stroke: "oars", words: "Oars", key: "S" }, { stroke: "give way", words: "Give way", key: "W" }, { stroke: "pull hard", words: "Pull hard", key: "W W" }];

/** The keys, one after another, that bring the oars to this order from the last one given: W is "give way", and W again "pull hard". */
export function keysFor(to: Stroke, ordered: Stroke): string[] {
  if (to === "back") return [" "];
  if (to === "oars") return ["s"];
  if (to === "give way") return ordered === "give way" ? [] : ordered === "pull hard" ? ["s", "w"] : ["w"];
  return ordered === "pull hard" ? [] : ordered === "give way" ? ["w"] : ["w", "w"];
}

const COUNT = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const count = (n: number): string => COUNT[n] ?? String(n);
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

export function aimWords(r: Run): string {
  const across = offSquare(r.boat) > 0.7;
  // Past a certain distance from the beach the run is over, and they have been brought home again.
  if ((r.stage === "lights" || r.stage === "break") && !r.left && r.boat.x > r.outer + 60 && r.boat.vx > 0.3) return "You are pulling out to sea. Hold on so, and you give it up and take them home; or turn her, and go in again.";
  if (r.stage === "lights") return "Bring the two lights in one, the upper over the lower, and keep them so. When the lantern on the cliff stops, lie on your oars.";
  if (r.stage === "break" && lantern(r) && !r.left) return "The lantern is still on the cliff: lie on your oars when it stops. And look astern: count the seas in a set.";
  if (r.stage === "break") return r.left ? "" : "Lie here and look at the seas. When the last big one of a set has gone by, go in behind it.";
  if ((r.stage === "in" || r.stage === "out") && across) return "She lies across the sea. Get her end on, whichever end is nearest.";
  if (r.stage === "in") return bowToSea(r.boat) ? "Back her in. Pull to meet each big sea, bow square to it." : "Stern square to every sea. Back your oars before a big one reaches you, and pull in when it has gone under.";
  if (r.stage === "ashore") {
    if (r.bag === "adrift") return "";
    if (across) return "She lies across the sea on the sand. Have the men turn her end on: hold A or D.";
    if (nextOver(r)) return "Put them over one at a time, in between the seas. Keep her end on.";
    return bowToSea(r.boat) ? "Shove off, when the water is quiet." : "Turn her bow to seaward (hold A or D), and shove off; or shove off stern first, as she lies.";
  }
  if (r.stage === "out") return r.outer > 40 && r.boat.x < r.outer * 0.7 ? "Bow square to them. Lie inside the break while a set spends itself, and get the men's breath back." : "Bow square to them, and through it: pull hard.";
  return "";
}

export function offers(r: Run): Offer[] {
  const b = r.boat, sea = bowToSea(b), next = nextOver(r);
  const all: Offer[] = [{ key: "A", words: "her bow to larboard", hold: true }, { key: "D", words: "to starboard", hold: true }, { key: "Q", words: `look ${sea ? "at the beach" : "astern"}`, hold: true }];
  if (r.stage === "break" && r.hailed === null) all.push({ key: "H", words: `hail the friends, to come into the water to take her${lantern(r) ? "; but the man on the cliff may hear" : ""}` });
  if (r.kedge) all.push({ key: "K", words: "cut the kedge's line" });
  else if (r.stage === "break" && r.kedges > 0) all.push({ key: "K", words: `let go the kedge, a small anchor whose line will hold her ${sea ? "bow" : "stern"} to the seas` });
  if (!inHand(r) || r.bag === "adrift" || r.fetching !== null) return all;
  if (next && !r.going) all.push({ key: "F", words: `put ${next.name} over` });
  if (!r.going && offSquare(b) <= 0.8) {
    const left = 4 - ashoreCount(r);
    all.push({ key: sea ? "W" : "Space", words: `shove off${sea ? "" : " stern first"}${left === 0 ? "" : `, with ${left === 4 ? "all four" : count(left)} still aboard`}` });
  }
  return all;
}

type Where = "ashore" | "aboard" | "in the water";
const where = (r: Run, p: Passenger): Where => (p.ashore ? "ashore" : r.going?.id === p.id ? "in the water" : "aboard");
const list = (r: Run, at: Where): string => r.passengers.filter((p) => where(r, p) === at).map((p) => (p.id === "abbe" && r.bag === (at === "ashore" ? "ashore" : "aboard") ? `${p.name} with the bag` : p.name)).join(", ");
export function howItStands(r: Run): string[] {
  const all: string[] = [], landed = ashoreCount(r);
  if (landed === 0 && !r.going) all.push(`To be landed: ${list(r, "aboard")}.`);
  else if (landed === 4) all.push("All four are ashore.");
  else all.push(([["Ashore", "ashore"], ["In the water", "in the water"], ["Still aboard", "aboard"]] as const).filter(([, at]) => list(r, at)).map(([words, at]) => `${words}: ${list(r, at)}.`).join(" "));
  if (r.bag === "lost") all.push("The bag is lost.");
  if (r.bag === "adrift") all.push("The bag is adrift in the surf.");
  if (r.hurt.length > 0) all.push(r.hurt.length === 1 ? "One man is hurt." : `${cap(count(r.hurt.length))} men are hurt.`);
  const p = r.patrol, gone = Math.floor((r.t - p.until) / 60);
  if (r.t >= p.back) all.push("The lantern is back on the cliff.");
  else if (r.t >= p.until) all.push(`The lantern went behind the head ${gone < 1 ? "just now" : `${count(gone)} minute${gone === 1 ? "" : "s"} ago`}. ${r.told.includes("soon") ? "He is on his way back." : "He is to be five minutes gone."}`);
  else if (looking(r)) all.push("The lantern has stopped: he is looking to seaward.");
  else if (lantern(r)) all.push("The lantern is on the cliff, walking.");
  if (r.seen !== null) all.push("You have been seen.");
  return all;
}
