/**
 * The language model: the top tier of the layered parse, for lines the lexicon and Jev cannot
 * place (compound orders, unusual phrasing). It only translates words into a Reply. It never
 * decides what is possible; the engine validates whatever it returns.
 *
 * The output schema is flat (one object per order with nullable fields) rather than a union, so
 * it stays within what structured outputs accept and is easy to validate.
 */
import { z } from "zod";
import type { DeckKind, Intent, IntentKind } from "../orders/directive.ts";
import { BOAT_IDS, TOW_ASTERN, findAim, findAskedSide, findAtOnce, findBacking, findBoat, findChaserPort, findColours, findFresh, findGunSide, findParty, findRepairParty, findPrizeSteps, findRepair,
  findRuse, findShot, findSignalGunSide, findTrimGroups, QUIET, workJob,
  anchorValues, departureValues, findFreeFire, findGunKind, findYawEach, landingValues, manGunsValues, rallyValues, disguiseValues, glassAloftValues, showLightValues, stormValues, sweepsValues } from "./deck-lexicon.ts";
import { herVessel, type ParseContext } from "./context.ts";
import type { Reply } from "./reply.ts";
import { canonicalSails } from "../ship/groups.ts";
import { BY_BROADSIDES_SAID, HELD_SAID, findSails, findStationDistance } from "./slots.ts";
import { normalise } from "./normalise.ts";
import { findPlaceAsked } from "./lexicon.ts";

export interface ModelInterpreter {
  interpret(line: string, ctx: ParseContext): Promise<Reply>;
}

const SAILING_KINDS = ["steer", "full-and-by", "tack", "wear", "heave-to", "make-sail", "handle-sail", "carry-sail", "beat-to", "sail-course", "round", "make-for",
  "bring-to", "keep-station", "match-course", "keep-speed", "lay-aboard", "under-way", "intercept", "gauge", "rake", "refit", "belay"] as const satisfies readonly IntentKind[];
/**
 * The orders on deck (every-order-understood.md, O5), one kind for each closed value, as Jev's verbs
 * are, so that no field is added for them: their open values (a side, a shot, a boat, the sails, fresh
 * powder) come back in `detail_words`, in the captain's words, and are read by the deck reader's slot
 * finders; a target or vessel in `mark`.
 */
const DECK_KEYS = ["beat-to-quarters", "beat-retreat", "cast-loose-guns", "run-out-guns", "secure-guns", "load-guns", "fire-as-they-bear", "fire-broadside",
  "aim-guns", "cease-fire", "grapple", "cast-off-grapnels", "boarders-away", "muster-boarders", "hoist-out-boat", "hoist-in-boat", "send-boat-away",
  "recall-boat", "answer-signal", "ask-repeat", "make-of", "shiver-sails", "fill-sails", "back-sails", "spill-sails", "ask-con", "ask-intentions", "ask-advice", "ask-signal",
  // Taught at the re-record of 2026-12-11 (docs/review/rerecord-queue.md).
  "fire-warning", "fire-chasers", "take-possession", "ask-guns", "ask-losses", "sound-well", "ask-damage", "ask-sight", "ask-prizes", "ask-position", "hoist-colours", "haul-down-colours",
  "gain-time", "man-pumps", "secure-pumps", "signal-prize", "signal-all-prizes", "bend-sails", "spares-up", "bend-storm-canvas", "bend-ordinary-canvas", "shift-chasers", "return-chasers",
  "take-in-tow", "cast-off-tow", "signal-gun", "repair", "save-wreck", "cut-away-wreck", "engage",
  // Taught at the re-record of 2026-12-13.
  "spares-down", "clear-away-boat", "secure-boat",
  // Taught at the re-record of 2026-12-15.
  "ask-work", "ask-boats", "hail-for-boat",
  // Taught at the re-record of 2026-12-19.
  "repel-boarders", "man-guns", "ask-which", "ask-sail", "darken-ship", "show-lights", "show-light", "keep-lead", "lead-both", "cast-lead", "stop-lead", "deep-sea-lead", "ask-depth", "bend-cables", "come-to-anchor", "let-go-anchor", "veer-cable", "heave-in-cable", "weigh-anchor", "slip-cable", "cut-cable", "spring", "lay-out-anchor", "recover-anchor", "ask-anchor", "land", "take-off", "storm", "withdraw", "ask-tide", "ask-bearing", "ask-aground", "ask-float", "ask-moon", "ask-bottom", "ask-draught", "departure", "yaw", "ask-our-speed", "ask-gun-range", "ask-guns-bear", "ask-guns-ready", "sweeps", "ask-people", "rally", "discretion", "disguise", "make-port", "glass-aloft"] as const;
type DeckModelKind = (typeof DECK_KEYS)[number];
const DECK_MODEL_KINDS: Record<DeckModelKind, DeckKind | "ask"> = {
  "beat-to-quarters": "quarters", "beat-retreat": "quarters", "cast-loose-guns": "guns", "run-out-guns": "guns", "secure-guns": "guns", "load-guns": "load",
  "fire-as-they-bear": "fire", "fire-broadside": "fire", "aim-guns": "aim", "cease-fire": "cease-fire", grapple: "grapple", "cast-off-grapnels": "cast-off",
  "boarders-away": "boarders", "muster-boarders": "boarders", "hoist-out-boat": "hoist", "hoist-in-boat": "hoist", "send-boat-away": "boat", "recall-boat": "boat",
  "answer-signal": "signal", "ask-repeat": "signal", "make-of": "make-of", "shiver-sails": "trim-sail", "fill-sails": "trim-sail", "back-sails": "trim-sail",
  "spill-sails": "trim-sail", "ask-con": "ask", "ask-intentions": "ask", "ask-advice": "ask", "ask-signal": "ask",
  "fire-warning": "fire", "fire-chasers": "fire", "take-possession": "boat", "ask-guns": "ask", "ask-losses": "ask", "sound-well": "ask", "ask-damage": "ask", "ask-sight": "ask",
  "ask-prizes": "ask", "ask-position": "ask", "hoist-colours": "colours", "haul-down-colours": "colours", "gain-time": "signal", "man-pumps": "pumps", "secure-pumps": "pumps",
  "signal-prize": "signal-vessel", "signal-all-prizes": "signal-vessel", "bend-sails": "bend", "spares-up": "bend", "bend-storm-canvas": "bend", "bend-ordinary-canvas": "bend", "shift-chasers": "chasers",
  "return-chasers": "chasers", "take-in-tow": "tow", "cast-off-tow": "tow", "signal-gun": "gun", repair: "repair", "save-wreck": "wreck", "cut-away-wreck": "wreck", engage: "fire",
  "spares-down": "bend", "clear-away-boat": "hoist", "secure-boat": "hoist",
  "ask-work": "ask", "ask-boats": "ask", "hail-for-boat": "hail-boat",
  "repel-boarders": "repel-boarders", "man-guns": "man-guns", "ask-which": "ask", "ask-sail": "ask", "darken-ship": "lights", "show-lights": "lights", "show-light": "show-light", "keep-lead": "lead", "lead-both": "lead", "cast-lead": "lead", "stop-lead": "lead", "deep-sea-lead": "lead", "ask-depth": "ask", "bend-cables": "anchor", "come-to-anchor": "anchor", "let-go-anchor": "anchor", "veer-cable": "anchor", "heave-in-cable": "anchor", "weigh-anchor": "anchor", "slip-cable": "anchor", "cut-cable": "anchor", spring: "anchor", "lay-out-anchor": "anchor", "recover-anchor": "anchor", "ask-anchor": "ask", land: "land", "take-off": "take-off", storm: "storm", withdraw: "withdraw", "ask-tide": "ask", "ask-bearing": "ask", "ask-aground": "ask", "ask-float": "ask", "ask-moon": "ask", "ask-bottom": "ask", "ask-draught": "ask", departure: "departure", yaw: "yaw", "ask-our-speed": "ask", "ask-gun-range": "ask", "ask-guns-bear": "ask", "ask-guns-ready": "ask", sweeps: "sweeps", "ask-people": "ask", rally: "rally", discretion: "discretion", disguise: "disguise", "make-port": "make-port", "glass-aloft": "glass-aloft",
};
const KINDS = [...SAILING_KINDS, ...DECK_KEYS] as const;
/** The order kind a model kind names: a sailing kind is its own, a deck kind the order it is one of. */
const kindOf = (k: string): IntentKind => (DECK_MODEL_KINDS as Record<string, IntentKind>)[k] ?? (k as IntentKind);

