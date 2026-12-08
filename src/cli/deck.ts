/**
 * Orders on deck, as the captain types them (docs/design/the-hoy.md): "shiver the main topsail",
 * "back the mizzen topsail", "fill the sails"; "grapple her", "boarders away", "cast off"; "beat to
 * quarters" and "beat the retreat" (docs/design/quarters.md); "hoist out the cutter", "hoist in
 * the cutter", "away the cutter" and "recall the cutter" (docs/design/the-boat-ahead.md). They run
 * alongside the order in force, and are session commands, read before the order parser, so the
 * command log replays them as typed.
 */
import { back, fillAll, SHIVER_GROUPS, shiver, spill, type ShiverGroup } from "../orders/deck.ts";
import { boardersAway, castOff, grapple, type DeckAnswer } from "../orders/grapnels.ts";
import type { World } from "../orders/world.ts";
import { atQuarters, beatRetreat, beatToQuarters, clearedForAction, clearingLeft, type QuartersAnswer } from "../orders/quarters.ts";
import { offerQuarters, offerQuartersToFire, offerRunOut } from "../orders/officers.ts";
import { boatAlongside, boatInPlace, boatName, hoistIn, hoistOut, type HoistAnswer } from "../orders/boats.ts";
import { awayBoat, officerOf, recallBoat } from "../orders/boat-officer.ts";
import { answerOrder, askRepeat } from "../orders/signals.ts";
import { castLoose, loadWith, runOut, secureGuns, type GunsAnswer } from "../orders/guns.ts";
import { aimAt, ceaseFiring, fireAsTheyBear, fireBroadside, type FireAnswer } from "../orders/firing.ts";
import type { Aim } from "../crew/laying.ts";
import { SHOT_NAMES, type GunSide, type ShotKind } from "../ship/guns.ts";
import { countWords } from "../present/view.ts";
import { stoveChance } from "../crew/boats.ts";
import { toKnots } from "../core/units.ts";
import { figureWords, knotsWords } from "../present/text.ts";
import { minutesWords, perceive } from "../present/view.ts";
import { trackedVessel, vesselNames, watchFigure } from "../orders/tracked.ts";
import { TRIM_GROUPS, type TrimGroupId } from "../ship/types.ts";
import { stopAlongside, stopStation } from "../orders/orders.ts";
import { ours } from "../orders/world.ts";

const SAIL_NAME: Record<ShiverGroup, string> = { fore: "the fore topsail", main: "the main topsail", mizzen: "the mizzen topsail", spanker: "the spanker" };
const MANOEUVRE_WORDS: Record<string, string> = { tack: "going about", wear: "wearing", "heave-to": "heaving to" };

/** The words of a line, lower case, without its closing stop or the word "the". */
const wordsOf = (line: string) => line.toLowerCase().replace(/[.!]+$/, "").trim().split(/\s+/).filter((w) => w !== "the");

const GRAPPLE_WORDS = ["grapple", "grapple her", "grapple hoy", "throw grapnels", "grapnels away", "away grapnels", "heave grapnels"];
const BOARD_WORDS = ["boarders away", "away boarders", "boarders", "send boarders", "send away boarders"];
/** Asking after the boarders: no order to board, and none to lay her aboard (the user's journals; A7). */
const MUSTER_WORDS = ["prepare boarders", "prepare to board", "stand by to board", "stand by boarders", "boarders stand by", "muster boarders",
  "ready boarders", "call boarders", "make ready boarders", "make ready to board", "get boarders ready", "boarders make ready", "boarders ready"];
/** "Shiver the topsails": all three. */
const TOPSAILS_WORDS = ["topsails", "all topsails", "three topsails", "all three topsails", "her topsails"];
const TOPSAILS: ShiverGroup[] = ["fore", "main", "mizzen"];
const CAST_OFF_WORDS = ["cast off", "cast her off", "let go grapnels", "cast off grapnels", "let her go"];
// The words without "the", as `wordsOf` leaves them.
const QUARTERS_WORDS = ["beat to quarters", "clear for action", "clear ship for action", "beat to quarters and clear for action", "clear for action and beat to quarters", "all hands to quarters", "to quarters"];
const RETREAT_WORDS = ["beat retreat", "secure from quarters", "stand down from quarters", "beat retreat and secure from quarters"];

