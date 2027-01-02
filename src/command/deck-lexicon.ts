/**
 * The orders on deck in the lexicon (docs/design/every-order-understood.md, O3): the guns,
 * quarters, the grapnels and boarders, the boats, the signals to a boat, the sails worked by hand,
 * and the question to the watch about a vessel. One reader for each kind, with slot readers for a
 * side, a shot, an aim, a boat, a topsail group and a target.
 *
 * They were matched by fixed lists of phrases in src/cli/deck.ts, ahead of the order parser. They
 * are read here first for the same reason: when one of them reads the clause whole, it is the
 * order, as it was before (`parseClause` in lexicon.ts). Like every lexicon frame, a reader takes
 * the clause only if it accounts for every word in it; anything else goes to the tiers above.
 */
import { goesHome } from "./home-words.ts";
import { readSweeps, sweepsFound } from "./sweeps-words.ts";
import { royalistsIn } from "./royalist-words.ts";
import type { PrizeStep } from "../orders/prizes.ts";
import { findCourse, parseCourse } from "./compass.ts";
import { findDistance as findRun } from "../core/distance.ts";
import type { AnchorWhat, AskJob, DeckIntent } from "../orders/directive.ts";
import type { AnchorId } from "../ship/ground-tackle.ts";
import type { GunSide, ShotKind } from "../ship/guns.ts";
import type { Aim } from "../crew/laying.ts";
import type { ShiverGroup } from "../orders/deck.ts";
import { norm360 } from "../core/angles.ts";
import { herVessel, type ParseContext } from "./context.ts";
import { findOffPlace, findStationDistance, parseMark } from "./slots.ts";
import { normalise } from "./normalise.ts";
import { MEET_OUTSIDE } from "./meet-outside.ts";
import { readRockLight } from "./rock-words.ts";
import { readSoundFirst, readTakeHisMen } from "./hurt-words.ts";
import { readWordPassed } from "./word-passed.ts";
import { readGuideWords } from "./guide-words.ts";
import { moorFound, readMoor } from "./coming-to-words.ts";
import { canonicalSails } from "../ship/groups.ts";

const SHIVER_GROUPS: readonly ShiverGroup[] = ["fore", "main", "mizzen", "spanker"];

/** The words of a normalised clause, without "the". */
const wordsOf = (text: string) => text.split(" ").filter((w) => w && w !== "the");

const GRAPPLE_WORDS = ["grapnels", "grapple", "grapple her", "grapple hoy", "throw grapnels", "grapnels away", "away grapnels", "heave grapnels"];
const BOARD_WORDS = ["boarders away", "away boarders", "boarders", "send boarders", "send away boarders"];
/** Asking after the boarders: no order to board, and none to lay her aboard (the user's journals; A7). */
const MUSTER_WORDS = ["prepare boarders", "prepare to board", "stand by to board", "stand by boarders", "boarders stand by", "muster boarders",
  "ready boarders", "call boarders", "make ready boarders", "make ready to board", "get boarders ready", "boarders make ready", "boarders ready"];
/** Her people to the side against boarders (T82): "prepare to repel boarders" with the enemy's boarders mustering. */
const REPEL_WORDS = ["repel boarders", "prepare to repel boarders", "stand by to repel boarders", "make ready to repel boarders", "ready to repel boarders",
  "all hands to repel boarders", "all hands repel boarders", "muster to repel boarders", "boarders repel", "repel her boarders", "prepare to repel her boarders",
  "stand by to repel her boarders", "prepare to repel", "stand by to repel", "pikes and cutlasses", "pikemen to side", "away pikemen", "call pikemen",
  "prepare to receive boarders", "stand by to receive boarders", "prepare to be boarded", "repel boarding party", "repel boarding"];
/** "Shiver the topsails": all three ("three" is a figure once normalised). */
const TOPSAILS_WORDS = ["topsails", "all topsails", "3 topsails", "all 3 topsails", "her topsails"];
const TOPSAILS: ShiverGroup[] = ["fore", "main", "mizzen"];
/** "Back the topsails": the main and mizzen, the after yards; the fore topsail is backed by name (laying-aback.md, "Decided"). */
const AFTER_YARDS: ShiverGroup[] = ["main", "mizzen"];
const AFTER_WORDS = ["topsails", "her topsails", "after yards", "after sails", "after topsails"];
/** The quick stop: the after yards aback and the rest spilled until the way is off her. */
const STOP_WORDS = ["lay all aback", "all aback", "lay her all aback", "lay everything aback", "lay sails aback", "lay all sails aback", "back all sails", "back sails",
  "back all", "back everything", "back every sail", "stop her", "stop ship"];
/** Said after an order to back or to stop her: with everything set, not waiting for sail to come in. */
const AT_ONCE = ["at once", "now", "instantly", "this instant"];
/** What may follow the masts named in an order to shiver, fill or back. */
const YARD_WORDS = ["", "topsail", "topsails", "top sail", "top sails", "yards", "yard", "sail", "topsail yard", "topsail yards"];
const CAST_OFF_WORDS = ["cast off", "cast her off", "let go grapnels", "cast off grapnels", "let her go", "cut us loose", "cut her loose"];
/** Said with quarters: without the drum (the-convoy-and-the-summons.md, 3b). Before or after the order. */
const QUIET_BEFORE = ["quietly"];
const QUIET_AFTER = ["quietly", "and quietly", "but quietly", "without the drum", "without drum", "without the drums", "no drum", "and no drum"];
/** Quarters without the drum, in Jev's clause or the model's detail words. */
export const QUIET = /\bquiet(?:ly)?\b|\bsilent(?:ly)?\b|\bwithout (?:\w+ )?(?:the )?drum\w*\b|\bno drum\w*\b/;
/** "Beat to quarters, quietly": the quarters order, without the drum. */
function readQuiet(said: string): DeckIntent | null {
  for (const q of QUIET_BEFORE) if (said.startsWith(`${q} `) && QUARTERS_WORDS.includes(said.slice(q.length + 1))) return { kind: "quarters", beat: "to", quietly: true };
  for (const q of QUIET_AFTER) if (said.endsWith(` ${q}`) && QUARTERS_WORDS.includes(said.slice(0, -q.length - 1))) return { kind: "quarters", beat: "to", quietly: true };
  return null;
}
const QUARTERS_WORDS = ["beat to quarters", "clear for action", "clear ship for action", "beat to quarters and clear for action", "clear for action and beat to quarters", "all hands to quarters", "to quarters"];
const RETREAT_WORDS = ["beat retreat", "secure from quarters", "stand down from quarters", "beat retreat and secure from quarters"];

/** The boats by the names the captain may use, to their ids in the ship's class. */
const BOAT_WORDS: Record<string, string> = {
  cutter: "first-cutter", "first cutter": "first-cutter", "second cutter": "second-cutter",
  launch: "launch", barge: "barge", pinnace: "pinnace", "jolly boat": "jolly-boat", jolly: "jolly-boat",
};
/** The ways of ordering a boat out or in, with `*` where her name goes. */
const HOIST_OUT_FRAMES = ["hoist out *", "hoist * out", "out *", "get * out", "get out *", "lower *", "lower away *", "hoist * over side", "man *",
  // The user's UAT (T62): "put a boat in the water"; "a boat" is the cutter, as in a possession order.
  "put * in the water", "put * in water", "get * in water", "get * into water", "call away *", "call * away", "put * into the water", "get * in the water", "put * over the side", "put * over side"];
/** Making her ready to hoist out, in advance, and standing her down again (T37). */
const CLEAR_AWAY_FRAMES = ["clear away *", "clear * away", "prepare to hoist out *", "prepare to hoist * out", "prepare to lower *", "get * ready for lowering",
  "get * ready to hoist out", "get * ready for hoisting out", "make * ready to hoist out", "make * ready for lowering", "have * cleared away", "get * cleared away",
  // T113 (the user's UAT): "ready the cutter to go in the water" is made ready aboard, for hoisting out at a word.
  "ready *", "make * ready", "make ready *", "get * ready", "get ready *", "prepare *", "have * ready", "have * made ready",
  "ready * to go in water", "ready * for water", "ready * for lowering", "ready * to hoist out", "make * ready to go in water", "make ready * to go in water",
  "get * ready to go in water", "prepare * to go in water", "prepare * for lowering", "prepare * for hoisting out"];