/** Every kind of order the model can name (test/command/coverage.test.ts). */
export const MODEL_INTENT_KINDS: ReadonlySet<IntentKind> = new Set(KINDS.map(kindOf));

/** Why the words are no order: the officer's answer is written in code from this (every-order-understood.md, section 2). */
const REASONS = ["none", "question", "greeting", "negated", "not-an-order", "not-understood"] as const;
const SIDE = z.enum(["larboard", "starboard"]).nullable();

const OrderSchema = z.object({
  kind: z.enum(KINDS),
  course_kind: z.enum(["absolute", "relative", "wind"]).nullable(),
  degrees: z.number().nullable(),
  tack: SIDE,
  preset: z.string().nullable(),
  sail_work: z.enum(["clew-up", "furl", "set", "let-fly", "reef"]).nullable(),
  sails: z.string().nullable(),
  bearing: z.number().nullable(),
  distance_nm: z.number().nullable(),
  mark: z.string().nullable(),
  side: SIDE,
  station_mode: z.enum(["match", "station", "close", "separate"]).nullable(),
  rate_kn: z.number().nullable(),
  until_words: z.string().nullable(),
  station_part: z.enum(["astern", "ahead", "bow", "beam", "quarter"]).nullable(),
  station_side: z.enum(["larboard", "starboard", "lee", "weather"]).nullable(),
  station_range_words: z.string().nullable(),
  // Not nullable: the API refuses a schema with more than 16 fields of a union type, and counts 15
  // here already (test/command/taught-verbs.test.ts). So the newer orders share fields: rate_kn
  // holds a speed, station_side her side by the wind.
  with_speed: z.boolean(),
  // The captain's own words for an order on deck's values ("starboard", "grape", "the launch", "fresh powder"), or "".
  detail_words: z.string(),
});

export const ModelOutputSchema = z.object({
  kind: z.enum(["directive", "clarify", "no-order"]),
  orders: z.array(OrderSchema),
  clarify_about: z.enum(KINDS).nullable(),
  // Not nullable: an enum with "none" is no union type, and adds nothing to the API's count.
  reason: z.enum(REASONS),
  words: z.string(),
});

export type ModelOutput = z.infer<typeof ModelOutputSchema>;

export const MODEL = "claude-opus-5-5";