/** The boats by the names the captain may use, to their ids in the ship's class. */
const BOAT_WORDS: Record<string, string> = {
  cutter: "first-cutter", "first cutter": "first-cutter", "second cutter": "second-cutter",
  launch: "launch", barge: "barge", pinnace: "pinnace", "jolly boat": "jolly-boat", jolly: "jolly-boat",
};
/** The ways of ordering a boat out or in, with `*` where her name goes. */
const HOIST_OUT_FRAMES = ["hoist out *", "hoist * out", "out *", "get * out", "get out *", "lower *", "lower away *", "hoist * over side"];
const HOIST_IN_FRAMES = ["hoist in *", "hoist * in", "in *", "get * in", "get in *", "hoist * aboard", "hoist * inboard", "recover *"];

/** Sending a boat away under her own officer, and calling her back. */
const AWAY_FRAMES = ["away *", "* away", "away * lead us", "away * and lead us", "* lead us", "send * away", "send away *", "send * ahead", "send * on ahead", "cast off *"];
// The captain's own signals to a boat away (the-boat-ahead.md, G4).
const ANSWER_WORDS = ["answer it", "answer her", "answer her signal", "answer signal", "answer that signal", "answer cutter", "answer cutter's signal", "answer cutters signal",
  "make answering pendant", "hoist answering pendant", "answering pendant"];
const REPEAT_WORDS = ["repeat", "repeat it", "repeat signal", "ask her to repeat", "ask her to repeat it", "ask cutter to repeat", "ask cutter to repeat it", "make her repeat it",
  "have her repeat it", "ask for signal again", "ask her for signal again", "signal not understood", "make interrogative", "hoist interrogative"];
const RECALL_FRAMES = ["recall *", "call * back", "call back *", "bring * back", "bring back *", "* return", "* come back", "* come alongside"];

/** "hoist the cutter out" (its words, without "the") → the cutter's id, if the line fits one of the frames. */
function boatIn(said: string, frames: string[]): string | null {
  for (const [name, id] of Object.entries(BOAT_WORDS)) if (frames.some((f) => f.replace("*", name) === said)) return id;
  return null;
}

/** "Spill the sails", and the other ways of saying it (the rest of the words after the verb). */
const EVERY_SAIL = ["sails", "everything", "all", "all sails", "all the sails", "every sail", "her"];

type DeckOrder =
  | { kind: "sail"; verb: "shiver" | "fill" | "back"; groups: ShiverGroup[] | "all" }
  | { kind: "spill" }
  | { kind: "grapple" } | { kind: "boarders" } | { kind: "cast-off" } | { kind: "muster" }
  | { kind: "quarters"; beat: "to" | "retreat" }
  | { kind: "hoist"; way: "out" | "in"; boat: string }
  | { kind: "boat"; what: "away" | "recall"; boat: string }
  | { kind: "signal"; what: "answer" | "repeat" }
  | { kind: "guns"; what: GunWork; side?: GunSide }
  | { kind: "load"; shot?: ShotKind; side?: GunSide }
  | { kind: "fire"; how: "as-they-bear" | "broadside"; side?: GunSide }
  | { kind: "aim"; aim: Aim }
  | { kind: "cease" }
  | { kind: "make-of"; vessel: string };

type GunWork = "cast-loose" | "run-out" | "secure";
const GUN_VERBS: [string[], GunWork, boolean][] = [ // the words, the work, and whether the guns must be named
  [["cast", "loose"], "cast-loose", false], [["run", "out"], "run-out", false], [["secure"], "secure", true], [["house"], "secure", true],
];
const GUN_SIDES: Record<string, GunSide> = { starboard: "starboard", larboard: "larboard", port: "larboard" };

/** "cast loose your guns", "run out the starboard battery", "house the guns": the work and the side, or null. */
function readGuns(words: string[]): DeckOrder | null {
  for (const [verb, what, named] of GUN_VERBS) {
    if (verb.some((w, i) => words[i] !== w)) continue;
    const rest = words.slice(verb.length).filter((w) => w !== "your" && w !== "our" && w !== "all");
    const side = rest[0] && GUN_SIDES[rest[0]] ? GUN_SIDES[rest.shift()!] : undefined;
    const noun = rest.length === 1 && ["guns", "battery", "broadside"].includes(rest[0]!);
    if (rest.length > 1 || (rest.length === 1 && !noun) || (named && !noun)) return null;
    return { kind: "guns", what, ...(side ? { side } : {}) };
  }
  return null;
}