const SECURE_BOAT_FRAMES = ["secure *", "secure * again", "stand down *", "stand * down", "gripe * down", "gripe * down again", "gripe down *"];
/** "Bring the cutter on board when she arrives" (the user's UAT, 2026-12-25): "aboard", and the tail that says when, which the first lieutenant knows. */
const homeSaid = (said: string) => said.replace(/ (?:when|once|as soon as) (?:she|boat|it|cutter|launch|jolly boat)(?:'?s| is| has)? (?:arrives|arrived|comes|returns|returned|gets|back|alongside|here|come)(?: (?:back|in|alongside|here|to us|home))?$/, "")
  .replace(/ on board$/, " aboard");
const HOIST_IN_FRAMES = ["hoist in *", "hoist * in", "in *", "get * in", "get in *", "hoist * aboard", "hoist * inboard", "recover *", "take in *", "take * in", "take * aboard", "get * aboard", "get * back aboard", "bring * aboard"];
/**
 * A boat towed astern (T36): hoisted out first if she is on the booms, veered astern if she is in the water. Read
 * before the tow of a vessel, so that "take the cutter in tow" is this whether she is afloat or not.
 */
const TOW_BOAT_FRAMES = ["tow *", "tow * astern", "veer * astern", "take * in tow", "drop * astern", "put * in tow", "hoist out * and tow her astern", "hoist * out and tow her astern",
  "hoist out * and tow her", "hoist * out and tow her", "hoist out * and veer her astern", "hoist out * to tow", "hoist out * to tow astern", "hoist out * and tow * astern",
  "hoist out * for towing", "lower * and tow her astern", "out * and tow her astern",
  // The user's UAT (T58): "put the cutter in the water and tow it behind us" ("behind us" and "it" are read as "astern" and "her").
  "put * in water and tow her astern", "put * in water and veer her astern", "put * over side and tow her astern", "get * in water and tow her astern"];
/** "Behind us", "astern of us" and "behind" are astern; "it" is her (T58): the tow frames are written with those. */
const towSaid = (said: string) => said.replace(/ (?:behind us|astern of us|behind)$/, " astern").replace(/\b(tow|veer) it\b/, "$1 her");
/** Grappling one of our own boats (recalling-the-boat.md, R7): understood, so that the first lieutenant can say she comes to us. */
const GRAPPLE_FRAMES = ["grapple *", "throw grapnels into *", "heave grapnels into *"];
/** One of our boats hauled up to the ship's side: she is to lie there, manned, and is hoisted in only when that is said (the user's play, 2026-12-29). */
const HAUL_UP_FRAMES = [...["bring", "haul", "pull", "draw", "heave", "warp", "get"].flatMap((v) => [`${v} up *`, `${v} * up`, `${v} up * alongside`, `${v} * up alongside`, `${v} * alongside`, `${v} * forward`, `${v} * up forward`]), "haul in *", "haul * in", "pull in *", "pull * in", "bring in *", "bring * in"];
/** Sending a boat away under her own officer, and calling her back. */
const AWAY_FRAMES = ["away *", "* away", "away * lead us", "away * and lead us", "* lead us", "send * away", "send away *", "send * ahead", "send * on ahead", "cast off *", "cast * off"];
const RECALL_FRAMES = ["recall *", "call * back", "call back *", "bring * back", "bring back *", "* return", "* come back", "* come alongside",
  // In his own words (T246): "hail the cutter to come aboard".
  "* come aboard", "* come in", "recall * with a light", "recall * with a lantern", "order * back", "order * back aboard", "call * alongside", "call * aboard", "call * in",
  ...["hail", "tell", "signal", "order", "ask", "call"].flatMap((v) => ["come aboard", "come alongside", "come back", "come back aboard", "come in", "return"].map((w) => `${v} * to ${w}`)),
  // Getting her back from tow astern of a prize (the user, 2026-12-11).
  "collect *", "get * back", "get back *", "retrieve *", "take back *", "take * back", "pick up *", "fetch *", "fetch * back", "bring * alongside",
  // Hauled up from tow astern of us (T36).
  ...HAUL_UP_FRAMES];
/** Kept at the ship's side on purpose (T313). */
const KEEP = /^(?:keep|hold|leave|have) (.+?)(?: lie| lying)? (?:alongside(?: us)?|at our side|by us|with us)$/;
function readKeep(said: string): DeckIntent | null {
  const name = KEEP.exec(said)?.[1];
  if (!name) return null;
  if (BOAT_WORDS[name]) return { kind: "boat", what: "recall", boat: BOAT_WORDS[name]!, keep: "named" };
  return name === "her" || name === "boat" || name === "the boat" ? { kind: "boat", what: "recall", boat: "first-cutter", keep: "her" } : null;
}
// The captain's own signals to a boat away (the-boat-ahead.md, G4).
const ANSWER_WORDS = ["answer it", "answer her", "answer her signal", "answer signal", "answer that signal", "answer cutter", "answer cutter's signal", "answer cutters signal",
  "make answering pendant", "hoist answering pendant", "answering pendant", "make the reply", "make reply", "make our reply", "give the reply", "reply to her"];
const REPEAT_WORDS = ["repeat", "repeat it", "repeat signal", "ask her to repeat", "ask her to repeat it", "ask cutter to repeat", "ask cutter to repeat it", "make her repeat it",
  "have her repeat it", "ask for signal again", "ask her for signal again", "signal not understood", "make interrogative", "hoist interrogative"];

/**
 * "Her" and "the boat" for the one boat in use (the first cutter), in frames whose verb is a boat's
 * alone: "send her away", "hoist the boat in", "call her back". Not in "out *", "get * out" and the
 * like, where "her" would be the ship ("get her out of irons").
 */
const BOAT_PRONOUNS: Record<string, string> = { her: "first-cutter", boat: "first-cutter" };
const PRONOUN_FRAMES = new Set(["hoist out *", "hoist * out", "hoist * in", "hoist in *", "hoist * aboard", "hoist * inboard", "recover *",
  "clear away *", "clear * away", "secure *", "secure * again",
  "away *", "send * away", "send away *", "send * ahead", "send * on ahead", "recall *", "call * back", "bring * back", "tow * astern", "veer * astern"]);

/** "hoist the cutter out" (its words, without "the") → the cutter's id, if the words fit one of the frames. */
function boatIn(said: string, frames: string[]): string | null {
  for (const [name, id] of Object.entries(BOAT_WORDS)) if (frames.some((f) => f.replace("*", name) === said)) return id;
  // "Lower a boat", "call away the boat", "get the boat ready" (the landing played, 2026-12-22): the cutter.
  const plain = frames === HOIST_OUT_FRAMES ? /^(?:put|lower|call|man|get .* (?:in|into) water)\b/ : frames === CLEAR_AWAY_FRAMES ? /^(?:get|make|have|ready|prepare)\b/ : frames === HOIST_IN_FRAMES ? /^(?:get|bring|take) .* aboard$/ : null;
  if (plain?.test(said) && ["a boat", "the boat", "boat"].some((name) => frames.some((f) => f.replace("*", name) === said))) return "first-cutter";
  for (const [name, id] of Object.entries(BOAT_PRONOUNS)) if (frames.some((f) => PRONOUN_FRAMES.has(f) && f.replace("*", name) === said)) return id;
  return null;
}

/** "Quietly recall the cutter", "recall her without a gun" (T247): nothing is to be heard or seen from far off. */
const QUIET_RECALL = /^quietly | (?:and |but )?(?:quietly|without (?:a |any )?(?:gun|noise)|with no (?:gun|noise)|no guns?|make no noise)$/g;
/** "Fire a gun to recall her", "recall the cutter with a gun" (T247): the recall, and a gun with it at once. */
const GUN_RECALL = /^(?:fire |give (?:her|them) )?(?:a |one )?(?:signal )?gun to (?=(?:recall|call|bring) )| (?:with|and fire) (?:a |one )?(?:signal )?gun$/;

function readRecallHow(said: string): DeckIntent | null {
  const quiet = said.replace(QUIET_RECALL, "").trim(), gun = said.replace(GUN_RECALL, "").trim();
  if (quiet !== said) { const boat = boatIn(quiet, RECALL_FRAMES); if (boat) return { kind: "boat", what: "recall", boat, quietly: true }; }
  if (gun !== said) { const boat = boatIn(gun, RECALL_FRAMES); if (boat) return { kind: "boat", what: "recall", boat, gun: true }; }
  return null;
}

/**
 * Gaining time against a private signal (the-private-signal.md, PS4): the plain phrasings. The many other
 * ways a captain may say it are Jev's and the model's, at the re-record.
 */
const STALL_WORDS = ["gain time", "gain some time", "buy time", "buy some time", "buy us some time", "stall", "stall her", "stall them", "play for time", "spin it out", "keep her guessing"];
const WRONG_WORDS = ["hoist wrong signal", "hoist a wrong signal", "run up wrong signal", "run up a wrong signal", "run up wrong flags", "hoist wrong flags", "make a wrong signal",
  "answer with wrong flags", "run up something wrong", "run up any signal slowly", "hoist any flags slowly", "run up wrong signal slowly", "run up a wrong signal slowly", "hoist something slowly"];
const FOUL_WORDS = ["foul halyards", "foul halyard", "foul signal halyards", "foul signal halyard", "foul halliards", "foul signal halliards", "foul lines", "foul signal lines",
  "jam halyards", "jam signal halyards", "let hoist jam", "jam hoist", "foul flag halyards"];
const MUDDLE_WORDS = ["hoist and lower flags", "hoist and lower some flags", "make a muddle of flags", "make a muddle of it", "muddle flags", "hoist confusing flags",
  "up and down with flags", "run flags up and down", "confuse her with flags", "hoist flags and haul them down again"];

function readStall(said: string): DeckIntent | null {
  if (STALL_WORDS.includes(said)) return { kind: "signal", what: "stall" };
  if (WRONG_WORDS.includes(said)) return { kind: "signal", what: "stall", ruse: "wrong" };
  if (FOUL_WORDS.includes(said)) return { kind: "signal", what: "stall", ruse: "foul" };
  if (MUDDLE_WORDS.includes(said)) return { kind: "signal", what: "stall", ruse: "muddle" };
  return null;
}

/**
 * The pumps (real-damage.md, step 4b): "man the pumps", "put ten men on the pumps", "send the waisters to
 * the pumps", "secure the pumps". The rest of the ways a captain may say it are Jev's and the model's.
 */
const PUMP_STOP = /^(?:secure|belay|stop|avast|ease) (?:pumps|pumping)$|^stop pumping$|^(?:send )?(?:pumpers|men at pumps|pump crews?|pumps crews?) back to (?:their )?(?:guns|quarters|stations)$|^(?:men|hands) (?:from|off) pumps$/;
const PUMP_MAN = /^(?:get|put|send) (?:some |more )?(?:men|hands) (?:on|to|at) pumps$|^(?:man|rig|work|start|ply) pumps$|^(?:hands|men|all hands) to pumps$|^(?:set|get) pumps going$|^pump (?:her|ship) out$|^start pumping$|^keep pumps going$|^pump ship$|^man (?:both|all) (?:the )?pumps$|^pump her$/;
/** The hands to spare (T131): the spare hands, the hands or men to spare, the surplus. */
const SPARE_HANDS = /\b(?:spare (?:hands|men)|(?:hands|men) to spare|surplus(?: hands| men)?)\b/;
/** Men with nothing to do, none named (the live run of 2026-12-20): the hands to spare, after any station named. */
const IDLE_HANDS = /\b(?:nothing (?:else )?to do|idle (?:hands|men))\b/;
/** The idlers (T138, the user): the cook and his mates, the cooper, the servants; drawn first, then the hands to spare. */
const IDLERS = /\bidlers\b/;
const PUMP_FROM = (w: string): "guns" | "trimmers" | "spare" | "idlers" | null | undefined =>
  !w ? undefined : IDLERS.test(w) ? "idlers" : SPARE_HANDS.test(w) ? "spare" : /\b(?:waisters|trimmers|sail trimmers|afterguard|topmen)\b/.test(w) ? "trimmers" : /\bguns?'?\b|gun crews?|crews?/.test(w) ? "guns" : null;
/** A side of the guns named for men to the pumps (T131): "from the starboard guns". */
const PUMP_SIDE = (w: string): GunSide | undefined => /\bstarboard\b/.test(w) ? "starboard" : /\b(?:larboard|port)\b/.test(w) ? "larboard" : undefined;
const PUMP_WORDS = ["pumps", "pumping", "pumpers", "pump", "waisters", "trimmers", "afterguard", "topmen", "crews", "rig", "ply", "man", "men", "hands", "secure", "avast"];

function readPumps(said: string): DeckIntent | null {
  if (!/\bpump/.test(said)) return null;
  if (PUMP_STOP.test(said)) return { kind: "pumps", stop: true };
  if (PUMP_MAN.test(said)) return { kind: "pumps" };
  const m = said.match(/^(?:man pumps with|put|send|set|turn) (.+?) (?:on|to|at|into) pumps(?: from (.+))?$/) ?? said.match(/^man pumps with (.+?)(?: from (.+))?$/);
  if (!m) return null;
  const who = m[1]!, n = who.match(/^(\d+) (?:more )?(?:men|hands)(?: from (.+))?$/);
  const words = n?.[1] !== undefined ? (n[2] ?? m[2] ?? "") : m[2] ? m[2] : who;
  const from = PUMP_FROM(words), side = from === "guns" ? PUMP_SIDE(words) : undefined;
  if (from === null) return null;
  if (n) return { kind: "pumps", men: Number(n[1]), ...(from ? { from } : {}), ...(side ? { side } : {}) };
  if (!from) return null;
  return { kind: "pumps", from, ...(side ? { side } : {}) };
}

/**
 * Signals to the prizes (signalling-prizes.md, PS6): "signal the Marie-Jeanne to steer west for three miles
 * and heave to", "signal the prizes to make for Plymouth", "order the Deux Frères to keep two miles from the
 * Vigilante". The vessel is named after the verb; the steps follow, joined by "and", "then" or commas.
 */
const SIGNAL_VERB = /^(?:signal|signal to|make (?:a )?signal to|make (?:the )?signal to|order|tell|hail|hoist (?:a )?signal (?:to|for)|signal for)\s+/;
/** "Hail the cutter and tell them to heave to" (T38): what follows the name, the hail's words. */
const HAIL_TELL = /^(?:,\s*)?(?:and\s+)?(?:tell|order|bid)\s+(?:them|her|him|it|the (?:boat|crew|officer|coxswain|midshipman|cox))\s+/;
const ALL_PRIZES = /^(?:all (?:our |the )?prizes|our prizes|prizes|all of prizes|every prize|both prizes|prize crews|all prize crews)\b/;
const PORT_NAMES: Record<string, string> = { plymouth: "Plymouth", falmouth: "Falmouth", portsmouth: "Portsmouth" };
const STEP_SPLIT = /\s*(?:,\s*(?:and\s+)?(?:then\s+)?|\s+and\s+then\s+|\s+then\s+|\s+and\s+)/;

function readPrizeStep(clause: string, ctx: ParseContext): PrizeStep | null {
  const c = clause.replace(/^(?:to|please)\s+/, "").replace(/\s+(?:at once|immediately|now)$/, "").replace(/\bhalf (?:a |an )?(mile|cable|league)\b/, "0.5 $1s").trim();
  if (/^(?:heave to|heave-to|lie to|bring to|lay to|stop|heave her to|lie by|(?:drop|lower|down|take in) (?:her |your |the |their )?sails?)$/.test(c)) return { kind: "heave-to" };
  if (/^(?:close|close me|close us|close with (?:me|us)|close on (?:me|us)|close the sloop|come within hail|come to (?:me|us)|come down to (?:me|us)|join (?:me|us)|rejoin|rejoin (?:me|us)|close up)$/.test(c)) return { kind: "close" };
  if (/^(?:follow|follow me|follow us|follow (?:in )?(?:my|our) wake|keep (?:in )?(?:my|our) wake|keep company|keep company with (?:me|us)|stay with (?:me|us)|follow the sloop|come after (?:me|us)|follow astern)$/.test(c)) return { kind: "follow" };
  if (/^(?:annul|annul (?:that|the|last|my) signal|annul it|belay|belay that|belay that signal|cancel (?:that|the|last) signal|disregard (?:that|the|last) signal)$/.test(c)) return { kind: "annul" };
  const port = c.match(/^(?:make|sail|head|steer|stand|proceed|bear up|go|run|carry her|take her)(?: away)?(?: for| to| into)? (?:(?:the )?nearest port|port|home|england|harbour|(plymouth|falmouth|portsmouth))$/);
  if (port) return port[1] ? { kind: "port", port: PORT_NAMES[port[1]]! } : { kind: "port" };
  const keep = c.match(/^(?:keep|stay|stand|hold|keep her distance|keep (?:her )?station)(?: (?:at least|no less than))?(?: (\d+(?:\.\d+)?|a|one) (miles?|nm|cables?|leagues?))?(?: (?:away|clear|off|distant|out))?(?: (?:from|of)) (.+)$/)
    ?? c.match(/^(?:keep (?:well )?clear of|keep away from|keep off|stay away from|stay clear of|keep (?:her )?distance from|avoid)(?:)(?: (\d+(?:\.\d+)?|a|one) (miles?|nm|cables?|leagues?))? (.+)$/);
  if (keep) {
    const [, n, unit, who] = keep;
    const miles = n === undefined ? undefined : (n === "a" || n === "one" ? 1 : Number(n)) * (unit?.startsWith("cable") ? 0.1 : unit?.startsWith("league") ? 3 : 1);
    const name = who!.replace(/^the\s+/, "").trim();
    const vessel = /^(?:me|us|the sloop|sloop|ourselves|our ship)$/.test(name) ? "us" : readTarget(name, ctx);
    if (!vessel || vessel === "her") return null;
    return miles === undefined ? { kind: "keep-from", vessel } : { kind: "keep-from", vessel, miles };
  }
  // "Lie by the Marie-Jeanne" (T155): our boat lies a cable off her, and boards her when she strikes.
  const by = c.match(/^(?:lie|lay|stand|wait|keep|stay|hang|hover|hold) (?:by|near|close to|off|handy to) (.+?)(?: and wait| until (?:she|her) strikes?)?$/)
    ?? c.match(/^(?:close|go to|pull to|row to|make for|get near|go near) (.+?) and (?:wait|lie (?:by|to|on (?:her|your|their) oars)|stand by|hold off)$/);
  if (by) {
    const vessel = readTarget(by[1]!.replace(/^the\s+/, "").trim(), ctx);
    if (vessel && vessel !== "her" && !/^(?:me|us)$/.test(by[1]!)) return { kind: "lie-by", vessel };
  }
  // "Take the Deux Frères in tow" (towing.md Q5): she closes her and passes the hawser.
  const tow = c.match(/^(?:take|take up) (.+?) in tow$/) ?? c.match(/^(?:tow|pass (?:a )?(?:tow|hawser) to|pass a tow to|send a hawser (?:across )?to) (.+)$/) ?? c.match(/^pass (.+?) a (?:tow|hawser)$/);
  if (tow) {
    const vessel = readTarget(tow[1]!.replace(/^the\s+/, "").trim(), ctx);
    if (!vessel || vessel === "her") return null;
    return { kind: "tow", vessel };
  }
  // A boat's distance is said in cables (T155: "signal the cutter to pull west six cables"), and "for" may be left out.
  const course = c.match(/^(?:steer|head|sail|stand|run|bear|lay|shape (?:a )?course|make|take|keep|hold|set|pull|row|go)(?: away)?(?: (?:on|to|towards|toward))?(?: a)?(?: course(?: of)?)? (.+?)(?:,)?(?: (?:for |a distance of |distance )?(\d+(?:\.\d+)?|a|one) (miles?|nm|leagues?|cables?))?$/)
    ?? c.match(/^course (.+?)(?: (?:for )?(\d+(?:\.\d+)?|a|one) (miles?|nm|leagues?|cables?))?$/)
    // "West six cables", to a boat (T155): a course with its distance and no verb.
    ?? c.match(/^(?!keep\b|stay\b|close\b)(.+?) (?:for )?(\d+(?:\.\d+)?|a|one) (miles?|nm|leagues?|cables?)$/);
  if (course) {
    const heading = parseCourse(course[1]!.replace(/\s+degrees?$/, ""));
    if (heading === null) return null;
    const n = course[2];
    if (n === undefined) return { kind: "course", heading };
    const count = n === "a" || n === "one" ? 1 : Number(n), unit = course[3] ?? "miles";
    // Cables as tenths of a mile, divided so that six cables are 0.6 and not 0.6000000000000001.
    const miles = unit.startsWith("cable") ? count / 10 : count * (unit.startsWith("league") ? 3 : 1);
    return { kind: "course", heading, miles };
  }
  return null;
}

/** A whole line that is one signal to a vessel, its steps joined by "then" as well as "and": kept whole by the clause splitter. */
export function wholeSignalToVessel(text: string, ctx: ParseContext): boolean {
  return readSignalVessel(wordsOf(text).join(" "), ctx) !== null;
}

function readSignalVessel(said: string, ctx: ParseContext): DeckIntent | null {
  // "Send the Marie-Jeanne into Plymouth" (playtest 2026-12-11): a signal to her to make for that port.
  const send = /^send (.+?) (?:in|into|in to|to|home to|away to|off to) ((?:the )?nearest port|port|plymouth|falmouth|portsmouth)$|^send (.+?) (home|in)$/.exec(said);
  if (send) said = send[1] ? `signal ${send[1]} to make for ${send[2]}` : `signal ${send[3]} to make for ${send[4] === "home" ? "home" : "port"}`;
  // "Send the cutter to lie by the Marie-Jeanne" (T155): a signal to our boat away.
  const sendBy = /^send (.+?) to ((?:lie|lay|stand|wait|keep|stay) (?:by|near|off) .+)$/.exec(said);
  if (sendBy) said = `signal ${sendBy[1]} to ${sendBy[2]}`;
  // "Send the cutter six cables to the westward" (T155): her course and its distance.
  const away = /^send (.+?) (\d+(?:\.\d+)?|a|one) (miles?|cables?) (?:to )?(?:the )?([a-z ]+?)(?:ward|wards)?$/.exec(said);
  if (away && parseCourse(away[4]!) !== null) said = `signal ${away[1]} to steer ${away[4]} for ${away[2]} ${away[3]}`;
  // "Cutter, west six cables" (T155): our boat named first, and the steps of a signal to her.
  const boatFirst = ctx.ours?.boats.length ? Object.entries(watchNames(ctx)).find(([n, id]) => ctx.ours!.boats.includes(id) && said.startsWith(`${normalise(n).text.replace(/^the /, "")} `)) : undefined;
  if (boatFirst && !SIGNAL_VERB.test(said)) said = `signal ${said}`;
  const verb = SIGNAL_VERB.exec(said);
  if (!verb) return null;
  const rest = said.slice(verb[0].length);
  let to: string[] | "prizes" | null = null, after = "";
  const all = ALL_PRIZES.exec(rest);
  if (all) { to = "prizes"; after = rest.slice(all[0].length); }
  else {
    // The names as the line was normalised ("marie-jeanne" is "marie jeanne").
    const known = Object.entries(watchNames(ctx)).map(([n, id]) => [normalise(n).text.replace(/^the /, ""), id] as const);
    const found = known.sort((a, b) => b[0].length - a[0].length).find(([n]) => rest === n || rest.startsWith(`${n} `));
    // A boat still aboard is no vessel in sight, and is named so all the same: he says that she is not away (T247).
    const aboard = found ? undefined : Object.entries(BOAT_WORDS).sort((a, b) => b[0].length - a[0].length).find(([n]) => rest.startsWith(`${n} `));
    if (!found && !aboard) return null;
    const [name, id] = (found ?? aboard)!;
    // Our own boat away is signalled so too (T38): she reads a prize master's signals that a boat can carry out.
    to = [id];
    after = rest.slice(name.length).trim().replace(HAIL_TELL, "");
  }
  // One step with "and" inside it (T155: "close the Marie-Jeanne and wait"), read whole before the steps are split.
  const whole = readPrizeStep(after.trim().replace(/^to\s+/, ""), ctx);
  if (whole?.kind === "lie-by") return { kind: "signal-vessel", to, steps: [whole] };
  const clauses = after.trim().replace(/^to\s+/, "").split(STEP_SPLIT).filter(Boolean);
  if (!clauses.length) return null;
  const steps: PrizeStep[] = [];
  for (const cl of clauses) {
    const s = readPrizeStep(cl, ctx);
    if (!s) return null;
    steps.push(s);
  }
  return { kind: "signal-vessel", to, steps };
}

/**
 * New sails from the sail room (balance-and-spares.md, S4): "bend a new fore topsail", "shift the jib",
 * "send up a new main topsail", "bend new sails". No sail named, or sails in general: every split sail.
 */
const BEND_FRAMES = [
  /^(?:bend|send up|sway up|get up|rouse up) (?:a |an )?(?:new|fresh|spare|replacement) (.+?)(?: from sail ?room)?$/,
  /^bend spare (.+?)(?: from sail ?room)?$/,
  /^get (?:a |an )?(?:new|fresh|spare) (.+?) (?:bent|up|sent up)$/,
  /^(?:shift|replace) (.+?)(?: for (?:a |an )?(?:new|fresh|spare) (?:one|1|ones|sail|sails))?$/,
];
const BEND_WORDS = ["bend", "new", "fresh", "spare", "replacement", "shift", "replace", "sway", "rouse", "sailroom", "room", "ones", "split", "bent"];
const ANY_SAILS = /^(?:sails?|ones?|1|split (?:sails?|ones?)|sails? that (?:are|is) split|canvas)$/;
/** "Get the spare topsails up" (balance-and-spares.md, C5): roused up from the sail room into the tops before action. */
const SPARES_UP_FRAMES = [
  /^(?:get|have|rouse|send|sway|bring|pass)(?: up)? (?:the |our |all )?spare topsails(?: (?:up|got up|roused up|sent up|swayed up|brought up))?(?: from (?:the )?sail ?room)?(?: (?:into|to|in) (?:the )?tops)?(?:,? ready to bend)?$/,
  /^spare topsails up(?: (?:into|to|in) (?:the )?tops)?$/,
];
/** "Strike the spare topsails below" (T33): struck down from the tops into the sail room after action. */
const SPARES_DOWN_FRAMES = [
  /^(?:strike|send|get|have|lower|take|bring|sway)(?: down)? (?:the |our |all )?spare(?:s| topsails)(?: (?:down|below|struck down|struck below|sent down|got down|swayed down|taken down))?(?: (?:from|out of) (?:the )?tops)?(?: (?:in)?to (?:the )?sail ?room| below)?$/,
  /^spare(?:s| topsails) (?:down|below)(?: (?:in)?to (?:the )?sail ?room)?$/,
];
const DOWN_WORD = /\b(?:down|below|sail ?room)\b|^strike /;

/** Storm canvas bent in its places (C8), or the ordinary canvas again. */
const STORM_ON = [
  /^(?:bend|shift to|get|send up|have) (?:the |our )?storm (?:canvas|sails|staysails)(?: bent)?$/,
  /^(?:bend|shift to) (?:the )?storm staysails and (?:the )?storm (?:mizzen|trysail)$/,
  /^storm canvas$/,
];
const STORM_OFF = [
  /^(?:unbend|send down|shift from|shift out of|take off) (?:the )?storm (?:canvas|sails|staysails)$/,
  /^(?:bend|shift (?:back )?to|go back to) (?:the |our )?(?:ordinary|usual|working|plain) (?:canvas|sails|staysails)(?: again)?$/,
];

// ---- Grapnels at a vessel named, lashings, and cutting clear (holds.ts; boarding-while-fighting.md, B4) ----

const GRAPPLE_AT = [/^grapple (.+)$/, /^(?:throw|heave|get) (?:our )?grapnels (?:at|into|in to|onto|on to|on|aboard|over to|across to) (.+)$/];
/** "Lash her bowsprit to our mainmast": whose bowsprit is found by which lies over which, so "our" and "her" are both read. */
const LASH_SPAR = /^(?:lash|secure|make fast|bind) (.+?)(?:'s)? (?:bowsprit|jib ?boom) (?:to|round|around) (?:our |her )?(?:(fore|main|mizzen) ?(?:mast|rigging|shrouds)|mast|rigging|shrouds)$|^(?:lash|secure|make fast|bind) (.+?)(?:'s)? (?:bowsprit|jib ?boom)(?: fast)?$|^make (.+?)(?:'s)? (?:bowsprit|jib ?boom) fast(?: to (?:our |her )?(?:(fore|main|mizzen) ?(?:mast|rigging|shrouds)|mast|rigging|shrouds))?$/;
const LASH_SIDE = /^(?:lash|bind) (.+?)(?: fast)?(?: (?:to us|to our side|alongside|to ship|side to side|fast alongside))$|^(?:lash|bind) (?:two )?ships together$|^(?:lash|bind) us together$/;
const LASH_ANY = /^pass (?:a )?lashings?(?: (?:to|round|around) (.+))?$|^lash (.+?)(?: fast)?$/;
const CUT_CLEAR = /^cut (?:us |her |ship |ourselves )?(?:clear|free)$|^cut (?:us |her |ship )?(?:clear|free|loose) (?:of|from) (.+)$|^cut (?:away )?(?:(?:our|her|their|all) )?(?:grapnels?|grapnel lines|lashings?)$|^cut (.+?) clear$/;

function readHolds(said: string, ctx: ParseContext): DeckIntent | null {
  const whose = (name: string | undefined): { target?: string } | null => {
    if (!name || HER.has(name) || name === "our" || name === "their") return {};
    const id = readTarget(name, ctx);
    return id === null || BOAT_IDS.has(id) ? null : id === "her" ? {} : { target: id };
  };
  for (const re of GRAPPLE_AT) { const m = re.exec(said), t = m && whose(m[1]); if (t) return { kind: "grapple", ...t }; }
  const spar = LASH_SPAR.exec(said);
  if (spar) { const t = whose(spar[1] ?? spar[3] ?? spar[4]), mast = spar[2] ?? spar[5]; return t && { kind: "lash", what: "bowsprit", ...(mast ? { mast: mast as "fore" | "main" | "mizzen" } : {}), ...t }; }
  const side = LASH_SIDE.exec(said);
  if (side) { const t = whose(side[1]); return t && { kind: "lash", what: "side", ...t }; }
  const any = LASH_ANY.exec(said);
  if (any) { const t = whose(any[1] ?? any[2]); if (t) return { kind: "lash", ...t }; }
  const cut = CUT_CLEAR.exec(said);
  if (cut) { const t = whose(cut[1] ?? cut[2]); if (t) return { kind: "cut-clear", ...t }; }
  return null;
}

// ---- Towing (towing.md) ----

const TOW_TAKE = [
  /^take (.+?) in tow$/, /^pass (.+?) (?:a )?(?:tow|hawser|tow line|towline)$/, /^pass (?:a )?(?:tow|hawser|tow line|towline) to (.+)$/,
  /^tow (.+)$/, /^get (?:a )?(?:tow|hawser) (?:on|aboard|across to) (.+)$/, /^send (?:a )?hawser (?:across )?to (.+)$/,
];
const TOW_CAST_OFF = /^(?:cast off|slip|cut|let go|cast loose) (?:tow|hawser|tow line|towline)$|^cast (?:her|tow) off$|^cut (?:her|tow) adrift$/;

/** "Take the brig in tow", "pass her a tow", "cast off the tow". */
function readTow(said: string, ctx: ParseContext): DeckIntent | null {
  if (TOW_CAST_OFF.test(said)) return { kind: "tow", what: "cast-off" };
  for (const re of TOW_TAKE) {
    const m = said.match(re);
    if (!m) continue;
    const name = m[1]!;
    const id = HER.has(name) ? herVessel(ctx) ?? null : parseMark(name, ctx) ?? watchNames(ctx)[name] ?? null;
    if (id) return { kind: "tow", what: "take", vessel: id };
  }
  return null;
}

// ---- The anchors (anchoring.md, "The orders, each through the parser") ----

/** What a captain may add to it: "buoy the cable, ready to slip", "... so we can slip it". */
const READY_TO_SLIP = "(?: (?:and (?:have it |be )?)?(?:ready|so (?:that )?we can|in case we (?:must|have to)|to be ready)(?: to)? slip(?: it)?(?: if she drags)?)?";
const AN = "(main anchor|main|best bower|small bower|sheet anchor|sheet|stream anchor|stream|kedge anchor|kedge|bower)";
const FATHOMS = "(\\d+(?:\\.\\d+)?) fathoms?";
const ON_CABLE = "(?: on (?:cable|our cable|her cable))?";
/** An anchor named, or its cable: "the small bower", "the best bower's cable" (the name captured). */
const CABLE_OF = `${AN}(?: anchor)?(?:(?:'s)? (?:cable|hawser))?`;

/** What she is laid back on: "her cable", "the anchor". */
const CABLE_WORDS = "(?:her |our |its |his )?(?:cable|anchor|anchor cable|best bower|main anchor|bower)";

/** Where an anchor is laid out: "windward", "the westward", "north-west"; null when it is neither. */
export function laidToward(w: string): { windward: true } | { toward: number } | null {
  if (/^(?:the )?windward$/.test(w)) return { windward: true };
  const deg = parseCourse(w.replace(/^the /, "").replace(/wards?$/, ""));
  return deg === null ? null : { toward: deg };
}

/** An anchor's words to its id: "the best bower", "the stream anchor", "the kedge"; "the bower" and "the main anchor" are the best. */
function anchorNamed(w: string | undefined): AnchorId | undefined {
  if (!w) return undefined;
  for (const [start, id] of [["best", "best-bower"], ["small", "small-bower"], ["sheet", "sheet"], ["stream", "stream"], ["kedge", "kedge"], ["bower", "best-bower"], ["main", "best-bower"]] as const) {
    if (w.startsWith(start)) return id;
  }
  return undefined;
}

const anchorOrder = (what: AnchorWhat, more: Partial<Extract<DeckIntent, { kind: "anchor" }>> = {}): DeckIntent => ({ kind: "anchor", what, ...more });
const named = (w: string | undefined) => { const id = anchorNamed(w); return id ? { anchor: id } : {}; };

/** To lie outside the sands of the pilot's bay tonight and send the boats in from there (channel-lie-outside.ts): said of the place, or of the boats. */
const BY_BOATS = "(?:,? (?:and|to) (?:(?:send|have|let) (?:in )?(?:our |both )?boats?(?: (?:in|do it|go in|go|bring them off|fetch them))?(?: from (?:here|there))?|(?:use|do it (?:by|with|in)|leave it to) (?:our )?boats))";
const SANDS = "(?:sands?|bar|banks?|shoals|channel)";
const OUTSIDE = new RegExp(`^(?:(?:we'?ll|we will|we shall|i'?ll|i will|i mean to|i intend to|let us|let's) )?(?:${[
  `(?:anchor|(?:come|bring (?:her|us|ship)) to(?: an)? anchor|(?:let go|drop)(?: our)? anchor|lie(?: at anchor)?|stay|remain|(?:keep|hold) (?:her|ship|us)) (?:outside(?: (?:of )?${SANDS})?|(?:off|clear of) ${SANDS})(?:,? off entry)?(?: tonight)?${BY_BOATS}?`,
  // Farther out than she is, or in good water.
  `(?:anchor|come to(?: an)? anchor) (?:further|farther) (?:out|off)(?: in deep(?:er)? water)?${BY_BOATS}?`,
  `(?:anchor|come to(?: an)? anchor|lie) (?:in deep(?:er)? water|out here|off entry|off here)${BY_BOATS}`,
  `(?:do it (?:by|with|in) (?:our )?boats|send (?:in )?(?:our |both )?boats(?: in)?) from outside(?: ${SANDS})?`,
  "(?:do not|don't|not) take (?:her|ship|us) in(?: tonight)?",
].join("|")})(?: tonight)?$`);

/** "Have the cables bent", "anchor in nine fathoms", "veer to the long service", "slip the cable", "carry out the kedge". */
function readAnchor(said: string, ctx: ParseContext): DeckIntent | null {
  const m = (re: string) => new RegExp(`^(?:${re})$`).exec(said);
  let r: RegExpExecArray | null;
  if (OUTSIDE.test(said)) return anchorOrder("come-to", { outside: true });
  const moored = readMoor(said);
  if (moored) return moored;
  // "Bend our anchors", "prepare the anchors", "make the anchors ready" (T93: the user's UAT; "bend our anchors" went to the sails).
  if (m("(?:have|get|make) (?:our )?(?:cables|anchors|bowers|ground tackle) (?:bent|ready|got ready)|(?:bend|prepare|ready|clear away) (?:our )?(?:cables|anchors|bowers|ground tackle)|bend on cables")) return anchorOrder("bend");
  // "Bend the kedge", "bend the stream anchor's hawser", "bend a hawser to the kedge" (T90).
  if ((r = m(`(?:cock[- ]?bill ${AN}(?: anchor)?|(?:get|have) ${AN}(?: anchor)? (?:ready|bent|cock[- ]?billed)|bend ${AN}(?: anchor)?(?:(?:'s)? (?:cable|hawser))?|bend (?:a )?(?:hawser|cable) (?:to|on) ${AN}(?: anchor)?)`))) {
    return anchorOrder("bend", named(r[1] ?? r[2] ?? r[3] ?? r[4]));
  }
  // Coming to: "anchor" or a depth must be said, for "come to" alone is the helm's.
  if ((r = m(`(?:(?:come to|bring her to|bring to)(?: an)?(?: (anchor))?|(anchor))(?: here| there)?(?: in ${FATHOMS})?(?: (with) (?:a )?spring${ON_CABLE})?`)) && (r[1] || r[2] || r[3])) {
    return anchorOrder("come-to", { ...(r[3] ? { fathoms: Number(r[3]) } : {}), ...(r[4] ? { spring: true } : {}) });
  }
  if ((r = m(`(?:let go|drop|let fall) (?:our )?(?:${AN}|anchor)(?: anchor)?(?: here| now)?`))) return anchorOrder("let-go", named(r[1]));
  // Veering, with or without the anchor named (J6: "veer the small bower to sixty fathoms", "give her more cable on
  // the best bower"): the name before the scope, or after it with "on".
  if ((r = m(`(?:veer|veer away|pay out)(?: cable)? to ${FATHOMS}(?: on ${CABLE_OF})?|give her ${FATHOMS}(?: of cable)?(?: on ${CABLE_OF})?`))) {
    return anchorOrder("veer", { fathoms: Number(r[1] ?? r[3]), ...named(r[2] ?? r[4]) });
  }
  if ((r = m(`(?:veer|veer away|pay out) ${CABLE_OF} to ${FATHOMS}`))) return anchorOrder("veer", { fathoms: Number(r[2]), ...named(r[1]) });
  if ((r = m(`(?:veer|veer away)(?: cable| ${CABLE_OF})? to long service(?: on ${CABLE_OF})?|give her long service(?: on ${CABLE_OF})?`))) {
    return anchorOrder("veer", { scope: "long", ...named(r[1] ?? r[2] ?? r[3]) });
  }
  if ((r = m(`(?:give her|veer|veer away|pay out) more cable(?: on ${CABLE_OF})?|(?:veer|veer away|pay out) ${CABLE_OF} more|(?:veer|pay out) more of ${CABLE_OF}`))) {
    return anchorOrder("veer", { scope: "more", ...named(r[1] ?? r[2] ?? r[3]) });
  }
  if (m("heave (?:in )?(?:to )?(?:a )?short(?: stay)?")) return anchorOrder("heave-in", { scope: "short" });
  // At the capstan with no scope said, as when kedging off (T90): "heave in", "heave her off", "man the capstan and heave away".
  if (m("(?:man capstan and )?heave (?:in|away)|heave(?: (?:her |us )?off)?|pull (?:her |us )?off(?: rock| ground| rocks)?")) return anchorOrder("heave-in", { scope: "short" });
  if ((r = m(`heave (?:in |away )?(?:(?:her |us )?off )?on ${AN}(?: anchor)?(?:(?:'s)? (?:cable|hawser))?`))) return anchorOrder("heave-in", { scope: "short", ...named(r[1]) });
  if ((r = m(`heave in(?: cable)?(?: to)? ${FATHOMS}`))) return anchorOrder("heave-in", { fathoms: Number(r[1]) });
  // From too near the bank to a better berth (shift-berth.ts).
  if (m("shift (?:her|our)? ?(?:berth|anchorage|ground)(?: (?:farther|further|away|clear)(?: (?:from|of|off))?(?: bank| sand)?)?|(?:shift|move) (?:her|us) (?:farther|further|away|clear) (?:from|of|off) (?:bank|sand)")) return anchorOrder("shift");
  if ((r = m(`weigh|up anchor|weigh anchor|weigh ${AN}(?: anchor)?`))) return anchorOrder("weigh", named(r[1]));
  if ((r = m(`slip (?:cable|our cable|${AN}(?:'s)? cable)(?: and buoy it)?|slip and buoy (?:it|cable|our cable)`))) return anchorOrder("slip", named(r[1]));
  // Buoyed beforehand, ready to slip (T178 part 3): "buoy the cable", "have the cable buoyed", "put a buoy on the cable".
  if ((r = m(`(?:buoy|put (?:a )?buoy on) (?:it|(?:our )?(?:cable|anchor)|${AN}(?: anchor)?(?:(?:'s)? cable)?)${READY_TO_SLIP}|(?:have|get) (?:our )?(?:cable|anchor) buoyed${READY_TO_SLIP}`))) return anchorOrder("buoy", named(r[1]));
  if ((r = m(`cut (?:cable|our cable|${AN}(?:'s)? cable)(?: at hawse)?|cut and run`))) return anchorOrder("cut", named(r[1]));
  if (m(`(?:put|get|clap|rig) (?:a )?spring${ON_CABLE}`)) return anchorOrder("spring", { how: "rig" });
  if (m("(?:heave|haul) (?:on|in) spring")) return anchorOrder("spring", { how: "heave" });
  if ((r = m("(?:bring|spring) (?:her |our )?broadside (?:to bear )?(?:on|onto) (.+)"))) {
    const name = r[1]!, id = HER.has(name) ? herVessel(ctx) ?? null : parseMark(name, ctx) ?? watchNames(ctx)[name] ?? null;
    return id ? anchorOrder("spring", { how: "bear", target: id }) : null;
  }
  if ((r = m(`(?:carry out|lay out|carry|lay) (?:(?:a )?${AN}|an anchor)(?: anchor)?(?: out)?(?: (astern|ahead)| (?:to|towards?) (.+))?`))) {
    const way = r[3] === undefined ? {} : laidToward(r[3]);
    if (!way) return null;
    return anchorOrder("kedge", { anchor: anchorNamed(r[1]) ?? "stream", ...(r[2] ? { [r[2]]: true } : way) });
  }
  if (m("kedge (?:her |us )?off")) return anchorOrder("kedge", { anchor: "kedge" });
  if (m("warp (?:her |us )?ahead")) return anchorOrder("kedge", { anchor: "kedge", ahead: true });
  // Laid back on a slack cable till the anchor bites, and the cable held at what is out (T223).
  if (m(`(?:back (?:the )?(?:main )?topsails? and )?(?:lay|drop|back|fall|let) (?:her |us |ship )?(?:down |fall )?back(?: down)?(?: on(?:to)? ${CABLE_WORDS})?|(?:back|drop|lay|bring) (?:her |us )?(?:down|up|back) on(?:to)? ${CABLE_WORDS}|(?:set|bed|bite) ${CABLE_WORDS}|(?:make|let) ${CABLE_WORDS} (?:bite|hold)|(?:draw|pull|bring) ${CABLE_WORDS} taut`)) return anchorOrder("lay-back");
  if ((r = m(`(?:make fast|secure|belay|hold|stopper|snub) (?:our )?(?:cable|anchor cable|${AN}(?: anchor)?(?:'s)? cable)|(?:make|hold) (?:our )?(?:cable|${AN}(?: anchor)?(?:'s)? cable) fast|(?:stop veering|no more cable|veer no more)`))) return anchorOrder("make-fast", named(r[1] ?? r[2]));
  if (m("(?:recover|pick up) (?:anchor|cable|buoyed cable|buoy|slipped anchor|our anchor)")) return anchorOrder("recover");
  return null;
}

// ---- The chase guns (chasers.md) ----

const CHASE_GUNS = "(?:(?:two |2 |some |our |your |a pair of |pair of )?(?:long )?(?:guns?|nines|9s|nine pounders|9 pounders|long 9s|chase guns|chasers) )?";
const BROADSIDE = "(?: to (?:their |her )?broadsides?(?: ports?)?)?";
const CHASE_FRAMES: [RegExp, (m: RegExpMatchArray) => "bow" | "stern" | "back"][] = [
  [new RegExp(`^(?:shift|move|bring|get) ${CHASE_GUNS}(?:in)?to (bow|stern) ports?(?: for chasing)?$`), (m) => m[1] as "bow" | "stern"],
  [/^(?:man|run out|rig|clear away|get up|ship|mount|shift|ready) (bow|stern) chasers?$/, (m) => m[1] as "bow" | "stern"],
  [/^(?:shift|move) (?:guns?|chasers|chase guns) (forward|aft)(?: for chasing)?$/, (m) => (m[1] === "forward" ? "bow" : "stern")],
  // "Shift the bow chasers forward" (the first lieutenant's own words, offering a warning shot by them).
  [/^(?:shift|move|bring|get) (bow|stern) chasers? (?:forward|aft|into place|up)(?: for chasing)?$/, (m) => m[1] as "bow" | "stern"],
  [new RegExp(`^(?:return|house|unship) (?:chasers?|chase guns)${BROADSIDE}$`), () => "back"],
  [new RegExp(`^(?:shift|move|put) (?:chasers?|chase guns) back${BROADSIDE}$`), () => "back"],
];

/** "Shift guns to the bow ports", "man the stern chasers", "return the chasers to their broadside ports". */
function readChasers(said: string): DeckIntent | null {
  for (const [re, port] of CHASE_FRAMES) {
    const m = said.match(re);
    if (m) return { kind: "chasers", port: port(m) };
  }
  return null;
}

/** The hand lead (the-coast.md, section 4): kept going, a man in each chains, one cast, or stopped. */
const LEAD_KEEP = [
  /^(?:keep|get|set) (?:the )?lead going$/,
  // "get a man in the chains with the lead" (J6's UAT: not understood).
  /^(?:keep|get|put) (?:a )?(?:man|leadsman|hand) (?:in|into) (?:the )?chains(?: with (?:the |a )?(?:hand )?lead)?$/,
  /^(?:a )?(?:man|leadsman|hand) (?:in|into) (?:the )?chains(?: with (?:the |a )?(?:hand )?lead)?$/,
  /^keep (?:(?:the )?lead|sounding|soundings)(?: going)?$/,
  /^(?:sound|keep sounding) as (?:we go|she goes)$/,
  /^(?:start|commence) sounding$/,
];
const LEAD_BOTH = [
  /^(?:(?:put|get) )?(?:a )?(?:man|leadsman|hand) in (?:each|both) chains(?: with (?:the |a )?(?:hand )?lead)?$/,
  /^(?:2|two) leadsmen$/,
  /^(?:(?:put|get) )?(?:leadsmen|men|hands) in (?:each |both )?chains$/,
  /^(?:a )?lead (?:going )?(?:on|from) (?:each|both) sides?$/,
];
const LEAD_CAST = [
  /^(?:get|take|give me|let me have) (?:a )?cast of (?:the )?lead$/,
  /^(?:heave|cast) (?:the )?lead$/,
  /^(?:get|take) (?:a )?sounding$/,
  /^(?:a )?cast of (?:the )?lead$/,
  // The user's words in the UAT of the landing (T93): "take soundings of our depth", "take soundings of the water".
  /^(?:take|get|make) (?:a )?soundings?(?: of (?:our |the )?(?:depth|water))?(?: here)?$/,
];
const LEAD_STOP = [
  /^(?:stop|belay|avast) (?:(?:the )?lead|sounding)$/,
  /^lay in (?:the )?leadsm[ae]n$/,
  /^(?:the )?leadsm[ae]n out of (?:the )?chains$/,
  /^(?:take|bring) (?:the )?(?:man|leadsman|leadsmen|men) out of (?:the )?chains$/,
  /^(?:no more|enough) (?:sounding|of (?:the )?lead)$/,
];

/** The deep-sea lead (deep-sea.ts): "get a cast of the deep-sea lead", "sound with the deep-sea lead". */
const LEAD_DEEP = [
  /^(?:get|take|give me|let me have) (?:a )?cast of (?:the )?deep[- ]?sea lead$/,
  /^(?:heave|cast|try) (?:the )?deep[- ]?sea lead$/,
  /^(?:a )?cast of (?:the )?deep[- ]?sea lead$/,
  /^(?:sound|get (?:a )?sounding|take (?:a )?sounding) with (?:the )?deep[- ]?sea lead$/,
  /^heave (?:her )?to (?:and|for) (?:get )?(?:a )?cast (?:of|with) (?:the )?deep[- ]?sea lead$/,
];

function readLead(said: string): DeckIntent | null {
  if (LEAD_DEEP.some((f) => f.test(said))) return { kind: "lead", what: "deep" };
  if (LEAD_BOTH.some((f) => f.test(said))) return { kind: "lead", what: "both" };
  if (LEAD_KEEP.some((f) => f.test(said))) return { kind: "lead", what: "keep" };
  if (LEAD_CAST.some((f) => f.test(said))) return { kind: "lead", what: "cast" };
  if (LEAD_STOP.some((f) => f.test(said))) return { kind: "lead", what: "stop" };
  return null;
}

/**
 * Taking a departure (night-and-boats.md, E2, item 5): "take a departure: the cove bears south, two miles", "the
 * west point bears southwest, the east point southeast", "our position is 48 41.5 N 2 28.3 W". The normaliser has
 * already dropped the commas and the colon, and made "48°41.5'N" "48 degrees 41.5'n".
 */
const DEPART = "(?:(?:take|taking) (?:a |my |our |your |the )?departure(?: from)?|fix (?:her|us|our position|the ship)(?: by| from)?)";
const DEPART_ALONE = /^(?:take|taking) (?:a |my |our |your |the )?departure(?: from here| here| now| from this point| from where we are)?$/;
const POSITION = new RegExp(
  `^(?:${DEPART} )?(?:our position is |the ship is at |she is at |we are at |we are in |position )?`
  + `(?:latitude |lat )?(\\d{1,2})(?: degrees)? (\\d{1,2}(?:\\.\\d+)?)'? ?(n|s|north|south)(?: latitude)?(?: and)? `
  + `(?:longitude |long |lon )?(\\d{1,3})(?: degrees)? (\\d{1,2}(?:\\.\\d+)?)'? ?(w|e|west|east)(?: longitude)?$`);
/** Words between a place and its bearing: "bears", "bearing", "is", "lies", "on a bearing of". */
const BEARS_WORDS = new Set(["bears", "bear", "bearing", "is", "lies", "lying", "on", "a", "of"]);

function readDeparture(said: string, ctx: ParseContext): DeckIntent | null {
  if (DEPART_ALONE.test(said)) return { kind: "departure", by: null };
  const pos = POSITION.exec(said);
  if (pos) {
    const lat = (Number(pos[1]) + Number(pos[2]) / 60) * (pos[3]!.startsWith("s") ? -1 : 1);
    const lon = (Number(pos[4]) + Number(pos[5]) / 60) * (pos[6]!.startsWith("w") ? -1 : 1);
    return { kind: "departure", by: { kind: "position", lat, lon } };
  }
  const head = new RegExp(`^${DEPART} `).exec(said), rest = head ? said.slice(head[0].length) : said;
  const parts = bearingsOf(rest, ctx);
  if (!parts) return null;
  if (parts.length === 2 && parts.every((p) => p.nm === null)) {
    const [a, b] = parts as [Bearing, Bearing];
    return { kind: "departure", by: { kind: "cross", a: { place: a.place, bearing: a.bearing }, b: { place: b.place, bearing: b.bearing } } };
  }
  // One bearing with its distance: with "take a departure", or said as "the cove bears south two miles".
  const [p] = parts;
  if (parts.length === 1 && p!.nm !== null && (head || p!.bears)) return { kind: "departure", by: { kind: "bearing", place: p!.place, bearing: p!.bearing, nm: p!.nm } };
  return null;
}

interface Bearing { place: string; bearing: number; nm: number | null; bears: boolean; end: number }

/** The places and bearings in a departure, each with its distance if given; null unless every word is read. */
function bearingsOf(text: string, ctx: ParseContext): Bearing[] | null {
  const words = text.split(" "), out: Bearing[] = [];
  const places = { ...ctx, marks: ctx.marks.filter((m) => m.place) };
  let i = 0;
  while (i < words.length) {
    if (words[i] === "and") { i++; continue; }
    const one = bearingAt(words, i, places);
    if (!one) return null;
    out.push(one);
    i = one.end;
  }
  return out.length ? out : null;
}

/** A place at word i, then perhaps "bears", a bearing, and perhaps "distant two miles". */
function bearingAt(words: string[], i: number, ctx: ParseContext): Bearing | null {
  if (words[i] === "from") i++;
  for (let j = words.length; j > i; j--) {
    const place = parseMark(words.slice(i, j).join(" "), ctx);
    if (!place) continue;
    let k = j;
    while (k < words.length && BEARS_WORDS.has(words[k]!)) k++;
    for (let e = Math.min(words.length, k + 4); e > k; e--) {
      const bearing = parseCourse(words.slice(k, e).join(" "));
      if (bearing === null) continue;
      let end = e, nm: number | null = null;
      if (words[end] === "distant" || words[end] === "at") end++;
      const dist = findStationDistance(words.slice(end, end + 3).join(" "));
      if (dist && dist.index === 0) {
        nm = dist.m / 1852;
        end += dist.text.split(" ").length;
        if (words[end] === "off" || words[end] === "distant" || words[end] === "away") end++;
      }
      return { place, bearing, nm, bears: k > j, end };
    }
    return null;
  }
  return null;
}

/** Darkening ship and showing lights again (night-and-boats.md, model 4). */
const LIGHTS_OFF = [
  /^darken (?:the )?ship$/,
  /^(?:douse|dowse|put out|extinguish) (?:the |all (?:the )?|every |our )?(?:lights?|lanterns?)$/,
  /^(?:lights out|show no lights?|no lights(?: tonight)?)$/,
  // In a player's words (T218): "turn off all the lights", "switch the lights off", "blow out the lamps".
  /^(?:turn|switch|put|blow) (?:off|out) (?:the |all (?:the |our )?|every |our )?(?:lights?|lanterns?|lamps?)$|^(?:turn|switch|put|blow) (?:the |all (?:the |our )?|every |our )?(?:lights?|lanterns?|lamps?) (?:off|out)$/,
];
const LIGHTS_ON = [
  /^show (?:the |our )?lights$/,
  /^(?:re)?light (?:the |our )?(?:stern )?lanterns?$/,
  /^lights on$/,
];

/** The sails wetted (T137, Q8): buckets hoisted to the tops, the canvas wetted against the guns' flash. */
const WET_SAILS = [
  /^(?:wet|wet down|damp|dampen|douse|souse|sluice) (?:the |all (?:the )?|our )?(?:sails|canvas|courses)(?: down)?(?: again)?$/,
  /^(?:get|put|throw|hoist|send) (?:some )?water (?:up )?(?:on|onto|over|to|into) (?:the |our )?(?:sails|canvas|courses|tops)(?: again)?$/,
  /^(?:get|hoist|send|pass) (?:the )?buckets (?:up )?(?:to|into) (?:the )?tops(?: and wet (?:the )?sails)?$/,
  /^(?:have|get) (?:the )?sails wetted(?: again)?$/,
];

function readWetSails(said: string): DeckIntent | null {
  return WET_SAILS.some((f) => f.test(said)) ? { kind: "wet-sails" } : null;
}

function readLights(said: string): DeckIntent | null {
  if (LIGHTS_OFF.some((f) => f.test(said))) return { kind: "lights", on: false };
  if (LIGHTS_ON.some((f) => f.test(said))) return { kind: "lights", on: true };
  return null;
}

/**
 * Answering a lantern signal from the shore with lights shown toward it (night-and-boats.md, model 5). "Answer the
 * signal" alone is the flag signal's answer, which the deck turns to a light when a light ashore waits for one.
 */
const LIGHT_COUNTS: Record<string, number> = { a: 1, an: 1, one: 1, single: 1, two: 2, three: 3, four: 4, "1": 1, "2": 2, "3": 3, "4": 4 };
const TOMORROW_NIGHT = "(?:(?:for )?tomorrow(?: night)?|(?:for )?(?:the )?next night|(?:for )?another night|not tonight)";
/** Two lights, in the words of what they say (T225): "signal them tomorrow night", "tell them not tonight". Read with "the" dropped. */
const TELL_TOMORROW = [
  new RegExp(`^(?:signal|tell|flash|show|let|warn|answer)(?: to)?(?: (?:them|friends|our friends|shore|beach))?(?: know)?(?: that)?(?: (?:we|it)(?: ?'?ll| ?will| ?'?re| are| ?'?s| is)?(?: be)?(?: (?:come|coming|back|again|try|return))*)? ${TOMORROW_NIGHT}(?: (?:not tonight|tomorrow(?: night)?))?$`),
  /^(?:make|show|give)(?: them)? (?:the )?(?:signal|lights?|code) for (?:tomorrow(?: night)?|next night|another night)$/,
];
/** Three lights, in the words of what they say to the boat: "warn the boat", "tell the boat to lie close". */
const LIE_CLOSE = /^warn (?:the )?(?:boat|cutter|mr lisle)(?: (?:to )?(?:lie close|stay (?:there|ashore|where (?:she|he) is)|of (?:the )?lugger))?$|^(?:tell|signal)(?: to)? (?:the )?(?:boat|cutter|mr lisle) (?:to )?(?:lie close|there's danger|danger)$/;
/** One light, in the words of what it says to the boat with lanterns on the cliff (the-cliff-path.md): "call the boat off". */
const CALL_OFF = /^call (?:her|boat|cutter|mr lisle|them) off(?: with (?:a|1) light)?$|^call off (?:boat|cutter)$|^(?:tell|signal)(?: to)? (?:boat|cutter|mr lisle) (?:to )?(?:come off|come away|shove off|get off)$/;
const SHOW_LIGHT = [
  /^(?:show|give|make|flash)(?: them)? (two|2)(?: lights?| lanterns?| flashes)?$/,
  // The boat's code with the patrol lugger about (the-patrol-lugger.md): three, danger, lie close; one, come off.
  /^(?:show|give|make|flash)(?: them| him| boat| cutter)? (one|two|three|1|2|3) (?:lights?|lanterns?|flashes)(?: (?:to|toward|towards) (?:the )?(?:boat|cutter|lugger|shore|beach|cove))?$/,
  /^answer (?:the |that |their |his )?(?:light|lantern|shore|flashes)(?: (?:with|by) (?:a |an |one |two |three |four |1 |2 |3 |4 )?(?:single )?(?:lights?|lanterns?))?$/,
  /^answer (?:it |them |him |the signal |that signal )?(?:with|by) (a|an|one|two|three|four|1|2|3|4|single) (?:single )?(?:lights?|lanterns?)$/,
  /^show (a|an|one|two|three|four|1|2|3|4|single) (?:single )?(?:lights?|lanterns?) (?:toward|towards|to) (?:the )?(?:shore|land|beach|light)$/,
  /^(?:make|show) (?:the |our )?answering (?:light|lantern)$/,
  /^answer (?:the |their |that )?(?:friends' )?signal from (?:the )?(?:shore|cove|beach)$|^light (?:a|one) (?:light|lantern|lamp) for (?:them|friends|our friends|the friends)$/,
  // In a player's words (T218): "flash them back", "signal the shore", "show them our light".
  /^(?:flash|signal|answer|reply)(?: to)?(?: (?:them|friends|our friends|shore))? back$|^flash (?:them|friends|our friends|shore)$|^(?:give|show|make) (?:them )?(?:our|an?) (?:light|answer|lantern|reply|signal|flash)(?: back)?(?: to (?:them|shore))?$/,
];

/**
 * The jolly boat sent along the shore to draw off whoever is on the cliff (the-cliff-path.md): "draw them off", "draw them away to
 * the westward", "send the jolly boat to the west point to make a noise", "send the jolly boat to the west point to wait for a light".
 */
const TO_SIDE = "(?: (?:to|off|toward|towards|along (?:shore|coast) to|round to))? (?:the )?(east|west)(?:ward|ern)?(?: point| side)?";
const DRAW_OFF = [
  new RegExp(`^(?:draw|lead|lure|tempt|entice) (?:them|him|soldiers|lanterns|patrol|french|it)(?: (?:off|away))?(?:${TO_SIDE})?$`),
  new RegExp(`^(?:make|create|cause|begin|start) (?:a |the )?(?:diversion|noise|distraction|false alarm|show)(?:${TO_SIDE})?$`),
  // The jolly boat goes to prizes too: only to a point named, or to make a noise, is this order meant.
  new RegExp(`^send (?:the )?jolly[ -]?boat(?: (?:away|along (?:the )?(?:shore|coast)|in))?(?=.*\\b(?:point|(?:east|west)ward|noise|diversion|draw|lure)\\b)(?:${TO_SIDE})?(?: (?:and|to) .*)?$`),
];
const WAITS_THERE = /\b(?:wait|lie|ready|until|till|stand by)\b/;
function readDrawOff(said: string): DeckIntent | null {
  const m = DRAW_OFF.map((f) => f.exec(said)).find(Boolean);
  if (!m) return null;
  return { kind: "draw-off", ...(m[1] ? { side: m[1] as "east" | "west" } : {}), ...(WAITS_THERE.test(said) ? { ready: true } : {}) };
}

/**
 * The jolly boat in the pilot's channel (the-pilots-channel.md, PC7): "send the jolly boat to the bar with a lantern", "send the pilot
 * ahead in the jolly boat with a light", "have the jolly boat lie in the channel"; and "have the jolly boat lead us out". Named, and
 * with the bar, the channel, a lantern or the leading said, for she is sent on other errands too.
 */
const JOLLY = "(?:jolly[ -]?boat|pilot(?: (?:ahead|down|off|away))? in (?:the )?(?:jolly[ -]?boat|boat))";
const GUIDE_LEADS = new RegExp(`^(?:have|let|send|get|tell|order|put|bid) (?:the )?${JOLLY} (?:to )?(?:lead|guide|show|light|go ahead of|pull ahead of|take)(?: us)?(?: (?:way|out|ahead|down|through|the|of|channel|by|with|a|lantern|light|dark))*$`);
const GUIDE_LIES = new RegExp(`^(?:have|let|send|get|tell|order|put|bid|lay|station|post) (?:the )?${JOLLY}(?= .*\\b(?:bar|channel|lantern|light|mark)\\b)(?: (?:to|at|on|in|down|off|out|ahead|away|lie|wait|anchor|as|for|with|and|show|showing|the|a|an|us|pilot|bar|channel|mouth|of|end|dark|lantern|light|mark|pole|line))+$`);
function readGuide(said: string): DeckIntent | null {
  return GUIDE_LEADS.test(said) ? { kind: "guide", want: "lead" } : GUIDE_LIES.test(said) ? { kind: "guide", want: "lie" } : null;
}

/**
 * The marks on the land measured (the-pilots-channel.md, PC3): "what does the spire bear?", "take a bearing of the tree", "what is
 * the angle between the spire and the tree?", "tell me when they are 84 degrees apart", "how do the marks stand?". Only of the
 * places that the orders name, so a question about anything else goes on to its own frame.
 */
const BEARING_OF = [/^(?:what|how) (?:does|do) (.+) bear(?: now)?$/, /^(?:take|get|give me|read|shoot) (?:a |me a )?bearing (?:of|on|to|from) (.+)$/, /^what(?:'s| is) bearing (?:of|to) (.+)$/, /^bearing (?:of|on) (.+)$/];
const ANGLE_OF = /^(?:(?:what(?:'s| is)|measure|take|give me|get|read) )?(?:sextant )?angle (?:between|from|of) (.+?) (?:and|to) (.+)$/;
const WHEN_APART = /^(?:tell me|sing out|call out|call|let me know|say|report|hail me) when (.+?) and (.+?) (?:are|is|come to|stand|make|reach|get to) (\d+(?:\.\d+)?)(?: degrees?)?(?: apart)?$/;
const WHEN_ANGLE = /^(?:tell me|sing out|call out|call|let me know|say|report|hail me) when angle (?:between|from) (.+?) (?:and|to) (.+?) (?:is|comes to|reaches|makes|gets to) (\d+(?:\.\d+)?)(?: degrees?)?$/;
const WHEN_BEARS = /^(?:tell me|sing out|call out|call|let me know|say|report|hail me) when (?:(.+?) (?:bears|is bearing|comes to bear|is at|gets to|comes to)|bearing (?:of|on) (.+?) (?:is|comes to|gets to|reaches)) (.+)$/;
/** "Tell me when they are in one" (found in play, 2026-12-30): the pilot's two marks, whether he names them or not. */
const WHEN_ONE = /^(?:tell me|sing out|call out|call|let me know|say|report|hail me|warn me) (?:when|as soon as|once|the moment) (?:they|(?:both |2 |both of |pilot's |leading )*marks|(?:white )?rock and (?:white )?mill|mill and (?:white )?rock)(?:'re| are|)(?: (?:come|get|to come|coming|brought))?(?: in)?(?: to)? (?:one|1|line|lined up)(?: (?:again|with each other))?$/;
const MARKS_STAND = /^(?:what are (?:pilot's |leading )?marks|(?:do|are) (?:marks|leading marks) (?:stand |standing )?in line(?: now)?|are we (?:on|in) line|how (?:do|are) (?:marks|leading marks|lights|(?:2|two) lights) (?:stand|look|bear|lie|doing)(?: now)?|are (?:marks|leading marks|rock and mill) (?:in line|in (?:one|1)|open|closed|lined up)(?: now)?|how do rock and mill (?:stand|look|bear))$/;
/** What a player may call a mark besides the last word of its name. */
export const MARK_WORDS: Record<string, string> = { church: "spire", steeple: "spire", "church spire": "spire", ruin: "spire", ruins: "spire", windmill: "mill", trees: "tree" };
function placeIn(words: string, ctx: ParseContext): string | null {
  const want = MARK_WORDS[words] ?? words, places = ctx.marks.filter((m) => m.place);
  const plain = (n: string) => n.toLowerCase().replace(/^the /, "");
  const last = places.filter((m) => plain(m.name).split(" ").at(-1) === want.split(" ").at(-1) && want.split(" ").every((w) => w === MARK_WORDS[words] || plain(m.name).split(" ").includes(w)));
  return places.find((m) => plain(m.name) === want)?.id ?? (last.length === 1 ? last[0]!.id : null);
}
/** The bar, the pool and the jolly boat are the pilot's channel's, and asked after only where the orders name its entry. */
const BAR_WATER = /^(?:(?:is there|have we|will there be|when is there|when will there be|how long is there|how much|what) (?:enough )?(?:water|depth)(?: is(?: there)?)?|how (?:deep|much) is(?: water)?|what is depth|what is water|is it deep enough) (?:on|over|at) (?:bar|entry|entrance)(?: (?:now|yet|for her|for us))?$/;
/** How far it is, and whether there is time for it yet: the pilot tells both together. */
const BAR_ELSE = /^(?:how (?:deep|much water) is(?: there)?(?: in)? channel|how much water is there in channel|how far(?: off)?(?: is|'s) (?:it to )?bar|how far (?:are we|is it) (?:from|to) bar|(?:can|may|could) we (?:still )?(?:go|get|stand) in(?: (?:now|yet|still|over bar|by channel))?|is it too late to (?:go|get|stand) in|have we (?:still )?time to (?:go|get|stand) in)(?: now| yet| tonight| (?:by|at) night| in dark| after dark)?$/;
/** Where it lies, and how it is passed: told by where the entry is (T280). */
const BAR_PLACE = /^(?:where(?: exactly)?(?: is|'s) bar(?: located| lying| from (?:us|here))?|where(?: exactly)? does bar lie|which way (?:is|does) bar(?: lie| from (?:us|here))?|(?:how|where) (?:do|can|should|shall|must) (?:we|i|she) (?:get|go|pass|cross|come|sail)(?: (?:over|across|past))? bar|(?:make|steer|stand in|head) for bar)(?: now)?$/;
/** When she must be weighed to be out before the bar shuts: it was answered with the water on the bar alone, and "how long can we stay?" not at all. */
const WEIGH_BY = /^(?:when (?:does|will) bar (?:shut|close)|(?:how long|when)(?: is it)? (?:till|until|before) bar (?:shuts|closes)|(?:when|by when|what time|at what time|by what time|how soon) (?:must|should|do|shall|ought) (?:we|she) (?:to |have to )?(?:be (?:out|gone|away|off|under way)|go(?: out)?|get (?:out|away|under way)|leave|weigh(?: anchor)?|start|sail)|how (?:long|late|much longer) (?:can|may|dare|could|should|shall) we (?:stay|lie|wait|remain|stop|leave it)|how long (?:will|would|does|should) (?:it )?(?:take )?(?:us |her )?(?:to )?(?:take )?(?:us |her )?(?:to )?(?:get|be|go|work|bring)(?: (?:us|her))? out)(?: (?:here|in here|in pool|at anchor|of here|of pool|over bar|by|from here|to sea|of this|again|for))*$/;
/** "Can we anchor outside the sands?": what would come of it, and nothing done. */
const LIE_OUT = /^(?:(?:can|could|may|might|should|shall) we|is it (?:possible|safe) to|what if we)(?: (?:not|just))? (?:anchor|lie|stay|stop|wait|come to an anchor|let go)(?: (?:at anchor|instead))? (?:outside|off|clear of|without)(?: (?:of|sands|bar|here|entry|there))*(?: instead)?$/;
/** "Can the boats meet us outside?": a question of the meeting, which is not ordered by it (meet-outside.ts has the order). */
const MEET_OUT = /^(?:can|could|will|would|might) (?:(?:both |2 )?boats?|cutter|jolly boat|they|she) (?:be able to )?(?:(?:meet|join|rejoin|find|follow|come (?:out )?(?:to|after)) us(?: (?:out(?:side)?|over bar|under way|at sea|of|clear of|sands|beyond|bar))+|catch (?:us )?up(?: with us)?(?: (?:under way|out(?:side)?|over bar|at sea))*)$/;
const TO_POOL = /^(?:(?:how far(?: off)?|where)(?: is|'s) pool|(?:make|steer|stand in|head) for pool|(?:take|bring|carry|get) (?:us|her) (?:in|into|in to|up to|to) pool|(?:stand|go|sail) (?:in|into|in to|up to) pool|(?:come to an anchor|anchor|let go anchor|drop anchor) in pool)(?: now)?$/;
const JOLLY_WHERE = /^(?:where(?: is|'s) (?:jolly[ -]?boat|pilot)|is (?:jolly[ -]?boat|pilot) (?:at|on) (?:bar|her station|the bar)(?: yet)?)(?: now)?$/;

/** "Turn away from the fire" (T261): from a ship raking us, as the master offers. A vessel named by her name goes on to the orders about vessels. */
const TURN_AWAY = /^turn (?:(?:us|her|ship) )?(?:away|aside)(?: from (?:(?:her|his|their|enemy|enemy's) )?(?:fire|broadside|guns|raking|rake))?$|^turn (?:(?:us|her|ship) )?from (?:(?:her|his|their|enemy|enemy's) )?(?:fire|broadside|rake)$/;

/** "Start the water", "heave four guns overboard", "lighten her" (lighten.ts). */
const LIGHTEN = /^(?:lighten|lighten up) (?:her|ship|sloop|us)$/;
const START_WATER = /^(?:start|pump out|pump over|pump|stave|throw over|heave over) (?:her |our |all )*(?:fresh |drinking )?(?:water|casks|water casks)(?: (?:over|over side|over the side|overboard|out|away))?$/;
const GUNS_OVER = /^(?:heave|throw|hove|put|pitch|tip) (?:over )?(?:(\d+) )?(?:of )?(?:her |our )?guns?(?: (?:over|overboard|over side|over the side))$|^(?:heave|throw|pitch) (?:over|overboard) (?:(\d+) )?(?:of )?(?:her |our )?guns?$/;
function readLighten(said: string): DeckIntent | null {
  if (LIGHTEN.test(said)) return { kind: "lighten" };
  if (START_WATER.test(said)) return { kind: "lighten", what: "water" };
  const m = GUNS_OVER.exec(said), n = m && (m[1] ?? m[2]);
  return m ? { kind: "lighten", what: "guns", ...(n ? { count: Number(n) } : {}) } : null;
}

/** The pilot's entry laid off on the chart (channel-entry.ts): "mark the entry at 48°39.22'N 2°28.45'W", "mark the entry where the tree bears southwest and the spire southeast by half south", "lay off the entry for me", "how do I find the entry?". */
const MARK_ENTRY = /^(?:mark|put|pencil|plot|set|lay|lay off|lay down)(?: down)? (entry|pool)(?: down)? (?:at|where|by|from|with) (.+)$/;
const MASTER_LAYS = /^(?:(?:you|master|have master|let master|get master to|please|will you|ask master to) )*(?:lay off|lay down|lay|find|work out|plot|mark|show|rule)(?: me| us)? (entry|line(?: in)?|pool|channel|way in)(?: (?:for (?:me|us)|yourself|on chart|by pilots? bearings|by bearings))+$|^(?:(?:you|master|have master|let master|get master to|please|ask master to) )*(?:lay off|lay down|work out|find) (entry|line(?: in)?|pool|channel|way in)$/;
const HOW_ENTRY = /^(?:(?:tell me |show me |explain |ask master )?how (?:do|can|should|would|am) (?:i|we)(?: to)? (?:find|lay off|lay down|mark|work out|plot)|(?:show me|tell me|explain) how to (?:find|lay off|lay down|mark|work out|plot)|(?:help|help me|help us)(?: to)? (?:find|with|lay off|mark|plot)|(?:tell me|show me|explain) how (?:i|we) (?:find|lay off|mark)|mark|plot) (entry|line(?: in)?|pool|channel|way in)(?: on chart)?$/;
/** "Draw the pool", "draw the sandbar on the chart": what the captain would not work out himself is drawn for him (T280; the user, 2026-12-29). The bar is no task of his, and to mark it is to have it drawn. */
const DRAWN = /^(?:(?:you|master|pilot|renouf|have master|let master|get master to|please|will you|can you|could you|ask master to) )*(?:(?:draw|sketch|pencil|pencil in)(?: (?:me|us|in))? (entry|line(?: in)?|pool|channel|way in|bar)|(?:mark|plot|put|show|show me|show us|lay off|lay down) (bar))(?: (?:in|down|for (?:me|us)|(?:on|on to|onto) (?:(?:my|our|this) )?chart))*$/;
const SAND_BAR = /\bsand[ -]?bar\b/g;
const LAID_PART: Record<string, "line" | "pool" | "way" | "bar"> = { bar: "bar", line: "line", "line in": "line", pool: "pool", channel: "way", "way in": "way" };
function readLayOff(said: string, ctx: ParseContext): DeckIntent | null {
  const part = (m: RegExpExecArray) => { const p = LAID_PART[m.slice(1).find((x) => x !== undefined) ?? ""]; return p ? { part: p } : {}; };
  const how = HOW_ENTRY.exec(said), lays = how ? null : MASTER_LAYS.exec(said) ?? DRAWN.exec(said.replace(SAND_BAR, "bar"));
  // Only the entry is spoken of so where there is no channel: "the line" and "the pool" are other things elsewhere.
  const here = (p: object) => !("part" in p) || ctx.marks.some((m) => m.place && m.id === "spire");
  if (how && here(part(how))) return { kind: "lay-off", what: "how", ...part(how) };
  if (lays && here(part(lays))) return { kind: "lay-off", what: "master", ...part(lays) };
  const m = MARK_ENTRY.exec(said), by = m ? readDeparture(m[2]!, ctx) : null;
  return m && by?.kind === "departure" && by.by && by.by.kind !== "bearing" ? { kind: "lay-off", what: "mark", at: by.by, ...(m[1] === "pool" ? { part: "pool" as const } : {}) } : null;
}

/**
 * The captain's waypoints (waypoints.ts): "mark a waypoint at 48°39.22'N 2°28.45'W called the gap", "mark a waypoint here", "mark a waypoint at ... to go about on
 * the larboard tack", "call waypoint B the gap", "rename waypoint the gap to the corner". Read from the line before its articles are taken out: a name keeps its own.
 */
const WAYPOINT = "(?:waypoint|way point)";
const MARK_WAYPOINT = new RegExp(`^(?:mark|drop|put|set|pencil|place|lay|lay down|put down|add|make)(?: (?:a|an|1|another|the))? ${WAYPOINT}(?: down)?(?: on (?:the |my )?chart)?(?: (here|at our position|where we are|where she is)| (?:(?:at|where|by) )?(.+))?$`);
const WAYPOINT_NAMED = / (?:called|named|labelled|labeled|(?:and )?(?:call|name|label) it) (.+)$/, WAYPOINT_TACK = / (?:to|where we|where she is to|and) go about on to (?:the )?(starboard|larboard|port) tack$| (?:to|where we|where she is to|and) go about on (?:the )?(starboard|larboard|port) tack$/;
const RENAME_WAYPOINT = new RegExp(`^(?:call|name|rename|label) (?:the )?${WAYPOINT} (?:([a-z0-9]{1,2})(?: (?:as|to))? (.+)|(.+?) (?:as|to) (.+))$`);
function readWaypoint(text: string, ctx: ParseContext): DeckIntent | null {
  const again = RENAME_WAYPOINT.exec(text);
  if (again) return { kind: "waypoint", what: "name", which: again[1] ?? again[3]!, name: again[2] ?? again[4]! };
  const name = WAYPOINT_NAMED.exec(text)?.[1], line = name ? text.replace(WAYPOINT_NAMED, "") : text, tack = WAYPOINT_TACK.exec(line), on = tack && (tack[1] ?? tack[2]);
  const m = MARK_WAYPOINT.exec(on ? line.replace(WAYPOINT_TACK, "") : line);
  if (!m) return null;
  // "A mile north of the entry": the entry bears south from it, a mile (a newcomer's play, 2026-12-27).
  // Or of a buoy or a mark boat, which is printed on the chart where it is moored (learning-the-ropes.md); of a vessel, the master says that he cannot.
  const off = m[2] ? findOffPlace(m[2], { ...ctx, marks: ctx.marks.filter((x) => x.place) }) ?? findOffPlace(m[2], ctx) : null;
  const by: DeckIntent | null = off ? { kind: "departure", by: { kind: "bearing", place: off.target, bearing: norm360(off.off.bearing + 180), nm: off.off.nm } } : m[2] ? readDeparture(wordsOf(m[2]).join(" "), ctx) : null;
  if (m[2] && !(by?.kind === "departure" && by.by)) return null;
  return { kind: "waypoint", what: "mark", ...(by?.kind === "departure" && by.by ? { at: by.by } : {}), ...(name ? { name } : {}), ...(on ? { tack: on === "starboard" ? "starboard" : "larboard" } : {}) };
}

/** "Turn her head out", "turn her head to north by west": the aim's own words, in the pilot's channel, for what the sweeps do with her at anchor. */
const TURN_HEAD = /^(?:turn|bring|get|swing|cast) (?:her|ship's|our) head (?:round )?(?:(out|to way out|outward|seaward|to seaward)|(?:to |to the )?(.+?))(?: (?:with|by|under) (?:our |her )?sweeps)?$/;
function readTurnHead(said: string, ctx: ParseContext): DeckIntent | null {
  const m = ctx.marks.some((x) => x.place && x.id === "entry") ? TURN_HEAD.exec(said) : null;
  if (!m) return null;
  const turn = m[1] ? "out" : parseCourse(m[2]!);
  return turn === null ? null : { kind: "sweeps", work: "out", turn };
}

/** "Pull her up to the line": the master's own words (to-the-line.ts), in the pilot's channel. Brought or taken there, only `up` (down, over) to it or under the sweeps: a course is what else would do it. */
const TO_LINE = /^(?:(?:pull|sweep|row|haul|work|warp) (?:her|ship|us|our ship)(?: back)?(?: up| down| over| across)? (?:on ?to|to|on)|(?:bring|take|get|move) (?:her|ship|us|our ship)(?: back)? (?:up|down|over|across) (?:on ?to|to)|(?:bring|take|get|move) (?:her|ship|us|our ship)(?: back)? (?:on ?to|to|over to)(?= .* sweeps$)) (?:pilot's |marks' )?line(?: of (?:pilot's )?marks)?(?: (?:first|now))?(?: (?:with|by|under) (?:our |her )?sweeps)?$/;
const readToLine = (said: string, ctx: ParseContext): DeckIntent | null => (ctx.marks.some((x) => x.place && x.id === "entry") && TO_LINE.test(said) ? { kind: "sweeps", work: "out", to: "line" } : null);

function readMeasure(said: string, ctx: ParseContext): DeckIntent | null {
  if (MARKS_STAND.test(said)) return { kind: "measure", what: "line" };
  if (WHEN_ONE.test(said)) return { kind: "measure", what: "wait" };
  if (ctx.marks.some((m) => m.place && m.id === "entry")) {
    const bar = said.replace(SAND_BAR, "bar");
    if (WEIGH_BY.test(bar)) return { kind: "measure", what: "weigh-by" };
    if (MEET_OUT.test(bar)) return { kind: "measure", what: "meet-out" };
    if (LIE_OUT.test(bar)) return { kind: "measure", what: "lie-out" };
    if (BAR_PLACE.test(bar)) return { kind: "measure", what: "bar-place" };
    if (BAR_WATER.test(bar) || BAR_ELSE.test(bar)) return { kind: "measure", what: "bar" };
    if (TO_POOL.test(said)) return { kind: "measure", what: "pool" };
    if (JOLLY_WHERE.test(said)) return { kind: "measure", what: "jolly-boat" };
  }
  for (const f of BEARING_OF) {
    const m = f.exec(said), of = m && placeIn(m[1]!, ctx);
    if (of) return { kind: "measure", what: "bearing", of };
  }
  const bears = WHEN_BEARS.exec(said), mark = bears && placeIn((bears[1] ?? bears[2])!, ctx), on = bears && parseCourse(bears[3]!.replace(/ degrees?$/, ""));
  if (mark && typeof on === "number") return { kind: "measure", what: "wait", of: mark, deg: on };
  const when = WHEN_APART.exec(said) ?? WHEN_ANGLE.exec(said), pair = when ?? ANGLE_OF.exec(said);
  if (!pair) return null;
  const of = placeIn(pair[1]!, ctx), and = placeIn(pair[2]!, ctx);
  if (!of || !and) return null;
  return when ? { kind: "measure", what: "wait", of, and, deg: Number(when[3]) } : { kind: "measure", what: "angle", of, and };
}

/**
 * A light shown to one of our boats, so that she sees where the ship lies ("signal the cutter with a light", the user's play, 2026-12-27: she was coming back in the dark to a
 * darkened ship). It was read as her recall, which in the middle of an errand would have called it off. On the nights that have lights agreed with the boat it is one light, with that meaning.
 */
const HER_LIGHT = "(?:(?:a|an|1|one|our) )?(?:light|lantern)", OUR_BOAT = `(${Object.keys(BOAT_WORDS).sort((a, b) => b.length - a.length).join("|")}|boat)`;
const LIGHT_TO_BOAT = new RegExp(`^(?:signal(?: to)?|flash) ${OUR_BOAT} with ${HER_LIGHT}$|^(?:show|give|flash) ${OUR_BOAT} (?:${HER_LIGHT}|where (?:we|ship|she) (?:are|is|lie|lies))$|^(?:show|hold up|hang out|put out|hoist) ${HER_LIGHT} (?:to|toward|towards|for) ${OUR_BOAT}$`);

function readLightToBoat(said: string, ctx: ParseContext): DeckIntent | null {
  const m = LIGHT_TO_BOAT.exec(said);
  return !m ? null : ctx.boatLights ? { kind: "show-light", count: 1 } : { kind: "show-light", count: 1, to: BOAT_WORDS[(m[1] ?? m[2] ?? m[3])!] ?? "first-cutter" };
}

function readShowLight(said: string): DeckIntent | null {
  if (TELL_TOMORROW.some((f) => f.test(said))) return { kind: "show-light", count: 2 };
  if (LIE_CLOSE.test(said)) return { kind: "show-light", count: 3 };
  if (CALL_OFF.test(said)) return { kind: "show-light", count: 1 };
  for (const f of SHOW_LIGHT) {
    const m = f.exec(said);
    if (!m) continue;
    const words = said.match(/\b(a|an|one|two|three|four|1|2|3|4|single) (?:single )?(?:lights?|lanterns?)\b/);
    return { kind: "show-light", count: (m[1] ? LIGHT_COUNTS[m[1]] : words ? LIGHT_COUNTS[words[1]!] : 1) ?? 1 };
  }
  return null;
}

/**
 * The French fleet's night signals made back to them (the-false-lights.md): "send up a rocket and fire three guns", "two
 * lanterns and one gun", "make their signal to turn to starboard", "fire another gun", "put a cask over with a lantern",
 * "what does the slate say?", "who would take us for the admiral?". The numbers are digits by now.
 */
const NIGHT_GUNS = "(?:(?:and|with|followed by|and then) )*(?:fire |make )?(\\d|a|1) (?:blank )?guns?(?: after (?:it|them))?";
const NIGHT_ROCKET = new RegExp(`^(?:(?:send up|fire|let off|let go|put up|set off|make|throw up|light) )?(?:a |an |1 |another )?rocket(?: up)?(?: ${NIGHT_GUNS})?$`);
const NIGHT_LANTERNS = new RegExp(`^(?:(?:show|hoist|make|put up|send up|run up) )?(?:up )?(?:2 |a pair of |our |signal )?(?:lanterns|lights)(?: (?:up|together|aloft|at (?:the )?(?:masthead|main masthead|main)))* ${NIGHT_GUNS}$|^hoist (?:up )?2 (?:lanterns|lights)(?: (?:together|aloft|at (?:the )?(?:masthead|main masthead|main)))*$`);
const NIGHT_GUNS_ONLY = /^(?:fire|make|let off|give them) ([2-9]) (?:blank )?guns$/;
const NIGHT_ADD = /^(?:(?:fire|add|make|put in|give them|let off) )?(?:(another|1 more|an extra|a) gun(?: more)?|([1-9]) (?:more guns?|guns? more))(?: to (?:it|his|their signal|his signal|that))?$/;
const NIGHT_MEANS = /^(?:(?:make|give|send|repeat|fly|show)(?: them)? (?:the |their |his |admiral's |admirals )*(?:own )?signal (?:to|for|that says) |signal (?:them |fleet |french |frenchmen )?(?:to |for )|(?:turn|send|order) (?:them|fleet|french) (?:to )?)(.+?)(?: (?:with|by) (?:a |2 )?(rocket|lanterns|lights))?$/;
const NIGHT_CASK = /^(?:put|drop|heave|throw|set|send|leave|let go|launch|pitch) (?:(?:over|overboard|down|out) )?(?:a |1 |another |the |our )?(?:lighted |lit )?(?:cask|barrel)(?: (?:over|overboard|adrift|astern|off|over (?:the )?side|in (?:the )?water))*(?: with (?:a |1 )?(?:lighted )?(?:lantern|light)(?: (?:on|in) it)?)?(?: (?:over|overboard|adrift|astern|over (?:the )?side))*$|^(?:a |1 |another )?(?:cask|barrel) (?:over|overboard|adrift)(?: (?:the )?side)?(?: with (?:a |1 )?(?:lantern|light)(?: on it)?)?$/;
const NIGHT_SLATE = /^(?:(?:read|show|give)(?: me)? (?:the |your )?slate|(?:the )?slate|what does (?:the |your )?slate say|what(?:'s| is) on (?:the |your )?slate|what do (?:their|his|french) (?:night )?signals mean|what have we (?:learned|learnt) of (?:their|his) signals|let me see (?:the |your )?slate)$/;
const NIGHT_WHO = /^(?:who|which(?: of them)?) (?:would|will|might) (?:take us for|believe we are|believe us|think us|believe we're)(?: (?:the |their )?admiral)?$|^who would believe us$|^where (?:should|must|ought) we (?:be|lie|go)(?: to)?(?: to)? (?:deceive|fool|mislead) them$|^where would they believe us$/;

const NIGHT_BETWEEN = /^(?:(?:put|get|work|keep|take|bring|place|lay) (?:us|her|ship|yourself)|get in|get|work in|go|stand in|steer)(?: in)? between (?:the )?(.+?) and (?:the |their |his |her )?(?:admiral|flagship)$/;
const NIGHT_THEM = /^(?:them|as many (?:of them )?as (?:you|we) can|rest|others|most of them|rear|rearmost|fleet|french)$/;

function meantBy(words: string): "hold" | "starboard" | "larboard" | "bring-to" | null {
  if (/^(?:(?:turn|alter|alter course|go|bear away|4 points|4 points together|turn together|come) )*(?:to )?starboard(?: together)?$/.test(words)) return "starboard";
  if (/^(?:(?:turn|alter|alter course|go|bear away|4 points|4 points together|turn together|come) )*(?:to )?(?:larboard|port)(?: together)?$/.test(words)) return "larboard";
  if (/^(?:to )?(?:hold|keep|stand)(?: on)?(?: (?:their|your|her|his|steady))?(?: course)?(?: and show (?:a )?light)?$/.test(words)) return "hold";
  return /^(?:to )?(?:bring to|bringing to|heave to|lie to|stop|lie by)$/.test(words) ? "bring-to" : null;
}

function readNightSignal(said: string, ctx: ParseContext): DeckIntent | null {
  const between = NIGHT_BETWEEN.exec(said);
  if (between) {
    if (NIGHT_THEM.test(between[1]!)) return { kind: "night-signal", what: "between" };
    const target = readTarget(between[1]!, ctx);
    return target ? { kind: "night-signal", what: "between", ...(target === "her" ? {} : { target }) } : null;
  }
  const count = (w: string | undefined) => (w === undefined ? undefined : /^\d$/.test(w) ? Number(w) : 1);
  const rocket = NIGHT_ROCKET.exec(said), lanterns = rocket ? null : NIGHT_LANTERNS.exec(said), called = rocket ?? lanterns;
  if (called) { const guns = count(called[1]); return { kind: "night-signal", what: "make", call: rocket ? "rocket" : "lanterns", ...(guns ? { guns } : {}) }; }
  const only = NIGHT_GUNS_ONLY.exec(said);
  if (only) return { kind: "night-signal", what: "make", guns: Number(only[1]) };
  const more = NIGHT_ADD.exec(said);
  if (more && !/^(?:(?:fire|make|let off) )?a gun$/.test(said)) return { kind: "night-signal", what: "add", guns: count(more[2]) ?? 1 };
  if (NIGHT_CASK.test(said)) return { kind: "night-signal", what: "cask" };
  if (NIGHT_SLATE.test(said)) return { kind: "night-signal", what: "slate" };
  if (NIGHT_WHO.test(said)) return { kind: "night-signal", what: "who" };
  const m = NIGHT_MEANS.exec(said), means = m && meantBy(m[1]!);
  if (means) return { kind: "night-signal", what: "make", means, ...(m![2] ? { call: m![2] === "rocket" ? "rocket" as const : "lanterns" as const } : {}) };
  return null;
}

function readStorm(said: string): DeckIntent | null {
  if (STORM_ON.some((f) => f.test(said))) return { kind: "bend", storm: true };
  if (STORM_OFF.some((f) => f.test(said))) return { kind: "bend", storm: false };
  return null;
}

function readSparesUp(said: string): DeckIntent | null {
  return SPARES_UP_FRAMES.some((f) => f.test(said)) ? { kind: "bend", up: true } : null;
}

function readSparesDown(said: string): DeckIntent | null {
  return SPARES_DOWN_FRAMES.some((f) => f.test(said)) && DOWN_WORD.test(said) ? { kind: "bend", down: true } : null;
}

function readBend(said: string): DeckIntent | null {
  for (const f of BEND_FRAMES) {
    const m = said.match(f);
    if (!m) continue;
    const what = m[1]!.replace(/^split /, "");
    if (ANY_SAILS.test(m[1]!) || ANY_SAILS.test(what)) return { kind: "bend" };
    const sails = canonicalSails(what);
    if (sails === "everything") return { kind: "bend" };
    if (sails) return { kind: "bend", sails };
  }
  return null;
}

/** "Spill the sails", and the other ways of saying it (the rest of the words after the verb). */
const EVERY_SAIL = ["sails", "everything", "all", "all sails", "every sail", "her"];

// ---- The guns ----

const GUN_SIDES: Record<string, GunSide> = { starboard: "starboard", larboard: "larboard", port: "larboard" };
/** Words that add nothing to an order to the guns: "run out all your great guns". */
const GUN_FILL = new Set(["your", "our", "all", "great", "greatguns"]);
const GUN_NOUNS = new Set(["guns", "battery", "broadside", "greatguns"]);
type GunWork = "cast-loose" | "run-out" | "run-in" | "secure";
const GUN_VERBS: [string[], GunWork, boolean][] = [ // the words, the work, and whether the guns must be named
  [["cast", "loose"], "cast-loose", false], [["run", "out"], "run-out", false], [["run", "in"], "run-in", false], [["secure"], "secure", true], [["house"], "secure", true],
];

/** A side named first among the words, taken off them. */
function takeSide(rest: string[]): GunSide | undefined {
  return rest[0] && GUN_SIDES[rest[0]] ? GUN_SIDES[rest.shift()!] : undefined;
}
/** The guns named: "the guns", "the great guns", "the battery"; taken off the words. True if any were named. */
function takeGuns(rest: string[], broadside = true): boolean {
  let named = false;
  while (rest[0] && ((GUN_NOUNS.has(rest[0]) && (broadside || rest[0] !== "broadside")) || (rest[0] === "great" && rest[1] === "guns"))) { named = true; rest.shift(); }
  return named;
}
const withSide = <T extends object>(o: T, side?: GunSide) => (side ? { ...o, side } : o);

/** "cast loose your guns", "run out the starboard battery", "house the guns", "run the guns in", "run in the bow chasers". */
function readGuns(words: string[]): DeckIntent | null {
  // "Run the guns in", "run the starboard guns in" (T159): the "in" after the guns.
  if (words[0] === "run" && words.length > 2 && words.at(-1) === "in" && words[1] !== "in") words = ["run", "in", ...words.slice(1, -1)];
  // "Run in the bow chasers" (T159): they run in where they stand.
  if (words[0] === "run" && words[1] === "in") {
    const rest = words.slice(2).filter((w) => !GUN_FILL.has(w));
    if (rest.length === 2 && (rest[0] === "bow" || rest[0] === "stern") && /^chasers?$/.test(rest[1]!)) return { kind: "guns", work: "run-in", port: rest[0] };
  }
  for (const [verb, work, named] of GUN_VERBS) {
    if (verb.some((w, i) => words[i] !== w)) continue;
    const rest = words.slice(verb.length).filter((w) => !GUN_FILL.has(w) || w === "greatguns");
    const side = takeSide(rest);
    const noun = takeGuns(rest);
    if (rest.length || (named && !noun)) return null;
    return withSide({ kind: "guns" as const, work }, side);
  }
  return null;
}

/** The kinds of shot as a captain names them. */
const SHOT_WORDS: Record<string, ShotKind> = {
  round: "round", "round shot": "round", roundshot: "round", ball: "round",
  double: "double", "double shot": "double",
  bar: "bar", "bar shot": "bar", barshot: "bar", chain: "chain", "chain shot": "chain", chainshot: "chain", doubleshot: "double", canistershot: "canister",
  grape: "grape", "grape shot": "grape", grapeshot: "grape",
  canister: "canister", "canister shot": "canister", case: "canister", "case shot": "canister",
};
/** Fresh powder named: "with fresh powder", "fresh charges", "with fresh cartridges". */
const FRESH = /^(?:with )?fresh(?: powder| charges?| cartridges?)?$/;

/**
 * "load", "load the starboard guns with grape", "load with round shot", "double shot your guns";
 * "reload with fresh powder", "draw the charges and reload", "draw and reload the guns".
 */
function readLoad(words: string[]): DeckIntent | null {
  const drawn = words[0] === "draw" ? drawWords(words) : null;
  if (drawn) return drawn;
  const doubled = words[0] === "double" && words[1] === "shot";
  if (words[0] !== "load" && words[0] !== "reload" && !doubled) return null;
  const rest = words.slice(doubled ? 2 : 1).filter((w) => !GUN_FILL.has(w) || w === "greatguns");
  const side = takeSide(rest);
  const noun = takeGuns(rest);
  if (doubled) return noun && !rest.length ? withSide({ kind: "load" as const, shot: "double" as const }, side) : null;
  const said = rest.join(" ");
  if (FRESH.test(said)) return withSide({ kind: "load" as const, fresh: true as const }, side);
  if (rest[0] === "with") rest.shift();
  const shot = rest.join(" ");
  if (shot && !SHOT_WORDS[shot]) return null;
  return withSide({ kind: "load" as const, ...(shot ? { shot: SHOT_WORDS[shot] } : {}) }, side);
}

/** "draw the charges and reload", "draw and reload the starboard guns", "draw the stale charges and load fresh". */
function drawWords(words: string[]): DeckIntent | null {
  const said = words.join(" ");
  const m = /^draw (?:(?:your |all |our )*(?:old |stale |sea |damp )?(?:charges?|powder|cartridges?|guns) )?and (?:re)?load(?: (.*))?$/.exec(said);
  if (!m) return null;
  const rest = (m[1] ?? "").split(" ").filter((w) => w && !GUN_FILL.has(w));
  const side = takeSide(rest);
  takeGuns(rest);
  const tail = rest.join(" ");
  if (tail && !FRESH.test(tail)) return null;
  return withSide({ kind: "load" as const, fresh: true as const }, side);
}

/** "as they bear", and the other ways of saying it, after the order to fire. */
const AS_THEY_BEAR = /^as (?:they|you|we|guns|your guns|our guns|she|it|each gun|they come to|you come to) (?:bear|bears)$|^(?:at will|when ready|when you are ready|when they bear|when guns bear)$/;
const CEASE_WORDS = ["cease firing", "cease fire", "hold your fire", "hold fire", "stop firing", "check your fire"];

/*
 * Colours (the-first-command.md, F): "hoist French colours", "show our colours", "hoist the ensign", "haul
 * down the French colours". Hauling down our own is surrender, and is not read: no order of the game.
 */
const COLOURS_UP = /^(?:(?:show them|let them see|hoist up|run up|put up|break out|hoist|show|fly|up|raise)\s+)?((?:[\w']+\s+)*?)(colours|colors|ensign|flag|tricolour|tricolor|jack)$/;
const COLOURS_DOWN = /^(?:haul down|strike|take down|lower|down)\s+((?:[\w']+\s+)*?)(colours|colors|ensign|flag|tricolour|tricolor)$/;
/**
 * The words naming whose colours (the user's UAT, 2026-12-10: "run up our english colors", "run up navy
 * colors"): any of ours, in any order, or French. Red, white and blue are the three ensigns of the King's
 * ships in the period, by the squadron's colour; the union jack is ours too.
 */
const OWN_COLOURS = new Set(["our", "own", "true", "proper", "british", "english", "navy", "naval", "national", "king's", "kings", "royal", "red", "white", "blue", "union"]);
const COLOURS_WORDS = ["hoist", "show", "run", "up", "fly", "put", "them", "let", "see", "raise", "break", "out", ...OWN_COLOURS, "french", "false", "enemy", "no", "in", "colours",
  "ensign", "flag", "tricolour", "tricolor", "jack", "haul", "down", "strike", "take", "lower"];

/** Whose colours the words name: "own", "french", "unsaid" (none named), or null (words not of colours, or both nations). */
function whoseColours(words: string, flag: string): "own" | "french" | "unsaid" | null {
  const ws = words.trim() ? words.trim().split(/\s+/) : [];
  if (ws.some((x) => x !== "french" && x !== "false" && x !== "enemy" && !OWN_COLOURS.has(x))) return null;
  const french = ws.includes("french") || ws.includes("false") || ws.includes("enemy") || flag === "tricolour" || flag === "tricolor";
  const own = ws.some((x) => OWN_COLOURS.has(x));
  if (french && own) return null;
  if (flag === "jack" && !ws.includes("union")) return null;
  return french ? "french" : own ? "own" : "unsaid";
}

function readColours(said: string): DeckIntent | null {
  // "Show no colours", "take in the colours" (playtest 2026-12-11): none shown; the first lieutenant answers for ours.
  if (/^(?:show|fly|hoist) no (?:colours|colors|ensign|flag)$|^take in (?:the |our )?(?:colours|colors|ensign)$/.test(said)) return { kind: "colours", show: "none", any: true };
  const down = COLOURS_DOWN.exec(said);
  // Hauling down the French; our own hauled down is answered on deck (refused in sight of an enemy: it is to strike).
  if (down) { const whose = whoseColours(down[1]!, down[2]!); return whose === null ? null : whose === "french" ? { kind: "colours", show: "none" } : { kind: "colours", show: "none", any: true }; }
  const up = COLOURS_UP.exec(said);
  if (!up) return null;
  const [, words, flag] = up;
  const whose = whoseColours(words!, flag!);
  if (whose === null) return null;
  if (whose !== "unsaid") return { kind: "colours", show: whose };
  // "hoist the ensign": ours. A bare "colours" or "hoist the colours" names no nation, and is ours too when a verb is said.
  return flag === "ensign" || said !== flag ? { kind: "colours", show: "own" } : null;
}
const AIM_WORDS: Record<string, Aim> = { hull: "hull", low: "hull", rigging: "rigging", rig: "rigging", masts: "rigging", spars: "rigging", sails: "rigging", high: "rigging",
  // Her decks (the user's UAT, 2026-12-18): "sweep her decks", "aim at her people", "fire into her waist".
  decks: "decks", deck: "decks", people: "decks", men: "decks", crew: "decks", waist: "decks", bulwarks: "decks" };
/** Her decks' words, that a fire order may name as its aim ("fire into her waist") where another word would be a vessel. */
const DECK_AIM_WORDS = new Set(["decks", "deck", "people", "men", "crew", "waist", "bulwarks"]);
const HER = new Set(["her", "she", "it", "them", "target"]);

/** The target named ("on the cask", "at her"): its id, "her" for the guns' target, or null if the words name nothing in sight. */
function readTarget(name: string, ctx: ParseContext): string | "her" | null {
  // "Her" just after the captain named a vessel is she (the deck worker's replay, 2026-12-18: "fire a warning shot across
  // her bows" after the Marie-Jeanne was named asked "At which vessel?").
  if (HER.has(name)) return ctx.named ?? "her";
  const found = parseMark(name, ctx) ?? watchNames(ctx)[name] ?? null;
  if (found) return found;
  // "The ship Marie-Jeanne", "the French brig Deux Frères" (T60): her name after her kind.
  const named = afterKind(name);
  return named === name ? null : parseMark(named, ctx) ?? watchNames(ctx)[named] ?? null;
}

/** The kinds a vessel is called by before her name: "the ship", "the brig", "the French lugger", "the prize". */
const KIND_BEFORE = /^(?:the |that |this )?(?:french |enemy |struck )?(?:ship|vessel|merchantman|merchant|prize|ketch|brig|brigantine|schooner|sloop|lugger|chasse maree|hoy|yawl|snow|barque|bark|galliot|smack|coaster|trader) (?!of\b)(.+)$/;
/** A vessel's name with her kind said before it taken off ("the ship Marie-Jeanne" is "Marie-Jeanne"); else the words as they are. */
const afterKind = (name: string) => KIND_BEFORE.exec(name)?.[1] ?? name;

/** The boat named in a possession order: her name, or "a boat", "the boat", "her" for the cutter. */
const POSSESS_BOATS: Record<string, string> = { ...BOAT_WORDS, boat: "first-cutter", "a boat": "first-cutter", "your boat": "first-cutter", her: "first-cutter" };
const POSSESS_BOAT = Object.keys(POSSESS_BOATS).sort((a, b) => b.length - a.length).join("|");
/** "Put a prize crew aboard her", "put our people into the Hermine". */
const PUT_IN = "put (?:(?:a |our |my |your |some )?(?:prize crew|crew|people|men|hands)) (?:aboard|into|in|on board)";
const TAKE_HER = `(?:take possession of|go and take possession of|take|board|${PUT_IN})`;

/**
 * Taking possession by boat (the-convoy-and-the-summons.md, 5): "send the cutter to take possession of
 * the hoy", "take possession of her", "put a prize crew aboard the hoy", "signal the cutter to take the
 * hoy". Sent away or signalled, the order is the same: the first lieutenant knows where the boat is.
 */
function readPossess(said: string, ctx: ParseContext): DeckIntent | null {
  // "Send a boarding party in the cutter to ...", "send a prize crew in a boat to ..." (T60): the boat sent to her.
  said = said.replace(new RegExp(`^send (?:a |the |some )?(?:boarding party|boarding crew|party|prize crew|crew|hands|men) in (${POSSESS_BOAT}) (?:away )?to `), "send $1 to ");
  let boat = "first-cutter", rest: string | null = null, plain = false, m: RegExpExecArray | null;
  if ((m = new RegExp(`^(?:send|away|signal|order|tell) (${POSSESS_BOAT})(?: away)? to (${TAKE_HER})(?: (.+))?$`).exec(said))) { boat = POSSESS_BOATS[m[1]!]!; rest = m[3] ?? ""; plain = /possession|^put/.test(m[2]!); }
  else if ((m = new RegExp(`^(?:take possession|go and take possession|${PUT_IN})(?: of)?(?: (.+))?$`).exec(said))) { rest = m[1] ?? ""; plain = true; }
  else if ((m = /^send (?:a )?prize crew (?:to|aboard|into|across to|over to) (.+)$/.exec(said))) { rest = m[1]!; plain = true; }
  // "Away the cutter to the Marie-Jeanne", "send the cutter to the Marie-Jeanne" (playtest 2026-12-11).
  else if ((m = new RegExp(`^(?:send|away) (${POSSESS_BOAT})(?: away)? (?:to|across to|over to|for) (.+)$`).exec(said))) { boat = POSSESS_BOATS[m[1]!]!; rest = m[2]!; }
  else return null;
  if (rest === "" || rest === "possession") return { kind: "boat", what: "possess", boat };
  const name = rest.replace(/^of /, "");
  const target = readTarget(name, ctx);
  if (target === null) {
    // Possession said in so many words, of a vessel none in sight answers to (T60): the name kept for the first
    // lieutenant to say he knows no such vessel. Taking or boarding a thing unknown is left to the tiers above.
    const unknown = plain ? unknownName(name) : null;
    return unknown ? { kind: "boat", what: "possess", boat, named: unknown } : null;
  }
  return target === "her" ? { kind: "boat", what: "possess", boat } : { kind: "boat", what: "possess", boat, vessel: target };
}

/**
 * The vessel a possession order names, read from its words once Jev or the model has named the order (T60): her
 * id, found with our own boats named beside her; else, possession said in so many words of a vessel none answers
 * to, her name as said; else nothing ("take possession of her").
 */
export function possessedVessel(clause: string, ctx: ParseContext, find: (c: string, x: ParseContext) => string | null): { vessel?: string; named?: string } {
  const isVessel = (id: string) => !!ctx.vessels?.includes(id) || Object.values(ctx.watch?.names ?? {}).includes(id);
  const id = findVesselBesideBoats(clause, ctx, find);
  if (id && isVessel(id) && !BOAT_IDS.has(id) && !ctx.ours?.boats.includes(id)) return { vessel: id };
  const said = /\b(?:possession of|prize crew (?:aboard|into|in|on board|to|across to|over to)) (.+)$/.exec(clause);
  const named = said ? unknownName(said[1]!) : null;
  return named ? { named } : {};
}

/**
 * Landing people on a beach and taking them off (night-and-boats.md, model 7): "land the passengers at the cove",
 * "put the party ashore", "send the cutter to land them", "take off the shore party", "bring the party off the
 * beach". The boat named, else the cutter; the party and the place as said, matched on deck.
 */
const LANDING_PARTIES = "(?:(?:our )?passengers|count(?: and (?:the )?(?:others|rest|family))?|gentlemen|everyone|(?:shore |landing |raiding |boarding )?party|them|agents|guests|friends|our friends|marines|soldiers|royalists|troops|men|people|seamen)";
const LANDING_BOAT = new RegExp(`^send (${Object.keys(BOAT_WORDS).join("|")}|boat) (?:in )?to `);
const LANDING_IN = new RegExp(` (?:in|into|by) (${Object.keys(BOAT_WORDS).join("|")}|boat)$`);
/** "Load the landing party in the cutter", "load the cutter" (T93, the user's UAT): the party into a boat named is landing them. */
const LOAD_PARTY = new RegExp(`^(?:load|put|set|get|take|embark) (${LANDING_PARTIES})$`);
const LOAD_BOAT = new RegExp(`^load (?:up )?(${Object.keys(BOAT_WORDS).join("|")}|boat)$`);
/** The passengers down into a boat alongside, and not sent yet (seats.ts): with no boat named, the one that is there. And out of her again. */
const EMBARK_PARTY = new RegExp(`^(?:load|embark|board) (${LANDING_PARTIES})(?: (?:now|at once|early))*$`);
const DISEMBARK = new RegExp(`^(?:get|take|bring|have|order|call|put|clear) (${LANDING_PARTIES}) (?:back )?(?:up )?(?:out|out of|back out of|up out of|up from) ?(${Object.keys(BOAT_WORDS).join("|")}|boat|her)?(?: again)?$|^(?:unload|empty) (${Object.keys(BOAT_WORDS).join("|")}|boat)$|^(?:unload|disembark|remove) (${LANDING_PARTIES})(?: from (${Object.keys(BOAT_WORDS).join("|")}|boat))?$|^(?:get|take|have) (${LANDING_PARTIES}) (?:back )?(?:off|from) (${Object.keys(BOAT_WORDS).join("|")}|boat)$`);
const PARTY_SAID = (said: string): { party?: string } => (/^(?:them|count\b.*|gentlemen|everyone|people|men|guests|4)$/.test(said) ? {} : { party: said.replace(/^our /, "") });
const LAND = [
  new RegExp(`^land (${LANDING_PARTIES})(?: (?:at|on|in) (.+))?$`),
  new RegExp(`^(?:put|set) (${LANDING_PARTIES}) (?:ashore|on shore|on beach)(?: (?:at|on|in) (.+))?$`),
  new RegExp(`^(?:put|set) (${LANDING_PARTIES}) on (.+)$`),
  // "Take the passengers ashore", "row them in to the cove" (T87, the agent's UAT); "send the passengers in to the
  // cove in the cutter", the landing's aim in its own words (found in play from the chart).
  new RegExp(`^(?:take|carry|row|pull|send) (${LANDING_PARTIES}) (?:ashore|on shore)(?: (?:at|on|in|to) (.+))?$`),
  new RegExp(`^(?:take|carry|row|pull|send) (${LANDING_PARTIES}) (?:in to|into|in) (.+)$`),
  // "Send the passengers in", as the orders say it (the landing played, 2026-12-22).
  new RegExp(`^(?:row|pull|send) (${LANDING_PARTIES}) in$`),
  new RegExp(`^(?:row|pull|send) in (${LANDING_PARTIES})$`),
  // "Take the passengers in", "get the count and the others ashore" (T218).
  new RegExp(`^(?:take|get|bring) (${LANDING_PARTIES.replace("them|", "")}) (?:in|ashore|on shore|to beach|to shore)$`),
  /^get (them) (?:ashore|on shore|to beach|to shore)$/,
];
const TAKE_OFF = [
  new RegExp(`^(?:take|bring|fetch|get) off (${LANDING_PARTIES})(?: (?:from|at|on|off) (.+))?$`),
  new RegExp(`^(?:take|bring|fetch|get) (${LANDING_PARTIES}) off(?: (?:from|at|on))?(?: (.+))?$`),
  new RegExp(`^(?:pick up|embark) (${LANDING_PARTIES})(?: (?:from|at|on|off) (.+))?$`),
];

const FETCH_THEM = new RegExp(`^(?:send (?:in )?(${Object.keys(BOAT_WORDS).join("|")}|boat|her|mr \\S+)(?: in| ashore)? (?:to |for |and )+(?:(?:get|fetch|collect|pick up|bring off|bring back|take off|bring|pick) )?${LANDING_PARTIES}|(?:go (?:and |in and )?)?(?:get|fetch|collect|pick up|bring|bring back|bring off) ${LANDING_PARTIES})(?: (?:up|off|back|aboard|on board|home|from (?:beach|shore|cove)|from there))*(?: now)?$`);
const FETCH_SOLDIERS = new RegExp(`^send (?:in )?(${Object.keys(BOAT_WORDS).join("|")}|boat|her)(?: in| ashore)? (?:to |for |and )+(?:(?:get|fetch|collect|pick up|bring off|take off|bring) )?(soldiers|royalists)(?: (?:off|aboard|on board|now|from beach|from (?:the )?cove))*$`);
/** "Send the jolly boat ashore to wait for the soldiers", "have her wait at the beach": in ahead of them. */
const WAITS_AT_BEACH = new RegExp(`^(?:send|have|order|tell|get|let) (?:in )?(${Object.keys(BOAT_WORDS).join("|")}|boat|her)(?: (?:in|ashore|to|and|then|go|stay|be|beach|shore|cove|there))* (?:wait|waits|waiting|lie|lies|lying|stand by)(?: (?:in|ashore|there|off|at|by|on|beach|shore|cove|for|soldiers|royalists|men|them|till|until|they|come|down|ready))*$|^send (?:in )?(${Object.keys(BOAT_WORDS).join("|")}|boat|her)(?: in| ashore)? (?:ahead|early)(?: .*)?$`);
const SERVICE_BOAT = new RegExp(`^(?:take|row|bring|get) them (?:in|in to (?:beach|cove|shore))(?: now)?$|^send (?:(?:in )?(${Object.keys(BOAT_WORDS).join("|")}|boat|her)(?: in| ashore| to (?:beach|cove|shore))?(?: with ${LANDING_PARTIES})?(?: again)?|them|${LANDING_PARTIES})(?: (?:in|ashore)? ?(?:to|on to) (?:beach|cove|shore))?(?: (?:now|in now|off|away))?$|^(?:tell|order|get) (?:men|people|passengers|them) (?:to )?(?:get |go )?(?:in|into|in to) (?:boat|boats|cutter)$`);

/** "Get the passengers into the cutter", "have them get into the boat": down into her, and not away yet. */
const INTO_BOAT = new RegExp(`^(?:tell|order|get|have|bring|help|send) (${LANDING_PARTIES}|people|4) (?:to )?(?:get |go |climb )?(?:down )?(?:in|into|in to|aboard) (${Object.keys(BOAT_WORDS).join("|")}|boats?)(?: (?:now|early|at once))?$`);

/** The four as "the French": the passengers, and nobody of the enemy's (the user, 2026-12-30: "Unload the french shore party"). */
const theFrench = (said: string, ctx: ParseContext): string => (ctx.service ? said.replace(/\b(?:our )?french (?:(?:shore |landing )?party|passengers|guests|visitors|people|gentlemen)\b/g, "passengers") : said);

/** With her crew alone, the people for the shore left in the ship (before-light.ts): what stands after the rest of the order. */
const FOUR_SAID = "(?:(?:our )?(?:passengers|guests|visitors|gentlemen|count(?: and .+)?|4)|(?:shore |landing )?party|friends)";
const THE_FOUR = `(?:${FOUR_SAID}|(?:our |all )?(?:4 )?(?:french(?:men)?|comrades|french comrades|french party)|4 (?:passengers|guests|gentlemen|people|of them))`;
const CREW_ALONE = new RegExp(`(?:,? (?:and |but )?(?:without|leaving|leave|not|but not|not with|minus) (?:loading |taking |embarking )?(?:${THE_FOUR}|them)(?: (?:aboard|behind|here|on board|in ship|in her))*|,? (?:with )?(?:only |just )?(?:her |our |own |a |crew |an |and |with |of )*(?:crew|sailors|seamen|oarsmen|rowers|hands|men)(?:(?: and| with)?(?: an?| her)? officer)?(?: (?:only|alone|and nobody else|and no one else|and no passengers))|,? with (?:only|just|nobody but|no one but) (?:her |own |our |a )*(?:crew|sailors|seamen|oarsmen|rowers|hands|men)(?: and (?:an? |her )?officer)?)$`);
/** The four to stay in the ship, or to come up again, and nothing said of any boat (the user, 2026-12-31: "keep the four on the ship", "Do not load the four french onto the jolly boat"). */
const TO_BOAT = `(?: (?:in|into|in to|on|on to|onto|down|aboard|her|it|a|any|either|yet|now|tonight|till|until|i|say|so|light|shows|(?:${Object.keys(BOAT_WORDS).sort((a, b) => b.length - a.length).join("|")}|boats?)))*`;
const ON_SHIP = "(?: (?:stay|stays|staying|remain|to stay|to remain|aboard|on board|in ship|on ship|aboard ship|here|on deck|behind|back|where they are|as they are|out of (?:[a-z]+ )?boats?|for now|for present|yet|till later|a while|with us))+";
const KEEP_FOUR = new RegExp(`^(?:no |nay )?(?:(?:keep|leave|hold|have|let) (?:${THE_FOUR}|them)${ON_SHIP}|(?:don't|do not|never|not to) (?:load|embark|send|put|take|let|board|get|bring) ${THE_FOUR}${TO_BOAT}|(?:no|not|without|not with|but not|minus) ${THE_FOUR}${TO_BOAT}|(?:without|not) them${TO_BOAT}|${THE_FOUR} (?:are to |will |shall |must )?(?:stay|stays|remain)${ON_SHIP.replace(/\+$/, "*")}|(?:take|get|bring|have|fetch) ${THE_FOUR} (?:back )?(?:out|up|back)(?: (?:again|on deck|aboard|now))*)$`);
const ALL_BOATS = Object.keys(BOAT_WORDS).sort((a, b) => b.length - a.length).join("|");
const MAN_ALONE = new RegExp(`^(?:load|man|ready|prepare|fill|get ready|get|put|have|hoist out|lower|launch)(?: up)? (${ALL_BOATS}|boat)(?: (?:in|in to|into|water|ready|out|over|side|manned|loaded))*$`);
const SEND_ALONE = new RegExp(`^(?:send|have|get|order|let|take) (?:in )?(${ALL_BOATS}|boat|her)(?: (?:in|ashore|to|go|off|away|now|ahead|early|beach|shore|cove|and|wait|for|soldiers|men|royalists|them|there))*$`);

/** "Send the cutter in without the passengers", "load her with her crew only", "keep the passengers aboard". */
function readCrewAlone(said: string): DeckIntent | null {
  if (KEEP_FOUR.test(said)) return { kind: "embark", boat: "first-cutter", stay: true };
  const m = CREW_ALONE.exec(said);
  if (!m) return null;
  const rest = said.slice(0, m.index).trim(), man = MAN_ALONE.exec(rest), send = SEND_ALONE.exec(rest);
  if (man) return { kind: "embark", boat: BOAT_WORDS[man[1]!] ?? "first-cutter", crew: true };
  return send ? { kind: "take-off", boat: BOAT_WORDS[send[1]!] ?? "first-cutter", party: "soldiers", without: true } : null;
}

/** The four and the soldiers both to be thought of: an order that speaks of the four by any word, or of "them" that are to be put into a boat or landed out of one, is marked as theirs. One that speaks of a boat alone is not. */
function fourMeant(read: DeckIntent, said: string, ctx: ParseContext): DeckIntent {
  if (!ctx.soldiers || (read.kind !== "land" && read.kind !== "embark") || read.party || (read.kind === "embark" && (read.crew || read.stay))) return read;
  return /\b(?:them|count|gentlemen|guests|everyone|people|men|4)\b/.test(said) ? { ...read, party: "passengers" } : read;
}

function readLanding(said: string, service?: "land" | "take-off"): DeckIntent | null {
  let boat = "first-cutter";
  // "Send in the four", as the orders count them.
  said = said.replace(/^((?:land|send|send in|put|set|take|row|pull|get|load|embark|board|have|bring|unload|disembark) )(?:our )?4(?= (?:in|ashore|on shore|on beach|at|to|into|out|up|down|back|from|now|aboard)\b|$)/, "$1passengers");
  const sent = LANDING_BOAT.exec(said);
  if (sent) { boat = BOAT_WORDS[sent[1]!] ?? "first-cutter"; said = said.slice(sent[0].length); }
  const load = LOAD_BOAT.exec(said);
  if (load) return { kind: "embark", boat: BOAT_WORDS[load[1]!] ?? "first-cutter" };
  const down = DISEMBARK.exec(said);
  if (down) return { kind: "embark", boat: BOAT_WORDS[(down[2] ?? down[3] ?? down[5] ?? down[7])!] ?? "first-cutter", ...PARTY_SAID(down[1] ?? down[4] ?? down[6] ?? "them"), out: true };
  // Who commands her goes by the boat (`boatOfficerName`), and the answer names him.
  said = said.replace(/,? (?:with |and )?(?:mr|mister|lieutenant) \S+ (?:to command|to go in her|in command|commanding)(?: her)?$/, "");
  const inBoat = LANDING_IN.exec(said);
  if (inBoat) { boat = BOAT_WORDS[inBoat[1]!] ?? "first-cutter"; said = said.slice(0, inBoat.index); }
  const loaded = inBoat ? LOAD_PARTY.exec(said) : null;
  if (loaded && service === "take-off") return { kind: "take-off", boat, ...PARTY_SAID(loaded[1]!) };
  if (loaded) return { kind: "embark", boat, ...PARTY_SAID(loaded[1]!) };
  const embark = EMBARK_PARTY.exec(said);
  if (embark && (service === "land" || (!service && !said.startsWith("embark")))) return { kind: "embark", boat, ...PARTY_SAID(embark[1]!) };
  for (const [kind, frames] of [["land", LAND], ["take-off", TAKE_OFF]] as const) {
    for (const f of frames) {
      const m = f.exec(said);
      if (!m) continue;
      const party = /^(?:them|count\b.*|gentlemen|everyone)$/.test(m[1]!) ? undefined : m[1]!.replace(/^our /, "");
      const place = m[2] && !["beach", "shore"].includes(m[2]) ? m[2] : undefined;
      return { kind, boat, ...(party ? { party } : {}), ...(place ? { place } : {}) };
    }
  }
  return null;
}

/**
 * Taking a battery from the land side (batteries.md, model 8): "storm the battery", "take the battery by storm",
 * "land the party to take the battery", "send the boats to spike the guns", "send a party to blow up the battery".
 * A battery named by where it stands ("the battery on the point") is kept as said; destroying is said by destroy,
 * blow up, burst or wreck, else the guns are to be spiked. The landing place as said, matched on deck: "land the party
 * at the cove under the cape to take the battery" (21's play of the raid by night, 2026-12-18: read as landing
 * passengers until then). And recalling the party: "recall the party".
 */
const RAID_TARGET = "(?:(?:battery|fort)(?: (?:on|at) ([a-z]+(?: [a-z]+)?))?|gun (?:on|at) ([a-z]+(?: [a-z]+)?))";
const RAID_GUNS = `(?:${RAID_TARGET}|(?:their |its )?guns|(?:battery'?s?|fort'?s?) guns|guns of (?:battery|fort))`;
const RAID_WORK = "(take|carry|storm|capture|seize|spike|silence|destroy|blow up|burst|wreck)";
const RAID_PARTY = "(?:a |our |some )?(?:party|raiding party|landing party|men|boats|marines|seamen|hands)";
/** "From the land side", "from behind": the raid's way, said or not. */
const RAID_FROM = "(?: from (?:land side|landward|landward side|behind|rear))?";
const RAID_AT = "(?: (?:at|on|into|in at|in to) (?<place>(?:(?! and | to ).)+?))?";
const STORM = [
  new RegExp(`^(?:storm|carry|capture|assault|rush) ${RAID_TARGET}${RAID_FROM}$`),
  new RegExp(`^take ${RAID_TARGET} by storm$`),
  new RegExp(`^(?:land|send|put) ${RAID_PARTY}(?: ashore| in)?${RAID_AT}(?: ashore)? (?:to|and) ${RAID_WORK} ${RAID_GUNS}${RAID_FROM}$`),
];
const WITHDRAW = [
  /^(?:recall|withdraw|call back) (?:raiding |landing |shore )?party$/,
  /^call (?:raiding |landing |shore )?party back$/,
];

/** The fight handed to the first lieutenant while the captain lies below wounded (the-captain-wounded.md, W3). */
const DISCRETION = [
  /^fight (?:her|ship) (?:as you (?:see|think) fit|as you judge best|as you think best|yourself)$/,
  /^(?:use (?:your )?(?:own )?|at your )discretion$/,
  /^(?:you have|take) (?:ship|her|deck) and fight her$/,
  /^carry on fighting (?:her|ship)$/,
  /^fight on as you (?:see|think) fit$/,
];

/** A group at quarters as the captain names it (the-remedies.md): read back to the groups by remedies.ts. */
const RALLY_GROUP = "(?<to>bow guns|stern guns|after guns|aftermost guns|guns aft|forward guns|foremost guns|guns forward|guns in (?:the )?waist|waist guns|waist|forecastle guns|quarterdeck guns|carronades|sail trimmers|trimmers|marines)";
/** An officer as named in the order. */
const RALLY_WHO = "(?<who>(?:an? |the )?(?:officer|midshipman|mid|second lieutenant|lieutenant|gunner|boatswain|bosun)|mr [a-z]+|mister [a-z]+)";
const RALLY_OFFICER = [
  new RegExp(`^(?:send |order )?${RALLY_WHO} (?:go )?(?:to|into|among) (?:the )?${RALLY_GROUP}(?: (?:and|to) steady (?:them|men))?$`),
  new RegExp(`^(?:go |get )?(?:to|into|among) (?:the )?${RALLY_GROUP}(?: (?:and|to) steady (?:them|men))?$`),
  new RegExp(`^steady (?:the )?(?:men|people|crews?) (?:at|of) (?:the )?${RALLY_GROUP}$`),
  new RegExp(`^steady (?:the )?${RALLY_GROUP}$`),
  // T158: "have Mr Lisle steady the bow guns", "send an officer to steady the forward guns".
  new RegExp(`^(?:send|have|get|order|tell) ${RALLY_WHO} (?:to )?(?:go and |and )?steady (?:the )?(?:(?:men|people|crews?) (?:at|of) (?:the )?)?${RALLY_GROUP}$`),
];
/** T158: "put Mr Lisle forward at the guns", "send Mr Lisle forward": an officer sent forward or aft, to that third of the guns. */
const RALLY_SENT = new RegExp(`^(?:send|put|order|have|get) ${RALLY_WHO} (?<way>forward|aft)(?: (?:at|to|among|with) (?:the )?guns)?(?: (?:and|to) steady (?:them|the men|the people|the crews))?$`);
const RALLY_HATCHES = /^(?:lay|clap on|put on|close|cover|ship) (?:the )?(?:hatches|hatchway gratings|gratings)(?: on (?:the )?hatches)?$|^post (?:a )?guards? (?:at|on) (?:the )?hatch(?:way)?s$|^(?:sentries|guards?|midshipmen) (?:at|on) (?:the )?(?:hatches|hatchways|ladders)$|^gratings on (?:the )?hatches$|^(?:drive|beat|force|turn) (?:them|men|people|the men|the people) back(?: up)?(?: to (?:their |the )?(?:guns|quarters|stations))?$|^(?:stop|keep) (?:them|men|people|the men|the people) (?:from )?(?:running|going|leaving|bolting) below$/;
const RALLY_CHEER = /^give (?:them|men|people|us|her)?(?: a)? ?(?:cheer|huzza)$|^(?:3|three) cheers(?: for (?:the )?king)?$|^let (?:them|men|people) cheer$|^(?:cheer|huzza)(?: (?:men|them|lads))?$/;
const RALLY_COLOURS = /^nail (?:our |her )?colou?rs (?:to (?:the )?(?:mast|masthead)|up)$|^(?:our )?colou?rs (?:will )?stay(?: up| where they are)?$|^we(?:'ll| will|ll) (?:not|never) strike$|^(?:we )?never strike$/;

/** The captain's remedies for his people's nerve (the-remedies.md, K3). */
function readRally(said: string): DeckIntent | null {
  if (RALLY_HATCHES.test(said)) return { kind: "rally", how: "hatches" };
  if (RALLY_CHEER.test(said)) return { kind: "rally", how: "cheer" };
  if (RALLY_COLOURS.test(said)) return { kind: "rally", how: "colours" };
  for (const f of RALLY_OFFICER) {
    const m = f.exec(said);
    if (!m?.groups?.to) continue;
    const who = m.groups.who?.replace(/^(?:an?|the) /, "");
    const to = m.groups.to === "bow guns" ? "forward guns" : m.groups.to === "stern guns" ? "after guns" : m.groups.to;
    return { kind: "rally", how: "officer", to, ...(who ? { who } : {}) };
  }
  const sent = RALLY_SENT.exec(said);
  if (sent?.groups) {
    const who = sent.groups.who!.replace(/^(?:an?|the) /, "");
    return { kind: "rally", how: "officer", to: sent.groups.way === "aft" ? "after guns" : "forward guns", who };
  }
  return null;
}

/**
 * The landing left for tonight (T178 part 2): "come back tomorrow", "not tonight", "we'll try again tomorrow night". Read
 * from words with "the" dropped.
 */
const LEAD_IN = "(?:(?:no|yes|aye|very well) )?(?:(?:we(?: ?'?ll| will| shall)?|let ?'?s|i(?: ?'?ll| will)?) )?";
const TOMORROW = "(?:tomorrow(?: night| evening)?|another (?:night|day)|next night)";
const ANOTHER_NIGHT = [
  new RegExp(`^${LEAD_IN}(?:come|go|be) back(?: again)?(?: for them| in)? ${TOMORROW}$`),
  new RegExp(`^${LEAD_IN}(?:try|do|land|have another try|make another try)(?: (?:it|this|them|passengers))?(?: again)? (?:at )?${TOMORROW}$`),
  new RegExp(`^${LEAD_IN}(?:leave|put|put off|keep)(?: (?:it|this|them|landing|passengers))?(?: off)? (?:for|till|until|to) ${TOMORROW}$`),
  new RegExp(`^${LEAD_IN}(?:leave|give) (?:it|this|landing)(?: up| off)? (?:for )?tonight$`),
  new RegExp(`^${LEAD_IN}(?:stand|haul|lie) (?:off|out)(?: to sea)?(?: and)? (?:(?:till|until) |(?:come back|try again) )${TOMORROW}$`),
  /^(?:not tonight|no landing tonight|we won ?'?t land them tonight|we will not land them tonight|it(?: ?'?s| is) too rough tonight)$/,
];

/**
 * The day's business ended (T132; the user, 2027-01-01): go home, make for the rendezvous, let the rest go. Read from words with "the" dropped (`wordsOf`), before "make for
 * <a vessel>" can take "port" for her name.
 */
function readMakePort(said: string, ctx: ParseContext): DeckIntent | null {
  if (!goesHome(said)) return null;
  if (ctx.service) return null; // from the coast at night, home is out to sea (service-words.ts)
  // Working up's rendezvous is a mark on the sea to sail to: "make for the rendezvous" is the master's course there.
  if (/\brendezvous\b/.test(said) && ctx.marks.some((m) => m.id === "rendezvous")) return null;
  return { kind: "make-port" };
}

/** Who goes aloft with a glass (T133): an officer named or not, "someone". Read with "the" dropped. */
const ALOFT_WHO = "(?:mr [a-z]+ |(?:second )?lieutenant |master'?s mate |(?:a )?midshipman |(?:an )?officer |someone |somebody |a hand )?";
const ALOFT_TO = "(?:aloft|up aloft|(?:up )?(?:to|into) (?:mast ?head|masthead|crosstrees|cross trees|(?:main |fore )?(?:topmast )?cross ?trees|main ?top|maintop|fore ?top|foretop|tops?|crow'?s nest)|up (?:mainmast|mast|rigging|shrouds))";
const A_GLASS = "(?:a |my |your |his |good |day )?(?:spy ?glass|glass|telescope|spyglass)";
/** An officer sent aloft with a glass, and called down (T133, the-glass-far-off.md; intent `glass-aloft`). */
const GLASS_ALOFT = [
  new RegExp(`^(?:send |get |have )?${ALOFT_WHO}(?:to )?(?:take|carry|bring|get) ${A_GLASS} (?:up )?${ALOFT_TO}$`),
  new RegExp(`^(?:send|get|have) ${ALOFT_WHO}(?:go )?${ALOFT_TO} with ${A_GLASS}$`),
  new RegExp(`^${ALOFT_WHO}(?:go|get|lay|jump|run) ${ALOFT_TO} with ${A_GLASS}$`),
  new RegExp(`^(?:get |send )?${A_GLASS} ${ALOFT_TO}$`),
  new RegExp(`^(?:send|get|have|put) ${ALOFT_WHO}(?:up )?${ALOFT_TO} with ${A_GLASS}(?: on (?:her|them|it|that sail|strange sail|stranger))?$`),
];
const GLASS_DOWN = [
  new RegExp(`^(?:mr [a-z]+ )?come down(?: from (?:aloft|mast ?head|masthead|crosstrees|tops?))?(?: now)?$`),
  new RegExp(`^(?:call|bring|get|have) (?:mr [a-z]+|him|officer|lieutenant|(?:officer|lieutenant|man) aloft|glass) down(?: from (?:aloft|mast ?head|masthead))?$`),
];

function readGlassAloft(said: string): DeckIntent | null {
  if (GLASS_ALOFT.some((f) => f.test(said))) return { kind: "glass-aloft" };
  if (GLASS_DOWN.some((f) => f.test(said))) return { kind: "glass-aloft", down: true };
  return null;
}

/** The captain's own going aloft (T312; intent `go-aloft`): "I'll go aloft", "go aloft", and with a glass only where he says "I", for "take a glass aloft" is an officer's errand. Read with "the" dropped. */
const HIMSELF = "(?:i'?m |i am |i'?ll |i will |i shall |let me |i want to |i'?d like to |i mean to |i think i'?ll )";
const TO_SEE = "(?: (?:and|to|so i can) (?:have|take|see|look|get|watch)\\b.*)?";
const GO_ALOFT = [
  new RegExp(`^${HIMSELF}?(?:go|going|climb|climbing|head|heading|get) (?:back |up )*(?:${ALOFT_TO}|mast|mainmast|rigging|shrouds)(?: myself)?${TO_SEE}$`),
  new RegExp(`^${HIMSELF}(?:go|going|climb|climbing|get) (?:back |up )*${ALOFT_TO}(?: myself)? with ${A_GLASS}(?: myself)?${TO_SEE}$`),
  new RegExp(`^${HIMSELF}(?:take|taking|carry) ${A_GLASS} (?:up )?${ALOFT_TO}(?: myself)?${TO_SEE}$`),
];
const DOWN_MYSELF = new RegExp(`^${HIMSELF}(?:come|coming|go|going|climb|climbing|get) (?:back )?down(?: again)?(?: from (?:aloft|mast ?head|masthead|crosstrees|cross trees|tops?))?(?: now)?$`);
const DOWN_FROM_THERE = /^(?:come |go |climb |get |back )*down(?: again)?(?: from (?:aloft|mast ?head|masthead|crosstrees|cross trees|tops?))?(?: now)?$|^(?:go |come |get )?(?:back )?to deck$/;

function readGoAloft(said: string, aloft: boolean | undefined): DeckIntent | null {
  if (GO_ALOFT.some((f) => f.test(said))) return { kind: "go-aloft" };
  return DOWN_MYSELF.test(said) && (aloft || / from /.test(said)) || (aloft && DOWN_FROM_THERE.test(said)) ? { kind: "go-aloft", down: true } : null;
}

/** The officer aloft with a glass, from Jev's or the model's words (T133): called down when they say "down", "hull down"
 * (a ship far off) not counting. */
export function glassAloftValues(clause: string): DeckIntent {
  const said = clause.toLowerCase().trim();
  const lexed = readGlassAloft(said);
  if (lexed) return lexed;
  return /\bdown\b/.test(said.replace(/\bhull down\b/g, "")) ? { kind: "glass-aloft", down: true } : { kind: "glass-aloft" };
}

/** The people, as the captain names them for a disguise. */
const PEOPLE = "(?:the )?(?:people|hands|men|crew|ship's company|lads|watch below)";
/** Disguise under false colours (T120; the-merchant-masters.md, "Disguise"). Read from words with "the" dropped (`wordsOf`). */
const DISGUISE: [DisguiseHow, RegExp][] = [
  ["wave", new RegExp(`^(?:have |let |get |set |tell )?${PEOPLE} (?:to )?(?:(?:line (?:the )?rail|go to (?:the )?rail) and )?(?:wave|caper)\\b.*$|^(?:line (?:the )?rail and )?(?:wave|waving) (?:and cheer|your hats|their hats|hats|to them|at them|to her|at her)\\b.*$|^wave and caper\\b.*$|^(?:have them|let them) (?:wave|caper)\\b.*$|^cheer (?:them|her) as (?:a )?friends?$|^give (?:them|her|people) another cheer$|^cheer (?:them|her) again$|^(?:have |let |get )?${PEOPLE} (?:give (?:her|them) a cheer|cheer (?:her|them))$`)],
  ["below", new RegExp(`^(?:send|get|order|keep|put) ${PEOPLE} (?:down )?below(?: but (?:a dozen|twelve)(?: hands| men)?)?(?: (?:out of sight|to hide them))?$|^all (?:hands|(?:the )?people|(?:the )?men) below but (?:a dozen|twelve)(?: hands| men)?$|^hide ${PEOPLE}(?: below)?$|^(?:clear|empty) (?:the )?decks? of (?:people|men|hands)$`)],
  ["up", new RegExp(`^(?:up|bring up) ${PEOPLE}$|^bring ${PEOPLE} (?:up|on deck|back on deck)$|^${PEOPLE} (?:up|on deck) again$|^that ?ll do lads$|^stop (?:the )?(?:waving|cheering|capering)$|^(?:enough|belay the) (?:waving|cheering|capering)$`)],
  ["end", new RegExp(`^(?:belay|drop|end|stop|enough of) (?:the )?(?:disguise|masquerade|play acting|play\\s?act|pretence|pretense|act)$|^no more (?:disguise|masquerade|play acting)$`)],
  ["hail-french", new RegExp(`^(?:have |let |get )?(?:mr [a-z]+ |(?:the )?(?:second )?lieutenant |someone |somebody )?(?:hail|speak to|answer|talk to|call to|call out to) (?:her|them|[a-z' ]+|[a-z' ]+) in french$|^hail (?:her|them) en francais$`)],
  ["slack", new RegExp(`^(?:look|sail|handle her|act) like (?:a )?(?:slack ship|slovenly ship|merchantman|merchant(?: ship)?|coaster|trader)$|^make (?:her|us|(?:the )?ship) look like (?:a )?(?:slack ship|merchantman|merchant(?: ship)?|coaster|trader)$|^(?:a )?slack ship$|^sail (?:her )?(?:sloppily|slovenly|carelessly|like a lubber)$`)],
];
type DisguiseHow = Extract<DeckIntent, { kind: "disguise" }>["how"];

function readDisguise(said: string): DeckIntent | null {
  for (const [how, f] of DISGUISE) if (f.test(said)) return { kind: "disguise", how };
  return null;
}

/** "Put the carronade in the launch", "take the carronade out of her bow" (T292). A boat must be named: the ship's own guns are carronades. */
const BOAT_GUN = "(?:a |her |our |boat )?(?:12 (?:pounder|pdr) )?(?:carronade|smasher|gun)(?: and (?:its|her) slide)?";
const GUN_BOAT = `(?<boat>${Object.keys(BOAT_WORDS).join("|")})`;
const GUN_IN = [
  new RegExp(`^(?:put|ship|mount|fit|get|hoist|rig|sway|place|set|lower|load)(?: up)? ${BOAT_GUN} (?:in|into|in to|on|aboard)(?: bows? of)? ${GUN_BOAT}(?:'s)?(?: bows?)?(?: up)?$`),
  new RegExp(`^(?:arm|fit|rig|load) ${GUN_BOAT} with ${BOAT_GUN}$`),
  new RegExp(`^(?:give|let) ${GUN_BOAT} (?:have )?${BOAT_GUN}$`),
  new RegExp(`^(?:ship|mount|fit|rig) ${GUN_BOAT}'s (?:12 (?:pounder|pdr) )?(?:carronade|gun)$`),
];
const GUN_OUT = [
  new RegExp(`^(?:take|get|hoist|sway|lift|remove|unship)(?: out)? ${BOAT_GUN}(?: out)?(?: back)? (?:of|from|out of)(?: bows? of)? ${GUN_BOAT}(?:'s)?(?: bows?)?$`),
  new RegExp(`^(?:unship|dismount|remove|strike) ${GUN_BOAT}'s (?:12 (?:pounder|pdr) )?(?:carronade|gun)$`),
];
function readBoatGun(said: string): DeckIntent | null {
  for (const [out, frames] of [[false, GUN_IN], [true, GUN_OUT]] as const) for (const f of frames) {
    const m = f.exec(said);
    if (m) return { kind: "boat-gun", boat: BOAT_WORDS[m.groups!.boat!]!, ...(out ? { out: true as const } : {}) };
  }
  return null;
}

function readRaid(said: string): DeckIntent | null {
  const gun = readBoatGun(said);
  if (gun) return gun;
  if (DISCRETION.some((f) => f.test(said))) return { kind: "discretion" };
  const disguise = readDisguise(said);
  if (disguise) return disguise;
  const rally = readRally(said);
  if (rally) return rally;
  if (WITHDRAW.some((f) => f.test(said))) return { kind: "withdraw" };
  // Royalists named (the-royalists.md, R4): the order read without them, and how many of them go.
  const men = royalistsIn(said), order = men && readRaid(men.rest);
  if (men) return order?.kind === "storm" ? { ...order, royalists: men.of } : null;
  for (const f of STORM) {
    const m = f.exec(said);
    if (!m) continue;
    const place = m.groups?.place;
    const groups = m.slice(1).filter((x) => x !== undefined && x !== place);
    const verb = groups.find((x) => /^(?:take|carry|storm|capture|seize|spike|silence|destroy|blow up|burst|wreck)$/.test(x));
    const where = groups.find((x) => x !== verb);
    const battery = where ? `battery on ${where}` : undefined;
    const destroy = !!verb && /^(?:destroy|blow up|burst|wreck)$/.test(verb);
    return { kind: "storm", ...(battery ? { battery } : {}), ...(destroy ? { work: "destroy" as const } : {}), ...(place ? { place } : {}) };
  }
  return null;
}

/** Who comes across in her boat, or what she sends. */
const HER_PEOPLE = "(?:her|a|his|their|the|your|its) (?:boat|captain|master|skipper|papers)";
/**
 * Hailing a struck vessel to send her own boat (T62): "hail the Vigilante to send her boat", "order her to send her
 * captain across", "have her send a boat", "tell the Sainte-Anne to send her boat over with her master and his
 * papers", "hail her for her boat". The vessel named, or "her" for the one struck.
 */
function readHailBoat(said: string, ctx: ParseContext): DeckIntent | null {
  // "Hail the Deux Frères and order her to strike" (T155, item 5): a summons to strike.
  const strike = /^(?:hail|order|tell|summon|call on|bid|call upon) (.+?) (?:and )?(?:(?:order|tell|bid|summon|call on) (?:her|them|him) )?(?:to )?(?:strike|surrender|yield|haul down (?:her|their|his) colou?rs|strike (?:her|their|his) colou?rs)$/.exec(said);
  if (strike) {
    const target = readTarget(strike[1]!, ctx);
    if (target === null || BOAT_IDS.has(target) || ctx.ours?.boats.includes(target)) return null;
    return target === "her" ? { kind: "hail-boat", strike: true } : { kind: "hail-boat", vessel: target, strike: true };
  }
  const m = new RegExp(`^(?:hail|order|tell|have|get|bid|call on) (.+?) (?:to )?send (?:over |across )?${HER_PEOPLE}(?: .*)?$`).exec(said)
    ?? new RegExp(`^hail (.+?) for ${HER_PEOPLE}$`).exec(said);
  if (!m) return null;
  const name = m[1]!;
  if (name in POSSESS_BOATS && !HER.has(name)) return null;
  const target = readTarget(name, ctx);
  if (target === null || BOAT_IDS.has(target) || ctx.ours?.boats.includes(target)) return null;
  return target === "her" ? { kind: "hail-boat" } : { kind: "hail-boat", vessel: target };
}

/** A vessel's name as the captain said it, without "the" or her kind ("the ship belle poule" is "belle poule"); null if the words are no name. */
export function unknownName(words: string): string | null {
  const name = afterKind(words).replace(/^(?:the|that|this) /, "");
  if (!/^[a-z][a-z'-]*(?: [a-z][a-z'-]*){0,3}$/.test(name) || HER.has(name) || name in POSSESS_BOATS || /\b(?:her|them|it|boat|boats|ship|vessel)$/.test(name)) return null;
  return name;
}

const WARN_VERBS = new Set(["fire", "put", "send"]);
/** "Give her a warning shot", "give the Deux Frères a shot across her bows" (UAT, 2026-12-11). */
const GIVE_WARNING = /^give (.+?) (?:a |one )?(?:warning (?:shot|gun)|(?:shot|gun) (?:across|over) (?:her |the |his )?bows?)$/;

/**
 * A warning shot (the-convoy-and-the-summons.md, 3): "fire a warning shot at the hoy", "a warning shot",
 * "fire a shot across her bows", "put a shot across the hoy's bows", "fire across the bows of the hoy",
 * "a shot ahead of the hoy". A shot "at" a vessel is a warning only when the word is said.
 */
function readWarning(words: string[], ctx: ParseContext): DeckIntent | null {
  // "Another shot across her bows", "fire another warning shot", "... again" (playtest 2026-12-11).
  words = words.map((x) => (x === "another" ? "a" : x));
  if (words.length > 1 && words[words.length - 1] === "again") words = words.slice(0, -1);
  if (words[0] === "a" && (words[1] === "shot" || words[1] === "warning")) words = ["fire", ...words];
  const given = GIVE_WARNING.exec(words.join(" "));
  if (given) {
    const target = readTarget(given[1]!, ctx);
    if (target === null) return null;
    return target === "her" ? { kind: "fire", how: "warning" } : { kind: "fire", how: "warning", target };
  }
  let w = words;
  if (WARN_VERBS.has(w[0]!)) w = w.slice(1);
  if (w[0] === "a" || w[0] === "one") w = w.slice(1);
  const warned = w[0] === "warning";
  if (warned) w = w.slice(1);
  if (w[0] === "shot" || w[0] === "gun" || w[0] === "round") w = w.slice(1);
  else if (warned || !WARN_VERBS.has(words[0]!)) return null;
  const s = w.join(" ");
  let name: string | null = null, across = false, m: RegExpExecArray | null;
  if (s === "") name = null;
  else if ((m = /^(?:at|on|to|towards) (.+)$/.exec(s))) name = m[1]!;
  // Across or over her bows, or her bow (UAT, 2026-12-11: "put a shot over deux freres bow").
  else if ((m = /^(?:across|over) bows? of (.+)$/.exec(s)) || (m = /^ahead of (.+)$/.exec(s)) || (m = /^(?:across|over) (.+?)(?:'s)? bows?$/.exec(s))) { name = m[1]!; across = true; }
  else return null;
  if (!warned && !across) return null;
  if (name === null) return { kind: "fire", how: "warning" };
  const target = readTarget(name, ctx);
  if (target === null) return null;
  return target === "her" ? { kind: "fire", how: "warning" } : { kind: "fire", how: "warning", target };
}

/**
 * "fire as they bear", "fire on the cask as they bear", "fire the great guns as they bear", "open fire",
 * "fire at her", "fire the starboard broadside", "fire a broadside at the hoy", "give her a broadside".
 */
/**
 * Free fire and its range (T96 item 4, the user's UAT of the first command): "fire as they bear on any enemy", "free fire",
 * "fire only within effective range", "hold your fire till she is within effective range". The words for any enemy and for
 * the range are taken out, and what is left must be an order to fire as they bear (or "fire" alone).
 */
const ANY_ENEMY = / (?:on|at|upon|into) (?:any|every|each|whatever|any other) (?:enemy|enemies|enemy ship|enemy vessel|french ship|french vessel|frenchman|ship|vessel|sail)(?: (?:that|which) bears?| bears?| as (?:she|they) bears?)?(?= |$)/;
const EFFECTIVE = / (?:only )?(?:within|inside|in|at) (?:effective|good|killing) range(?: only)?(?= |$)| (?:but )?(?:not|never) (?:beyond|outside|past) (?:effective|good) range(?= |$)/;
const AS_BEARS_ALONE = /^(?:fire|open fire|fire at will|fire as they bear|fire as she bears|fire as the guns bear|open fire as they bear|commence firing|only fire|fire only)$/;
function readFreeFire(words: string[], ctx: ParseContext): DeckIntent | null {
  let said = ` ${words.join(" ")}`;
  if (/^ free fire$| fire at will on (?:any|every) enemy$/.test(said)) return { kind: "fire", how: "as-they-bear", any: true };
  if (/^ (?:hold|hold your|reserve your|reserve) fire (?:till|until) (?:she is |she's |we are |we're |they are |she comes )?(?:within|inside|in) (?:effective|good) range$/.test(said)) return { kind: "fire", how: "as-they-bear", within: "effective" };
  const any = ANY_ENEMY.test(said), within = EFFECTIVE.test(said);
  if (!any && !within) return null;
  said = said.replace(ANY_ENEMY, "").replace(EFFECTIVE, "").trim();
  const flags = { ...(any ? { any: true as const } : {}), ...(within ? { within: "effective" as const } : {}) };
  if (AS_BEARS_ALONE.test(said)) return { kind: "fire", how: "as-they-bear", ...flags };
  // "Fire on the Vigilante as they bear within effective range": the target too, not with any enemy.
  const rest = readFire(said.split(" "), ctx);
  if (rest?.kind !== "fire" || rest.how !== "as-they-bear" || (any && rest.target)) return null;
  return { ...rest, ...flags };
}

/**
 * Firing by broadsides, the standing order (T107, the user): "fire by broadsides", "hold your fire for a broadside",
 * "fire broadsides as they are ready". One broadside fired once ("fire a broadside", "fire the starboard broadside") is
 * not this.
 */
export const BY_BROADSIDES = /^(?:fire|firing|we will fire|we'll fire) (?:by|in) (?:full )?broadsides?$|^(?:hold|hold your|hold our|hold the|reserve your|reserve the) (?:fire|guns) (?:for|till|until) (?:a |the |each |every |full )?(?:full )?broadsides?(?: (?:is|are) ready)?$|^fire (?:full )?broadsides(?: (?:as|when) (?:they are|they're|the guns are|each is|it is|it's) ready)?$|^fire (?:each|every) broadside (?:as|when) (?:it is|it's|they are|the guns are) ready$|^(?:keep|go on|carry on|continue) (?:firing|to fire) (?:by |in )?(?:full )?broadsides$/;

/**
 * A broadside held for the captain's word (T130, 3; the user: "load for a broadside but hold on captain's orders"):
 * "stand by to fire a broadside", "hold your fire till I give the word", "on my word", "load and hold". "Stand by" is
 * the period's word for being ready to act at an order ("stand by to anchor", anchors.md); its use for the guns is an
 * inference, as is "on my word". "Hold your fire" alone is cease firing; "hold your fire for a broadside" is firing by
 * broadsides (T107).
 */
export const HELD_FOR_WORD = new RegExp([
  "^stand by(?: to fire| for)? (?:a |the |your |our )?(?:full )?broadside$",
  "^stand by to fire$",
  "^stand by (?:your |our )?guns$",
  "^(?:hold|hold your|hold our|hold the) (?:fire|guns|broadside) (?:till|until|for) (?:i give (?:my |you |the )?(?:word|order)|i say(?: so)?|my (?:word|order|command))$",
  "^(?:fire )?on my (?:word|order|command)$",
  "^load(?: and)? (?:run out )?(?:and )?(?:hold|wait for my (?:word|order|command))(?: to fire)?$",
  "^wait for my (?:word|order|command)(?: to fire)?$",
].join("|"));
/** The word of command to fire, alone (T130). */
/** A bare "fire", in any of its words. */
export const FIRE_WORD = /^(?:fire|fire now|now fire|give fire|let (?:them|her|him) have it|give it (?:to )?(?:them|her|him)|give (?:them|her|him) it)$/;

function readFire(words: string[], ctx: ParseContext): DeckIntent | null {
  const said = words.join(" ");
  if (CEASE_WORDS.includes(said)) return { kind: "cease-fire" };
  if (BY_BROADSIDES.test(said)) return { kind: "fire", how: "by-broadside" };
  if (HELD_FOR_WORD.test(said)) return { kind: "fire", how: "held" };
  // The word itself (Falconer's eighth word of command, gunnery.md 5.1), with the guns held for it: a broadside now, on
  // the side she lies on. Else a bare "fire" is asked which (fixture group fire-which).
  if (ctx.heldForWord && FIRE_WORD.test(said)) return { kind: "fire", how: "broadside" };
  // "Fire by broadsides at the Vigilante": the standing order with the vessel the guns are laid on (the agent's UAT, 2026-12-19).
  const at = / (?:at|on|into) (?!(?:it|they|them|the guns)\b)(.+)$/.exec(said);
  if (at && BY_BROADSIDES.test(said.slice(0, at.index).replace(/ broadside$/, " broadsides"))) {
    const target = readTarget(at[1]!, ctx);
    if (target && target !== "her") return { kind: "fire", how: "by-broadside", target };
    if (target === "her") return { kind: "fire", how: "by-broadside" };
  }
  const free = readFreeFire(words, ctx);
  if (free) return free;
  // "Sweep her decks", "fire into her waist", "fire at her people": laid for her decks.
  if (words[0] === "sweep" || words[0] === "fire") {
    const rest = words.slice(1).filter((w) => w !== "at" && w !== "into" && w !== "her" && w !== "the" && w !== "on" && w !== "with" && w !== "guns");
    if (rest.length === 1 && DECK_AIM_WORDS.has(rest[0]!)) return { kind: "aim", aim: "decks" };
    // "Fire at her rigging", "fire into her hull" (T247): where the guns are laid, as "aim at her rigging" is; nobody answers to such a name.
    if (words[0] === "fire" && rest.length === 1 && words.length > 2 && rest[0] !== "high" && rest[0] !== "low" && AIM_WORDS[rest[0]!]) return { kind: "aim", aim: AIM_WORDS[rest[0]!]! };
    if (words[0] === "sweep") return null;
  }
  if (words[0] === "aim" || words[0] === "point") {
    const rest = words.slice(1).filter((w) => w !== "at" && w !== "for" && w !== "her" && w !== "your" && w !== "guns");
    return rest.length === 1 && AIM_WORDS[rest[0]!] ? { kind: "aim", aim: AIM_WORDS[rest[0]!]! } : null;
  }
  let rest: string[];
  let given: string | null = null; // the target, after "give"
  if (words[0] === "fire") rest = words.slice(1);
  // "Engage the Vigilante", "attack her" (ticket T6, the user 2026-12-11): fire at will, closing to gun range on her quarter first.
  else if (words[0] === "engage" || words[0] === "attack") {
    const said = words.slice(1).join(" ");
    if (said === "" || /^(?:the )?enem(?:y|ies)$/.test(said) || HER_WORDS.includes(said)) return { kind: "fire", how: "engage" };
    const target = readTarget(said, ctx);
    if (target === null) return null;
    return target === "her" ? { kind: "fire", how: "engage" } : { kind: "fire", how: "engage", target };
  }
  else if (words[0] === "open" && words[1] === "fire") rest = words.slice(2);
  else if (words[0] === "commence" && words[1] === "firing") rest = words.slice(2);
  else if (words[0] === "give") {
    // "give her a broadside", "give the hoy the starboard broadside": the vessel, then the broadside.
    const at = words.findIndex((w, i) => i > 0 && (w === "a" || w === "broadside" || GUN_SIDES[w] !== undefined));
    if (at < 2) return null;
    given = words.slice(1, at).join(" ");
    rest = words.slice(at);
    if (!rest.includes("broadside")) return null;
  } else return null;
  // "Fire high", "fire low": where the guns are laid (playtest 2026-12-11).
  if (words[0] === "fire" && rest.length === 1 && (rest[0] === "high" || rest[0] === "low")) return { kind: "aim", aim: AIM_WORDS[rest[0]]! };
  // "Fire the bow chasers" (ticket T14): the chase guns alone, as they bear; the broadside holds.
  const chaseSaid = rest.join(" ");
  const chase = /^(?:with )?(?:the |our )?(?:(bow|stern) chasers?|(bow|stern) guns|chasers|chase guns)(?: as they bear)?(?: (?:at|on|upon|into) (.+?))?(?: as they bear)?$/.exec(chaseSaid);
  const chaseOn = /^(?:at|on|upon|into) (.+?) with (?:the |our )?(?:(bow|stern) chasers?|(bow|stern) guns|chasers|chase guns)$/.exec(chaseSaid);
  if (chase || chaseOn) {
    const port = (chase ? chase[1] ?? chase[2] : chaseOn![2] ?? chaseOn![3]) as "bow" | "stern" | undefined;
    const name = chase ? chase[3] : chaseOn![1];
    const at = name === undefined ? null : readTarget(name, ctx);
    if (name !== undefined && at === null) return null;
    return { kind: "fire", how: "chasers", ...(port ? { port } : {}), ...(at && at !== "her" ? { target: at } : {}) };
  }
  // "Fire at will", "fire when ready": as they bear (playtest 2026-12-11).
  if (/^(?:at will|when ready|when you are ready)$/.test(rest.join(" ")) && given === null) return { kind: "fire", how: "as-they-bear" };
  // The target: after "on", "at", "upon" or "into", up to "as" or the end.
  let target: string | "her" | null = given === null ? null : readTarget(given, ctx);
  if (given !== null && target === null) return null;
  const on = rest.findIndex((w) => w === "on" || w === "at" || w === "upon" || w === "into");
  if (on >= 0) {
    if (target !== null) return null;
    const end = rest.indexOf("as", on);
    const name = rest.slice(on + 1, end < 0 ? undefined : end).join(" ");
    target = readTarget(name, ctx);
    if (target === null) return null;
    rest = [...rest.slice(0, on), ...(end < 0 ? [] : rest.slice(end))];
  }
  rest = rest.filter((w) => !GUN_FILL.has(w));
  const side = takeSide(rest);
  takeGuns(rest, false); // "broadside" is the order here, not the guns' name
  if (rest[0] === "a") rest.shift();
  const sideAfter = side ?? takeSide(rest);
  const named = target && target !== "her" ? { target } : {};
  const tail = rest.join(" ");
  if (tail === "broadside") return withSide({ kind: "fire" as const, how: "broadside" as const, ...named }, sideAfter);
  // "Fire the larboard battery", "fire the starboard guns": that side's broadside (playtest 2026-12-11).
  if (tail === "" && words[0] === "fire" && sideAfter && words.some((w) => GUN_NOUNS.has(w))) return withSide({ kind: "fire" as const, how: "broadside" as const, ...named }, sideAfter);
  // Firing at will: "as they bear", or with no words left once a target or "open fire" has been said.
  const opened = words[0] !== "fire" || target !== null;
  // A side named ("fire the starboard guns as they bear") adds nothing: the guns that bear are the ones that fire.
  if (AS_THEY_BEAR.test(tail) || (tail === "" && opened)) return { kind: "fire", how: "as-they-bear", ...named };
  return null;
}

// ---- The question to the watch ----

/**
 * The captain's question to the watch about a vessel (docs/design/the-watch-on-vessels.md, V3),
 * with `*` where her name goes. No order: it is answered at once and changes nothing.
 */
const MAKE_OF_FRAMES = ["how is * firing", "what is * firing", "what is * firing at", "what is * shooting at", "what is * firing with", "what shot is * firing", "what is * aiming at", "what do you make of *", "what do you make *", "what make you of *", "how does * bear", "how bears *", "where is *", "where away is *",
  "where away *", "what is * doing", "what is * about", "how does * head", "how is * heading", "what is * steering", "what course is * steering", "how fast is *",
  "how fast is * going", "what speed is * making", "what is * making", "what is *'s course", "what is *'s speed", "what is *'s course and speed", "*'s course and speed",
  "* course and speed", "course and speed of *",
  // Playtest 2026-12-11: her range and bearing, and how she does.
  "how far is *", "how far off is *", "how far away is *", "how far is * off", "how far is * from us", "range to *", "range of *", "what is range to *",
  "what is range of *", "bearing of *", "what is bearing of *", "bearing and range of *", "range and bearing of *", "how is *", "what of *", "is * damaged",
  "how does * look", "what ship is *", "what is *", "what vessel is *", "who is *",
  // Jev-only (T148): the journals' "what about Vigilante" and "what distance is the new sail?".
  "what about *", "what distance is *", "what distance is * off", "what distance off is *",
  // The play of seed 27205 (T96 item 4): her range asked in the fight; with no name, the vessel in hand.
  "what range is * at", "what range is *", "what is *'s range", "*'s range", "what is range", "what is distance", "range", "distance"];
/** What sail she carries (T27): the master's answer with what she is under. */
const SAIL_OF_FRAMES = ["what sail is * carrying", "what sails is * carrying", "what sail is * under", "what sail has * set", "what sails has * set",
  "what sail has * got set", "what canvas is * carrying", "what canvas has * set", "what sail does * carry", "what sail is * showing"];
const FLAG_OF_FRAMES = ["flag", "colours", "colors", "ensign"].flatMap((w) => [`what ${w} is * flying`, `what ${w} is * showing`, `what ${w} is * wearing`, `what ${w} does * fly`, `what ${w} does * show`, `what is * 's ${w}`.replace("* 's", "*'s"), `what ${w} has * up`]);
/** A vessel bid to show what she is (found in play, 2026-12-30): what she shows is told, and what we have to ask it with. */
const SHOW_FLAG_FRAMES = ["flag", "colours", "colors", "ensign"].flatMap((w) => ["ask", "order", "tell", "get", "make", "have", "bid", "signal", "call on"].flatMap((v) => ["show", "hoist", "display", "fly"].flatMap((d) => ["her", "his", "their"].flatMap((h) => [`${v} * to ${d} ${h} ${w}`, `${v} * ${d} ${h} ${w}`]))));
/** Hailed, and nothing said of what for. */
const HAIL_FRAMES = ["hail *", "give * a hail", "speak *", "speak to *", "speak with *", "call to *"];
const BARE_HAIL = /^(?:(?:hail|speak|speak to|speak with|call to) (?:her|them|him|vessel|ship|stranger|that (?:sail|ship|vessel))|give (?:her|them|him) a hail)$/;
const SHOW_FLAG = /^(?:ask|order|tell|get|make|have|bid|signal|call on) (?:her|them|him) (?:to )?(?:show|hoist|display|fly) (?:her|his|their) (?:flag|colou?rs|ensign)$/;
/** "Her", when one vessel is the matter in hand. */
const HER_WORDS = ["her", "she", "that vessel", "vessel", "that sail", "the sail", "that ship", "that", "the stranger"];

/** Every mark the captain can name, by each of its names. */
function markNames(ctx: ParseContext): Record<string, string> {
  const names: Record<string, string> = {};
  for (const m of ctx.marks) for (const n of [m.name, ...m.aliases]) names[n.toLowerCase().replace(/^the /, "")] = m.id;
  return names;
}

/** The vessels the watch knows by name: from the context's watch, else the vessels in sight. */
function watchNames(ctx: ParseContext): Record<string, string> {
  if (ctx.watch) return ctx.watch.names;
  const names: Record<string, string> = {};
  for (const id of ctx.vessels ?? []) {
    const m = ctx.marks.find((x) => x.id === id);
    if (m) for (const n of [m.name, ...m.aliases]) names[n.toLowerCase().replace(/^the /, "")] = id;
  }
  return names;
}

/**
 * "what do you make of the hoy" → the hoy's id, if the words fit a frame and name a vessel the watch
 * knows, or a mark the captain can name (a buoy, in sight or lost: the master gives its bearing and
 * range as best he has them), or "her", when one vessel is in hand.
 */
function readMakeOf(text: string, ctx: ParseContext, frames: readonly string[] = MAKE_OF_FRAMES, sighted = true): string | null {
  const said = wordsOf(text.replace(/\bwhat's\b/g, "what is").replace(/\bwhere's\b/g, "where is").replace(/\bhow's\b/g, "how is")).join(" ");
  // A place ashore is asked after by "where is" (lexicon.ts), not as a vessel is.
  const names = { ...markNames({ ...ctx, marks: ctx.marks.filter((m) => !m.place) }), ...watchNames(ctx) };
  const her = (ctx.watch ? ctx.watch.her : herVessel(ctx)) ?? (sighted ? ctx.sighted : undefined);
  for (const f of frames) {
    // A frame with no name in it ("what is the range?") is asked of the vessel in hand alone.
    // The names are put in plain words only when what was said fits the frame round them: every line comes through here.
    const star = f.indexOf("*"), before = f.slice(0, star), after = f.slice(star + 1);
    if (star >= 0 && said.length >= before.length + after.length && said.startsWith(before) && said.endsWith(after)) {
      const named = said.slice(before.length, said.length - after.length);
      for (const [name, id] of Object.entries(names)) if (normalise(name).text.replace(/^the /, "") === named) return id;
    }
    if (her) for (const w of HER_WORDS) if (f.replace("*'s", w === "her" ? "her" : `${w}'s`).replace("*", w) === said) return her;
  }
  return null;
}

// ---- The sails by hand ----

/** "shiver the main topsail", "back the mizzen topsail", "back the main and mizzen topsails", "fill the sails", "shiver the topsails", "spill", "lay all aback". */
function readTrim(all: string[]): DeckIntent | null {
  // "At once", after an order to back or to stop her.
  const tail = AT_ONCE.find((t) => all.length > t.split(" ").length && all.join(" ").endsWith(` ${t}`));
  const words = tail ? all.slice(0, -tail.split(" ").length) : all;
  const hurry = tail ? { atOnce: true } : {};
  if (STOP_WORDS.includes(words.join(" "))) return { kind: "trim-sail", work: "stop", ...hurry };
  if (tail && words[0] !== "back") return null;
  const [verb, ...rest] = words;
  const after = rest.join(" ");
  if ((verb === "spill" || verb === "shiver") && (EVERY_SAIL.includes(after) || (verb === "spill" && !rest.length))) return { kind: "trim-sail", work: "spill" };
  if (verb !== "shiver" && verb !== "fill" && verb !== "back") return null;
  if (verb === "fill" && EVERY_SAIL.includes(after)) return { kind: "trim-sail", work: "fill" };
  if (verb === "back" && AFTER_WORDS.includes(after)) return { kind: "trim-sail", work: "back", groups: AFTER_YARDS, ...hurry };
  if (TOPSAILS_WORDS.includes(after)) return { kind: "trim-sail", work: verb, groups: TOPSAILS, ...hurry };
  // "Back the mainsail": the main topsail aback with the mainsail hauled up, as the period meant by it.
  if (verb === "back" && (after === "mainsail" || after === "main sail")) return { kind: "trim-sail", work: "back", groups: ["main"], ...hurry };
  // The masts named, one or several ("the main and mizzen"), then the sail's or the yard's word.
  const named: ShiverGroup[] = [];
  let i = 0;
  for (; i < rest.length; i++) {
    const g = SHIVER_GROUPS.find((x) => rest[i] === x);
    if (g) { if (!named.includes(g)) named.push(g); } else if (rest[i] !== "and" || !named.length) break;
  }
  if (!named.length || rest[i - 1] === "and") return null;
  if (!YARD_WORDS.includes(rest.slice(i).join(" "))) return null;
  if (named.length > 1 && verb !== "back") return null; // several masts at a word are backed; shivered and filled one at a time, or all
  if (verb === "back" && named.includes("spanker")) return null;
  if (named.length === 1 && !["", "topsail", "top sail", "yards", "yard", "sail", "topsail yard"].includes(rest.slice(i).join(" "))) return null;
  return { kind: "trim-sail", work: verb, groups: SHIVER_GROUPS.filter((g) => named.includes(g)), ...hurry };
}

// ---- A gun to leeward or to windward (the-convoy-orders.md, 6) ----

const GUN_SIDE: Record<string, "leeward" | "windward"> = { leeward: "leeward", lee: "leeward", windward: "windward", weather: "windward" };
const GUN_FRAMES: RegExp[] = [
  /^(?:fire |give (?:her|them) |let off )?(?:a |one )?(?:signal |saluting )?(?:gun|salute) (?:to |on the |from the )?(leeward|lee|windward|weather)(?: side)?(?: as a friend)?$/,
  /^(?:fire |give (?:her|them) )?(?:a |one )?(lee|leeward|weather|windward) gun$/,
];
/**
 * "Fire a gun with the recall", "a gun to call the cutter back", "fire a gun to draw her attention" (T147, 6, the user's
 * choice): a gun to draw our boat's eye to our signal, fired to windward; she takes it as the recall if she can see us.
 */
const GUN_WITH_SIGNAL: RegExp[] = [
  /^(?:fire |give (?:her|them) )?(?:a |one )?(?:signal )?gun (?:with|for) (?:our |my )?(?:recall|signal|hoist)$/,
  /^(?:fire )?(?:a |one )?(?:signal )?gun to draw (?:her|their|(?:cutter|jolly boat|launch|pinnace|barge|boat)(?: ?'?s)?) (?:attention|eye)(?: to (?:our )?(?:recall|signal))?$/,
];

/**
 * "Yaw", "yaw to bring the guns to bear on the brig", "yaw and fire on her" (T97): the master yaws her until the vessel is
 * abeam, the guns firing as they bear, and comes back. With no vessel named, or "her", the one the guns are laid on.
 */
const YAW_FRAME = /^yaw(?: her| the ship)?(?: (?:to|and) (?:fire|give (?:her|him) (?:a |our )?broadside|bring (?:the |our )?(?:(?:starboard|larboard|port) )?(?:guns|broadside|battery) to bear))?(?: (?:on|at|upon|towards|toward|into) (.+))?$/;
/**
 * "Yaw to fire as the broadside is ready", "yaw and fire each broadside as it's ready" (T107 part 3): the clause that
 * makes the yaw a standing order, taken out before the yaw itself is read.
 */
const YAW_EACH = / (?:as|when|whenever|each time|every time) (?:the |each |every |our |a |her )?broadsides? (?:is |are |comes? )?ready\b| (?:each|every) broadside as (?:it is|it's|they are|they're) ready\b/;
function readYaw(said: string, ctx: ParseContext): DeckIntent | null {
  if (/^yaw\b/.test(said) && YAW_EACH.test(said)) {
    const yawed = readYaw(said.replace(YAW_EACH, "").trim(), ctx);
    return yawed?.kind === "yaw" ? { ...yawed, each: true } : null;
  }
  const m = YAW_FRAME.exec(said);
  if (!m) return null;
  if (!m[1]) return { kind: "yaw" };
  const target = readTarget(m[1], ctx);
  if (!target) return null;
  return target === "her" ? { kind: "yaw" } : { kind: "yaw", target };
}

/** "Fire a gun to leeward", "a weather gun": a gun fired with no shot, as a sign. */
function readGun(said: string): DeckIntent | null {
  for (const f of GUN_FRAMES) {
    const m = f.exec(said);
    if (m) return { kind: "gun", to: GUN_SIDE[m[1]!]! };
  }
  if (GUN_WITH_SIGNAL.some((f) => f.test(said))) return { kind: "gun", to: "windward" };
  return null;
}

/**
 * Repairs (the-convoy-orders.md, 7): "plug the shot holes", "fother the leak", "repair the rigging", "repair
 * the sails", "fish the mainmast", "repair the damage". The rest of the ways are Jev's and the model's.
 */
const REPAIR_FRAMES: [RegExp, "holes" | "leak" | "rigging" | "sails" | undefined][] = [
  [/^(?:plug|stop|stop up) (?:shot )?holes(?: below)?$|^plug (?:her|leaks)$/, "holes"],
  [/^fother (?:leak|leaks|her|holes|shot holes|ship)$|^fother (?:a )?sail (?:over|under) (?:leak|her|holes)$|^get (?:a )?sail (?:under|over) (?:her|leak)$/, "leak"],
  [/^(?:repair|knot|splice|knot and splice|mend|secure) (?:rigging|braces|sheets|stays|braces and sheets)$/, "rigging"],
  [/^(?:repair|mend|patch) (?:sails|canvas)$/, "sails"],
  [/^(?:repair|make good) (?:damage|her|ship|everything|all damage)$|^(?:make |carry out )?repairs$|^repair$/, undefined],
];
const MAST_OF: Record<string, string> = {
  foremast: "fore-lower", "fore mast": "fore-lower", mainmast: "main-lower", "main mast": "main-lower", "mizzen mast": "mizzen-lower", mizzenmast: "mizzen-lower",
  "fore topmast": "fore-top", "main topmast": "main-top", "mizzen topmast": "mizzen-top", bowsprit: "bowsprit",
};

/** The wreck of a fallen mast (the-convoy-orders.md, 12): "save the wreck", "cut away the wreck". */
const WRECK_SAVE = /^(?:save|recover|get in|haul in|get aboard|bring aboard|hoist in) (?:wreck|wreckage|spars|spars and sails|mast|topmast)(?: aboard| in)?$|^get (?:wreck|wreckage|spars|spars and sails) (?:aboard|in|on board)$|^save (?:what we can|spars and sails) from (?:wreck|wreckage)$/;
const WRECK_CUT = /^(?:cut away|cut|clear away|clear) (?:wreck|wreckage)(?: away)?$|^cut (?:wreck|wreckage) (?:away|adrift|loose|free)$|^cut away$|^(?:more )?(?:hands|men) to (?:wreck|wreckage)$|^cut away (?:that|wreck) (?:wreck|at once)$/;

function readWreck(said: string): DeckIntent | null {
  if (WRECK_SAVE.test(said)) return { kind: "wreck", how: "save" };
  if (WRECK_CUT.test(said)) return { kind: "wreck", how: "cut" };
  return null;
}

function readRepair(said: string): DeckIntent | null {
  // "... with men from the guns", "... from the guns" (T131): the men taken from the guns' crews at once, unasked.
  const guns = said.match(/^(.+?) (?:with (?:men|hands) )?(?:from|off) (?:after |aftermost )?guns(?:' crews| crews)?$/);
  if (guns) {
    const r = readRepair(guns[1]!);
    return r?.kind === "repair" && (r.what === "leak" || r.what === "mast") ? { ...r, from: "guns" } : null;
  }
  // "... with the idlers" (T138, the user): the idlers first, then the hands to spare.
  const idlers = said.match(/^(.+?) (?:with|using) (?:the )?idlers$/);
  if (idlers) {
    const r = readRepair(idlers[1]!);
    return r?.kind === "repair" ? { ...r, from: "idlers" } : null;
  }
  const fish = said.match(/^(?:fish|repair|secure|strengthen) (.+)$/);
  const section = fish ? MAST_OF[fish[1]!] : undefined;
  if (section) return { kind: "repair", what: "mast", section };
  // Hands named for the sails or the rigging (ticket T7): "repair the sails with four men", "give the sailmaker four hands".
  const work = (w: string): "sails" | "rigging" => (w === "sails" || w === "sailmaker" ? "sails" : "rigging");
  const withMen = said.match(/^(?:repair|mend|patch|knot and splice|knot) (sails|rigging) with (\d+) (?:more )?(?:men|hands)$/);
  if (withMen) return { kind: "repair", what: work(withMen[1]!), men: Number(withMen[2]) };
  const sendTo = said.match(/^(?:send|give|put|lend) (\d+) (?:more )?(?:men|hands) to (?:help )?(sailmaker|boatswain)$/);
  if (sendTo) return { kind: "repair", what: work(sendTo[2]!), men: Number(sendTo[1]) };
  const give = said.match(/^(?:give|lend) (sailmaker|boatswain) (\d+) (?:more )?(?:men|hands)$/);
  if (give) return { kind: "repair", what: work(give[1]!), men: Number(give[2]) };
  for (const [f, what] of REPAIR_FRAMES) if (f.test(said)) return what ? { kind: "repair", what } : { kind: "repair" };
  return null;
}

/** On a night's service: the boat pulls with muffled oars whether it is said or not, and "for them" is what she is always sent for. */
function plainBoat(said: string, ctx: ParseContext): string {
  if (!ctx.service) return said;
  // She keeps to the place's channel of herself (landing.ts, `lane`): "send the cutter in to the cove by the channel".
  const lane = said.replace(/^((?:send|get|take|row|order|tell) .*\b(?:cutter|launch|boat|her|it)\b.*) (?:by|through|along|up|by way of) (?:channel|lane|way in)$/, "$1");
  const plain = lane.replace(/ (?:(?:and )?(?:with )?(?:her |their )?(?:oars|rowlocks) muffled|(?:and )?with muffled oars|and muffle (?:her |their )?oars)$/, "");
  return ctx.service === "take-off" ? plain.replace(/^(send (?:in )?(?:\w+ )?(?:cutter|launch|boat)(?: in| ashore)?) for (?:them|passengers|our people)$/, "$1") : plain;
}

/** An order on deck that accounts for every word of the clause, or null. */
export function readDeck(text: string, ctx: ParseContext): DeckIntent | null {
  const asked = readMakeOf(text, ctx);
  if (asked) return { kind: "make-of", vessel: asked };
  // "What sail is she carrying?" is hers only with a vessel in hand (T82: it was answered of our cutter, the last sighted); else our own.
  const sail = readMakeOf(text, ctx, SAIL_OF_FRAMES, false);
  if (sail) return { kind: "make-of", vessel: sail, sail: true };
  const herFlag = readMakeOf(text, ctx, FLAG_OF_FRAMES);
  if (herFlag) return { kind: "make-of", vessel: herFlag, flag: true };
  const bidden = readMakeOf(text, ctx, SHOW_FLAG_FRAMES);
  if (bidden) return { kind: "make-of", vessel: bidden, flag: true, asked: true };
  const words = wordsOf(text), said = theFrench(plainBoat(words.join(" "), ctx), ctx);
  const home = readMakePort(said, ctx) ?? readGoAloft(said, ctx.aloft) ?? readGlassAloft(said);
  if (home) return home;
  if (ANOTHER_NIGHT.some((f) => f.test(said))) return { kind: "another-night" };
  if (GRAPPLE_WORDS.includes(said)) return { kind: "grapple" };
  const grappled = boatIn(said, GRAPPLE_FRAMES);
  if (grappled) return { kind: "grapple", boat: grappled };
  const holds = readHolds(said, ctx);
  if (holds) return holds;
  if (BOARD_WORDS.includes(said)) return { kind: "boarders", what: "away" };
  // "Board the Sainte-Anne" (T62): the vessel named; struck, she is taken possession of (the deck decides).
  const boardHer = /^(?:board|board away) (.+)$/.exec(said), boarded = boardHer ? readTarget(boardHer[1]!, ctx) : null;
  if (boarded && boarded !== "her" && !BOAT_IDS.has(boarded) && !ctx.ours?.boats.includes(boarded)) return { kind: "boarders", what: "away", target: boarded };
  if (MUSTER_WORDS.includes(said)) return { kind: "boarders", what: "muster" };
  if (REPEL_WORDS.includes(said)) return { kind: "repel-boarders" };
  const manned = readManGuns(said) ?? readMenBack(said) ?? readAllCrews(said);
  if (manned) return manned;
  if (CAST_OFF_WORDS.includes(said)) return { kind: "cast-off" };
  if (QUARTERS_WORDS.includes(said)) return { kind: "quarters", beat: "to" };
  const quiet = readQuiet(said);
  if (quiet) return quiet;
  if (RETREAT_WORDS.includes(said)) return { kind: "quarters", beat: "retreat" };
  const stall = readStall(said);
  if (stall) return stall;
  const pumps = readPumps(said);
  if (pumps) return pumps;
  const sweeps = readSweeps(said, ctx.rowed) ?? readTurnHead(said, ctx) ?? readToLine(said, ctx);
  if (sweeps) return sweeps;
  // "Send the cutter in", with people for the shore, is our boat to the beach, and not a prize into port.
  const toPrizes = ctx.service && SERVICE_BOAT.test(said) ? null : readSignalVessel(said, ctx);
  if (toPrizes) return toPrizes;
  const chase = readChasers(said);
  if (chase) return chase;
  const lights = readLights(said);
  if (lights) return lights;
  const wet = readWetSails(said);
  if (wet) return wet;
  const lead = readLead(said);
  if (lead) return lead;
  const departure = readDeparture(said, ctx);
  if (departure) return departure;
  const night = readNightSignal(said, ctx);
  if (night) return night;
  const measured = readMeasure(said, ctx);
  if (measured) return measured;
  const waypoint = readWaypoint(text, ctx);
  if (waypoint) return waypoint;
  const laid = readLayOff(said, ctx);
  if (laid) return laid;
  if (TURN_AWAY.test(said)) return { kind: "turn-away" };
  const first = readTakeHisMen(said, ctx) ?? readSoundFirst(said, ctx);
  if (first) return first;
  const word = readWordPassed(said, ctx);
  if (word) return word;
  const rock = readRockLight(said, ctx);
  if (rock) return rock;
  if (said === MEET_OUTSIDE) return { kind: "meet-outside" };
  const lighter = readLighten(said);
  if (lighter) return lighter;
  const guided = readGuide(said) ?? readGuideWords(said, ctx);
  if (guided) return guided;
  const drawn = readDrawOff(said);
  if (drawn) return drawn;
  const shown = readShowLight(said) ?? readLightToBoat(said, ctx);
  if (shown) return shown;
  const anchor = readAnchor(said, ctx);
  if (anchor) return anchor;
  const raid = readRaid(said);
  if (raid) return raid;
  if (ctx.soldiers) { const alone = readCrewAlone(said); if (alone) return alone; }
  // "Take them in" with a party for the shore aboard is the boat's; else the sails' (T218).
  // So "send the boat", "send the passengers", with nowhere else for a boat to go.
  // "Send the passengers in the cutter" is to send them in, in her; it is "into" her that they get down.
  const downInto = ctx.service === "take-off" || (/^send .* in (?!to )/.test(said) && !/\binto\b/.test(said)) ? null : INTO_BOAT.exec(said);
  // "Put them into her": the boat he is asked of, or that lies there.
  if (ctx.soldiers && ctx.service !== "take-off" && new RegExp(`^(?:put|get|have|send|load|let|take|bring) (?:${THE_FOUR}|them) (?:go |climb |get )?(?:down )?(?:in|into|in to|aboard) (?:her|it)(?: now)?$`).test(said)) return { kind: "embark", boat: "first-cutter", party: "passengers" };
  if (downInto && (ctx.service || /passenger|guest|party|friend/.test(downInto[1]!))) return fourMeant({ kind: "embark", boat: BOAT_WORDS[downInto[2]!] ?? "first-cutter", ...PARTY_SAID(downInto[1]!) }, said, ctx);
  if (ctx.service && SERVICE_BOAT.test(said)) return { kind: ctx.service, boat: BOAT_WORDS[SERVICE_BOAT.exec(said)![1] ?? ""] ?? "first-cutter" };
  // The people ashore to be taken off (T218): "send the boat to get them", "fetch the passengers", "go and get them", "bring them aboard".
  if (ctx.service === "take-off" && FETCH_THEM.test(said)) return { kind: "take-off", boat: BOAT_WORDS[FETCH_THEM.exec(said)![1] ?? ""] ?? "first-cutter" };
  // The soldiers named before they are to be had (the pilot's channel): the order is read, and why not yet is answered on deck.
  const waits = ctx.soldiers ? WAITS_AT_BEACH.exec(said) : null;
  if (waits) return { kind: "take-off", boat: BOAT_WORDS[(waits[1] ?? waits[2])!] ?? "first-cutter", party: "soldiers" };
  const men = ctx.service ? FETCH_SOLDIERS.exec(said) : null;
  if (men) return { kind: "take-off", boat: BOAT_WORDS[men[1] ?? ""] ?? "first-cutter", party: men[2]! };
  // "Answer" with the light in sight, and at the capstan "heave".
  if (ctx.service && /^(?:answer|reply|signal|show (?:a |one |our )?(?:single )?(?:light|lantern)|answer (?:their|them|their signal|friends))$/.test(said)) return { kind: "show-light", count: 1 };
  const landed = readLanding(said, ctx.service);
  if (landed) return fourMeant(landed, said, ctx);
  const towed = boatIn(towSaid(said), TOW_BOAT_FRAMES);
  if (towed) return { kind: "hoist", way: "out", boat: towed, tow: true };
  const tow = readTow(said, ctx);
  if (tow) return tow;
  const yawed = readYaw(said, ctx);
  if (yawed) return yawed;
  const gun = readGun(said);
  if (gun) return gun;
  const wreck = readWreck(said);
  if (wreck) return wreck;
  const repair = readRepair(said);
  if (repair) return repair;
  const bend = readStorm(said) ?? readSparesDown(said) ?? readSparesUp(said) ?? readBend(said);
  if (bend) return bend;
  if (ANSWER_WORDS.includes(said)) return { kind: "signal", what: "answer" };
  if (REPEAT_WORDS.includes(said)) return { kind: "signal", what: "repeat" };
  const flag = readColours(said);
  if (flag) return flag;
  const guns = readGuns(words) ?? readLoad(words) ?? readWarning(words, ctx) ?? readFire(words, ctx);
  if (guns) return guns;
  const ourOwn = boatIn(said, HAIL_FRAMES), spokenTo = ourOwn ? null : readMakeOf(text, ctx, HAIL_FRAMES);
  if (ourOwn) return { kind: "hail-boat", only: true, boat: ourOwn };
  if (spokenTo) return { kind: "hail-boat", vessel: spokenTo, only: true };
  // Nobody is in sight to be hailed, or asked for her colours: that is said.
  if (BARE_HAIL.test(said) || SHOW_FLAG.test(said)) return { kind: "hail-boat", only: true };
  const hailed = readHailBoat(said, ctx);
  if (hailed) return hailed;
  const prize = readPossess(said, ctx);
  if (prize) return prize;
  const keep = readKeep(said);
  if (keep) return keep;
  const clear = boatIn(said, CLEAR_AWAY_FRAMES), secure = clear ? null : boatIn(said, SECURE_BOAT_FRAMES);
  if (clear) return { kind: "hoist", way: "clear", boat: clear };
  if (secure) return { kind: "hoist", way: "secure", boat: secure };
  const out = boatIn(said, HOIST_OUT_FRAMES), inboard = out ? null : boatIn(homeSaid(said), HOIST_IN_FRAMES);
  if (out) return { kind: "hoist", way: "out", boat: out };
  if (inboard) return { kind: "hoist", way: "in", boat: inboard };
  const away = boatIn(said, AWAY_FRAMES), recall = away ? null : boatIn(said, RECALL_FRAMES);
  if (away) return { kind: "boat", what: "away", boat: away };
  if (recall) return { kind: "boat", what: "recall", boat: recall };
  const how = readRecallHow(said);
  if (how) return how;
  return readTrim(words);
}

// ---- Values found among the words (decide.ts, once Jev has named the order) ----

const has = (clause: string, phrase: string) => new RegExp(`(?:^|\\s)${phrase}(?=\\s|$|')`).test(clause);

/** A side named anywhere in the words: "the starboard battery", "port guns". */
export function findGunSide(clause: string): GunSide | undefined {
  const m = /\b(starboard|larboard|port)\b(?! side to)/.exec(clause);
  return m ? GUN_SIDES[m[1]!] : undefined;
}
/** A shot named anywhere in the words, the longest name first ("grape shot" before "grape"). */
export function findShot(clause: string): ShotKind | undefined {
  // Two shot to a gun is double shot, whatever the shot is called ("two round shot to every gun").
  if (/\b(?:two|2) (?:round )?(?:shot|balls?)\b/.test(clause)) return "double";
  const name = Object.keys(SHOT_WORDS).sort((a, b) => b.length - a.length).find((n) => has(clause, n));
  return name ? SHOT_WORDS[name] : undefined;
}
/** Fresh powder asked for: "fresh", "damp", "stale", "draw the charges". */
export const findFresh = (clause: string) => /\b(?:fresh|damp|stale|draw|drawn)\b/.test(clause);
/** Her hull or her rigging. */
export function findAim(clause: string): Aim | undefined {
  if (/\bhull\b/.test(clause)) return "hull";
  const name = Object.keys(AIM_WORDS).find((n) => has(clause, n));
  return name ? AIM_WORDS[name] : undefined;
}
/** A boat named anywhere in the words, the longest name first ("first cutter" before "cutter"). */
/**
 * Two or three of our boats in one order, joined by "and" (T58: "tow the cutter and jolly boat behind us"): the clause once for
 * each boat, "them" read as her, or null. The caller keeps the split only if each part reads whole.
 */
export function boatsJoined(clause: string): string[] | null {
  const names = Object.keys(BOAT_WORDS).sort((a, b) => b.length - a.length).join("|");
  const m = new RegExp(`\\b(?:the )?(${names}) (?:(?:and )?(?:the )?(${names}) )?and (?:the )?(${names})\\b`).exec(clause);
  const each = m?.slice(1).filter(Boolean) ?? [];
  if (!m || new Set(each.map((n) => BOAT_WORDS[n])).size < each.length) return null;
  const one = (name: string) => (clause.slice(0, m.index) + `the ${name}` + clause.slice(m.index + m[0].length)).replace(/\bthem\b/g, "her").replace(/\s+/g, " ").trim();
  return each.map(one);
}

/** A boat to be towed astern on her painter once in the water (T36): "hoist out the cutter and tow her astern", "veer the cutter astern". */
export const TOW_ASTERN = /\b(?:tow|towing|towed|veer|veered)\b/;
export function findBoat(clause: string): string | undefined {
  const name = Object.keys(BOAT_WORDS).sort((a, b) => b.length - a.length).find((n) => has(clause, n));
  return name ? BOAT_WORDS[name] : undefined;
}
/** The topsails named: "the topsails" all three, or the fore, main, mizzen topsail or the spanker. */
export function findTrimGroups(clause: string): ShiverGroup[] | undefined {
  if (/\btopsails\b/.test(clause)) return TOPSAILS;
  const named = SHIVER_GROUPS.filter((g) => new RegExp(`\\b${g}\\b`).test(clause));
  return named.length ? named : undefined;
}
/**
 * What an order to back names (decide.ts and model.ts, once Jev or the model has named the order):
 * the masts named, one or several ("the mainsail" is the main topsail); all three for "all three
 * topsails"; the after yards for "the topsails", as the lexicon reads it; the quick stop when the
 * words name every sail, or only that she is to be aback or stopped; null when they name nothing.
 */
export function findBacking(clause: string): { work: "back"; groups: ShiverGroup[] } | { work: "stop" } | null {
  // A mast kept drawing is not one to back: "and keep the fore drawing", "but not the mizzen" (T148).
  const said = clause.replace(/\b(?:keep|leave|except|but not|not)(?: the)? (?:fore|main|mizzen)(?: ?(?:topsail|yard|yards|sail))?(?: (?:drawing|full|filled|as (?:it|she) is))?\b/g, " ");
  const named = TOPSAILS.filter((g) => new RegExp(`\\b${g}(?:sail)?\\b`).test(said));
  if (named.length) return { work: "back", groups: named };
  if (/\bspanker\b/.test(clause)) return null;
  if (/\ball (?:three|3|the|her) (?:topsails|yards)\b/.test(clause)) return { work: "back", groups: TOPSAILS };
  if (/\b(?:topsails|after (?:yards|sails))\b/.test(clause)) return { work: "back", groups: AFTER_YARDS };
  if (/\b(?:all|everything|every sail|every yard|aback|stop|stopped)\b/.test(clause)) return { work: "stop" };
  return null;
}
/** "At once" anywhere in an order to back: with everything set, at the masts' risk. */
export const findAtOnce = (clause: string) => /\b(?:at once|instantly|this instant|this minute|this moment|immediately|directly)\b/.test(clause) || /\bnow$/.test(clause.trim());

/** A vessel or mark named anywhere in the words: a mark in sight, or a vessel the watch knows. */
export function findVessel(clause: string, ctx: ParseContext, find: (c: string, x: ParseContext) => string | null): string | undefined {
  const mark = find(clause, ctx);
  if (mark) return mark;
  // The watch's names as the clause has them: "marie-jeanne" is "marie jeanne", "deux frères" "deux freres" (T60).
  const names = Object.entries(watchNames(ctx)).map(([n, id]) => [normalise(n).text.replace(/^the /, ""), id] as const).filter(([n]) => n);
  return names.sort((a, b) => b[0].length - a[0].length).find(([n]) => has(clause, n))?.[1];
}

/**
 * The vessel named in an order to one of our boats ("send the cutter to take possession of the Marie-Jeanne",
 * T60): our own boats named beside her are not counted as marks, so that the one vessel named is found.
 */
export function findVesselBesideBoats(clause: string, ctx: ParseContext, find: (c: string, x: ParseContext) => string | null): string | undefined {
  const ourBoat = (id: string) => BOAT_IDS.has(id) || !!ctx.ours?.boats.includes(id);
  const names = Object.fromEntries(Object.entries(ctx.watch?.names ?? {}).filter(([, id]) => !ourBoat(id)));
  return findVessel(clause, { ...ctx, marks: ctx.marks.filter((m) => !ourBoat(m.id)), ...(ctx.watch ? { watch: { ...ctx.watch, names } } : {}) }, find);
}
/** "Her" in a question about a vessel: the one in hand, else the only one known. */
export const askedHer = (ctx: ParseContext) => (ctx.watch ? ctx.watch.her : herVessel(ctx));

// ---- Values of the orders taught to Jev and the model at the re-record of 2026-12-11 (rerecord-queue.md) ----

/** Whose colours the words name anywhere: the French (false colours, the enemy's, the tricolour), ours, or neither. */
export function findColours(clause: string): "french" | "own" | undefined {
  if (/\b(?:french|frenchman's|false|enemy's|enemy|tricolou?r|republican|frog|frogs)\b/.test(clause)) return "french";
  return clause.split(" ").some((w) => OWN_COLOURS.has(w)) ? "own" : undefined;
}
/** Our own colours named going up: "our own ensign up", "hoist our colours" (wins over the French hauled down). */
export const findOwnUp = (clause: string) =>
  /\b(?:our|own|true|british|english|king's|kings|national) (?:[\w']+ ){0,2}(?:ensign|colours|colors|flag|jack) (?:up|aloft)\b|\b(?:hoist|run up|show|break out|fly|raise) (?:[\w']+ ){0,2}(?:our|own|true|british|english|king's|kings|national)\b/.test(clause);
/** Colours hauled down, struck or taken in, or none shown, rather than hoisted. */
export const findColoursDown = (clause: string) =>
  /\b(?:haul|hauled|take|get|bring|pull|have) (?:[\w']+ ){0,5}down\b|\bdown with\b|\b(?:strike|struck|lower|take in)\b|\bno (?:colours|colors|flag|ensign)\b/.test(clause);

/** The side asked after in a question about the guns: a broadside named, or the lee or weather side. */
export function findAskedSide(clause: string): GunSide | "lee" | "weather" | undefined {
  return findGunSide(clause) ?? (/\b(?:lee|leeward)\b/.test(clause) ? "lee" : /\b(?:weather|windward)\b/.test(clause) ? "weather" : undefined);
}

/** The ruse named against a private signal: wrong flags, the halyards fouled, or a muddle of flags; none if the words name none. */
export function findRuse(clause: string): "wrong" | "foul" | "muddle" | undefined {
  if (/\b(?:foul|fouled|jam|jammed|tangle|tangled|snarl|snarled|kink|kinked)\b/.test(clause)) return "foul";
  if (/\b(?:muddle|muddled|confus\w*|puzzle\w*|up and down|hoist and lower|breakfast|mess)\b/.test(clause)) return "muddle";
  if (/\b(?:wrong|rubbish|nonsense|gibberish|any old|something|slowly)\b/.test(clause)) return "wrong";
  return undefined;
}

/** A party of men named anywhere in the words: so many, from the guns' crews or from the sail trimmers. */
export function findParty(clause: string): { men?: number; from?: "guns" | "trimmers" | "spare" | "idlers"; side?: GunSide } {
  const n = /\b(\d+) (?:more |of (?:the |our )?)?(?:men|hands|seamen)\b/.exec(clause);
  // The idlers first, then the hands to spare (T138, the user: "the idlers" means both, in order), not the sail trimmers.
  const from = IDLERS.test(clause) ? "idlers" : SPARE_HANDS.test(clause) ? "spare" : /\b(?:waisters|trimmers|afterguard|after guard|topmen)\b/.test(clause) ? "trimmers"
    : /\b(?:from|off) (?:the )?(?:after |aftermost |starboard |larboard |port )?(?:guns?|battery)\b|\bguns?'? crews?\b|\bgunners\b/.test(clause) ? "guns"
    : IDLE_HANDS.test(clause) ? "spare" : undefined;
  const side = from === "guns" ? PUMP_SIDE(clause) : undefined;
  return { ...(n ? { men: Number(n[1]) } : {}), ...(from ? { from } : {}), ...(side ? { side } : {}) };
}
/** Men for a repair (repairs.ts): so many, from the guns or the sail trimmers; the hands to spare are already its first choice. */
export function findRepairParty(clause: string): { men?: number; from?: "guns" | "trimmers" | "idlers" } {
  const { men, from } = findParty(clause);
  return { ...(men !== undefined ? { men } : {}), ...(from === "guns" || from === "trimmers" || from === "idlers" ? { from } : {}) };
}
/** The pumps secured and their men sent back, rather than manned. */
export const findPumpsStop = (clause: string) =>
  /\b(?:secure|stop|avast|belay|enough|knock off|leave off)\b|\bback to (?:their |the )?(?:guns|quarters|stations)\b|\b(?:off|from) (?:the )?pumps\b/.test(clause);

/** A step of a signal to a prize found among its plain words, once the lexicon's reading of it has failed: the step and where it begins. */
const LOOSE_STEPS: [RegExp, (m: RegExpExecArray, part: string, ctx: ParseContext) => PrizeStep | null][] = [
  [/\b(?:annul|disregard|cancel)\b/, () => ({ kind: "annul" })],
  [/\b(?:heave to|heave-to|hove to|lie to|lay to|bring to|lie by|stop)\b/, () => ({ kind: "heave-to" })],
  [/\b(?:follow|wake|keep company)\b/, () => ({ kind: "follow" })],
  [/\b(?:close|join|rejoin|within hail|(?:come|run|bear) down (?:to|on) us|down to us|come to us)\b/, () => ({ kind: "close" })],
  [/\b(plymouth|falmouth|portsmouth)\b/, (m) => ({ kind: "port", port: PORT_NAMES[m[1]!]! })],
  [/\b(?:home|into port|nearest port|harbour|england)\b/, () => ({ kind: "port" })],
  [/\b(?:keep|stay|clear|distance)\b.*\b(?:from|of|off)\b (.+)$|\bgive (.+?) a (?:wide |good )?berth\b/, (m, part, ctx) => {
    const name = (m[1] ?? m[2])!.replace(/^the /, "").trim();
    const vessel = /^(?:me|us|the sloop|sloop|ourselves|our ship)$/.test(name) ? "us" : readTarget(name, ctx);
    if (!vessel || vessel === "her") return null;
    const run = findRun(part);
    return run ? { kind: "keep-from", vessel, miles: run.nm } : { kind: "keep-from", vessel };
  }],
  // A vessel taken in tow (towing.md Q5): the vessel named after the word that begins the step.
  [/\b(?:take|pass|get|send|make fast|tow)\b(?=.*\b(?:tow|hawser|towline)\b)/, (m, part, ctx) => {
    const after = part.slice(m.index).split(" ").filter(Boolean);
    for (let i = 1; i < after.length; i++) {
      for (let n = Math.min(4, after.length - i); n > 0; n--) {
        const id = readTarget(after.slice(i, i + n).join(" ").replace(/^the /, ""), ctx);
        if (id && id !== "her") return { kind: "tow", vessel: id };
      }
    }
    return null;
  }],
  [/\b(?:course|steer|head|stand|bear|run|sail)\b/, (_m, part) => {
    const heading = findCourse(part);
    if (heading === null) return null;
    const run = findRun(part);
    return run ? { kind: "course", heading, miles: run.nm } : { kind: "course", heading };
  }],
];

/** The one step in a part of a signal: read as the lexicon reads a step from the first word that begins one, else by its plain words. */
function stepIn(part: string, ctx: ParseContext): { step: PrizeStep; at: number } | null {
  const words = part.split(" ").filter(Boolean);
  for (let i = 0; i < words.length; i++) {
    const step = readPrizeStep(words.slice(i).join(" "), ctx);
    if (step) return { step, at: i };
  }
  for (const [re, read] of LOOSE_STEPS) {
    const m = re.exec(part);
    const step = m ? read(m, part, ctx) : null;
    if (step) return { step, at: part.slice(0, m!.index).split(" ").filter(Boolean).length };
  }
  return null;
}

/**
 * A signal's steps found among the words (signalling-prizes.md, PS6), once Jev or the model has named the
 * order: each part between "and" and "then" holds one. `before`: the words before the first step, where the
 * prize signalled is named ("tell the Marie-Jeanne to ..."). Null if a part after the first holds no step.
 */
export function findPrizeSteps(clause: string, ctx: ParseContext): { steps: PrizeStep[]; before: string } | null {
  const parts = clause.trim().split(STEP_SPLIT).filter(Boolean);
  const steps: PrizeStep[] = [];
  let before = "";
  for (const [n, part] of parts.entries()) {
    const found = stepIn(part, ctx);
    if (!found) {
      // The first part may only name her: "the Marie-Jeanne, heave to".
      if (n === 0 && parts.length > 1) { before = part; continue; }
      return null;
    }
    if (n === 0) before = part.split(" ").filter(Boolean).slice(0, found.at).join(" ");
    steps.push(found.step);
  }
  return steps.length ? { steps, before } : null;
}

/** The chase guns' ports named: the bow or the stern, or back to the broadside. */
export function findChaserPort(clause: string): "bow" | "stern" | "back" | undefined {
  if (/\b(?:back|return\w*|house|broadsides?|unship)\b/.test(clause)) return "back";
  if (/\b(?:bow|bows|forward|forrard|ahead|forecastle|fo'c'sle)\b/.test(clause)) return "bow";
  if (/\b(?:stern|aft|astern|after|quarterdeck|cabin)\b/.test(clause)) return "stern";
  return undefined;
}

/** The side a gun with no shot is fired to: to leeward in friendship, to windward as a challenge. */
export const findSignalGunSide = (clause: string): "leeward" | "windward" | undefined => clause.split(" ").map((w) => GUN_SIDE[w]).find(Boolean);

/** A tow cast off, slipped or cut, rather than taken. */
export const findTowCastOff = (clause: string) => /\b(?:cast (?:off|loose)|cast (?:her|it|the tow) off|slip|slipped|cut|let (?:[\w']+ ){0,2}go|drop|adrift|take in (?:the )?(?:hawser|tow))\b/.test(clause);

/**
 * The repair named anywhere in the words: a mast section fished, the leak fothered, the shot holes plugged,
 * the rigging knotted, the sails mended; nothing named, every repair. Null when a mast is to be fished and
 * the words do not say which.
 */
export function findRepair(clause: string): { what?: "holes" | "leak" | "rigging" | "sails" | "mast"; section?: string } | null {
  const mast = Object.keys(MAST_OF).sort((a, b) => b.length - a.length).find((n) => has(clause, n));
  if (mast) return { what: "mast", section: MAST_OF[mast]! };
  if (/\b(?:fish|fished|mast|masts|topmast)\b/.test(clause)) return null;
  if (/\b(?:fother\w*|leak|leaks|leaking)\b/.test(clause)) return { what: "leak" };
  if (/\b(?:holes?|plug|plugs|plugged)\b/.test(clause)) return { what: "holes" };
  if (/\b(?:rigging|braces|stays|shrouds|backstays|sheets|knot|knotted|splice|spliced|running rigging|standing rigging)\b/.test(clause)) return { what: "rigging" };
  if (/\b(?:sails|sail|canvas|patch)\b/.test(clause)) return { what: "sails" };
  // Hands given to the sailmaker or the boatswain (ticket T7): his work is meant, as the lexicon reads it.
  if (/\b\d+ (?:more )?(?:men|hands|seamen)\b/.test(clause)) {
    if (/\bsailmakers?\b/.test(clause)) return { what: "sails" };
    if (/\b(?:boatswain|bosun)\b/.test(clause)) return { what: "rigging" };
  }
  return {};
}

/** The chase guns named in an order to fire ("the bow chasers", "the stern guns", "the chase guns"), with their port if named; null if none. */
export function findFiringChasers(clause: string): { port?: "bow" | "stern" } | null {
  const m = /\b(?:(bow|stern) (?:chasers?|chase guns?|guns?)|chasers?|chase guns?)\b/.exec(clause);
  if (!m) return null;
  const port = (m[1] ?? (/\b(?:bow|forward|ahead)\b/.test(clause) ? "bow" : /\b(?:stern|aft|astern)\b/.test(clause) ? "stern" : undefined)) as "bow" | "stern" | undefined;
  return port ? { port } : {};
}

/** The wreck of a fallen mast got aboard, or cut away. */
export function findWreck(clause: string): "save" | "cut" | undefined {
  if (/\b(?:cut|clear|axes?|hack|adrift|loose|free)\b/.test(clause)) return "cut";
  if (/\b(?:save|aboard|recover|inboard|salvage|get|haul|hoist|bring)\b/.test(clause)) return "save";
  return undefined;
}

/**
 * Storm canvas (balance-and-spares.md, C8): bent in place of the staysails and spanker (true), or the ordinary
 * canvas bent again (false); undefined if the words speak of neither.
 */
export function findStorm(clause: string): boolean | undefined {
  if (/\b(?:ordinary|usual|working|regular|fair[- ]weather)\b/.test(clause)) return false;
  if (!/\bstorm\b|\bheavy[- ]weather (?:canvas|sails?)\b|\bgale (?:canvas|sails?)\b/.test(clause)) return undefined;
  return !/\b(?:unbend|unbent|down|off|out of|away|back|done with|finished with)\b|\bshift from\b/.test(clause);
}

/** A single sail named by its kind but not its mast ("a new topsail"): the officer asks which. */
export const namesSailKindOnly = (clause: string) => /\b(?:topsail|topgallant|royal|course|staysail)\b/.test(clause) && !/\b(?:fore|main|mizzen)\b/.test(clause);

/**
 * "Send the marines to man the guns", "man the guns with the marines", "put the sail trimmers on the guns", "make up the
 * crews from the marines" (T82): the men named, and the guns or their crews. Every word is one of these.
 */
const MAN_VERBS = new Set(["man", "send", "put", "make", "take", "draft", "use", "bring", "give", "order", "fill", "work", "serve", "have"]);
const MAN_GUNS = new Set(["guns", "gun", "crews", "crew", "great", "battery", "silent"]);
const MAN_FILL = new Set(["up", "to", "on", "the", "with", "from", "into", "at", "and", "a", "of", "some", "spare", "all", "our", "help", "them", "short", "handed", "fight", "man", "men", "hands", "more"]);
const MAN_FROM: Record<string, "marines" | "trimmers"> = { marines: "marines", marine: "marines", jollies: "marines", soldiers: "marines",
  trimmers: "trimmers", trimmer: "trimmers", sail: "trimmers", sails: "trimmers", topmen: "trimmers", afterguard: "trimmers", waisters: "trimmers" };
/**
 * "Send men back to the guns", "shift work crews back to the starboard guns", "put men on the guns", "recall the work
 * parties to the guns" (T96 item 4: the user's line was read as the pumps): the men at work about the ship, to the side
 * named or to both. Every word is one of these, and it names the guns.
 */
const BACK_VERBS = new Set(["send", "shift", "put", "bring", "get", "order", "call", "recall", "return", "man", "move", "take", "have"]);
const BACK_WORDS = new Set(["back", "work", "working", "parties", "party", "crews", "crew", "men", "hands", "people", "the", "to", "on", "our", "all", "some", "enough",
  "guns", "gun", "great", "battery", "from", "repairs", "with", "their", "them", "of", "more", "away", "gangs", "gang"]);
function readMenBack(said: string): DeckIntent | null {
  const words = said.split(" ").filter(Boolean);
  if (!words.length || !BACK_VERBS.has(words[0]!)) return null;
  if (!words.every((w) => BACK_VERBS.has(w) || BACK_WORDS.has(w) || GUN_SIDES[w])) return null;
  if (!words.some((w) => w === "guns" || w === "gun" || w === "battery")) return null;
  // Men named: "men", "hands", "work crews", "work parties"; "the crews back to the guns" are the gun crews' own men.
  if (!words.some((w) => ["men", "hands", "people", "work", "working", "parties", "party", "repairs", "gangs", "gang"].includes(w)) && !words.includes("back")) return null;
  // "Man the guns" alone is quarters' work, not this.
  if (words[0] === "man" && !words.some((w) => ["men", "hands", "work", "parties", "back"].includes(w))) return null;
  const sides = new Set(words.filter((w) => GUN_SIDES[w]).map((w) => GUN_SIDES[w]!));
  if (sides.size > 1) return null;
  const side = [...sides][0];
  return side ? { kind: "man-guns", from: "work", side } : { kind: "man-guns", from: "work" };
}

/**
 * "Man the larboard guns with every crew", "all crews to the larboard guns", "shift them to the starboard guns" (T96 item
 * 4): every crew to the guns of one side; "man both sides", "every crew to its own guns": to their pairs again.
 */
const CREW_VERBS = new Set(["man", "shift", "move", "send", "put", "take", "bring", "fight", "work", "serve", "get"]);
const CREW_WORDS = new Set(["the", "every", "all", "crew", "crews", "them", "guns", "gun", "battery", "broadside", "broadsides", "side", "sides", "to", "with", "our",
  "of", "on", "over", "across", "both", "its", "their", "own", "pairs", "pair", "gun's", "guns'", "great", "back", "each"]);
function readAllCrews(said: string): DeckIntent | null {
  const words = said.split(" ").filter(Boolean);
  if (!words.length || !(CREW_VERBS.has(words[0]!) || words[0] === "all" || words[0] === "every")) return null;
  if (!words.every((w) => CREW_VERBS.has(w) || CREW_WORDS.has(w) || GUN_SIDES[w])) return null;
  const sides = new Set(words.filter((w) => GUN_SIDES[w]).map((w) => GUN_SIDES[w]!));
  if (sides.size > 1) return null;
  const side = [...sides][0];
  const crews = words.some((w) => w === "crew" || w === "crews" || w === "them");
  // Both sides again: "man both sides", "every crew to its own guns".
  if (!side) {
    const both = words.includes("both") && words.some((w) => w === "sides" || w === "broadsides" || w === "batteries");
    const own = crews && (words.includes("own") || words.includes("pairs"));
    return both || own ? { kind: "man-guns", from: "crews" } : null;
  }
  // One side: every crew, or "them" (the crews just sent), named; "man the larboard guns" alone is the guns' own crews.
  if (!crews || !(words.some((w) => w === "every" || w === "all" || w === "them"))) return null;
  return { kind: "man-guns", from: "crews", side };
}

function readManGuns(said: string): DeckIntent | null {
  const words = said.split(" ").filter(Boolean);
  if (!words.length || (!MAN_VERBS.has(words[0]!) && !MAN_FROM[words[0]!])) return null;
  if (!words.every((w) => MAN_VERBS.has(w) || MAN_GUNS.has(w) || MAN_FILL.has(w) || MAN_FROM[w])) return null;
  if (!words.some((w) => w === "guns" || w === "gun" || w === "crews" || w === "crew" || w === "battery")) return null;
  // "Sail" alone ("man the guns and make sail") is no word for the trimmers: "sail trimmers", or "the men from the sails".
  const from = new Set(words.filter((w, i) => MAN_FROM[w] && (w !== "sail" || words[i + 1] === "trimmers")).map((w) => MAN_FROM[w]!));
  if (!from.size) return null;
  return { kind: "man-guns", from: from.size > 1 ? "both" : [...from][0]! };
}

/** The boats' ids, for checking a directive (reply.ts). */
export const BOAT_IDS = new Set(Object.values(BOAT_WORDS));

/**
 * "Which guns are loaded?", "are any guns still with shot and powder on the larboard side?", "how much
 * powder have we left?" (the user's UAT, 2026-12-10): the question to the first lieutenant of what the
 * guns hold. Read whole: it opens as a question, every word is one of these, it names the guns or the
 * powder, and it asks what they hold. A side, if one is named.
 */
const ASK_OPENERS = new Set(["are", "is", "which", "how", "what", "what's", "whats", "why", "do", "does", "have", "has", "any", "report", "tell"]);
/** Openers that begin orders too ("have the guns loaded", "tell the guns to load"): a question only so. */
const ASK_OPENS_SO: Record<string, string[]> = { have: ["we"], has: ["we"], tell: ["me", "us"], report: ["the", "me", "us"] };
const ASK_HOLD = new Set(["crewed", "crews", "manning", "loaded", "load", "round", "rounds", "charge", "charges", "charged", "shot", "powder", "cartridge", "cartridges", "empty", "state", "status", "ammunition", "fired", "left",
  // Whether they can be worked (T19: "why are the guns not firing?", "how many guns can we work?").
  "firing", "silent", "work", "worked", "working", "manned",
  // "How many guns can we fight?" (T82).
  "fight", "fought", "fighting", "fit", "serviceable",
  // How they are laid (the user's UAT, 2026-12-18: "what are we aiming at?", "how are the guns laid?").
  "aiming", "aimed", "laid", "pointed", "pointing", "targeting"]);
const ASK_GUNS = new Set(["guns", "gun", "battery", "broadside", "side", "powder", "cartridge", "cartridges", "rounds", "ammunition", "charges",
  // "What are we aiming at?" names no gun: the aiming is the guns'. "How are we firing?" likewise (T107).
  "aiming", "targeting", "firing"]);
const ASK_FILL = new Set(["the", "any", "still", "with", "and", "on", "in", "them", "it", "there", "a", "an", "many", "much", "remaining", "of", "our", "we", "us", "me",
  "sir", "all", "yet", "gone", "have", "has", "got", "holding", "hold", "are", "is", "do", "does", "which", "what", "how", "great", "to", "serve", "served", "be", "been",
  "fire", "out", "can", "not", "cannot", "at", "for"]);
const ASK_SIDES: Record<string, GunSide | "lee" | "weather"> = { ...GUN_SIDES, lee: "lee", weather: "weather" };

export function readGunsQuestion(text: string): { kind: "ask"; about: "guns"; side?: GunSide | "lee" | "weather"; crews?: true } | null {
  const words = text.split(" ").filter(Boolean);
  if (!words.length || !ASK_OPENERS.has(words[0]!)) return null;
  const so = ASK_OPENS_SO[words[0]!];
  if (so && !so.includes(words[1] ?? "")) return null;
  if (!words.every((w) => ASK_OPENERS.has(w) || ASK_HOLD.has(w) || ASK_GUNS.has(w) || ASK_FILL.has(w) || ASK_SIDES[w])) return null;
  if (!words.some((w) => ASK_HOLD.has(w)) || !words.some((w) => ASK_GUNS.has(w))) return null;
  const sides = new Set(words.filter((w) => ASK_SIDES[w]).map((w) => ASK_SIDES[w]!));
  if (sides.size > 1) return null;
  const side = [...sides][0];
  // Asked after by their crews (T147: "how are the guns manned?" was answered with their loading).
  const crews = words.some((w) => w === "manned" || w === "crewed" || w === "crews" || w === "manning") ? { crews: true as const } : {};
  return side ? { kind: "ask", about: "guns", side, ...crews } : { kind: "ask", about: "guns", ...crews };
}

/**
 * "Will the guns bear on her?", "can we bring the guns to bear on the Vigilante?" (T96 item 4, the user's UAT of the
 * first command): the first lieutenant says which side bears, or the head that brings one to bear. The vessel named,
 * if one is; "her" or none, the guns' target (or the vessel just named).
 */
const GUNS_WORD = "(?:great )?(?:guns|gun|broadside|broadsides|battery|batteries)";
const BEAR_QUESTIONS = [
  new RegExp(`^(?:will|would|do|does|can|could|shall) (?:the |our |all |all our |all the )?(?:(?:larboard|starboard|port) )?${GUNS_WORD} (?:bear|be bearing|be brought to bear|come to bear)(?: (?:on|upon|at) (.+?))?(?: now| yet)?$`),
  new RegExp(`^(?:can|could|shall|will) (?:we|i|you) bring (?:the |our |a |either )?${GUNS_WORD} to bear(?: (?:on|upon) (.+?))?(?: now| yet)?$`),
  new RegExp(`^(?:are|is) (?:the |our )?${GUNS_WORD} bearing(?: (?:on|upon) (.+?))?(?: now| yet)?$`),
  /^(?:do|will|can|could) (?:we|our guns) bear(?: (?:on|upon) (.+?))?(?: now| yet)?$/,
];

export function readGunsBearQuestion(text: string, ctx: ParseContext): { kind: "ask"; about: "guns-bear"; of?: string } | null {
  for (const re of BEAR_QUESTIONS) {
    const m = re.exec(text);
    if (!m) continue;
    if (!m[1]) return { kind: "ask", about: "guns-bear" };
    const id = readTarget(m[1], ctx);
    if (!id) return null;
    return id === "her" ? { kind: "ask", about: "guns-bear" } : { kind: "ask", about: "guns-bear", of: id };
  }
  return null;
}

/**
 * "Which should we go for first?", "should we take the lugger or the brig first?" (T171, the coordinator, 2026-12-22): of
 * the enemies in sight, which the master would have us fight first.
 */
const FIRST_VERBS = "(?:go for|go after|make for|close(?: with)?|fight|engage|take(?: on)?|attack|tackle|deal with|chase|have a go at)";
const FIRST_QUESTIONS = [
  new RegExp(`^(?:which|who|whom)(?: (?:1|one|ship|vessel|escort|enemy|frenchman))?(?: of (?:them|the (?:2|two)))? (?:should|shall|do|would|ought) (?:we|i|you)(?: to)?(?: have us)? ${FIRST_VERBS} (?:1st|first)$`),
  new RegExp(`^(?:should|shall|do|ought) (?:we|i)(?: to)? ${FIRST_VERBS} the (?:lugger|brig|gun-brig|gun brig|furet|vigilante) or the (?:lugger|brig|gun-brig|gun brig|furet|vigilante)(?: (?:1st|first))?$`),
  /^(?:the )?(?:lugger|brig|gun-brig|gun brig|furet|vigilante) or (?:the )?(?:lugger|brig|gun-brig|gun brig|furet|vigilante) (?:1st|first)$/,
];
export function readFirstQuestion(text: string): { kind: "ask"; about: "first" } | null {
  return FIRST_QUESTIONS.some((re) => re.test(text)) ? { kind: "ask", about: "first" } : null;
}

/**
 * "Are we at quarters yet?", "has the Vigilante struck?" (T148, c, from the UAT journals, where the model only deflected
 * them): the first lieutenant says whether we are at quarters and cleared for action; the officer of the watch whether
 * she has struck. The vessel named, if one is; "she" or none, the vessel in hand.
 */
const QUARTERS_QUESTIONS = [
  /^(?:are|is) (?:we|the people|the men|the hands|the ship|she|everyone|every man|all hands) (?:at|to) (?:their |her |our )?(?:quarters|stations|action stations)(?: now| yet)?$/,
  /^(?:are|is) (?:we|the ship|she) (?:cleared|clear) for action(?: now| yet)?$/,
  /^(?:have|has) (?:we|the drum) beat(?:en)? to quarters(?: yet)?$/,
];
export function readQuartersQuestion(text: string): { kind: "ask"; about: "quarters" } | null {
  return QUARTERS_QUESTIONS.some((re) => re.test(text)) ? { kind: "ask", about: "quarters" } : null;
}
const STRUCK_QUESTIONS = [
  /^(?:has|have|did) (.+?) (?:struck|strike|struck (?:her|their) colou?rs|hauled down (?:her|their) colou?rs|haul down (?:her|their) colou?rs|surrendered|surrender|given up|give up|given in|give in|struck yet)(?: yet| to us)?$/,
  // "Is she ours?", "is the Vigilante our prize?" (T154).
  /^(?:is|are) (.+?) (?:struck|taken|ours|our prizes?|a prize|surrendered)(?: yet| now)?$/,
];
export function readStruckQuestion(text: string, ctx: ParseContext): { kind: "ask"; about: "struck"; of?: string } | null {
  for (const re of STRUCK_QUESTIONS) {
    const m = re.exec(text);
    if (!m) continue;
    if (/^(?:she|they|her)$/.test(m[1]!)) return { kind: "ask", about: "struck" };
    const id = readTarget(m[1]!, ctx);
    if (!id) return null;
    return id === "her" ? { kind: "ask", about: "struck" } : { kind: "ask", about: "struck", of: id };
  }
  return null;
}

/**
 * "When will the guns be ready?", "how long till the larboard guns are loaded?", "when can we fire?" (T96 item 4): the
 * first lieutenant gives a span of times for each side, or the side asked about.
 */
const READY_QUESTIONS = [
  new RegExp(`^(?:when will|how soon will|how long (?:till|til|until|before|for)) (?:the |our |all the |all our )?(?:(larboard|starboard|port) )?(?:${GUNS_WORD}|gun crews|guns crews|crews)(?: on (?:the )?(larboard|starboard|port)(?: side)?)?(?: be| are| is| get)? (?:ready|loaded|reloaded|ready to fire)(?: to fire| again| now| yet)?$`),
  // "Are the guns ready?" ("are the guns loaded?" is what they hold: readGunsQuestion).
  new RegExp(`^(?:are|is) (?:the |our |all the |all our )?(?:(larboard|starboard|port) )?(?:${GUNS_WORD}|gun crews|guns crews|crews)(?: on (?:the )?(larboard|starboard|port)(?: side)?)? (?:ready|ready to fire)(?: now| yet)?$`),
  /^(?:when (?:will|can) we|how soon (?:will|can) we|how long (?:till|til|until|before) we(?: can)?) (?:be ready to fire|be able to fire|fire|fire again|open fire)$/,
];

export function readGunsReadyQuestion(text: string): { kind: "ask"; about: "guns-ready"; side?: GunSide } | null {
  for (const re of READY_QUESTIONS) {
    const m = re.exec(text);
    if (!m) continue;
    const word = m[1] ?? m[2];
    const side = word ? GUN_SIDES[word] : undefined;
    return side ? { kind: "ask", about: "guns-ready", side } : { kind: "ask", about: "guns-ready" };
  }
  return null;
}

/**
 * "What work is in hand?", "is a crew fishing the mainmast now?", "how long until the mainmast is fished?" (ticket
 * T61): the question to the first lieutenant of the work in hand. Read whole: it opens as a question, every word
 * is one of these, and it speaks of the work (or names a job). The job named, if one is: a mast, the leak, the
 * rigging, the sails, the pumps.
 */
const WORK_OPENERS = new Set(["is", "are", "how", "what", "what's", "whats", "who", "who's", "when", "has", "have", "any", "anyone", "anybody", "where", "will"]);
/** Openers that begin orders too ("have the carpenter fish the mainmast"): a question only so. */
const WORK_OPENS_SO: Record<string, string[]> = { have: ["we", "you", "they"], will: ["they", "he", "it", "the", "she"] };
const WORK_WORDS = new Set(["work", "working", "workers", "party", "parties", "crew", "crews", "hands", "men", "people", "doing", "busy", "employed",
  "fishing", "fished", "fothering", "fothered", "knotting", "knotted", "mending", "mended", "bending", "pumping", "progress"]);
/** The people as a work word: alone, with nothing of their work, they ask the company's mood (K1). */
const PEOPLE_WORDS = new Set(["crew", "crews", "hands", "men", "people"]);
const WORK_FILL = new Set(["the", "a", "an", "is", "are", "at", "it", "on", "in", "of", "now", "still", "yet", "sir", "going", "go", "goes", "getting", "get", "along",
  "how", "long", "longer", "until", "till", "before", "done", "finished", "will", "be", "being", "been", "what", "who", "our", "any", "there", "all", "much", "more",
  "left", "to", "do", "does", "they", "them", "their", "we", "us", "me", "many", "far", "has", "have", "got", "hand", "with", "by", "he", "his", "mr", "that", "this",
  "carpenter", "carpenter's", "carpenters", "boatswain", "boatswain's", "bosun", "sailmaker", "mast", "masts", "mainmast", "foremast", "mizzenmast", "fore", "main",
  "mizzen", "topmast", "bowsprit", "leak", "rigging", "braces", "sail", "sails", "pump", "pumps", "fish", "fother", "anyone", "anybody", "someone", "somebody", "nobody", "so"]);

export function readWorkQuestion(text: string): { kind: "ask"; about: "work"; job?: AskJob } | null {
  const words = text.split(" ").filter(Boolean);
  if (!words.length || !WORK_OPENERS.has(words[0]!)) return null;
  const so = WORK_OPENS_SO[words[0]!];
  if (so && !so.includes(words[1] ?? "")) return null;
  if (!words.every((w) => WORK_OPENERS.has(w) || WORK_WORDS.has(w) || WORK_FILL.has(w))) return null;
  const clause = words.join(" ");
  const job = workJob(clause);
  if (!words.some((w) => WORK_WORDS.has(w)) && !job?.section) return null;
  // The people named and nothing of their work ("how are the men?") is their mood, of the company (K1); "what are the men at?" is work.
  if (!job && words.every((w) => !WORK_WORDS.has(w) || PEOPLE_WORDS.has(w)) && !words.includes("at")) return null;
  return job ? { kind: "ask", about: "work", job } : { kind: "ask", about: "work" };
}

/** The job a question about the work names, if any (T61). */
export function workJob(clause: string): AskJob | undefined {
  const mast = Object.keys(MAST_OF).sort((a, b) => b.length - a.length).find((n) => has(clause, n));
  if (mast) return { what: "mast", section: MAST_OF[mast]! };
  if (/\b(?:fish|fishing|fished|masts?|topmast)\b/.test(clause)) return { what: "mast" };
  if (/\b(?:fother\w*|leak)\b/.test(clause)) return { what: "leak" };
  if (/\b(?:rigging|braces|knot\w*|boatswain\S*|bosun)\b/.test(clause)) return { what: "rigging" };
  if (/\b(?:sails?|sailmaker|mend\w*|bending)\b/.test(clause)) return { what: "sails" };
  if (/\b(?:pumps?|pumping)\b/.test(clause)) return { what: "pumps" };
  return undefined;
}

/** Every word the deck orders are made of (for slips of the pen, slips.ts). */
export function deckLexiconWords(): string[] {
  const lists = [GRAPPLE_WORDS, BOARD_WORDS, MUSTER_WORDS, TOPSAILS_WORDS, CAST_OFF_WORDS, QUARTERS_WORDS, RETREAT_WORDS, HOIST_OUT_FRAMES, HOIST_IN_FRAMES, CLEAR_AWAY_FRAMES, SECURE_BOAT_FRAMES,
    AWAY_FRAMES, ANSWER_WORDS, REPEAT_WORDS, RECALL_FRAMES, TOW_BOAT_FRAMES, ["astern", "veer", "painter"], EVERY_SAIL, CEASE_WORDS, Object.keys(BOAT_WORDS), SHIVER_GROUPS, Object.keys(SHOT_WORDS),
    STOP_WORDS, AFTER_WORDS, AT_ONCE, COLOURS_WORDS, QUIET_AFTER, ["mainsail", "yard", "and"], [...ASK_OPENERS, ...ASK_HOLD, ...ASK_GUNS, ...ASK_FILL, ...Object.keys(ASK_SIDES)],
    [...WORK_OPENERS, ...WORK_WORDS, ...WORK_FILL],
    ["shiver", "spill", "fill", "back", "topsail", "yards", "sail", "cast", "loose", "run", "out", "secure", "house", "guns", "battery", "load", "reload",
      "fire", "broadside", "aim", "as", "they", "bear", "bears", "great", "fresh", "powder", "charges", "draw", "open", "commence", "firing"],
    // The possession and warning-shot frames are patterns, not lists: their words (UAT, 2026-12-11: "posession" was not mended).
    ["lash", "lashing", "bowsprit", "jib", "boom", "mainmast", "foremast", "mizzenmast", "rigging", "shrouds", "round", "together", "alongside", "cut", "clear", "free", "grapnel", "lines"],
    ["possession", "possess", "prize", "crew", "warning", "shot", "across", "bows", "ahead"], PUMP_WORDS,
    ["signal", "prizes", "plymouth", "falmouth", "portsmouth", "port", "home", "follow", "wake", "company", "close", "hail", "rejoin", "annul", "miles", "distance", "clear", "away", "steer", "head", "course"], BEND_WORDS, ["topsails", "tops", "got", "swayed", "roused"], ["strike", "struck", "down", "below", "spares", "lower", "taken"]];
  return lists.flat().flatMap((p) => p.split(" ")).filter((w) => /^[a-z]+$/.test(w));
}

// ---- The values of the orders taught at the re-record of 2026-12-19, read from the words once Jev or the model has
// named the order (docs/review/rerecord-queue.md). The lexicon's own reading of the whole line comes first. ----

type Of<K extends DeckIntent["kind"]> = Extract<DeckIntent, { kind: K }>;
/** The lexicon's reading of the whole line, if it is an order of this kind. */
export function lexedAs<K extends DeckIntent["kind"]>(kind: K, clause: string, ctx: ParseContext): Of<K> | null {
  const read = readDeck(clause, ctx);
  return read?.kind === kind ? (read as Of<K>) : null;
}

/** An anchor named anywhere in the words: "the small bower", "on the kedge". */
export function findAnchor(clause: string): AnchorId | undefined {
  const m = new RegExp(`\\b${AN}\\b`).exec(clause);
  return anchorNamed(m?.[1]);
}

/** An anchoring order's values (anchoring.md, "The orders"), the work named by the verb or kind. */
export function anchorValues(what: AnchorWhat, clause: string, ctx: ParseContext, mark?: string | null): DeckIntent {
  const lexed = lexedAs("anchor", clause, ctx);
  if (lexed?.what === what) return lexed;
  const anchor = findAnchor(clause), fathomsSaid = /\b(\d+(?:\.\d+)?) fathoms?\b/.exec(clause);
  const at = anchor ? { anchor } : {}, fathoms = fathomsSaid ? { fathoms: Number(fathomsSaid[1]) } : {};
  const scope = /\blong (?:service|stay|scope)\b/.test(clause) ? "long" as const : /\bshort\b/.test(clause) ? "short" as const : /\bmore\b/.test(clause) ? "more" as const : undefined;
  switch (what) {
    // Outside the sands of the pilot's bay, or clear of them (channel-lie-outside.ts).
    case "come-to": { const moor = moorFound(clause); if (moor) return moor; }
      if (/\b(?:outside|clear of|seaward (?:side )?of)\b.*\b(?:sands?|sandbanks?|bar|banks?|shoals?|channel)\b/.test(clause)) return anchorOrder("come-to", { outside: true });
      return anchorOrder("come-to", { ...fathoms, ...(/\bspring\b/.test(clause) ? { spring: true } : {}) });
    case "veer": return anchorOrder("veer", { ...at, ...(fathomsSaid ? fathoms : { scope: scope === "long" ? "long" : "more" }) });
    case "heave-in": return anchorOrder("heave-in", { ...at, ...(fathomsSaid ? fathoms : { scope: "short" }) });
    case "spring": {
      // "Anchor her with a spring on the cable": coming to with a spring, not a spring on a cable already out (the live run of 2026-12-19).
      if (/\b(?:anchor (?:her|us|ship)|we(?:'ll| will) anchor|come to (?:an )?anchor)\b/.test(clause)) return anchorValues("come-to", clause, ctx, mark);
      const target = mark ?? findVessel(clause, ctx, (c, x) => parseMark(c, x) ?? null);
      if (target && /\b(?:bear|broadside)\b/.test(clause)) return anchorOrder("spring", { how: "bear", target });
      return anchorOrder("spring", { how: /\b(?:heave|haul)\b/.test(clause) ? "heave" : "rig" });
    }
    case "kedge": {
      const to = /\b(?:to|toward|towards) ((?:the )?[a-z]+(?: by [a-z]+| [a-z]*(?:east|west)\w*)?)\b/.exec(clause);
      const way = /\bastern\b/.test(clause) ? { astern: true as const } : /\bahead\b/.test(clause) ? { ahead: true as const } : /\bwindward\b/.test(clause) ? { windward: true as const } : (to && laidToward(to[1]!)) ?? {};
      return anchorOrder("kedge", { anchor: anchor ?? (/\bkedge\b/.test(clause) ? "kedge" : "stream"), ...way });
    }
    case "recover": return anchorOrder("recover");
    default: return anchorOrder(what, at);
  }
}

/** The sweeps' work said: half of them, fresh men, laid in, made ready, stopped, a distance or a turn, else got out. */
export function sweepsValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("sweeps", clause, ctx);
  if (lexed) return lexed;
  if (/\bhalf\b(?! an?\b)|\bevery other\b/.test(clause)) return { kind: "sweeps", work: "half" };
  if (/\b(?:relieve|relief|fresh|change|new (?:hands|men)|worn out|tired)\b/.test(clause)) return { kind: "sweeps", work: "relieve" };
  if (/^in$|\b(?:in sweeps|lay in|unship|stow|rest|avast|belay|cease|inboard)\b|\bsweeps in\b|\bstop (?:sweeping|rowing)\b/.test(clause)) return { kind: "sweeps", work: "in" };
  // In the pilot's channel, her head turned to the way out, or she pulled up to the line of his marks.
  const channel = ctx.marks.some((m) => m.place && m.id === "entry");
  if (channel && /\b(?:head|bows?|nose)\b.*\b(?:out|seaward|to sea)\b/.test(clause)) return { kind: "sweeps", work: "out", turn: "out" };
  if (channel && /\bline\b/.test(clause)) return { kind: "sweeps", work: "out", to: "line" };
  const found = sweepsFound(clause);
  if (found) return found;
  if (/\bstop\b/.test(clause)) return { kind: "sweeps", work: "in" };
  return { kind: "sweeps", work: "out", ...(/\b(?:only|alone)\b/.test(clause) ? { alone: true as const } : {}) };
}

/** Lights shown toward a light ashore: the count said, 1 to 4, else one. */
export function showLightValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("show-light", clause, ctx);
  if (lexed) return lexed;
  const m = /\b(a|an|one|two|three|four|1|2|3|4|single) (?:single )?(?:lights?|lanterns?)\b/.exec(clause);
  // Told that it is to be another night: two, whatever words he has for the lanterns (T225).
  if (!m && /\btomorrow\b|\banother night\b/.test(clause)) return { kind: "show-light", count: 2 };
  return { kind: "show-light", count: (m ? LIGHT_COUNTS[m[1]!] : 1) ?? 1 };
}

/**
 * Men sent to the guns (T82, T96 item 4): the men at work sent back, every crew to one side or both, or the marines or
 * the sail trimmers to make up the crews.
 */
export function manGunsValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("man-guns", clause, ctx);
  if (lexed) return lexed;
  const side = findGunSide(clause), sided = side ? { side } : {};
  const marines = /\b(?:marines?|soldiers|lobsters)\b/.test(clause), trimmers = /\b(?:trimmers|sails|waisters|afterguard|topmen)\b/.test(clause);
  if (marines && trimmers) return { kind: "man-guns", from: "both" };
  if (marines) return { kind: "man-guns", from: "marines" };
  if (trimmers) return { kind: "man-guns", from: "trimmers" };
  if (/\b(?:work|working|parties|party|repairs?|gangs?|carpenters?|back)\b/.test(clause)) return { kind: "man-guns", from: "work", ...sided };
  return { kind: "man-guns", from: "crews", ...sided };
}

/**
 * A remedy for the people's nerve (the-remedies.md, K3), as Jev's verb or the model's words name it: the lexicon's
 * reading if it has one, else the remedy by its words (the hatches, a cheer, the colours), else an officer sent to a
 * group, named by where it stands ("aft", "the bow guns") and the officer by name or rank when one is said.
 */
export function rallyValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("rally", clause, ctx);
  if (lexed) return lexed;
  const said = clause.toLowerCase();
  if (/\b(?:hatch(?:es|ways?)?|gratings?|ladders?|below|sentr(?:y|ies)|guards?)\b/.test(said) && !/\b(?:officer|lieutenant|mr|mister)\b/.test(said)) {
    return { kind: "rally", how: "hatches" };
  }
  if (/\b(?:cheers?|cheering|huzzas?|shout(?:ing)?|hurrah)\b/.test(said)) return { kind: "rally", how: "cheer" };
  if (/\b(?:colou?rs|ensign|flag|strike|struck|sinks?)\b/.test(said)) return { kind: "rally", how: "colours" };
  const to = rallyGroup(said), who = rallyWho(said);
  return { kind: "rally", how: "officer", ...(to ? { to } : {}), ...(who ? { who } : {}) };
}

/**
 * A disguise under false colours (T120), as Jev's verb or the model's words name it: the lexicon's reading if it has
 * one, else the disguise by its words (waving, below, French, slack; up or an end).
 */
const DISGUISE_HOWS = ["wave", "below", "hail-french", "slack", "up", "end"] as const;
export function disguiseValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("disguise", clause, ctx);
  if (lexed) return lexed;
  const said = clause.toLowerCase().trim();
  // The model's own word for it, in detail_words.
  const own = DISGUISE_HOWS.find((h) => said === h || said === h.replace("-", " "));
  if (own) return { kind: "disguise", how: own };
  if (/\bfrench\b|\btheir (?:own )?(?:language|tongue|lingo)\b/.test(said)) return { kind: "disguise", how: "hail-french" };
  if (/\b(?:slack|slovenly|sloppily|merchantman|coaster|lubber|badly|careless(?:ly)?|trader)\b/.test(said)) return { kind: "disguise", how: "slack" };
  if (/\b(?:belay|drop|end|enough|no more|forget|stop|done with)\b.*\b(?:disguise|masquerade|pretence|pretending|act(?:ing)?)\b|\b(?:stop|quit|done) pretending\b|\bback to normal\b/.test(said)) return { kind: "disguise", how: "end" };
  if (/\b(?:up|on deck)\b/.test(said)) return { kind: "disguise", how: "up" };
  if (/\b(?:below|hide|hidden|out of sight|off the (?:upper )?deck|short[- ]?handed)\b/.test(said)) return { kind: "disguise", how: "below" };
  return { kind: "disguise", how: "wave" };
}

/** The group at quarters said, in the lexicon's own words for it. */
function rallyGroup(said: string): string | undefined {
  if (/\bcarronades\b/.test(said)) return "carronades";
  if (/\bquarterdeck guns\b/.test(said)) return "quarterdeck guns";
  if (/\bforecastle guns\b/.test(said)) return "forecastle guns";
  if (/\b(?:sail )?trimmers\b/.test(said)) return "sail trimmers";
  if (/\bmarines\b/.test(said)) return "marines";
  if (/\bwaist\b/.test(said)) return "waist";
  if (/\b(?:aft|after|aftermost|stern)\b/.test(said)) return "after guns";
  if (/\b(?:forward|foremost|bow|bows)\b/.test(said)) return "forward guns";
  return undefined;
}

/** The officer named, as the lexicon keeps him: "mr lisle", "midshipman", "gunner". */
function rallyWho(said: string): string | undefined {
  const mr = /\b(?:mr\.?|mister) ([a-z]+)\b/.exec(said) ?? /^([a-z]+)'s to\b/.exec(said)
    // "Lisle forward to the guns": his name alone, and no word for the men.
    ?? /^(?!(?:men|hands|marines|trimmers|crews|guns|them|all|more|everyone|everybody|bring|come|go|run|move|right|further)\b)([a-z]+) (?:forward|aft) to\b/.exec(said);
  if (mr) return `mr ${mr[1]}`;
  if (/\b(?:midshipm[ae]n|mids?|young gentlem[ae]n)\b/.test(said)) return "midshipman";
  if (/\bsecond lieutenant\b/.test(said)) return "second lieutenant";
  if (/\bgunner\b/.test(said)) return "gunner";
  if (/\b(?:boatswain|bosun)\b/.test(said)) return "boatswain";
  return undefined;
}

/** Free fire and its range (T96 item 4), said with an order to fire as they bear: on any enemy, and only within effective range. */
export function findFreeFire(clause: string): { any?: true; within?: "effective" } {
  const said = ` ${clause}`;
  const any = ANY_ENEMY.test(said) || /\b(?:free fire|whatever bears|anything (?:\w+ )?that bears|anything french|(?:any|every) (?:\w+ )?(?:enemy|warship|frenchman))\b/.test(said);
  const within = EFFECTIVE.test(said) || /\b(?:effective|killing) range\b/.test(said);
  return { ...(any ? { any: true as const } : {}), ...(within ? { within: "effective" as const } : {}) };
}

/** The yaw made a standing order, each time the broadside is ready (T107 part 3). */
export const findYawEach = (clause: string) => YAW_EACH.test(` ${clause}`) || /\b(?:each|every) (?:time (?:a |the )?)?broadside\b/.test(clause);

/** The kind of gun asked about with the range (W, the user's UAT): the carronades, the long guns or the chasers. */
export function findGunKind(clause: string): "carronades" | "long" | "chasers" | undefined {
  if (/\bcarronades?\b|\bsmashers?\b/.test(clause)) return "carronades";
  if (/\bchasers?\b|\bchase guns?\b|\bbow guns?\b|\bstern guns?\b/.test(clause)) return "chasers";
  if (/\blong (?:guns?|nines|9s|sixes|6s|twelves|12s)\b/.test(clause)) return "long";
  return undefined;
}

/** The storming of a battery: the lexicon's reading, else destroying said or not, and the battery by where it stands. */
export function stormValues(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("storm", clause, ctx);
  if (lexed) return lexed;
  const men = royalistsIn(wordsOf(clause).join(" "));
  const where = /\b(?:battery|fort) (?:on|at) (?:the )?([a-z]+(?: (?!(?:is|was|that|which|and|the)\b)[a-z]+)?)\b/.exec(clause);
  const destroy = /\b(?:destroy|blow up|blow it up|burst|wreck)\b/.test(clause);
  // The landing place said: "ashore in the cove under the cape" (the live run of 2026-12-19).
  const at = /\b(?:in|at|into) (?:the )?(cove(?: (?:under|below|by) (?:the )?[a-z]+)?)\b/.exec(clause);
  return { kind: "storm", ...(where ? { battery: `battery on ${where[1]}` } : {}), ...(at ? { place: at[1]!.replace(/ the /, " ") } : {}),
    ...(destroy ? { work: "destroy" as const } : {}), ...(men ? { royalists: men.of } : {}) };
}

/**
 * The cutter said by name in an order to land, to take off or to put people into a boat: marked so, for the cutter is the boat meant when none is named too, and then another may be
 * put in her place (T305; boats.ts, `boatMeant`).
 */
export const cutterNamed = <T extends { kind: string; boat?: string }>(i: T, words: string): T =>
  (i.kind === "land" || i.kind === "take-off" || i.kind === "embark") && i.boat === "first-cutter" && /\bcutter\b/.test(words) ? { ...i, named: true } : i;

/** A party landed or taken off: the lexicon's reading, else the boat named (the cutter by default). */
export const landingValues = (kind: "land" | "take-off", clause: string, ctx: ParseContext): DeckIntent => cutterNamed(landingRead(kind, clause, ctx), clause);
function landingRead(kind: "land" | "take-off", clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs(kind, clause, ctx);
  if (lexed) return lexed;
  // The party and the cove by their words (the live run of 2026-12-19): guests or gentlemen are the passengers; the
  // party is the party when landed and the shore party when taken off, as the lexicon reads them.
  const party = /\b(?:passengers|guests|gentlemen|lady|agents)\b/.test(clause) ? "passengers"
    : /\b(?:soldiers|royalists|bretons)\b/.test(clause) ? "soldiers"
    : /\b(?:shore |landing )?party\b/.test(clause) ? (kind === "land" ? "party" : "shore party") : undefined;
  const place = /\bcove\b/.test(clause) ? "cove" : undefined;
  if (ctx.soldiers && (party === "passengers" || !party) && FOUR_STAY.test(clause)) return { kind: "take-off", boat: findBoat(clause) ?? "first-cutter", party: "soldiers", without: true };
  return { kind, boat: findBoat(clause) ?? "first-cutter", ...(party ? { party } : {}), ...(place ? { place } : {}) };
}
/** The passengers left in the ship while the boat goes. */
const FOUR_STAY = /\b(?:without|leaving|not) (?:the |our |any )?(?:passengers|guests|gentlemen|party)\b|\b(?:passengers|guests|gentlemen|party) (?:are to |is to |to |will |shall |must )?(?:stay|remain|wait|keep)\b/;

/** People put down into a boat alongside or brought up out of her: the lexicon's reading, else the boat, who they are, and whether it is out of her. */
export const embarkValues = (clause: string, ctx: ParseContext): DeckIntent => cutterNamed(embarkRead(clause, ctx), clause);
function embarkRead(clause: string, ctx: ParseContext): DeckIntent {
  const lexed = lexedAs("embark", clause, ctx);
  if (lexed) return lexed;
  const boat = findBoat(clause) ?? "first-cutter";
  // "I won't have the count and his people in any boat yet": of the four, and a no.
  if (ctx.soldiers && partyIn(clause).party && /\b(?:not|no|never|none|don't|won't|keep|stay|stays|remain|without)\b/.test(clause)) return { kind: "embark", boat: "first-cutter", stay: true };
  if (/\b(?:up|out|back|off|clear) (?:of|from|aboard|on board|on deck)\b|\b(?:off|remove|unload|disembark|clear)\b/.test(clause)) return { kind: "embark", boat, ...partyIn(clause), out: true };
  if (/\b(?:only|just|alone|but|besides|except)\b.*\b(?:crew|hands|oarsmen|seamen|sailors)\b|\b(?:crew|hands|oarsmen|seamen|sailors)\b.*\b(?:only|alone)\b/.test(clause)) return { kind: "embark", boat, crew: true };
  return { kind: "embark", boat, ...partyIn(clause) };
}
const partyIn = (clause: string): { party?: string } => (/\b(?:passengers|guests|gentlemen|lady|agents|visitors|count)\b/.test(clause) ? { party: "passengers" } : /\bparty\b/.test(clause) ? { party: "party" } : {});

/** The carronade in a boat's bow, or out of her: null when no boat is named, for the ship's own guns are carronades. */
export function boatGunValues(clause: string, ctx: ParseContext): DeckIntent | null {
  const lexed = lexedAs("boat-gun", clause, ctx);
  if (lexed) return lexed;
  const boat = findBoat(clause);
  return boat ? { kind: "boat-gun", boat, ...(/\b(?:out of|from|remove|unship|out|without)\b/.test(clause) ? { out: true as const } : {}) } : null;
}

/** A departure: the lexicon's reading of the fix, else none (the master asks from what). */
export function departureValues(clause: string, ctx: ParseContext): DeckIntent {
  // "Reckon from 48 41.5 north 2 28.3 west" (the live run of 2026-12-19): the fix without its verb.
  const fix = clause.replace(/^(?:reckon(?:ing)? from|start (?:the )?reckoning (?:at|from)) /, "");
  return lexedAs("departure", clause, ctx) ?? lexedAs("departure", `take a departure ${fix}`, ctx) ?? { kind: "departure", by: null };
}