export const SYSTEM_PROMPT = `You interpret orders given by the captain of a Royal Navy sailing frigate, about 1800, to his officers. You translate the captain's words into structured orders. You never judge whether an order is wise or possible; the ship's officers do that.

Return one of:
- kind "directive": the captain gave one or more orders. Put them in "orders" in the sequence they are to be carried out ("tack, then make for No. 1" is two orders).
- kind "clarify": the captain gave an order but left out something the officers need (which mark, what course, what sail), or it could mean two different orders. Set "clarify_about" to the order kind, and put the officer's short question in "words".
- kind "no-order": the words are not one of the orders below: a question, a greeting or remark, an order NOT to do something, or an order of a kind not listed (the crew, meals). Engaging or attacking a vessel ("engage the hoy", "attack her", "engage the enemy") is an order: "engage". Set "reason": "question" (a question, but not "what do you make of her?", which is the order "make-of", nor a question to the master about who has the helm, what he intends or what he would advise, which are "ask-con", "ask-intentions" and "ask-advice", nor "what was her signal?", which is "ask-signal", nor a question about our guns, our losses, the water in the well, our damage, the vessels in sight, our prizes, our position, the work in hand, where our boats are, or the other questions to the officers listed below ("ask-which", "ask-sail", "ask-depth", "ask-anchor", "ask-tide", "ask-bearing", "ask-aground", "ask-float", "ask-moon", "ask-bottom", "ask-draught", "ask-our-speed", "ask-gun-range", "ask-guns-bear", "ask-guns-ready", "ask-people"), which are "ask-guns", "ask-losses", "sound-well", "ask-damage", "ask-sight", "ask-prizes", "ask-position", "ask-work", "ask-boats" and those), "greeting" (a greeting or remark), "negated" (an order not to do something), "not-an-order" (an order of a kind not listed), or "not-understood" (words you cannot make out). For every other kind, "reason" is "none".
For a "clarify", put the officer's short question, in period voice, in "words". The officer knows nothing you are not told here: never state a fact about the ship, the wind, the sea, the enemy or the crew. For a "no-order", "words" is used only for a greeting: return it in kind, in a few words, and promise nothing; otherwise leave "words" empty.

The order kinds and their fields (set every field not used to null, with_speed to false, and detail_words to ""):
- "steer": course_kind and degrees, and distance_nm if the captain gives a distance to run on the course ("steer ESE for 9.3 cables"), else null. A cable is a tenth of a nautical mile, so 9.3 cables is 0.93.
  - course_kind "absolute": degrees true (0 = north, 90 = east). Compass points are 11.25 degrees each: NNE 22.5, NE 45, NW by N 326.25; "a quarter north" adds or subtracts 2.8125 towards north, "half" 5.625.
  - course_kind "relative": a turn from the present heading, + to starboard (right), - to larboard (port, left). "Two points to starboard" is +22.5.
  - course_kind "wind": a turn relative to the wind, + towards the wind (luff, bring her up), - away from it (bear away, keep her away). One point unless an amount is given.
  - "Steady", "keep her so": relative 0.
- "full-and-by": sail close-hauled; tack "larboard" or "starboard" if a tack is named, else null.
- "tack" (bow through the wind: come about, go about), "wear" (stern through the wind, also gybe or veer), "heave-to" (stop by backing sails; also lie to, bring her to).
- "under-way": get her moving again when she is stalled (in irons, taken aback, going astern, lying stopped): the master takes the helm and the sails until she answers her helm ("get her under way", "get us out of irons", "fill away", "pay her off"); tack "larboard" or "starboard" if one is named, else null. Not the trimming of particular sails ("fill the main topsail" is "fill-sails"). A course to steer afterwards is a second order: "steer".
- "make-sail": preset, which must be exactly one of the sail plans listed in the situation.
- "handle-sail": work on particular sails, named singly or by kind, leaving the others as they are (not a whole sail plan). sail_work: "clew-up" (clew up, haul up, brail up, haul down: gathered up into its gear, not furled), "furl" (furl, hand, stow), "set" (set, sheet home), "let-fly" (let fly or let go its sheets or halyards), or "reef" (take a reef in one sail). sails: one of "royals", "topgallants", "topsails", "courses", "headsails", "staysails", "spanker", "jib", "everything", or a single sail such as "fore topsail", "main topgallant", "main course" (the mainsail), "fore course" (the foresail), "main staysail".
- "carry-sail": a standing order to carry as much sail as she safely can, the master choosing the sail and changing it as the wind changes ("make all sail she can carry", "crack on"). It names no sail plan.
- "beat-to": work to windward to a point at bearing (degrees true) and distance_nm (nautical miles; a bare number is miles).
- "sail-course": sail the rest of the marked trial course.
- "round": round a mark; mark is its id from the situation; side "larboard" or "starboard" if the captain says which side to leave it, else null.
- "make-for": sail to a mark; mark is its id. If the captain names a point a distance and direction from the mark ("a mile north of the cove"), bearing is the true bearing from the mark to the point and distance_nm its distance, else both null.
- "bring-to": sail to a mark and heave to close by it; mark is its id.
- "keep-station": keep the ship placed against a vessel under way (only a mark listed as a vessel); mark is the vessel's id. station_mode:
  - "match": match her speed, keep pace or company with her; the captain keeps the helm. rate_kn only if the captain wants so many knots over her speed ("give us a knot on the hoy": 1) or under it ("half a knot slower than her", "let her gain a knot on us": negative), else null. No other station field.
  - "station": keep a station on her (closing her and running parallel to her at a distance is a station on her beam: "close with her to two cables running parallel to her", "run alongside her at two cables" are station_part "beam" with the distance; "follow the hoy", with no more said, is station_part "astern" and station_range_words "two cables"): station_part "astern", "ahead", "bow", "beam" or "quarter" if named (abeam is "beam"; "keep the hoy on our beam" and "keep abeam of her" are station_part "beam" with station_side null), station_side "larboard", "starboard", "lee" or "weather" if named, and station_range_words the distance as the captain said it ("two cables", "half a cable", "pistol shot"), else null.
  - "close": close on her, chase her, come up with her; rate_kn the knots to close at if given, and until_words the distance to stop at, as the captain said it ("a cable", "half musket shot", "200 yards"), else null.
  - "separate": open the distance, draw off, let her draw ahead; rate_kn and until_words as for "close".
- "match-course": steer the same course as a vessel, parallel to her, as she alters it ("match course with the hoy", "sail parallel to her"); mark is the vessel's id; with_speed true if her speed is to be matched as well ("match her course and speed"). A compass course is "steer", not this.
- "keep-speed": hold a speed of our own through the water, the officers making and shortening sail for it, with no vessel named ("make four knots", "slow to three knots"); rate_kn the knots.
- "lay-aboard": bring the ship right alongside a vessel so that she can be grappled ("lay her aboard", "come alongside the hoy"); mark is the vessel's id; side is the side of HER that we come alongside, if said: "on her starboard side" is side "starboard"; "starboard side to" means our starboard side against her, so side "larboard". If her side is named by the wind ("on her weather side", "to leeward of her"), set station_side "weather" or "lee" and leave side null. Preparing, mustering or sending the boarders ("prepare boarders", "stand by to board") is not this order: it is "muster-boarders" or "boarders-away".
- "intercept": steer to meet a vessel under way where she will be, cutting her off, rather than chasing where she is ("intercept the hoy", "head her off"); mark is the vessel's id.
- "gauge": take the weather gauge of a vessel: work to windward of her and keep station there, directly to windward of her ("take the weather gauge of the hoy", "get to windward of her", "gain the wind of the hoy"); mark is the vessel's id; station_range_words the distance if named ("three cables off"), else null.
- "rake": cross close under a vessel's stern, or across her bows, so that our broadside fires down the length of her decks ("cross her stern and rake her", "rake the hoy", "pass under her stern"); mark is the vessel's id. "Cross her stern and rake her" is ONE "rake" order, never two.
- "yaw": turn the ship for a minute to bring the broadside to bear on a vessel ahead or astern, fire as the guns bear, and come back to the course ("yaw", "yaw to bring the guns to bear on the brig", "luff up for a moment to give her our broadside and then resume the chase"); mark is the vessel if named. If it is to be done each time the broadside is ready, put "each broadside" in detail_words.
- "refit": draw off out of the enemy's gunshot, heave to and put the sails and rigging to rights ("haul off and refit", "stand off out of range and repair").
- "belay": cancel the last order.

The orders on deck, carried out alongside the helm and sail orders. For these, put in detail_words the captain's own words for a side ("starboard", "larboard"), a shot ("grape", "double shot", "chain"), fresh powder ("fresh powder"), her hull or rigging, a boat ("the launch", "the cutter") or the sails ("the main topsail", "the topsails"), as he said them, or "" if he named none; mark is the target or vessel named, by its id, else null.
- "beat-to-quarters" (beat to quarters, clear for action; if quietly, without the drum, put "quietly" in detail_words), "beat-retreat" (beat the retreat, stand the men down from quarters).
- "cast-loose-guns", "run-out-guns" (open the ports and haul the guns out), "secure-guns" (run them in and lash them): a side in detail_words if named.
- "load-guns": load the guns; a shot, a side, or fresh powder ("draw the charges and reload with fresh powder") in detail_words.
- "fire-as-they-bear": each gun fires as it bears where the ship lies ("fire as they bear", "open fire", "fire at will", "fire on the cask", "engage the hoy with the guns as they bear"); mark is the target if named. With no target and on any enemy ("fire as they bear on any enemy", "free fire", "let fly at anything French that bears"), put "any enemy" in detail_words; only within effective range ("hold your fire till she is within effective range", "don't waste shot beyond effective range"), put "effective range" in detail_words. Engaging or attacking a vessel, with no more said, is "engage".
- "engage": engage or attack a vessel: the master closes her on her quarter to gun range if she is beyond it, then keeps her on our beam while the guns fire as they bear ("engage the hoy", "attack her", "engage the enemy", "bring her to action"); mark is the vessel's id if she is named, and null for "her" or "the enemy".
- "fire-warning": one gun fired with shot a cable ahead of a vessel, across her bows, to bring her to ("fire a warning shot at the hoy", "a shot across her bows"); mark is the vessel if named. A gun fired with no shot to leeward or windward is "signal-gun".
- "fire-chasers": only the chase guns fire, as they bear, the broadside holding its fire ("fire the bow chasers", "fire the bow guns", "fire the stern chasers at the hoy"); "bow" or "stern" in detail_words if named; mark is the target if named. Shifting guns to the chase ports is "shift-chasers".
- "fire-broadside": every ready gun of a side fires together, once; a side in detail_words; mark is the target if named. Or, with "by broadsides" or "hold fire for a broadside", the standing order to fire each side's broadside whenever it is ready: put "by broadsides" in detail_words. "Stand by to fire", "on my word", "hold your fire till I give the word" or "load and hold" is fire-broadside with those words in its detail: the guns held loaded and run out for the captain's word. "Hold your fire" alone is still cease-fire.
- "aim-guns": "hull", "rigging" (her masts, spars, sails) or "decks" (her people, her waist: "sweep her decks", "fire into her waist") in detail_words. "cease-fire": stop firing.
- "grapple" (throw the grapnels), "cast-off-grapnels" (let go the grapnels), "boarders-away" (send the boarders across), "muster-boarders" (make the boarders ready, not yet sent).
- "hoist-out-boat", "hoist-in-boat", "send-boat-away" (send a boat in the water away under her officer), "recall-boat": the boat in detail_words. A boat hoisted out to be towed astern on her painter ("hoist out the cutter and tow her astern", "veer the cutter astern", "take the cutter in tow") is "hoist-out-boat" with "tow" added to detail_words ("the cutter, tow").
- "clear-away-boat": a boat made ready to hoist out, gripes off and tackles rigged, her crew mustered and armed and her officer named, not yet put in the water ("clear away the cutter", "ready the cutter to go in the water", "prepare to hoist out the jolly boat"). "secure-boat": a boat cleared away stood down and griped in her place again ("secure the cutter"). The boat in detail_words.
- "take-possession": send a boat to put a prize crew aboard a vessel that has struck ("send the cutter to take possession of the hoy", "send a prize crew to her"); mark is the vessel if named, the boat in detail_words.
- "hail-for-boat": hail a vessel that has struck to send her own boat across to us, with her captain or master and his papers ("hail the hoy to send her boat", "order her to send her captain across", "have her send a boat"); mark is the vessel if named.
- "answer-signal" (answer a boat's signal), "ask-repeat" (ask her to repeat a signal).
- "make-of": the captain asks what the officers make of a vessel, her bearing, distance, course or speed ("what do you make of the hoy?"); mark is the vessel's id ("her" is the vessel the situation says for "her").
- "ask-con": the captain asks the master who has the helm and the sails, he or the master ("who has the helm?", "am I conning her or are you?"). "ask-intentions": he asks the master what he means to do next with the ship ("what are your intentions?", "how do you mean to go about it?"). "ask-advice": he asks the master what he would advise doing now ("what would you advise?", "what would serve?"). "ask-signal": he asks the signal midshipman what the last signal made to us was ("what was her signal?", "what did the cutter signal?"), not to have her make it again, which is "ask-repeat". "ask-guns": he asks the first lieutenant what our guns hold, what shot and aim they have, or how much powder is left ("which guns are loaded?", "are the larboard guns still charged?", "what are we aiming at?"), with the side in detail_words if one is named ("larboard", "lee"). "ask-losses": how many of our own men are killed and wounded ("what's the butcher's bill?"). "sound-well": have the well sounded, how much water is in the hold ("is she making water?"). "ask-damage": a report of our damage and the repairs in hand ("damage report", "how badly are we hit?"). "ask-sight": what vessels are in sight and where ("where are the merchants?"). "ask-prizes": how many prizes we have taken. "ask-position": our position by the master's reckoning ("what's our position?", "where are we?"). "ask-work": what work is in hand, the parties at it and how long each will be ("what are the hands doing?", "is a crew fishing the mainmast?"), with the job asked about in detail_words if one is named ("the mainmast", "the leak", "the pumps"). "ask-boats": where our own boats are and which are aboard ("where are our boats?", "what boat is on board?"). All are orders, answered at once.
- "shiver-sails", "fill-sails", "spill-sails" (every sail at once): the sails in detail_words. Spilling some sails and keeping others drawing ("spill everything but the topsails") names a sail plan: it is "make-sail".
- "back-sails": brace yards aback, so the wind presses on the fore side of the sails, to check her way or stop her quickly, without heaving to. The topsails or yards named go in detail_words, one or several ("the main topsail", "the main and mizzen topsails"). With every sail named or none ("lay all aback", "all aback", "throw everything aback", "stop her with the yards aback") put "all" in detail_words. If the captain says it is to be done at once, now or this instant, or without first taking in sail, add "at once" to detail_words ("the main topsail, at once"; "all, at once").
- "hoist-colours": hoist colours: French as a ruse ("hoist French colours", "show them the tricolour", "hoist false colours"; put "French" in detail_words), or our own, which may be called British, English, navy, the King's colours or the red, white or blue ensign ("hoist our colours", "run up the ensign"; put "own" in detail_words). "haul-down-colours": haul colours down or show none: the French hauled down (put "French" in detail_words), or no colours shown ("show no colours"). Hauling down our own colours is to surrender: put "own" in detail_words, and the officers will answer it.
- "gain-time": gain time against a private signal or challenge we cannot answer, by a ruse; in detail_words the ruse in the captain's words: wrong flags run up slowly ("wrong"), the halyards fouled or jammed ("foul"), flags hoisted and lowered in a muddle ("muddle"), or "" if none is named.
- "man-pumps": men to the pumps ("man the pumps", "pump ship"); in detail_words so many men ("ten men") and where they come from ("from the guns", "from the starboard guns", "from the sail trimmers", "the idlers" or "the spare hands"), as said. "secure-pumps": the pumps secured and the men sent back.
- "signal-prize": a flag signal to one of our prizes, mark her id; "signal-all-prizes": the same to all of them. In detail_words the signal's steps in the captain's words, joined by "then": heave to, close us, follow us, steer a course for so many miles ("steer west for three miles"), make for a port ("make for Plymouth"; home is a port), keep so many miles from a vessel ("keep two miles from the hoy", "keep a mile from us"), take a vessel in tow ("take the hoy in tow"), or annul the last signal. A signal to our own boat is not this.
- "bend-sails": a split sail replaced by a new one from the sail room, the sail named in detail_words ("the fore topsail", "the jib"), or "" for every split sail. "spares-up": the spare topsails got up into the tops, ready to bend, before action. "spares-down": the spare topsails struck down from the tops into the sail room again, after action. "bend-storm-canvas": the storm canvas bent in place of the staysails and spanker, for a gale. "bend-ordinary-canvas": the ordinary canvas bent again in place of the storm canvas.
- "shift-chasers": guns shifted to the bow or stern ports to fire ahead or astern ("shift guns to the bow ports", "man the stern chasers"), "bow" or "stern" in detail_words. "return-chasers": the chase guns back to their broadside ports.
- "take-in-tow": a vessel taken in tow by our own ship with a hawser; mark is her id. A prize told to take a vessel in tow ("signal the hoy to take her in tow") is a step of "signal-prize", not this. "cast-off-tow": the tow cast off, slipped or cut.
- "signal-gun": a gun fired with no shot as a sign: "leeward" in detail_words (in friendship, "a lee gun") or "windward" (a challenge, "a weather gun").
- "repair": repairs to our own damage; in detail_words what is to be repaired in the captain's words ("the shot holes", "the leak" (fothered), "the rigging" (knotted and spliced), "the sails", a mast to be fished, "the mainmast", "the fore topmast"), or "" for every repair, and so many men and where from if said ("ten men from the guns", "men from the guns", "the idlers"). Men given to the sailmaker are for "the sails", to the boatswain for "the rigging" ("give the sailmaker four hands": "the sails, four men").
- "save-wreck": the wreck of a fallen mast got aboard, its spars and sails saved. "cut-away-wreck": the wreck cut away.
- "repel-boarders": our people mustered at the side with pikes and cutlasses to meet boarders, not to board her ("prepare to repel boarders", "pikes and cutlasses").
- "man-guns": more men sent to the great guns; in detail_words whom, as said: the marines ("marines"), men from the sails ("trimmers"), every gun crew to one side or both ("every crew", with the side if named, or "both sides"), or the men at work about the ship sent back to the guns from repairs, sail bending, fishing spars or the pumps ("work", with the side if named: "send men back to the guns", "get the repair gangs back on the guns").
- "darken-ship": put out every light the ship shows; "show-lights": light them again. "show-light": answer a light seen ashore with lights shown toward it, the number in detail_words ("two lights"), one unless told.
- "keep-lead": a leadsman kept heaving in the chains; "lead-both": one in each chains; "cast-lead": a single cast; "stop-lead": the leadsman out of the chains; "deep-sea-lead": hove to for a cast of the deep-sea lead.
- The anchors, with the anchor named in detail_words ("the small bower", "the kedge"), and so many fathoms, "long service", "short stay", "more", "astern" or "ahead" as said: "bend-cables" (the cables bent and the anchors cock-billed, ready to let go), "come-to-anchor" (anchor where she is, perhaps in a depth said, with "spring" if said), "let-go-anchor", "veer-cable" (veer more cable: "pay out the small bower to sixty fathoms", "ease the best bower some more"), "heave-in-cable" (to so many fathoms or a short stay), "weigh-anchor", "slip-cable" (with a buoy on the end), "cut-cable", "spring" (put a spring on the cable, heave on it, or bring the broadside to bear with it on a vessel or mark, mark its id), "lay-out-anchor" (the kedge, the stream or a bower carried out by boat to warp or heave her off), "recover-anchor" (a slipped anchor picked up by its buoy).
- "land": a boat sent to put people ashore ("land the passengers at the cove", "put the party ashore"); "take-off": a boat sent to bring people off a beach ("take off the shore party"). In detail_words the captain's own words of the order ("land the passengers at the cove in the cutter").
- "storm": a party landed to take a battery ashore from the land side ("storm the battery", "send the boats to spike the guns", "land the party at the cove to destroy the battery"); in detail_words the captain's own words of the order. "withdraw": the party ashore recalled to the boats ("recall the party").
- "departure": the captain gives the master a fix to reckon from: a place's bearing and distance, two places' bearings, or a latitude and longitude ("take a departure, the cove bears south two miles", "our position is 48 41.5 N 2 28.3 W"); in detail_words the fix in the captain's own words ("the cove bears south two miles"), or "" if he gives none.
- "rally": the captain steadies his people's nerve in action; in detail_words the remedy: "hatches" (the hatches laid with a guard, none to run below), "cheer" (the people to cheer), "colours" (the colours declared not to be struck), or an officer sent to steady a group at quarters, as "<officer> to the <group>": the officer only if one is named ("mr lisle", "a midshipman", "the gunner"), the group one of "after guns", "forward guns", "waist", "forecastle guns", "quarterdeck guns", "carronades", "sail trimmers" or "marines" ("mr lisle to the after guns", "a midshipman to the forward guns", "the after guns"). "discretion": the captain, below wounded, leaves the fight to the first lieutenant's judgement ("fight her as you see fit", "use your discretion").
- "disguise": under false colours, the captain makes her look a harmless French merchantman; in detail_words how: "wave" (the people to wave and cheer at her), "below" (the people sent below but a dozen hands), "hail-french" (an officer hails her in French), "slack" (a slack ship: topgallants in, sail handled lubberly), "up" (the people up again, or the cheering stopped), or "end" (the whole disguise dropped) ("have the people wave to her", "send the hands below", "hail her in French", "sail her like a merchantman", "up the people", "belay the disguise").
- "make-port": the day's work done, make for the rendezvous with the prizes and let the rest of the convoy go ("make for port", "that will do for today", "gather the prizes and make sail for home", "let the rest go"). No fields.
- "glass-aloft": send an officer aloft with a glass to make out a distant ship ("take a glass to the masthead"); calling him down again ("come down from the masthead") is the same kind with "down" in detail_words.
- "sweeps": row her with the sweeps, the long oars; in detail_words "out", "half" (half of them manned), "in" (laid in) or "relieve" (fresh men to them).
- Questions to the officers, answered at once: "ask-which": which vessel the officer just spoke of ("which ship?"). "ask-sail": what sail our own ship is under ("what sail is set?"); "what sail is the brig carrying?" is "make-of". "ask-depth": what water she is in ("what water have we?", "how deep is it?"). "ask-anchor": how she rides at anchor, whether it holds, the cable out. "ask-tide": when high or low water is, and whether the tide is making or ebbing. "ask-bearing": where a place lies, a bearing and a distance ("where is the cove?", "how does the land bear?"); mark is the place's id if it is listed, and the place in detail_words as said. "ask-aground": whether she is aground. "ask-float": when the tide will float her. "ask-moon": the moon's age and when she rises or sets. "ask-bottom": what the bottom is under her ("what's on the arming?"). "ask-draught": how much water the ship draws ("what does she draw?"). "ask-our-speed": our own ship's speed by the log ("how fast are we going?"); her speed, of a vessel, is "make-of". "ask-gun-range": how far our guns reach, with "carronades", "long guns" or "chasers" in detail_words if named. "ask-guns-bear": whether our guns bear on a vessel and how to bring them to bear ("will the guns bear on her?"); mark is the vessel if named. "ask-guns-ready": when the guns will be loaded and ready to fire ("when can we fire?"), with the side in detail_words if named. "ask-people": how our ship's company are, their spirits and their regard for the captain ("how are the people?", "are the men in good heart?"), not the work they are at ("ask-work") nor our losses.
The captain may use a landsman's or a modern word (left and right for larboard and starboard, "speed up" for make more sail, "stop" for heave to): read it as the sea's order; where it has two sea meanings ("turn her round": tack or wear) ask which. "Fighting sail", "fighting tops" or "battle sails" is the courses hauled up and the topgallants taken in: two handle-sail orders, the second after the first.
The guns fire only on a vessel or mark listed in the situation, never on our own boats: "fire the cutter" is a "no-order" (reason "not-an-order").

Only name marks and sail plans listed in the situation. If the captain names a mark that is not listed, or one that fits several, return "clarify".
"Her", with no vessel named, means the vessel the situation says. If the situation says no vessel for "her", or the vessel named is not listed as a vessel in sight, return "clarify" with clarify_about the order kind, and in "words" ask which vessel, naming every vessel in sight by its name: "Which vessel, sir, the hoy or the cutter?", or with one in sight "Which vessel, sir? I see only the hoy."
Never drop part of an order. If the captain gives something these orders cannot hold, such as a speed for any order but "keep-station" and "keep-speed" ("steer east at 4 knots"), or a time ("for twenty minutes"), return "clarify" and ask about it.`;