/** The kinds of shot as a captain names them. */
const SHOT_WORDS: Record<string, ShotKind> = {
  round: "round", "round shot": "round", roundshot: "round", ball: "round",
  double: "double", "double shot": "double",
  bar: "bar", "bar shot": "bar", chain: "chain", "chain shot": "chain",
  grape: "grape", "grape shot": "grape", grapeshot: "grape",
  canister: "canister", "canister shot": "canister", case: "canister", "case shot": "canister",
};

/** "load", "load the starboard guns with grape", "load with round shot", "double shot your guns": the shot and side, or null. */
function readLoad(words: string[]): DeckOrder | null {
  const doubled = words[0] === "double" && words[1] === "shot";
  if (words[0] !== "load" && !doubled) return null;
  const rest = words.slice(doubled ? 2 : 1).filter((w) => w !== "your" && w !== "our" && w !== "all");
  const side = rest[0] && GUN_SIDES[rest[0]] ? GUN_SIDES[rest.shift()!] : undefined;
  const noun = !!rest[0] && ["guns", "battery", "broadside"].includes(rest[0]);
  if (noun) rest.shift();
  if (doubled) return noun && !rest.length ? { kind: "load", shot: "double", ...(side ? { side } : {}) } : null;
  if (rest[0] === "with") rest.shift();
  const said = rest.join(" ");
  if (said && !SHOT_WORDS[said]) return null;
  return { kind: "load", ...(said ? { shot: SHOT_WORDS[said] } : {}), ...(side ? { side } : {}) };
}

const AS_THEY_BEAR = ["fire as they bear", "fire as you bear", "fire as guns bear", "fire as your guns bear", "fire as she bears"];
const CEASE_WORDS = ["cease firing", "cease fire", "hold your fire", "hold fire", "stop firing", "check your fire"];
const AIM_WORDS: Record<string, Aim> = { hull: "hull", low: "hull", rigging: "rigging", rig: "rigging", masts: "rigging", spars: "rigging", sails: "rigging", high: "rigging" };

/** "fire as they bear", "fire the starboard broadside", "give her a broadside", "aim at her rigging", "cease firing"; or null. */
function readFire(words: string[]): DeckOrder | null {
  const said = words.join(" ");
  if (AS_THEY_BEAR.includes(said)) return { kind: "fire", how: "as-they-bear" };
  if (CEASE_WORDS.includes(said)) return { kind: "cease" };
  if (words[0] === "aim" || words[0] === "point") {
    const rest = words.slice(1).filter((w) => w !== "at" && w !== "for" && w !== "her");
    return rest.length === 1 && AIM_WORDS[rest[0]!] ? { kind: "aim", aim: AIM_WORDS[rest[0]!]! } : null;
  }
  const rest = words[0] === "fire" ? words.slice(1) : words[0] === "give" && words[1] === "her" ? words.slice(2) : null;
  if (!rest) return null;
  if (rest[0] === "a") rest.shift();
  const side = rest[0] && GUN_SIDES[rest[0]] ? GUN_SIDES[rest.shift()!] : undefined;
  return rest.length === 1 && rest[0] === "broadside" ? { kind: "fire", how: "broadside", ...(side ? { side } : {}) } : null;
}

/**
 * The captain's question to the watch about a vessel (docs/design/the-watch-on-vessels.md, V3),
 * with `*` where her name goes. No order: it is answered at once and changes nothing.
 */
const MAKE_OF_FRAMES = ["what do you make of *", "what do you make *", "what make you of *", "how does * bear", "how bears *", "where is *", "where away is *",
  "where away *", "what is * doing", "what is * about", "how does * head", "how is * heading", "what is * steering", "what course is * steering", "how fast is *",
  "how fast is * going", "what speed is * making", "what is * making", "what is *'s course", "what is *'s speed", "what is *'s course and speed", "*'s course and speed",
  "* course and speed", "course and speed of *"];