/** The situation the captain can see, for the user turn. */
function situation(ctx: ParseContext): string {
  const marks = ctx.marks.map((m) => `- id "${m.id}": ${[m.name, ...m.aliases].join(", also called ")}`).join("\n") || "- none in sight";
  const her = herVessel(ctx);
  const vessels = ctx.vessels?.length
    ? `\nVessels in sight: ${ctx.vessels.map((v) => `"${v}"`).join(", ")}.${her ? ` "Her", with no vessel named, means "${her}".` : ' "Her" alone names no one of them.'}`
    : "\nVessels in sight: none.";
  return `Sail plans: ${ctx.presets.map((p) => `"${p}"`).join(", ")}\nMarks in sight:\n${marks}${vessels}`;
}

/** What identifies a request, for recorded answers: a changed prompt misses its recording. */
export function modelRequestKey(line: string, ctx: ParseContext) {
  return { model: MODEL, system: SYSTEM_PROMPT, situation: situation(ctx), line };
}

type Order = ModelOutput["orders"][number];

/** One order from the model as an Intent, or the kind of order whose values are missing. */
function toIntent(o: Order, ctx?: ParseContext): Intent | { missing: IntentKind } {
  const need = <T>(v: T | null): v is T => v !== null;
  switch (o.kind) {
    case "steer":
      if (!need(o.course_kind) || !need(o.degrees)) return { missing: "steer" };
      return need(o.distance_nm)
        ? { kind: "steer", course: { kind: o.course_kind, deg: o.degrees }, distanceNm: o.distance_nm }
        : { kind: "steer", course: { kind: o.course_kind, deg: o.degrees } };
    case "full-and-by": return o.tack ? { kind: "full-and-by", tack: o.tack } : { kind: "full-and-by" };
    case "make-sail": return need(o.preset) ? { kind: "make-sail", preset: o.preset } : { missing: "make-sail" };
    case "handle-sail": {
      const sails = need(o.sails) ? canonicalSails(o.sails) : null;
      return need(o.sail_work) && sails ? { kind: "handle-sail", work: o.sail_work, sails } : { missing: "handle-sail" };
    }
    case "beat-to":
      return need(o.bearing) && need(o.distance_nm) ? { kind: "beat-to", bearing: o.bearing, distanceNm: o.distance_nm } : { missing: "beat-to" };
    case "round":
      if (!need(o.mark)) return { missing: "round" };
      return o.side ? { kind: "round", mark: o.mark, side: o.side } : { kind: "round", mark: o.mark };
    case "make-for":
      if (!need(o.mark)) return { missing: "make-for" };
      // A point given from the mark ("a mile north of the cove", J6's UAT).
      return need(o.bearing) && need(o.distance_nm) ? { kind: "make-for", target: o.mark, off: { bearing: o.bearing, nm: o.distance_nm } } : { kind: "make-for", target: o.mark };
    case "bring-to": return need(o.mark) ? { kind: "bring-to", target: o.mark } : { missing: "bring-to" };
    case "keep-station": {
      if (!need(o.mark) || !need(o.station_mode)) return { missing: "keep-station" };
      // Distances come back in the captain's words and are read as the lexicon reads them.
      const metres = (words: string | null) => (words === null ? undefined : findStationDistance(normalise(words).text)?.m ?? null);
      const until = metres(o.until_words), range = metres(o.station_range_words);
      if (until === null || range === null) return { missing: "keep-station" };
      const intent: Intent = { kind: "keep-station", target: o.mark, mode: o.station_mode };
      if (o.station_mode === "station" && o.station_part) {
        intent.position = { part: o.station_part };
        if (o.station_side) intent.position.side = o.station_side;
        if (range !== undefined) intent.position.range = range;
      }
      if (o.station_mode === "close" || o.station_mode === "separate") {
        if (need(o.rate_kn)) intent.rateKn = o.rate_kn;
        if (until !== undefined) intent.until = until;
      }
      if (o.station_mode === "match" && need(o.rate_kn) && o.rate_kn !== 0) intent.gainKn = o.rate_kn;
      return intent;
    }
    case "match-course":
      if (!need(o.mark)) return { missing: "match-course" };
      return o.with_speed ? { kind: "match-course", target: o.mark, speed: true } : { kind: "match-course", target: o.mark };
    case "keep-speed": return need(o.rate_kn) ? { kind: "keep-speed", kn: o.rate_kn } : { missing: "keep-speed" };
    case "lay-aboard":
      if (!need(o.mark)) return { missing: "lay-aboard" };
      if (o.side) return { kind: "lay-aboard", target: o.mark, side: o.side };
      return o.station_side === "lee" || o.station_side === "weather" ? { kind: "lay-aboard", target: o.mark, of: o.station_side } : { kind: "lay-aboard", target: o.mark };
    case "tack": case "wear": case "heave-to": case "sail-course": case "carry-sail": case "belay": return { kind: o.kind };
    case "under-way": return o.tack ? { kind: "under-way", tack: o.tack } : { kind: "under-way" };
    case "intercept": return need(o.mark) ? { kind: "intercept", target: o.mark } : { missing: "intercept" };
    case "gauge": {
      if (!need(o.mark)) return { missing: "gauge" };
      // A distance comes back in the captain's words and is read as the lexicon reads it.
      const range = o.station_range_words === null ? undefined : findStationDistance(normalise(o.station_range_words).text)?.m ?? null;
      if (range === null) return { missing: "gauge" };
      return range === undefined ? { kind: "gauge", target: o.mark } : { kind: "gauge", target: o.mark, range };
    }
    case "rake": return need(o.mark) ? { kind: "rake", target: o.mark } : { missing: "rake" };
    case "refit": return { kind: "refit" };
    default: return deckIntent(o, ctx);
  }
}