/** "Her", when one vessel is the matter in hand. */
const HER_WORDS = ["her", "she", "that vessel", "vessel"];

/** "what do you make of the hoy?" → the hoy's id, if the line fits a frame and names a vessel of this world (or "her", when there is but one). */
function readMakeOf(line: string, world: World): string | null {
  const said = wordsOf(line.toLowerCase().replace(/\?+$/, "").replace(/\bwhat's\b/g, "what is").replace(/\bwhere's\b/g, "where is").replace(/\bhow's\b/g, "how is")).join(" ");
  const names = vesselNames(world), ids = [...new Set(Object.values(names))];
  const st = ours(world).crew;
  const her = st.station?.vessel ?? st.herCourse?.vessel ?? (st.task?.kind === "alongside" ? st.task.vessel : null) ?? (ids.length === 1 ? ids[0]! : null);
  for (const f of MAKE_OF_FRAMES) {
    for (const [name, id] of Object.entries(names)) if (f.replace("*", name) === said) return id;
    if (her) for (const w of HER_WORDS) if (f.replace("*'s", w === "her" ? "her" : `${w}'s`).replace("*", w) === said) return her;
  }
  return null;
}

/** "shiver the main topsail" → shiver, main; "fill the sails" → fill, all; "grapple her" → grapple. Null if it is not a deck order. */
function read(line: string, world?: World): DeckOrder | null {
  const asked = world ? readMakeOf(line, world) : null;
  if (asked) return { kind: "make-of", vessel: asked };
  const words = wordsOf(line), said = words.join(" ");
  if (GRAPPLE_WORDS.includes(said)) return { kind: "grapple" };
  if (BOARD_WORDS.includes(said)) return { kind: "boarders" };
  if (MUSTER_WORDS.includes(said)) return { kind: "muster" };
  if (CAST_OFF_WORDS.includes(said)) return { kind: "cast-off" };
  if (QUARTERS_WORDS.includes(said)) return { kind: "quarters", beat: "to" };
  if (RETREAT_WORDS.includes(said)) return { kind: "quarters", beat: "retreat" };
  if (ANSWER_WORDS.includes(said)) return { kind: "signal", what: "answer" };
  if (REPEAT_WORDS.includes(said)) return { kind: "signal", what: "repeat" };
  const guns = readGuns(words) ?? readLoad(words) ?? readFire(words);
  if (guns) return guns;
  const out = boatIn(said, HOIST_OUT_FRAMES), inboard = out ? null : boatIn(said, HOIST_IN_FRAMES);
  if (out) return { kind: "hoist", way: "out", boat: out };
  if (inboard) return { kind: "hoist", way: "in", boat: inboard };
  const plain = said.replace(/,/g, ""); // "away the cutter, lead us"
  const away = boatIn(plain, AWAY_FRAMES), recall = away ? null : boatIn(plain, RECALL_FRAMES);
  if (away) return { kind: "boat", what: "away", boat: away };
  if (recall) return { kind: "boat", what: "recall", boat: recall };
  const [verb, ...rest] = words;
  if ((verb === "spill" || verb === "shiver") && (EVERY_SAIL.includes(rest.join(" ")) || (verb === "spill" && !rest.length))) return { kind: "spill" };
  if (verb !== "shiver" && verb !== "fill" && verb !== "back") return null;
  if (verb === "fill" && EVERY_SAIL.includes(rest.join(" "))) return { kind: "sail", verb, groups: "all" };
  if (verb !== "back" && TOPSAILS_WORDS.includes(rest.join(" "))) return { kind: "sail", verb, groups: TOPSAILS };
  const group = SHIVER_GROUPS.find((g) => rest[0] === g);
  if (!group || (verb === "back" && group === "spanker")) return null;
  if (!["", "topsail", "top-sail", "yards", "sail"].includes(rest.slice(1).join(" "))) return null;
  return { kind: "sail", verb, groups: [group] };
}

/**
 * A sail worked by hand takes the sail out of the master's hands, as a sail order does: a station
 * he keeps on a vessel ends and the sails he spilled for it are filled. The sails the captain has
 * just ordered (`groups`) stay as he ordered them.
 */
function takeTheSail(world: World, groups: readonly TrimGroupId[]): void {
  const v = ours(world);
  if (!v.crew.station && v.crew.task?.kind !== "alongside") return;
  const kept = groups.map((g) => [g, v.ship.trim[g].mode] as const);
  stopStation(world, v);
  stopAlongside(v); // laying a vessel aboard, the sail was his: his work ends with it
  for (const [g, mode] of kept) v.ship.trim[g].mode = mode;
}

/** Whether the line is a deck order; with the `world`, also whether it is a question to the watch about one of its vessels. */
export function isDeckOrder(line: string, world?: World): boolean {
  return read(line, world) !== null;
}

/** Every word the deck orders are made of (for slips of the pen, src/command/slips.ts). */
export function deckWords(): string[] {
  const lists = [GRAPPLE_WORDS, BOARD_WORDS, MUSTER_WORDS, TOPSAILS_WORDS, CAST_OFF_WORDS, QUARTERS_WORDS, RETREAT_WORDS, HOIST_OUT_FRAMES, HOIST_IN_FRAMES,
    AWAY_FRAMES, ANSWER_WORDS, REPEAT_WORDS, RECALL_FRAMES, EVERY_SAIL, AS_THEY_BEAR, CEASE_WORDS, Object.keys(BOAT_WORDS), SHIVER_GROUPS,
    ["shiver", "spill", "fill", "back", "topsail", "yards", "sail", "cast", "loose", "run", "out", "secure", "house", "guns", "battery", "load", "fire", "broadside", "aim"]];
  return lists.flat().flatMap((p) => p.split(" ")).filter((w) => /^[a-z]+$/.test(w));
}

/** The watch's answer about a vessel: how she bears and how far off, and her course and speed, or how long until it has them. */
function makeOf(world: World, id: string): string {
  const seen = perceive(world).marks.find((m) => m.id === id), figure = watchFigure(world, id);
  const name = capital(trackedVessel(world, id)?.name ?? "she");
  if (!seen || !figure) return `${name} is not in sight, sir.`;
  return `${name} bears ${seen.bearingName}, ${seen.relative}, ${seen.rangeCables === 1 ? "a cable" : `${seen.rangeCables} cables`} off, sir. ${figureWords(figure)}`;
}

export const list = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0]!);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const GRAPPLE_SAYS: Record<string, string> = {
  "nothing to grapple": "There's nothing to grapple, sir.",
  "not alongside": "She's not alongside yet, sir: the grapnels won't reach her.",
  "not abreast": "She's not abreast of us yet, sir.",
  "too much way": "There's too much way between us, sir: the lines would part.",
  "not parallel": "We're not lying alongside her, sir: her head's too far off ours.",
  throwing: "The grapnels are going across now, sir.",
  "fast already": "She's fast already, sir.",
};
const BOARD_SAYS: Record<string, string> = {
  "not fast": "She's not fast yet, sir.",
  "not at quarters": "We're not at quarters, sir: the boarders aren't called.",
  boarding: "The boarders are crossing now, sir.",
  taken: "She's ours already, sir.",
};
const CAST_OFF_SAYS: Record<string, string> = {
  "nothing fast": "We've no lines on her, sir.",
  "boarders across": "The boarders are still aboard her, sir.",
};
const ANSWER_SAYS: Record<string, string> = {
  none: "There's no signal flying to answer, sir.",
  answered: "It is answered already, sir.",
};
const REPEAT_SAYS: Record<string, string> = {
  "not away": "There's no boat away to ask, sir.",
  "no signal": "She has made no signal, sir.",
  flying: "The interrogative's flying already, sir.",
};
const answer = (r: DeckAnswer, yes: string, no: Record<string, string>) => [r.ok ? yes : no[r.why] ?? "Not now, sir."];

/** The time still to clear for action, in whole minutes rounded up: "four minutes". */
const clearingWords = (world: World) => minutesWords(Math.max(1, Math.ceil(clearingLeft(world) / 60)) * 60);

function quartersAnswer(world: World, r: QuartersAnswer): string[] {
  if (r.ok) return [r.seconds ? `Beat to quarters, aye aye, sir! She'll be cleared for action in ${minutesWords(r.seconds)}.` : "Beat the retreat, aye aye, sir."];
  if (r.why === "at quarters") return [clearedForAction(world) ? "We're at quarters already, sir, and cleared for action." : `We're at quarters already, sir: cleared for action in ${clearingWords(world)} more.`];
  return [r.why === "boarders across" ? "The boarders are still across, sir." : "We're not at quarters, sir."];
}

/** The answer to "hoist out the cutter" or "hoist in the cutter": the time it will take and the danger, or why not. */
function hoistAnswer(world: World, way: "out" | "in", id: string): string[] {
  const me = ours(world), name = boatName(me.cls, id);
  const r: HoistAnswer = way === "out" ? hoistOut(world, id) : hoistIn(world, id);
  if (!r.ok) {
    switch (r.why) {
      case "no such boat": return [`We carry no ${name}, sir.`];
      case "not in use": return ["Only the cutter is in use, sir."];
      case "stove": return [`The ${name}'s stove, sir: she'll not swim again today.`];
      case "in hand": return ["The hands are at the tackles already, sir."];
      case "not stowed": return [`The ${name}'s in the water already, sir.`];
      case "not afloat": return [`The ${name}'s on the booms, sir.`];
      case "not alongside": return [`The ${name}'s not alongside, sir.`];
      case "making sail": return [`The ${name}'s making sail to go away, sir: recall her first.`];
      case "blowing too hard": return ["It's blowing too hard to hoist a boat, sir: I'd not answer for her."];
    }
  }
  const aye = way === "out" ? `Hoist out the ${name}, aye aye, sir. She'll be in the water and manned in ${minutesWords(r.seconds)}.`
    : `Hoist in the ${name}, aye aye, sir. She'll be on the booms in ${minutesWords(r.seconds)}.`;
  const wayKn = Math.abs(toKnots(me.ship.u)), windKn = toKnots(world.wind.meanSpeed);
  if (stoveChance(windKn, wayKn) <= 0) return [aye];
  const when = way === "out" ? "as she takes the water" : "as we hook on";
  const danger = stoveChance(windKn, 0) < stoveChance(windKn, wayKn) ? `We've ${knotsWords(wayKn)} of way on` : "There's a sea running";
  return [`${aye} ${danger}, sir: she may be stove against the side ${when}.`];
}