/** An order on deck from the model: its values read from detail_words by the deck reader's slot finders. */
function deckIntent(o: Order, ctx?: ParseContext): Intent | { missing: IntentKind } {
  const words = normalise(o.detail_words ?? "").text;
  const side = findGunSide(words);
  const sided = <T extends Intent>(i: T): T => (side ? { ...i, side } : i);
  const boat = findBoat(words) ?? "first-cutter";
  const groups = findTrimGroups(words);
  const here: ParseContext = ctx ?? { presets: [], marks: [] };
  switch (o.kind as DeckModelKind) {
    case "beat-to-quarters": return QUIET.test(words) ? { kind: "quarters", beat: "to", quietly: true } : { kind: "quarters", beat: "to" };
    case "beat-retreat": return { kind: "quarters", beat: "retreat" };
    case "cast-loose-guns": return sided({ kind: "guns", work: "cast-loose" });
    case "run-out-guns": return sided({ kind: "guns", work: "run-out" });
    case "secure-guns": return sided({ kind: "guns", work: "secure" });
    case "load-guns": {
      if (findFresh(words)) return sided({ kind: "load", fresh: true });
      const shot = findShot(words);
      return sided(shot ? { kind: "load", shot } : { kind: "load" });
    }
    case "fire-as-they-bear": {
      // Free fire and its range (T96 item 4): on any enemy, never with a target named; only within effective range.
      const { any, within } = findFreeFire(words);
      return { kind: "fire", how: "as-they-bear", ...(o.mark ? { target: o.mark } : any ? { any } : {}), ...(within ? { within } : {}) };
    }
    case "engage": return o.mark ? { kind: "fire", how: "engage", target: o.mark } : { kind: "fire", how: "engage" };
    case "fire-broadside": if (HELD_SAID.test(words)) return o.mark ? { kind: "fire", how: "held", target: o.mark } : { kind: "fire", how: "held" }; // held for his word (T130)
      if (BY_BROADSIDES_SAID.test(words)) return o.mark ? { kind: "fire", how: "by-broadside", target: o.mark } : { kind: "fire", how: "by-broadside" }; // the standing order (T107)
      return sided(o.mark ? { kind: "fire", how: "broadside", target: o.mark } : { kind: "fire", how: "broadside" });
    case "aim-guns": {
      const aim = findAim(words);
      return aim ? { kind: "aim", aim } : { missing: "aim" };
    }
    case "cease-fire": return HELD_SAID.test(words) ? { kind: "fire", how: "held" } : { kind: "cease-fire" }; // held for his word (T130)
    case "grapple": return { kind: "grapple" };
    case "cast-off-grapnels": return { kind: "cast-off" };
    case "boarders-away": {
      // "Board the Vigilante" (T62): the vessel named goes with it, never a boat of ours.
      const target = o.mark && !BOAT_IDS.has(o.mark) && !ctx?.ours?.boats.includes(o.mark) ? o.mark : null;
      return target ? { kind: "boarders", what: "away", target } : { kind: "boarders", what: "away" };
    }
    case "muster-boarders": return { kind: "boarders", what: "muster" };
    case "hoist-out-boat": return TOW_ASTERN.test(words) ? { kind: "hoist", way: "out", boat, tow: true } : { kind: "hoist", way: "out", boat };
    case "clear-away-boat": return { kind: "hoist", way: "clear", boat };
    case "secure-boat": return { kind: "hoist", way: "secure", boat };
    case "hoist-in-boat": return { kind: "hoist", way: "in", boat };
    case "send-boat-away": return { kind: "boat", what: "away", boat };
    case "recall-boat": return { kind: "boat", what: "recall", boat };
    case "answer-signal": return { kind: "signal", what: "answer" };
    case "ask-repeat": return { kind: "signal", what: "repeat" };
    case "make-of": return o.mark ? { kind: "make-of", vessel: o.mark } : { missing: "make-of" };
    case "spill-sails": return { kind: "trim-sail", work: "spill" };
    case "fill-sails": return groups ? { kind: "trim-sail", work: "fill", groups } : { kind: "trim-sail", work: "fill" };
    case "shiver-sails": return groups ? { kind: "trim-sail", work: "shiver", groups } : { missing: "trim-sail" };
    case "back-sails": {
      const backing = findBacking(words), hurry = findAtOnce(words) ? { atOnce: true as const } : {};
      if (!backing) return { missing: "trim-sail" };
      return backing.work === "stop" ? { kind: "trim-sail", work: "stop", ...hurry } : { kind: "trim-sail", work: "back", groups: backing.groups, ...hurry };
    }
    case "ask-con": return { kind: "ask", about: "con" };
    case "ask-intentions": return { kind: "ask", about: "intentions" };
    case "ask-advice": return { kind: "ask", about: "advice" };
    case "ask-signal": return { kind: "ask", about: "signal" };
    case "fire-warning": return o.mark ? { kind: "fire", how: "warning", target: o.mark } : { kind: "fire", how: "warning" };
    case "fire-chasers": {
      const port = findChaserPort(words);
      return { kind: "fire", how: "chasers", ...(port === "bow" || port === "stern" ? { port } : {}), ...(o.mark ? { target: o.mark } : {}) };
    }
    case "take-possession": {
      // The struck vessel, never a boat of ours.
      const vessel = o.mark && !BOAT_IDS.has(o.mark) && !ctx?.ours?.boats.includes(o.mark) ? o.mark : null;
      return vessel ? { kind: "boat", what: "possess", boat, vessel } : { kind: "boat", what: "possess", boat };
    }
    case "ask-guns": {
      const asked = findAskedSide(words);
      return asked ? { kind: "ask", about: "guns", side: asked } : { kind: "ask", about: "guns" };
    }
    case "ask-losses": return { kind: "ask", about: "losses" };
    case "sound-well": return { kind: "ask", about: "well" };
    case "ask-damage": return { kind: "ask", about: "damage" };
    case "ask-sight": return { kind: "ask", about: "sight" };
    case "ask-prizes": return { kind: "ask", about: "prizes" };
    case "ask-position": return { kind: "ask", about: "position" };
    case "ask-work": {
      const job = workJob(words);
      return job ? { kind: "ask", about: "work", job } : { kind: "ask", about: "work" };
    }
    case "ask-boats": return { kind: "ask", about: "boats" };
    case "repel-boarders": return { kind: "repel-boarders" };
    case "man-guns": return manGunsValues(words, here);
    case "ask-which": return { kind: "ask", about: "which" };
    case "ask-sail": return { kind: "ask", about: "sail" };
    case "darken-ship": return { kind: "lights", on: false };
    case "show-lights": return { kind: "lights", on: true };
    case "show-light": return showLightValues(words, here);
    case "keep-lead": return { kind: "lead", what: "keep" };
    case "lead-both": return { kind: "lead", what: "both" };
    case "cast-lead": return { kind: "lead", what: "cast" };
    case "stop-lead": return { kind: "lead", what: "stop" };
    case "deep-sea-lead": return { kind: "lead", what: "deep" };
    case "ask-depth": return { kind: "ask", about: "depth" };
    case "bend-cables": return anchorValues("bend", words, here);
    case "come-to-anchor": return anchorValues("come-to", words, here);
    case "let-go-anchor": return anchorValues("let-go", words, here);
    case "veer-cable": return anchorValues("veer", words, here);
    case "heave-in-cable": return anchorValues("heave-in", words, here);
    case "weigh-anchor": return anchorValues("weigh", words, here);
    case "slip-cable": return anchorValues("slip", words, here);
    case "cut-cable": return anchorValues("cut", words, here);
    case "spring": return anchorValues("spring", words, here, o.mark);
    case "lay-out-anchor": return anchorValues("kedge", words, here);
    case "recover-anchor": return anchorValues("recover", words, here);
    case "ask-anchor": return { kind: "ask", about: "anchor" };
    case "land": return landingValues("land", words, here);
    case "take-off": return landingValues("take-off", words, here);
    case "storm": return stormValues(words, here);
    case "withdraw": return { kind: "withdraw" };
    case "ask-tide": return { kind: "ask", about: "tide" };
    case "ask-bearing": return { kind: "ask", about: "bearing", of: o.mark ?? findPlaceAsked(words, here) ?? "land" };
    case "ask-aground": return { kind: "ask", about: "aground" };
    case "ask-float": return { kind: "ask", about: "float" };
    case "ask-moon": return { kind: "ask", about: "moon" };
    case "ask-bottom": return { kind: "ask", about: "bottom" };
    case "ask-draught": return { kind: "ask", about: "draught" };
    case "departure": return departureValues(words, here);
    case "yaw": return { kind: "yaw", ...(o.mark ? { target: o.mark } : {}), ...(findYawEach(words) ? { each: true as const } : {}) };
    case "ask-our-speed": return { kind: "ask", about: "speed" };
    case "ask-gun-range": {
      const of = findGunKind(words);
      return of ? { kind: "ask", about: "gun-range", of } : { kind: "ask", about: "gun-range" };
    }
    case "ask-guns-bear": return o.mark ? { kind: "ask", about: "guns-bear", of: o.mark } : { kind: "ask", about: "guns-bear" };
    case "ask-guns-ready": return side ? { kind: "ask", about: "guns-ready", side } : { kind: "ask", about: "guns-ready" };
    case "sweeps": return sweepsValues(words, here);
    case "ask-people": return { kind: "ask", about: "people" };
    case "rally": return rallyValues(words, here);
    case "discretion": return { kind: "discretion" };
    case "disguise": return disguiseValues(words, here);
    case "make-port": return { kind: "make-port" };
    case "glass-aloft": return glassAloftValues(words);
    case "hail-for-boat": {
      // The struck vessel, never a boat of ours.
      const vessel = o.mark && !BOAT_IDS.has(o.mark) && !ctx?.ours?.boats.includes(o.mark) ? o.mark : null;
      return vessel ? { kind: "hail-boat", vessel } : { kind: "hail-boat" };
    }
    case "hoist-colours": return { kind: "colours", show: findColours(words) === "french" ? "french" : "own" };
    // The French hauled down; our own, or whatever flies, is `any` (refused on deck in sight of an enemy: it is to strike).
    case "haul-down-colours": return findColours(words) === "french" ? { kind: "colours", show: "none" } : { kind: "colours", show: "none", any: true };
    case "gain-time": {
      const ruse = findRuse(words);
      return ruse ? { kind: "signal", what: "stall", ruse } : { kind: "signal", what: "stall" };
    }
    case "man-pumps": return { kind: "pumps", ...findParty(words) };
    case "secure-pumps": return { kind: "pumps", stop: true };
    case "signal-prize": case "signal-all-prizes": {
      const steps = findPrizeSteps(words, ctx ?? { presets: [], marks: [] })?.steps;
      const to = o.kind === "signal-all-prizes" ? "prizes" : o.mark ? [o.mark] : null;
      return steps && to ? { kind: "signal-vessel", to, steps } : { missing: "signal-vessel" };
    }
    case "bend-sails": {
      const sails = findSails(words);
      return sails && sails !== "everything" ? { kind: "bend", sails } : { kind: "bend" };
    }
    case "spares-up": return { kind: "bend", up: true };
    case "spares-down": return { kind: "bend", down: true };
    case "bend-storm-canvas": return { kind: "bend", storm: true };
    case "bend-ordinary-canvas": return { kind: "bend", storm: false };
    case "shift-chasers": {
      const port = findChaserPort(words);
      return port === "bow" || port === "stern" ? { kind: "chasers", port } : { missing: "chasers" };
    }
    case "return-chasers": return { kind: "chasers", port: "back" };
    case "take-in-tow": {
      // One of our own boats taken in tow is hoisted out and veered astern (T36).
      const own = o.mark && (BOAT_IDS.has(o.mark) || ctx?.ours?.boats.includes(o.mark)) ? o.mark : findBoat(words);
      if (own) return { kind: "hoist", way: "out", boat: own, tow: true };
      return o.mark ? { kind: "tow", what: "take", vessel: o.mark } : { missing: "tow" };
    }
    case "cast-off-tow": return { kind: "tow", what: "cast-off" };
    case "signal-gun": {
      const to = findSignalGunSide(words);
      return to ? { kind: "gun", to } : { missing: "gun" };
    }
    case "repair": {
      const what = findRepair(words);
      return what ? { kind: "repair", ...what, ...findRepairParty(words) } : { missing: "repair" };
    }
    case "save-wreck": return { kind: "wreck", how: "save" };
    case "cut-away-wreck": return { kind: "wreck", how: "cut" };
  }
}