/** The answer to "away the cutter" or "recall the cutter". */
function boatAnswer(world: World, what: "away" | "recall", id: string): string[] {
  const name = boatName(ours(world).cls, id);
  const makingSail = officerOf(world, id)?.duty === "making-sail";
  if (what === "away") {
    const r = awayBoat(world, id);
    if (r.ok) return [`Away the ${name}, aye aye, sir. She'll make sail and stand away on her course.`];
    switch (r.why) {
      case "not afloat": return [`The ${name}'s on the booms, sir.`];
      case "in hand": return ["The hands are at the tackles, sir."];
      case "stove": return [`The ${name}'s stove, sir: she'll not swim again today.`];
      case "away": return [makingSail ? `The ${name}'s making sail now, sir.` : `The ${name}'s away already, sir.`];
      case "hauling in": return [`The ${name}'s not alongside yet, sir: they're hauling her in.`];
    }
  }
  const r = recallBoat(world, id);
  if (r.ok) return [makingSail ? `The ${name}'s to lie alongside, aye aye, sir.` : `Recall the ${name}, aye aye, sir. Her pendant over the weft, at the main.`];
  if (r.why === "returning") return ["She's on her way back to us already, sir."];
  if (r.why === "hoisted") return ["The recall's flying, sir: she has not answered it yet."];
  if (boatAlongside(world) !== id) return [`The ${name}'s not away, sir.`];
  return [boatInPlace(world) === id ? `The ${name}'s alongside, sir.` : `The ${name} has our line, sir: they're hauling her alongside.`];
}

const GUN_WORK: Record<GunWork, { order: string; done: string }> = {
  "cast-loose": { order: "Cast loose your guns", done: "cast loose" },
  "run-out": { order: "Run out", done: "run out" },
  secure: { order: "Secure", done: "secured" },
};

/** The answer to "cast loose your guns", "run out the starboard guns" or "secure the guns". */
function gunsAnswer(world: World, what: GunWork, side?: GunSide): string[] {
  const r: GunsAnswer = what === "cast-loose" ? castLoose(world, side) : what === "run-out" ? runOut(world, side) : secureGuns(world, side);
  const guns = side ? `the ${side} guns` : "the guns";
  if (r.ok) {
    const when = minutesWords(Math.max(60, Math.round(r.seconds / 60) * 60)).replace(/^one minute$/, "a minute");
    if (what === "cast-loose") return [`${GUN_WORK[what].order}${side ? `, the ${side} side` : ""}, aye aye, sir. They'll be cast loose in ${when}.`];
    return [`${GUN_WORK[what].order} ${guns}, aye aye, sir.${what === "run-out" ? ` They'll be run out in ${when}.` : ""}`];
  }
  switch (r.why) {
    case "no guns": return ["We have no guns there, sir."];
    case "not at quarters": return ["We're not at quarters, sir: the guns' crews aren't at their guns."];
    case "clearing": return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    case "done already": return [`${capital(guns)} are ${GUN_WORK[what].done}${what === "secure" ? "" : " already"}, sir.`];
  }
}

/** The answer to "load with grape", "load the starboard guns" or "double shot your guns". */
function loadAnswer(world: World, shot?: ShotKind, side?: GunSide): string[] {
  const r = loadWith(world, shot, side);
  const guns = side ? `the ${side} guns` : "the guns";
  const what = shot ? ` with ${SHOT_NAMES[shot]}` : "";
  if (r.ok) {
    const order = side || !shot ? `Load ${guns}${what}` : `Load${what}`;
    const when = r.seconds > 0 ? ` They'll be loaded in ${minutesWords(Math.max(60, Math.round(r.seconds / 60) * 60)).replace(/^one minute$/, "a minute")}.` : "";
    const kept = r.kept ? ` ${capital(countWords(r.kept))} guns hold ${r.held ? SHOT_NAMES[r.held] : "another shot"} already: they'll take ${shot ? SHOT_NAMES[shot] : "it"} when next loaded.` : "";
    return [`${order}, aye aye, sir.${when}${kept}`];
  }
  switch (r.why) {
    case "no guns": return ["We have no guns there, sir."];
    case "not at quarters": return ["We're not at quarters, sir: the guns' crews aren't at their guns."];
    case "clearing": return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    case "no powder": return ["We've no powder left, sir."];
    case "done already": return [`${capital(guns)} are loaded${what} already, sir.`];
  }
}

/** The answer to "fire as they bear" or "fire a broadside". */
function fireAnswer(world: World, how: "as-they-bear" | "broadside", side?: GunSide): string[] {
  const r: FireAnswer = how === "broadside" ? fireBroadside(world, side) : fireAsTheyBear(world);
  if (r.ok) {
    if (how === "broadside") return [side ? `Fire the ${side} broadside, aye aye, sir!` : "Fire a broadside, aye aye, sir!"];
    return [`Fire as they bear, aye aye, sir.${r.ready ? "" : " No gun bears on her yet."}`];
  }
  switch (r.why) {
    case "not at quarters":
      offerQuartersToFire(world);
      return ["We're not at quarters, sir. Shall I beat to quarters?"];
    case "none out":
      offerRunOut(world, r.side, how);
      return [`The guns are not run out, sir. Shall I run out the ${r.side} guns?`];
    case "clearing": return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    case "no target": return ["There's nothing to fire at, sir."];
    case "none run out": return [`The ${r.side} guns aren't loaded and run out, sir.`];
    case "none bear": return [`No gun of the ${r.side} side bears on her, sir.`];
  }
}

/** Carry out a deck order and answer it, or null if the line is not one. */
export function deckOrder(world: World, line: string): string[] | null {
  const order = read(line, world);
  if (!order) return null;
  if (order.kind === "make-of") return [makeOf(world, order.vessel)];
  if (order.kind === "grapple") return answer(grapple(world), "Grapnels away, sir!", GRAPPLE_SAYS);
  if (order.kind === "boarders") {
    const r = boardersAway(world);
    if (!r.ok && r.why === "clearing") return [`We're not cleared for action yet, sir: ${clearingWords(world)} more.`];
    return answer(r, "Away boarders, aye aye, sir!", BOARD_SAYS);
  }
  if (order.kind === "muster") {
    // The boarders are mustered as she clears for action: he answers from the state of quarters.
    if (clearedForAction(world)) return ["The boarders are mustered, sir."];
    if (atQuarters(world)) return [`The boarders will be mustered as she clears for action, sir: ${clearingWords(world)} more.`];
    offerQuarters(world);
    return ["We're not at quarters, sir, and the boarders are mustered when the drum beats. Shall I beat to quarters?"];
  }
  if (order.kind === "guns") return gunsAnswer(world, order.what, order.side);
  if (order.kind === "load") return loadAnswer(world, order.shot, order.side);
  if (order.kind === "fire") return fireAnswer(world, order.how, order.side);
  if (order.kind === "aim") { aimAt(world, order.aim); return [`Aim at her ${order.aim}, aye aye, sir.`]; }
  if (order.kind === "cease") return [ceaseFiring(world).ok ? "Cease firing, aye aye, sir." : "We're not firing, sir."];
  if (order.kind === "quarters") return quartersAnswer(world, order.beat === "to" ? beatToQuarters(world) : beatRetreat(world));
  if (order.kind === "cast-off") return answer(castOff(world), "Cast off, aye aye, sir. Let go the grapnels.", CAST_OFF_SAYS);
  if (order.kind === "hoist") return hoistAnswer(world, order.way, order.boat);
  if (order.kind === "boat") return boatAnswer(world, order.what, order.boat);
  if (order.kind === "signal") {
    if (order.what === "answer") return answer(answerOrder(world), "Answer it, aye aye, sir: the answering pendant, at the mizzen.", ANSWER_SAYS);
    return answer(askRepeat(world), "Ask her to repeat it, aye aye, sir: the interrogative, at the mizzen.", REPEAT_SAYS);
  }
  const busy = ours(world).crew.manoeuvre;
  if (busy) return [`Not now, sir: the yards are braced for ${MANOEUVRE_WORDS[busy.kind] ?? "the manoeuvre"}.`];
  if (order.kind === "spill") {
    const r = spill(world);
    if (!r.ok) return [r.why === "nothing" ? "There's no sail set to spill, sir." : "The sails are spilled already, sir."];
    takeTheSail(world, TRIM_GROUPS);
    const running = r.clewed?.length ? " She's before the wind: the yards won't spill it, so clew up the square sails!" : "";
    return [`Spill the sails, aye aye, sir. Let go the sheets and round in the weather braces!${running}`];
  }
  if (order.groups === "all") {
    const shivered = SHIVER_GROUPS.filter((g) => ours(world).ship.trim[g].mode === "luff" || ours(world).ship.trim[g].mode === "aback");
    const r = fillAll(world);
    if (!r.ok) return ["Every sail is drawing, sir."];
    takeTheSail(world, []);
    if (r.groups!.length === TRIM_GROUPS.length || (r.groups!.some((g) => !SHIVER_GROUPS.includes(g as ShiverGroup)) || r.set!.length)) {
      return [`Fill the sails, aye aye, sir.${r.set!.length ? " Sheet home and hoist away!" : ""}`];
    }
    return [`Fill ${list(shivered.map((g) => SAIL_NAME[g]))}, aye aye, sir.`];
  }
  if (order.groups.length > 1) {
    // The topsails: each that is not so already. (Not `some`: every one must be tried.)
    const done = order.groups.filter((x) => shiver(world, x, order.verb === "shiver").ok);
    if (!done.length) return [`The topsails are ${order.verb === "shiver" ? "shivering" : "drawing"} already, sir.`];
    takeTheSail(world, order.groups);
    return [`${capital(order.verb)} the topsails, aye aye, sir.`];
  }
  const g = order.groups[0]!, name = SAIL_NAME[g];
  const r = order.verb === "back" ? back(world, g as Exclude<ShiverGroup, "spanker">) : shiver(world, g, order.verb === "shiver");
  if (!r.ok) return [`${capital(name)} is ${order.verb === "shiver" ? "shivering" : order.verb === "back" ? "aback" : "drawing"} already, sir.`];
  takeTheSail(world, [g]);
  return [`${capital(order.verb)} ${name}, aye aye, sir.`];
}