/**
 * The officer's answer to words that are no order, written in code from the model's reason, so that
 * no officer, fact or promise the model invents reaches the player (every-order-understood.md,
 * section 2). A greeting may be returned in kind, in a few words.
 */
const REFUSALS: Record<Exclude<(typeof REASONS)[number], "greeting">, string> = {
  none: "Begging your pardon, sir, that is not an order I can carry out from the quarterdeck.",
  question: "You'd best ask that of the officer who keeps that reckoning, sir.",
  negated: "Very good, sir.",
  "not-an-order": "Begging your pardon, sir, that is not an order I can carry out from the quarterdeck.",
  "not-understood": "Beg pardon, sir? I don't follow.",
};
function refusal(out: ModelOutput): string {
  if (out.reason !== "greeting") return REFUSALS[out.reason];
  const words = out.words.trim();
  return words && words.length <= 60 && !/\d/.test(words) ? words : "Sir.";
}

/** The model's output as a Reply. */
/**
 * A boat hoisted out and then the same boat towed astern, given as two orders, is one: she is hoisted out to be towed
 * (T58). Twice hoisting her out would have the first lieutenant answer that she is in the water already.
 */
function towedOnce(intents: Intent[]): Intent[] {
  return intents.filter((i, n) => {
    const next = intents[n + 1];
    return !(i.kind === "hoist" && i.way === "out" && !i.tow && next?.kind === "hoist" && next.way === "out" && next.tow && next.boat === i.boat);
  });
}

export function toReply(out: ModelOutput, ctx?: ParseContext): Reply {
  if (out.kind === "no-order") return { kind: "no-order", message: refusal(out) };
  if (out.kind === "clarify" || out.orders.length === 0) {
    const r: Reply = { kind: "clarify", question: out.words || "Beg pardon, sir?" };
    if (out.clarify_about) r.verb = kindOf(out.clarify_about);
    return r;
  }
  const intents = out.orders.map((o) => toIntent(o, ctx));
  const missing = intents.find((i): i is { missing: IntentKind } => "missing" in i);
  if (missing) return { kind: "clarify", verb: missing.missing, question: out.words || "Beg pardon, sir?" };
  const [first, ...rest] = towedOnce(intents as Intent[]);
  let directive = { intent: first! } as Extract<Reply, { kind: "directive" }>["directive"];
  const head = directive;
  for (const i of rest) { directive.then = { intent: i }; directive = directive.then; }
  return { kind: "directive", directive: head };
}

/** Claude through the Anthropic SDK. Reads ANTHROPIC_API_KEY unless a key is given. */
export class ClaudeInterpreter implements ModelInterpreter {
  #client: Promise<{ beta: { messages: { parse: (p: unknown) => Promise<{ parsed_output: unknown; stop_reason: string }> } } }>;
  #format: Promise<unknown>;

  constructor(opts: { apiKey?: string } = {}) {
    this.#client = import("@anthropic-ai/sdk").then(({ default: Anthropic }) => new Anthropic({ apiKey: opts.apiKey }) as never);
    this.#format = import("@anthropic-ai/sdk/helpers/beta/zod").then(({ betaZodOutputFormat }) => betaZodOutputFormat(ModelOutputSchema));
  }

  async interpret(line: string, ctx: ParseContext): Promise<Reply> {
    const client = await this.#client;
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: await this.#format },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `${situation(ctx)}\n\nThe captain says: "${line}"` }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { kind: "clarify", question: "Beg pardon, sir? I didn't catch that." };
    return toReply(ModelOutputSchema.parse(res.parsed_output), ctx);
  }
}
