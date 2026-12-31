/**
 * What to make of Jev's answers for one clause (steps 3 to 6 of the layered parse): take the
 * verb when Jev is confident, read the values in code, ask when Jev is torn between two orders,
 * and send the clause up to the model when none of the orders fits or the words hold several.
 *
 * Parsing takes Jev's top answer and does not sample it: the captain's meaning is not a matter
 * of chance (the exception to rule 1 of the decision specs in docs/design/officer-agents.md).
 */
import { readLayingOn } from "./boarding-orders.ts";
import { compassName, POINT } from "../core/angles.ts";
import { parseCourse } from "./compass.ts";
import type { Intent, IntentKind } from "../orders/directive.ts";
import { findCourse } from "./compass.ts";
import { findDistance as findRun } from "../core/distance.ts";
import { herVessel, VESSEL_KINDS, whichVessel, type ParseContext } from "./context.ts";
import { markOfLabel, VERBS, type JevAnswers, type Verb } from "./jev.ts";
import { isSailGroup } from "../ship/groups.ts";
import { findKeepOn } from "./keep-on-words.ts";
import { findAmount, findDistance, findKnots, findMark, findOffPlace, findPreset, findRelative, findSails, findSailStep, findSailWork, findSide, findStationDistance, FOLLOW_ASTERN, BY_BROADSIDES_SAID, HELD_SAID, readGain, readStationWords, type StationWords } from "./slots.ts";
import { guideValues, layOffValues, lightenValues, measureValues, pilotsOwn, recallHow, towardValues, waypointValues } from "./taught-values.ts";
import type { StationMode } from "../crew/station.ts";
import { findPlaceAsked } from "./lexicon.ts";
import { waitValues } from "./service-words.ts";
import { askedHer, findAim, findAskedSide, findAtOnce, findBacking, findBoat, TOW_ASTERN, findChaserPort, findColours, findFiringChasers, findColoursDown, findOwnUp, findFresh, findGunSide, findParty, findRepairParty, findPrizeSteps,
  findPumpsStop, findRepair, findRuse, findShot, findSignalGunSide, findStorm, findTowCastOff, findTrimGroups, findVessel, findWreck, possessedVessel, workJob,
  anchorValues, departureValues, findFreeFire, findGunKind, findYawEach, boatGunValues, embarkValues, landingValues, manGunsValues, rallyValues, disguiseValues, glassAloftValues, showLightValues, stormValues, sweepsValues, namesSailKindOnly, QUIET } from "./deck-lexicon.ts";

/**
 * Thresholds, tuned on the commands fixture's recorded answers (jev-1.14.0, 2026-12-03). Each
 * yes/no question has its own: they separate true from false cases at different heights.
 */
export const THRESHOLDS = {
  /** Take the top verb at or above this probability. */
  accept: 0.7,
  /** Ask between the top two when together they reach this. */
  pair: 0.8,
  /** A question: true cases score 0.96 and up, orders under 0.1. */
  question: 0.5,
  /** Not about sailing: true cases 0.85 and up, sailing orders as high as 0.72. */
  offTopic: 0.8,
  /** Negated, with no negation word in the text: orders score as high as 0.75. */
  negated: 0.9,
  /** Several orders: true cases 0.77 and up, single orders as high as 0.73. */
  multi: 0.8,
  /** Take Jev's mark or sail plan at or above this. */
  slot: 0.7,
  /** Jev-only (T148): sure enough of the order to ask whether it is meant, under a negation or several orders. */
  sure: 0.95,
  /** Jev-only (T148): a question back from the top verb at or above this; under it the line is not placed. */
  ask: 0.2,
  /** Jev-only (T148): the second verb offered beside the first when it has at least this share of the first's. */
  near: 0.25,
  /** Jev-only (T148, c): a question answered when Jev's top verb is one of the questions at or above this... */
  asking: 0.4,
  /** ...and Jev is this sure it is a question: "I want to know what water we're in the whole way" (0.70) is an order. */
  plainQuestion: 0.9,
};

/** Orders that sound like a refusal in themselves: to stop, to leave her as she is, to wait. A word of negation is still one. */
const SOUNDS_NEGATED = new Set<Verb>(["belay", "steady", "wait_for"]);

/** Words that make a clause a negation, found in code since Jev's own sense of it is noisy. */
const NEGATION = /\b(?:don't|do not|not|never|nor|mustn't|shan't|won't)\b/;
/**
 * The words of a warning shot (the-convoy-and-the-summons.md, 3): it is fire_as_they_bear's to Jev, so either
 * fire verb with these words is the warning shot, never fire at her.
 */
const WARNING_WORDS = /\bwarning (?:shot|gun)\b|\bas a warning\b|\b(?:across|over|under) (?:\S+ )*(?:bows?|forefoot)\b|\bshot ahead of\b/;
/**
 * The words of taking possession by boat (the-convoy-and-the-summons.md, 5). Since the re-record it has its own
 * verb, take_possession; send_boat_away with these words is still taken as possession, not the boat sent ahead.
 */
const POSSESS_WORDS = /\bpossession\b|\bprize\b/;
/** Words addressing a prize or the prizes: the order that follows is a flag signal to them, not our ship's. */
const SIGNALLED = /^(?:signal|make (?:a |the )?signal|order|tell|hail)\b|\b(?:have (?:all )?(?:our |the )?prizes|all (?:our |the )?prizes|the prizes (?:are )?to)\b/;

export type JevOutcome =
  | { status: "exact"; intent: Intent }
  /** `confirm`: the order Jev was sure of, carried out on a yes (T148). */
  | { status: "clarify"; verb?: IntentKind; question: string; options?: IntentKind[]; confirm?: Intent }
  | { status: "escalate"; reason: string };

export const VERB_KIND: Record<Verb, IntentKind> = {
  steer_course: "steer", alter_course: "steer", luff: "steer", bear_away: "steer", steady: "steer",
  full_and_by: "full-and-by", tack: "tack", wear: "wear", heave_to: "heave-to", make_sail: "make-sail", handle_sail: "handle-sail", carry_sail: "carry-sail",
  beat_to: "beat-to", sail_course: "sail-course", round_mark: "round", make_for: "make-for", bring_to: "bring-to",
  keep_station: "keep-station", match_course: "match-course", keep_speed: "keep-speed", lay_aboard: "lay-aboard", under_way: "under-way",
  intercept: "intercept", take_weather_gauge: "gauge", rake: "rake", haul_off_refit: "refit", belay: "belay",
  beat_to_quarters: "quarters", beat_retreat: "quarters", cast_loose_guns: "guns", run_out_guns: "guns", secure_guns: "guns", load_guns: "load",
  fire_as_they_bear: "fire", engage: "fire", fire_chasers: "fire", fire_broadside: "fire", aim_guns: "aim", cease_fire: "cease-fire", grapple: "grapple", cast_off_grapnels: "cast-off",
  boarders_away: "boarders", muster_boarders: "boarders", hoist_out_boat: "hoist", hoist_in_boat: "hoist", clear_away_boat: "hoist", secure_boat: "hoist", send_boat_away: "boat", recall_boat: "boat",
  take_possession: "boat", answer_signal: "signal", ask_repeat: "signal", ask_con: "ask", ask_intentions: "ask", ask_advice: "ask", ask_signal: "ask", make_of: "make-of",
  ask_guns: "ask", ask_losses: "ask", sound_well: "ask", ask_damage: "ask", ask_sight: "ask", ask_prizes: "ask", ask_position: "ask", ask_work: "ask", ask_boats: "ask", hail_for_boat: "hail-boat",
  shiver_sails: "trim-sail", fill_sails: "trim-sail", back_sails: "trim-sail", spill_sails: "trim-sail",
  hoist_colours: "colours", gain_time: "signal", man_pumps: "pumps", signal_prizes: "signal-vessel", bend_sail: "bend", get_spares_up: "bend", strike_spares_down: "bend",
  shift_chasers: "chasers", tow: "tow", signal_gun: "gun", repair: "repair", wreck: "wreck",
  // Taught at the re-record of 2026-12-19.
  repel_boarders: "repel-boarders", man_guns: "man-guns", ask_which: "ask", ask_sail: "ask", darken_ship: "lights", show_lights: "lights", show_light: "show-light",
  keep_lead: "lead", lead_both: "lead", cast_lead: "lead", stop_lead: "lead", deep_sea_lead: "lead", ask_depth: "ask",
  bend_cables: "anchor", come_to_anchor: "anchor", let_go_anchor: "anchor", veer_cable: "anchor", heave_in_cable: "anchor", weigh_anchor: "anchor",
  slip_cable: "anchor", cut_cable: "anchor", spring: "anchor", lay_out_anchor: "anchor", recover_anchor: "anchor", ask_anchor: "ask",
  land_party: "land", take_off_party: "take-off", storm_battery: "storm", withdraw_party: "withdraw", ask_tide: "ask", ask_bearing: "ask",
  ask_aground: "ask", ask_float: "ask", ask_moon: "ask", ask_bottom: "ask", ask_draught: "ask", take_departure: "departure", yaw_to_fire: "yaw",
  ask_our_speed: "ask", ask_gun_range: "ask", ask_guns_bear: "ask", ask_guns_ready: "ask", sweeps: "sweeps",
  ask_people: "ask", rally_people: "rally", use_discretion: "discretion", disguise_ship: "disguise", make_for_port: "make-port", glass_aloft: "glass-aloft",
  // Taught at the re-record of 2026-12-25 (T218 and the queue before it).
  stand_out: "stand-out", stand_in: "stand-in", wait_for: "wait-for", leave_for_tonight: "another-night", wet_sails: "wet-sails", run_in_guns: "guns", buoy_cable: "anchor", ask_surf: "ask", ask_task: "ask", ask_light: "ask", ask_party: "ask", ask_hidden: "ask", ask_arrival: "ask", ask_how_close: "ask", ask_hour: "ask", ask_weather: "ask", ask_first: "ask", ask_quarters: "ask", ask_struck: "ask",
  // Taught at the re-record of 2026-12-26 (T219, T223, T224).
  lay_back: "anchor", make_cable_fast: "anchor", ask_snubbing: "ask", ask_pilot: "ask",
  // Taught at the re-record of 2026-12-28.
  round_up: "round-up", turn_away: "turn-away", ask_sweeps: "ask", boats_meet_outside: "meet-outside", lighten_ship: "lighten", mark_waypoint: "waypoint", ask_beat: "ask",
  lay_off_entry: "lay-off", send_guide_boat: "guide", take_bearing: "measure", measure_angle: "measure", wait_for_angle: "measure", ask_marks: "measure", edge_toward: "steer",
  // Taught at the re-record after the boats' work of 2026-12-29 and 30.
  embark: "embark", ask_boat: "ask", boat_gun: "boat-gun", sound_men_first: "sound-first", rock_light: "rock-light", ask_heading: "ask",
  // Taught at the re-record of 2026-12-31.
  shift_berth: "anchor",
};
/** The verbs that are questions the officers answer: a question is sent up the tiers only when it is none of these. */
const QUESTION_VERBS: readonly Verb[] = ["make_of", "ask_con", "ask_intentions", "ask_advice", "ask_signal", "ask_guns", "ask_losses", "sound_well", "ask_damage",
  "ask_sight", "ask_prizes", "ask_position", "ask_work", "ask_boats",
  "ask_which", "ask_sail", "ask_depth", "ask_anchor", "ask_tide", "ask_bearing", "ask_aground", "ask_float", "ask_moon", "ask_bottom", "ask_draught",
  "ask_our_speed", "ask_gun_range", "ask_guns_bear", "ask_guns_ready", "ask_people",
  "ask_surf", "ask_task", "ask_light", "ask_party", "ask_hidden", "ask_arrival", "ask_how_close", "ask_hour", "ask_weather", "ask_first", "ask_quarters", "ask_struck", "ask_snubbing", "ask_pilot",
  "ask_sweeps", "ask_beat", "lay_off_entry" /* "how do I find the entry?" */, "take_bearing", "measure_angle", "ask_marks", "ask_boat", "ask_heading"];

const SAY: Record<Verb, string> = {
  steer_course: "steer a course", alter_course: "alter course", luff: "luff", bear_away: "bear away", steady: "steady her",
  full_and_by: "full and by", tack: "tack", wear: "wear", heave_to: "heave to", make_sail: "make sail", handle_sail: "work the sails named", carry_sail: "carry all the sail she can",
  beat_to: "beat to windward", sail_course: "sail the course", round_mark: "round the mark", make_for: "make for the mark",
  bring_to: "bring to by the mark", keep_station: "keep station on her", match_course: "steer her course", keep_speed: "hold a speed of our own",
  lay_aboard: "lay her aboard", under_way: "get her under way", intercept: "intercept her", take_weather_gauge: "take the weather gauge of her", rake: "cross her stern and rake her", haul_off_refit: "haul off and refit", belay: "belay",
  beat_to_quarters: "beat to quarters", beat_retreat: "beat the retreat", cast_loose_guns: "cast loose the guns", run_out_guns: "run out the guns",
  secure_guns: "secure the guns", load_guns: "load the guns", fire_as_they_bear: "fire as they bear", engage: "engage her", fire_chasers: "fire the chase guns", fire_broadside: "fire a broadside",
  aim_guns: "aim the guns", cease_fire: "cease firing", grapple: "grapple her", cast_off_grapnels: "cast off the grapnels", boarders_away: "send the boarders away",
  muster_boarders: "muster the boarders", hoist_out_boat: "hoist out the boat", hoist_in_boat: "hoist in the boat", clear_away_boat: "clear away the boat", secure_boat: "secure the boat", send_boat_away: "send the boat away",
  recall_boat: "recall the boat", answer_signal: "answer her signal", ask_repeat: "ask her to repeat it", make_of: "tell you what I make of her",
  ask_con: "tell you who has the helm", ask_intentions: "tell you what I intend", ask_advice: "tell you what I'd advise",
  ask_signal: "tell you her last signal", take_possession: "send the boat to take possession", ask_guns: "tell you what the guns hold",
  ask_losses: "tell you our losses", sound_well: "sound the well", ask_damage: "give you the damage report", ask_sight: "tell you what is in sight",
  ask_prizes: "tell you our prizes", ask_position: "give you our position by account", ask_work: "tell you what work is in hand",
  ask_boats: "tell you where our boats are", hail_for_boat: "hail her",
  shiver_sails: "shiver the topsails", fill_sails: "fill the sails", back_sails: "lay the yards aback", spill_sails: "spill the sails",
  hoist_colours: "hoist colours", gain_time: "gain time against her signal", man_pumps: "man the pumps", signal_prizes: "signal the prize",
  bend_sail: "bend new sails", get_spares_up: "get the spare topsails up", strike_spares_down: "strike the spare topsails below", shift_chasers: "shift the chase guns", tow: "take her in tow",
  signal_gun: "fire a signal gun", repair: "see to the repairs", wreck: "see to the wreck",
  repel_boarders: "muster the people to repel boarders", man_guns: "send men to the guns", ask_which: "tell you which vessel I mean",
  ask_sail: "tell you what sail is set", darken_ship: "darken ship", show_lights: "show our lights", show_light: "answer the light ashore",
  keep_lead: "keep the lead going", lead_both: "put a man in each chains", cast_lead: "get a cast of the lead", stop_lead: "lay in the leadsman",
  deep_sea_lead: "get a cast of the deep-sea lead", ask_depth: "tell you what water we have", bend_cables: "bend the cables",
  come_to_anchor: "come to an anchor", let_go_anchor: "let go the anchor", veer_cable: "veer cable", heave_in_cable: "heave in the cable",
  weigh_anchor: "weigh anchor", slip_cable: "slip the cable", cut_cable: "cut the cable", spring: "see to the spring", lay_out_anchor: "lay out an anchor",
  recover_anchor: "recover the anchor", ask_anchor: "tell you how she rides", land_party: "land the party", take_off_party: "take off the party",
  storm_battery: "storm the battery", withdraw_party: "recall the party", ask_tide: "tell you the tide", ask_bearing: "tell you where it lies",
  ask_aground: "tell you whether she's aground", ask_float: "tell you when she'll float", ask_moon: "tell you the moon",
  ask_bottom: "tell you the bottom", ask_draught: "tell you what she draws", take_departure: "take a departure", yaw_to_fire: "yaw her to fire",
  ask_our_speed: "give you our speed", ask_gun_range: "tell you how far the guns reach", ask_guns_bear: "tell you whether the guns bear",
  ask_guns_ready: "tell you when the guns will be ready", sweeps: "see to the sweeps",
  ask_people: "tell you how the people are", rally_people: "steady the people", use_discretion: "fight her as I see fit", disguise_ship: "disguise her", make_for_port: "make for the rendezvous", glass_aloft: "send an officer aloft with a glass",
  stand_out: "stand out to sea", stand_in: "stand in for the land", wait_for: "lie to and wait", leave_for_tonight: "come back tomorrow night", wet_sails: "wet the sails", run_in_guns: "run in the guns", buoy_cable: "buoy the cable", ask_surf: "tell you how the surf is", ask_task: "tell you what is asked of us", ask_light: "tell you about their light", ask_party: "tell you about the passengers", ask_hidden: "tell you whether we are seen", ask_arrival: "tell you when we'll be there", ask_how_close: "tell you how near we may go", ask_hour: "tell you the time", ask_weather: "tell you the weather", ask_first: "tell you which I'd fight first", ask_quarters: "tell you whether we are at quarters", ask_struck: "tell you whether she has struck",
  lay_back: "lay her back on her cable", make_cable_fast: "make the cable fast", ask_snubbing: "tell you what will ease her at her cable", ask_pilot: "ask the pilot",
  round_up: "round her up into the wind", turn_away: "turn her away from the fire", ask_sweeps: "tell you how the sweeps stand", boats_meet_outside: "have the boats meet us outside", lighten_ship: "lighten her",
  mark_waypoint: "mark a waypoint on the chart", ask_beat: "tell you how to beat up to it", lay_off_entry: "lay off the entry", send_guide_boat: "send the jolly boat with a light", take_bearing: "take a bearing of it",
  measure_angle: "measure the angle between the marks", wait_for_angle: "sing out when the marks come to it", ask_marks: "tell you how the marks stand", edge_toward: "bring her head a little that way",
  embark: "see the people down into the boat", ask_boat: "tell you what the boat is about", boat_gun: "see to the gun in the boat", sound_men_first: "ask for the sound men first", rock_light: "have a light set ashore",
  ask_heading: "tell you how she heads", shift_berth: "shift her berth",
};

export function decide(clause: string, a: JevAnswers, ctx: ParseContext, opts: { single: boolean }): JevOutcome {
  const T = THRESHOLDS;
  // "What do you make of the hoy?" and "who has the helm?" are questions, and orders: a question is sent up only when it is none of those.
  // Jev-only (T148, c): a question placed among the questions at T.asking is answered; a wrong answer only informs.
  const askingOf = QUESTION_VERBS.includes(a.verb.choice) && (a.verb.probabilities[a.verb.choice] ?? 0) >= T.asking;
  // A question placed among the orders to the sweeps is one about them, and moves no oar.
  if (a.question >= T.question && a.verb.choice === "sweeps" && (a.verb.probabilities.sweeps ?? 0) >= T.asking) return { status: "exact", intent: { kind: "ask", about: "sweeps" } };
  const ranked = (Object.entries(a.verb.probabilities) as [Verb, number][]).sort((x, y) => y[1] - x[1]);
  const about = a.question >= T.question ? askedPlainly(a.verb.choice, a.verb.probabilities[a.verb.choice] ?? 0, clause) : null;
  if (about) return unusedMeasure(clause, values(about, clause, a, ctx), ctx);
  // Torn between two questions, he is asked which: it is not left not understood.
  const between = askingOf && !!ranked[1] && QUESTION_VERBS.includes(ranked[1][0]) && ranked[0]![1] + ranked[1][1] >= T.pair;
  if (a.question >= T.question && !(askingOf && (between || a.question >= T.plainQuestion || (a.verb.probabilities[a.verb.choice] ?? 0) >= T.accept))) {
    return { status: "escalate", reason: `a question (${a.question.toFixed(2)})` };
  }
  // A question he is sure of is answered, whatever else it sounds like ("what do you say to this weather?"): the answer only informs.
  const sureOfIt = askingOf && a.question >= T.plainQuestion && ranked[0]![1] >= T.sure;
  if (a.offTopic >= T.offTopic && !sureOfIt) return { status: "escalate", reason: `not about sailing (${a.offTopic.toFixed(2)})` };
  // What the words settle against Jev's first choice takes its place, with the share of both.
  const first = settledOf(ranked, clause) ?? saidPlainly(ranked[0]![0], clause, ctx);
  const top: [Verb, number] = first === ranked[0]![0] ? [first, ranked[0]![1] + (settledOf(ranked, clause) ? ranked[1]![1] : 0)] : [first, Math.min(1, ranked[0]![1] + (ranked.find(([v]) => v === first)?.[1] ?? 0))];
  const second = ranked.slice(1).find(([v]) => v !== first);
  // No order there is, or two in one with a side named: he is asked, whatever order Jev puts it under (the re-record of 2026-12-31).
  const instead = a.question < T.question && top[1] >= T.asking ? askedInstead(top[0], clause, a, ctx) : null;
  if (instead) return instead;
  // A negation, or several orders, with Jev sure of one order: asked whether it is meant, never carried out unasked,
  // for "don't fire" may find Jev as sure of firing (T148, d).
  const doubt = NEGATION.test(clause) ? "a negation word"
    : a.negated >= T.negated && !SOUNDS_NEGATED.has(a.verb.choice) && !holdsFire(top[0], clause) ? `negated (${a.negated.toFixed(2)})`
    : opts.single && a.multi >= T.multi ? `several orders (${a.multi.toFixed(2)})` : null;
  if (doubt) return top[1] >= T.sure ? confirmed(top[0], clause, a, ctx, doubt) : { status: "escalate", reason: doubt };
  if (askingOf && a.question >= T.plainQuestion) return unusedMeasure(clause, values(top[0], clause, a, ctx), ctx);
  // Two orders on deck of one family (quarters or the retreat; the boarders made ready or sent away; firing as they bear
  // or a broadside): the words settle which, as values are read in code. Jev's choice between them is noisy.
  const family = FAMILIES.find((f) => f.includes(top[0]));
  if (family && (top[1] >= T.accept || (second && family.includes(second[0]) && top[1] + second[1] >= T.pair))) {
    const settled = settleFamily(top[0], clause);
    if (settled === "escalate") return { status: "escalate", reason: `no word of it in the clause (${top[0]})` };
    if (settled) return unusedMeasure(clause, values(settled, clause, a, ctx), ctx);
    if (second && family.includes(second[0])) {
      return { status: "clarify", verb: VERB_KIND[top[0]], question: `Beg pardon, sir: ${SAY[top[0]]}, or ${SAY[second[0]]}?` };
    }
  }
  // Mended after the live run of 2026-12-20. "Forget the act": belay with the disguise named is the disguise ended.
  if (top[0] === "belay" && /\b(?:act|acting|disguise|masquerade|pretence|pretense|pretending|play)\b/.test(clause)) {
    return { status: "exact", intent: { kind: "disguise", how: "end" } };
  }
  const torn = second && top[1] + second[1] >= T.pair ? new Set([top[0], second[0]]) : null;
  // The prizes the subject ("the prizes are to make for home"): a signal to them, not our own course for port.
  if (torn?.has("signal_prizes") && /^(?:the )?prizes? (?:are|is) to\b/.test(clause)) {
    const signal = values("signal_prizes", clause, a, ctx);
    if (signal.status === "exact") return unusedMeasure(clause, signal, ctx);
  }
  // "The storm sails", not the storm staysails: bending the storm canvas or setting the storm staysails; he asks.
  if (torn?.has("make_sail") && torn.has("bend_sail") && /\bstorm (?:sails|canvas)\b/.test(clause)) {
    return { status: "clarify", options: [VERB_KIND.bend_sail, VERB_KIND.make_sail], question: "Beg pardon, sir: bend the storm canvas, or set the storm staysails?" };
  }
  if (top[1] >= T.accept) return unusedMeasure(clause, values(top[0], clause, a, ctx), ctx);
  // Torn between taking her in tow and hoisting out a boat, with one of our own boats named: she is hoisted out and towed
  // astern, for our own boat can be towed no other way (T58, the user's UAT).
  if (second && top[1] + second[1] >= T.pair && new Set([top[0], second[0]]).has("tow") && new Set([top[0], second[0]]).has("hoist_out_boat")) {
    const ours = findBoat(clause);
    if (ours) return { status: "exact", intent: { kind: "hoist", way: "out", boat: ours, tow: true } };
  }
  // Torn between making for a vessel and keeping station on her: a vessel named is closed on.
  const pair = second ? new Set([top[0], second[0]]) : null;
  if (second && top[1] + second[1] >= T.pair && pair!.has("make_for") && pair!.has("keep_station")) {
    const id = findMark(clause, ctx) ?? markOfLabel(confident(a.mark) ?? "");
    if (id && ctx.vessels?.includes(id)) return unusedMeasure(clause, values("keep_station", clause, a, ctx, "close"), ctx);
  }
  // Torn between a plan and work on named sails: the words settle it. A single sail named is work
  // on it; a plan named (by the words, or by Jev with confidence) is the plan.
  if (second && top[1] + second[1] >= T.pair && new Set([top[0], second[0]]).has("make_sail") && new Set([top[0], second[0]]).has("handle_sail")) {
    const w = findSailWork(clause);
    if (w && !isSailGroup(w.sails)) return unusedMeasure(clause, values("handle_sail", clause, a, ctx), ctx);
    const plan = confident(a.preset);
    if ((plan && ctx.presets.includes(plan)) || findPreset(clause, ctx)) return unusedMeasure(clause, values("make_sail", clause, a, ctx), ctx);
  }
  // Torn between a signal to the prizes and an order of our own: the words of a signal settle it, when they read whole.
  if (second && top[1] + second[1] >= T.pair && pair!.has("signal_prizes") && (SIGNALLED.test(clause) || /\bsignal\b/.test(clause))) {
    const signal = values("signal_prizes", clause, a, ctx);
    if (signal.status === "exact") return unusedMeasure(clause, signal, ctx);
  }
  // Torn between two ways of firing, the words naming a warning shot: it is a warning shot, whatever gun fires it.
  if (second && top[1] + second[1] >= T.pair && VERB_KIND[top[0]] === "fire" && VERB_KIND[second[0]] === "fire" && WARNING_WORDS.test(clause)) {
    return unusedMeasure(clause, values("fire_as_they_bear", clause, a, ctx), ctx);
  }
  if (second && top[1] + second[1] >= T.pair) {
    const question = `Beg pardon, sir: ${SAY[top[0]]}, or ${SAY[second[0]]}?`;
    const [k1, k2] = [VERB_KIND[top[0]], VERB_KIND[second[0]]];
    return k1 === k2 ? { status: "clarify", verb: k1, question } : { status: "clarify", options: [k1, k2], question };
  }
  // Jev-only (T148, a): unsure, a question back from the top two, or whether the one order is meant when the second is far behind.
  // Never of a word alone: in the journals those were game controls mistyped ("unpause", "resme").
  if (second && top[1] >= T.ask && clause.trim().includes(" ")) {
    if (second[1] >= top[1] * T.near) {
      const question = `Beg pardon, sir: ${SAY[top[0]]}, or ${SAY[second[0]]}?`;
      const [k1, k2] = [VERB_KIND[top[0]], VERB_KIND[second[0]]];
      return k1 === k2 ? { status: "clarify", verb: k1, question } : { status: "clarify", options: [k1, k2], question };
    }
    return confirmed(top[0], clause, a, ctx, `unsure of the order (${top[0]} ${top[1].toFixed(2)})`);
  }
  return { status: "escalate", reason: `unsure of the order (${top[0]} ${top[1].toFixed(2)})` };
}

/** "Ram her", and "turn to starboard and give her a broadside": what can be done is offered, and done at a yes. */
function askedInstead(verb: Verb, clause: string, a: JevAnswers, ctx: ParseContext): JevOutcome | null {
  if (/\bram(?:ming)?\b/.test(clause) && ["lay_aboard", "engage", "keep_station", "make_for", "intercept"].includes(verb)) {
    const aboard = values("lay_aboard", clause, a, ctx);
    return aboard.status === "exact" ? { status: "clarify", verb: "lay-aboard", question: "We'd stave in our own bows, sir. Shall I lay her aboard?", confirm: aboard.intent } : aboard;
  }
  if (TURN_AND_FIRE.test(clause) && (VERB_KIND[verb] === "fire" || VERB_KIND[verb] === "steer" || verb === "yaw_to_fire")) {
    const yaw = values("yaw_to_fire", clause, a, ctx);
    if (yaw.status === "exact") return { status: "clarify", verb: "yaw", question: "Shall I turn her whichever way brings the guns to bear, sir, and fire as they do?", confirm: yaw.intent };
  }
  return null;
}

/**
 * "Beg pardon, sir: cease firing?": the order Jev named, its values read, asked about and kept for a yes (T148). A question of the
 * reader's own stands; an order it cannot read is sent up for the reason given.
 */
function confirmed(verb: Verb, clause: string, a: JevAnswers, ctx: ParseContext, reason: string): JevOutcome {
  const o = unusedMeasure(clause, values(verb, clause, a, ctx), ctx);
  if (o.status !== "exact") return o.status === "escalate" ? { status: "escalate", reason } : o;
  return { status: "clarify", verb: o.intent.kind, question: `Beg pardon, sir: ${SAY[verb]}?`, confirm: o.intent };
}

/** Following in our wake, said of a boat or a prize. */
const FOLLOW_US = /\b(?:follow|tag along|come (?:along|on|after)|keep up)\b/;

/** Jev's first two orders, where a word in the line says which of them is meant: that one, with the share of both (the re-record of 2026-12-31); else null. */
function settledOf(ranked: readonly [Verb, number][], clause: string): Verb | null {
  const [one, two] = ranked;
  if (!one || !two || one[1] + two[1] < THRESHOLDS.pair) return null;
  const between = (verb: Verb, ...others: Verb[]) => (one[0] === verb && others.includes(two[0])) || (two[0] === verb && others.includes(one[0]));
  // Turned till the guns bear, with no amount given: it is to fire.
  if (between("yaw_to_fire", "wear", "tack", "alter_course", "luff", "bear_away") && /\b(?:till|until|so)\b.*\b(?:guns|cannons?|broadside)\b/.test(clause) && findAmount(clause) === null) return "yaw_to_fire";
  if (between("fire_as_they_bear", "cease_fire", "fire_broadside") && TILL_CLOSE.test(clause)) return "fire_as_they_bear";
  // Clear of the banks is outside them, unless what is wrong is that she lies too near one.
  if (between("come_to_anchor", "shift_berth") && CLEAR_OF_SANDS.test(clause) && !/\btoo (?:close|near)\b/.test(clause)) return "come_to_anchor";
  return null;
}

/**
 * Lines Jev was sure of and had wrong at the re-record of 2026-12-25, where a word in them settles it: the verb meant, or
 * the one he gave.
 */
function saidPlainly(verb: Verb, clause: string, ctx: ParseContext): Verb {
  const has = (r: RegExp) => r.test(clause);
  // The re-record of 2026-12-31. Another ship bid to show her flag: ours is not the one to go up.
  if ((verb === "hoist_colours" || verb === "hail_for_boat") && SHOWS_HERS.test(clause)) return "make_of";
  if ((verb === "come_to_anchor" || verb === "weigh_anchor" || verb === "let_go_anchor") && has(BETTER_BERTH)) return "shift_berth";
  if (verb === "beat_to_quarters" && has(ALL_TO_THE_GUNS) && !has(/\b(?:quarters|action|drum|stations?)\b/)) return "man_guns";
  if (verb === "ask_damage" && ctx.vessels?.includes(findVessel(clause, ctx, findMark) ?? "")) return "make_of";
  // The re-record of 2026-12-30: the people sent below and called up are no boat's, and a mark that the captain measures by is measured.
  if (verb === "recall_boat" && has(/\b(?:up top|topside|on deck|from below)\b/) && !findBoat(clause)) return "disguise_ship";
  if (verb === "ask_bearing" && has(/\bcompass\b/) && ctx.marks.some((m) => m.place && m.id === "spire") && has(/\b(?:spire|mill|windmill|tree|church|steeple|ruins?)\b/)) return "take_bearing";
  // The re-record of 2026-12-28.
  if (verb === "ask_float" && has(/\b(?:flood|ebb)\b/) && !has(/\b(?:float|lift|off)\b/)) return "ask_tide";
  if (verb === "ask_arrival" && ctx.raid && has(/\b(?:pull|row)\b/)) return "ask_how_close";
  if ((verb === "wait_for" || verb === "stand_out") && has(/\b(?:them|(?:the|both|our|2) boats)\b/) && has(/\b(?:wait\w*|meet|find|join|look) /) && has(CLEAR_OF_SANDS)) return "boats_meet_outside";
  if (verb === "wait_for_angle" && has(/\b(?:lights?|lanterns?)\b/)) return "wait_for";
  if (verb === "let_go_anchor" && has(CLEAR_OF_SANDS)) return "come_to_anchor";
  if ((verb === "alter_course" || verb === "tack") && has(/\b(?:mark|note|pencil|put|write)\b.*\bchart\b/)) return "mark_waypoint";
  if ((verb === "mark_waypoint" || verb === "take_departure") && has(/\b(?:make|put|mark) (?:the )?entry\b/) && !has(/\bwaypoint\b/)) return "lay_off_entry";
  if (verb === "handle_sail" && has(/\b(?:bear down on|(?:get|go|carry on|run) after|stand after)\b|^(?:chase|pursue|follow) /)) return "make_for";
  if (verb === "ask_task" && has(/\b(?:will|do|are|would) you\b/)) return "ask_intentions";
  if ((verb === "ask_work" || verb === "ask_weather") && has(/\b(?:surf|breakers)\b/)) return "ask_surf";
  if (verb === "ask_party" && has(/\bthemselves (?:known|seen)\b|\b(?:lantern|light|signal)\b/)) return "ask_light";
  if (verb === "engage" && has(/\b(?:ensign|colou?rs|flag) (?:stays?|shall stay|will stay)\b/)) return "rally_people";
  if (verb === "man_guns") { const r = rallyValues(clause, ctx); if (r.kind === "rally" && r.how === "officer" && "who" in r && r.who) return "rally_people"; }
  // The re-record of 2026-12-26: the pilot named is the man asked, and a count of those struck is of our prizes.
  if (QUESTION_VERBS.includes(verb) && has(/\b(?:pilot|renouf|(?:our|the) (?:smuggler|jerseyman))\b/)) return "ask_pilot";
  if (verb === "ask_struck" && has(/\bhow many\b/)) return "ask_prizes";
  if (verb === "heave_to" && has(/^make \S+(?: \S+)? signal\b|^signal\b/)) return "signal_prizes";
  if (verb === "take_possession" && has(/\b(?:wait|lie|stand|hang about)\b/) && has(/\b(?:if|until|till) she strikes\b/)) return "signal_prizes";
  if (verb === "hoist_out_boat" && ctx.ours?.boats.length && has(FOLLOW_US)) return "signal_prizes";
  if (verb === "keep_station" && has(/^(?:call (?:across|over|out)|sing out|hail|signal)\b/) && has(FOLLOW_US)) return "signal_prizes";
  if ((verb === "signal_prizes" || verb === "ask_struck") && has(/\bstrike\b/) && has(/^(?:hail|call|order|tell|summon)\b/) && !has(/\bboat\b/)) return "hail_for_boat";
  return verb;
}

/** Another ship told to show her colours, or who she is: "get that ship to show us her flag". */
const SHOWS_HERS = /^(?:please )?(?:ask|order|tell|get|make|have|bid|call on|signal|hail) .*\b(?:show|shows|hoist|display|fly|put up|run up)\b.*\b(?:her|his|their) (?:own |true )?(?:flag|colou?rs|ensign)\b|\bshow (?:us |me )?(?:who|what) she is\b/;
/** A better place to lie at anchor than this one. */
const BETTER_BERTH = /\b(?:better|safer|another|different) (?:berth|place|spot|anchorage)\b|\bsomewhere (?:better|safer|else)\b/;
/** Everybody sent to the guns, and no crew or side named. */
const ALL_TO_THE_GUNS = /\b(?:everyone|everybody|all hands|every man|(?:the )?(?:people|men|hands|lads|crew)) (?:up |back )?to (?:the |their |your )?(?:guns|cannons?)\b/;
/** A vessel told from the others by where she lies or by her size. */
const TOLD_APART = /\b(?:weathermost|leewardmost|headmost|sternmost|nearest|closest|farthest|furthest|bigger|biggest|larger|largest|smaller|smallest|other (?:one|ship|sail|vessel))\b|\b(?:sail|ship|vessel|one|stranger) (?:on|to) (?:the |our )?(?:left|right|starboard|larboard|port)\b/;
/** Told apart so, with several in sight and the words settling none: he is asked which, and Jev's guess at her is not taken. */
const whichOfThem = (clause: string, ctx: ParseContext) => (ctx.vessels?.length ?? 0) > 1 && TOLD_APART.test(clause) && !findVessel(clause, ctx, findMark);
/** Fire held till we are close to her. */
const TILL_CLOSE = /\b(?:till|until|unless)\b.*\b(?:close|closer|near|on top of|alongside|in range|within range)\b/;
/** Fire held for his word or till we are close, which sounds like a refusal and is an order: only where the order's reading keeps the holding, and no "don't" turns it about. */
const holdsFire = (verb: Verb, clause: string) => !/\b(?:don't|do not|never|no need)\b/.test(clause)
  && (HELD_SAID.test(clause) ? VERB_KIND[verb] === "fire" || verb === "cease_fire" : TILL_CLOSE.test(clause) && (verb === "fire_as_they_bear" || verb === "cease_fire"));
/** Turned to a side that is named, and the guns fired. */
const TURN_AND_FIRE = /\b(?:turn|swing|come|bring (?:her|us)|haul)\b.*\b(?:starboard|larboard|port|left|right)\b.*\band\b.*\b(?:broadside|fire|guns)\b/;

/** Outside the sands of the pilot's bay, or beyond them. */
const CLEAR_OF_SANDS = /\b(?:outside|clear of|past|beyond|seaward (?:side )?of)\b.*\b(?:bar|sands?|sandbanks?|banks?|shoals?|channel)\b|\boffing\b/;

/** A question whose own words say what it is about, whatever Jev placed it under. Only questions: the worst that comes of one misread is an answer not asked for. */
function askedPlainly(verb: Verb, p: number, clause: string): Verb | null {
  const has = (r: RegExp) => r.test(clause);
  if (has(/\b(?:surf|breakers)\b/) && (QUESTION_VERBS.includes(verb) || p < THRESHOLDS.ask)) return "ask_surf";
  if (verb === "man_guns" && has(/\b(?:crews?|manned)\b/)) return "ask_guns";
  if (verb === "answer_signal" && p >= THRESHOLDS.asking) return "ask_signal";
  if (verb === "ask_advice" && p >= THRESHOLDS.asking && has(/\bhow you see (?:things|it|matters)\b|\byour (?:thoughts|opinion|counsel|view)\b/)) return "ask_advice";
  if (has(/\bwhy do we keep (?:ending up|coming out|finding ourselves)\b/)) return "ask_tide";
  return null;
}

/** Orders on deck that differ only in a value the words say plainly. */
const FAMILIES: Verb[][] = [["beat_to_quarters", "beat_retreat"], ["boarders_away", "muster_boarders"], ["fire_as_they_bear", "fire_broadside", "engage"]];

/**
 * Which order of a family the words mean: the order, null if they do not say (the officer asks), or
 * "escalate" if they hold no word of it at all ("pipe the hands to dinner" is not quarters).
 */
function settleFamily(verb: Verb, clause: string): Verb | null | "escalate" {
  if (verb === "beat_to_quarters" || verb === "beat_retreat") {
    if (!/\b(?:quarters|action|retreat|drum)\b|\bstand\w* (?:\w+ ){0,3}down\b/.test(clause)) return "escalate";
    return /\b(?:retreat|down|secure from)\b/.test(clause) ? "beat_retreat" : "beat_to_quarters";
  }
  if (verb === "boarders_away" || verb === "muster_boarders") {
    return /\b(?:ready|prepare|muster|stand(?:ing)? by)\b/.test(clause) ? "muster_boarders" : "boarders_away";
  }
  // A warning shot is fire_as_they_bear's (its values read it). A vessel engaged or attacked is engage (ticket T6),
  // unless the guns are told to fire as they bear ("engage the hoy with the guns as they bear").
  if (WARNING_WORDS.test(clause)) return "fire_as_they_bear";
  if (/\bbroadside\b/.test(clause)) return "fire_broadside";
  if (/\b(?:bears?|open fire|commence|each gun|at will|when ready)\b|\bas (?:they|the guns|you) come\b|\bstart(?:ing)? (?:to )?fir\w*|\beach in (?:its|his|her) turn\b/.test(clause)) return "fire_as_they_bear";
  if (/\b(?:engag\w*|attack\w*|to action|fight)\b/.test(clause)) return "engage";
  // Guns fired at her, with no engaging said, is not engage ("fire on the hoy").
  if (verb === "engage" && /\bfir(?:e|ing)\b/.test(clause)) return "fire_as_they_bear";
  return null;
}

/** A closed-set answer's labels, most likely first. */
const ranked = (c: NonNullable<JevAnswers["mark"]>) => Object.entries(c.probabilities).sort((x, y) => y[1] - x[1]).map(([k]) => k);

/** A closed-set answer from Jev, if confident and not "none". */
function confident(c: JevAnswers["mark"]): string | null {
  if (!c) return null;
  const p = c.probabilities[c.choice] ?? 0;
  return c.choice !== "none" && p >= THRESHOLDS.slot ? c.choice : null;
}

/**
 * Which kind of station the words ask for, by their verbs: open the distance, close on her, a
 * station named, or her speed matched. None found: null, and the officer asks.
 */
function stationMode(clause: string, w: StationWords): StationMode | null {
  if (w.position) return "station";
  if (/\b(?:separate|open|draw (?:off|away|ahead)|haul off|stand off|drop back|fall back|sheer off|back off|pull away|get away|widen|sea room|increase the (?:distance|range|gap))\b/.test(clause)) return "separate";
  if (/\b(?:close|chase|pursue|run (?:\w+ )?down|overhaul|come up|catch|gain on|bear down|go after|get after|creep up|within)\b/.test(clause) || w.until !== undefined) return "close";
  if (/\bstation\b/.test(clause)) return "station";
  if (/\b(?:match|pace|company|level|speed|keep up)\b/.test(clause)) return "match";
  return null;
}

/**
 * The vessel a station order or a boarding means: a vessel in sight that is named; else, if the
 * words name a kind of vessel none in sight answers to, or a mark that is no vessel, a question
 * naming those in sight; else "her" (herVessel), or that question if "her" is not plain.
 */
function vesselMeant(clause: string, ctx: ParseContext, named: string | null): { id: string } | { ask: string } {
  if (named && ctx.vessels?.includes(named) && !whichOfThem(clause, ctx)) return { id: named };
  if (named) {
    const name = ctx.marks.find((m) => m.id === named)?.name ?? named;
    return { ask: `${name.charAt(0).toUpperCase()}${name.slice(1)} is no vessel, sir. ${whichVessel(ctx, false)}` };
  }
  if (whichOfThem(clause, ctx) || VESSEL_KINDS.test(clause)) return { ask: whichVessel(ctx) };
  const her = herVessel(ctx);
  return her ? { id: her } : { ask: whichVessel(ctx) };
}

/**
 * Whom a signal to the prizes is made to: all our prizes, named anywhere; the vessel named before its steps; or
 * "her" (no vessel named): our only prize, or with nothing known of what is ours, the vessel "her" means.
 * Null if not plain, or if the vessel named is a boat of ours, whose signals are the boat's.
 */
function prizesSignalled(words: string, clause: string, ctx: ParseContext): string[] | "prizes" | null {
  // The prizes named anywhere ("cancel the last signal to the prizes"): no step names them as a vessel to keep from.
  if (/\b(?:prizes|every prize|prize crews|prize masters)\b/.test(clause)) return "prizes";
  const named = findVessel(words, ctx, findMark);
  if (named) return ctx.ours?.boats.includes(named) ? null : [named];
  if (ctx.ours) return ctx.ours.prizes.length === 1 ? [ctx.ours.prizes[0]!] : null;
  const her = herVessel(ctx);
  return her ? [her] : null;
}

/**
 * The clause read as an order of this kind, by the first verb of it whose values read it whole (T158: the first line
 * of a question back read again as the kind the captain chose in answer). Null if none does.
 */
export function valuesAs(kind: IntentKind, clause: string, ctx: ParseContext): Intent | null {
  for (const verb of VERBS) {
    if (VERB_KIND[verb] !== kind) continue;
    const a: JevAnswers = { verb: { choice: verb, probabilities: { [verb]: 1 } as Record<Verb, number> }, question: 0, negated: 0, offTopic: 0, multi: 0 };
    const o = values(verb, clause, a, ctx);
    if (o.status === "exact") return o.intent;
  }
  return null;
}

/** Read the order's values from the clause, now that the verb is known. `mode`: the kind of station if the words give none. */
function values(verb: Verb, clause: string, a: JevAnswers, ctx: ParseContext, mode?: StationMode): JevOutcome {
  const ok = (intent: Intent): JevOutcome => ({ status: "exact", intent });
  const ask = (question: string): JevOutcome => ({ status: "clarify", verb: VERB_KIND[verb], question });
  const mark = () => findMark(clause, ctx) ?? markOfLabel(confident(a.mark) ?? "");
  switch (verb) {
    case "steer_course": {
      const deg = findCourse(clause);
      return deg === null ? ask("What course, sir?") : ok(withRun({ kind: "steer", course: { kind: "absolute", deg } }, clause));
    }
    case "alter_course": {
      const deg = findRelative(clause);
      return deg === null ? ask("How far, sir, and which way?") : ok(withRun({ kind: "steer", course: { kind: "relative", deg } }, clause));
    }
    case "luff": return ok({ kind: "steer", course: { kind: "wind", deg: findAmount(clause) ?? POINT } });
    case "bear_away": return ok({ kind: "steer", course: { kind: "wind", deg: -(findAmount(clause) ?? POINT) } });
    case "steady": return ok(findKeepOn(clause) ?? { kind: "steer", course: { kind: "relative", deg: 0 } });
    case "full_and_by": {
      const tack = findSide(clause);
      return ok(tack ? { kind: "full-and-by", tack } : { kind: "full-and-by" });
    }
    case "tack": return ok({ kind: "tack" });
    case "wear": return ok({ kind: "wear" });
    case "heave_to": return ok({ kind: "heave-to" });
    case "sail_course": return ok({ kind: "sail-course" });
    case "carry_sail": return ok({ kind: "carry-sail" });
    case "belay": return ok({ kind: "belay" });
    case "make_sail": {
      // No plan named, but a step from what she carries ("shorten sail a touch"): Jev's guess at a plan is set aside.
      const by = findPreset(clause, ctx) === null ? findSailStep(clause) : null;
      if (by) return ok({ kind: "shift-sail", by });
      const sure = confident(a.preset);
      if (sure && ctx.presets.includes(sure)) return ok({ kind: "make-sail", preset: sure });
      // The words may name only part of the plan ("reef the topsails right down" names
      // "topsails"): take them only when Jev ranks that plan among its top two.
      const top2 = a.preset ? ranked(a.preset).slice(0, 2).filter((p) => p !== "none") : [];
      const named = findPreset(clause, ctx);
      if (named && (top2.includes(named) || !a.preset)) return ok({ kind: "make-sail", preset: named });
      if (top2.length === 2) return ask(`Beg pardon, sir: ${top2[0]}, or ${top2[1]}?`);
      return ask("What sail shall I make, sir?");
    }
    case "handle_sail": {
      // Words that name a whole plan are a plan, whatever the verb ("tuck a reef in the topsails",
      // "set everything" with the studding sails): Jev is sure of the plan, or a reef is asked of a kind.
      const plan = confident(a.preset);
      const w = findSailWork(clause);
      // A single sail named ("a reef in the fore topsail") is work on that sail, whatever plan Jev hears.
      const single = w !== null && !isSailGroup(w.sails);
      if (!single && ((plan && ctx.presets.includes(plan)) || (w?.work === "reef" && isSailGroup(w.sails)))) return values("make_sail", clause, a, ctx);
      if (!w) {
        // No work on sails in the words ("back the main topsail"): ask between Jev's first two orders if the second is in the running.
        const [, second] = (Object.entries(a.verb.probabilities) as [Verb, number][]).sort((x, y) => y[1] - x[1]);
        if (second && second[1] >= 0.2 && second[0] !== "handle_sail") {
          return { status: "clarify", options: ["handle-sail", VERB_KIND[second[0]]], question: `Beg pardon, sir: ${SAY.handle_sail}, or ${SAY[second[0]]}?` };
        }
        return ask("Which sails, sir, and what shall I do with them?");
      }
      // Every sail furled is the plan bare poles, as the lexicon reads it.
      if (w.sails === "everything" && w.work === "furl" && ctx.presets.includes("bare poles")) return ok({ kind: "make-sail", preset: "bare poles" });
      return ok({ kind: "handle-sail", work: w.work, sails: w.sails });
    }
    case "beat_to": {
      const bearing = findCourse(clause), distanceNm = findDistance(clause);
      return bearing === null || distanceNm === null ? ask("Beat to where, sir, and how far?") : ok({ kind: "beat-to", bearing, distanceNm });
    }
    case "round_mark": {
      const id = mark(), side = findSide(clause);
      if (!id) return ask("Which mark, sir?");
      return ok(side ? { kind: "round", mark: id, side } : { kind: "round", mark: id });
    }
    case "make_for": {
      const id = mark();
      // "Stop by the mark boat", "heave to by No. 2": brought to by it.
      if (/\b(?:stop|bring to|heave to|lie to|brought to)\b/.test(clause) && !(id && ctx.vessels?.includes(id))) return values("bring_to", clause, a, ctx);
      // Making for a vessel is closing on her: steering for where she is now would never fetch her.
      if (id && ctx.vessels?.includes(id)) return values("keep_station", clause, a, ctx, "close");
      // A point given from it ("a mile north of the cove", J6's UAT): read from the words, as the lexicon reads it.
      const off = findOffPlace(clause, ctx);
      if (off) return ok({ kind: "make-for", ...off });
      if (whichOfThem(clause, ctx)) return ask(whichVessel(ctx));
      return id ? ok({ kind: "make-for", target: id }) : ask("Make for what, sir?");
    }
    case "keep_station": {
      const w = readStationWords(clause, ctx);
      const meant = vesselMeant(clause, ctx, mark() ?? w.vessel ?? null);
      if ("ask" in meant) return ask(meant.ask);
      const target = meant.id;
      // So many knots over her speed or under it: read whole as the lexicon reads it, or found among the words.
      const gain = readGain(clause, ctx)?.gainKn ?? looseGain(clause, w);
      if (gain) return ok({ kind: "keep-station", target, mode: "match", gainKn: gain });
      // "Follow the hoy", with no "motions": the master's station astern of her.
      const astern = !w.position || (w.position.part === "astern" && w.position.range === undefined);
      if (astern && w.rateKn === undefined && w.until === undefined && /\b(?:follow|trail|tail|tag along)\b/.test(clause) && !/\bmotions\b/.test(clause)) {
        return ok({ kind: "keep-station", target, mode: "station", position: { part: "astern", range: FOLLOW_ASTERN } });
      }
      // Close her to a distance and run parallel to her: a station on her beam there, as the lexicon reads it whole (the live run of 2026-12-19).
      if (w.until !== undefined && !w.position && /\b(?:parallel|abreast|beside)\b/.test(clause)) {
        return ok({ kind: "keep-station", target, mode: "station", position: { part: "beam", range: w.until } });
      }
      const m = stationMode(clause, w) ?? mode;
      if (!m) return ask("Beg pardon, sir: match her speed, keep station on her, close her, or open from her?");
      const intent: Intent = { kind: "keep-station", target, mode: m };
      if (m === "station" && w.position) intent.position = w.position;
      if (m === "close" || m === "separate") {
        if (w.rateKn !== undefined) intent.rateKn = w.rateKn;
        if (w.until !== undefined) intent.until = w.until;
      }
      return ok(intent);
    }
    case "lay_aboard": {
      const meant = vesselMeant(clause, ctx, mark());
      if ("ask" in meant) return ask(meant.ask);
      const target = meant.id;
      // "Starboard side to" is our side against her: she lies on our starboard, we on her larboard.
      const to = /\b(larboard|port|starboard) side to\b/.exec(clause);
      const ours = to ? findSide(to[1]!) : null;
      // An enemy to be boarded: the part of her, and her side, by the lexicon's own reading of the words (boarding-orders.ts).
      const foe = target === ctx.foe ? readLayingOn(`lay her aboard ${clause}`, ctx) : null;
      if (foe?.kind === "lay-aboard") return ok(foe);
      if (ours) return ok({ kind: "lay-aboard", target, side: ours === "larboard" ? "starboard" : "larboard" });
      // Her side, by name or by the wind: "on her starboard side", "her weather side", "to leeward of her".
      const hers = /\b(lee|leeward|weather|windward|larboard|port|starboard) (?:side|quarter|beam)\b/.exec(clause) ?? /\bto (leeward|windward)\b/.exec(clause);
      if (!hers) return ok({ kind: "lay-aboard", target });
      const wind = hers[1] === "lee" || hers[1] === "leeward" ? "lee" : hers[1] === "weather" || hers[1] === "windward" ? "weather" : null;
      return ok(wind ? { kind: "lay-aboard", target, of: wind } : { kind: "lay-aboard", target, side: findSide(hers[1]!)! });
    }
    case "match_course": {
      const meant = vesselMeant(clause, ctx, mark());
      if ("ask" in meant) return ask(meant.ask);
      return ok(/\b(?:speed|pace)\b/.test(clause) ? { kind: "match-course", target: meant.id, speed: true } : { kind: "match-course", target: meant.id });
    }
    case "keep_speed": {
      const kn = findKnots(clause);
      return kn !== null && kn > 0 && kn <= 15 ? ok({ kind: "keep-speed", kn }) : ask("What speed, sir?");
    }
    case "bring_to": {
      const id = mark();
      return id ? ok({ kind: "bring-to", target: id }) : ask("Bring to by what, sir?");
    }
    case "intercept": {
      const meant = vesselMeant(clause, ctx, mark());
      return "ask" in meant ? ask(meant.ask) : ok({ kind: "intercept", target: meant.id });
    }
    case "take_weather_gauge": {
      // Her name as for keeping station on her, a distance as the lexicon reads it ("three cables off").
      const meant = vesselMeant(clause, ctx, mark());
      if ("ask" in meant) return ask(meant.ask);
      const d = findStationDistance(clause);
      return ok(d && d.m > 0 ? { kind: "gauge", target: meant.id, range: d.m } : { kind: "gauge", target: meant.id });
    }
    case "rake": {
      const meant = vesselMeant(clause, ctx, mark());
      return "ask" in meant ? ask(meant.ask) : ok({ kind: "rake", target: meant.id });
    }
    case "haul_off_refit": return ok({ kind: "refit" });
    default: return deckValues(verb, clause, ctx, ok, ask);
  }
}

/**
 * The values of an order on deck, read in code from the words once Jev has named the order
 * (every-order-understood.md, O4), with the deck reader's slot finders. A boat not named is the
 * cutter, the only boat in use; a vessel not named is the one in hand.
 */
function deckValues(verb: Verb, clause: string, ctx: ParseContext, ok: (i: Intent) => JevOutcome, ask: (q: string) => JevOutcome): JevOutcome {
  const side = findGunSide(clause);
  const sided = <T extends Intent>(i: T): T => (side ? { ...i, side } : i);
  const boat = findBoat(clause) ?? "first-cutter";
  const vessel = () => findVessel(clause, ctx, findMark);
  const read = (found: Intent | { ask: string }) => ("ask" in found ? ask(found.ask) : ok(found));
  // The boat to the struck vessel named: never the boat sent, nor any boat of ours, nor a mark that is no
  // vessel; a misspelt name must not fall back on "cutter" (UAT, 2026-12-11).
  // Our boat named beside her does not hide her (T60): "send a boarding party in the cutter to take the ship Marie-Jeanne".
  const possess = () => ok({ kind: "boat", what: "possess", boat, ...possessedVessel(clause, ctx, findMark) });
  switch (verb) {
    case "beat_to_quarters": return ok(QUIET.test(clause) ? { kind: "quarters", beat: "to", quietly: true } : { kind: "quarters", beat: "to" });
    case "beat_retreat": return ok({ kind: "quarters", beat: "retreat" });
    case "cast_loose_guns": return ok(sided({ kind: "guns", work: "cast-loose" }));
    case "run_out_guns": return ok(sided({ kind: "guns", work: "run-out" }));
    case "run_in_guns": return ok(sided({ kind: "guns", work: "run-in" }));
    case "secure_guns": return ok(sided({ kind: "guns", work: /\brun\b(?:.*\bin\b)/.test(clause) && !/\b(?:secure|house|lash)/.test(clause) ? "run-in" : "secure" }));
    case "load_guns": {
      if (findFresh(clause)) return ok(sided({ kind: "load", fresh: true }));
      const shot = findShot(clause);
      return ok(sided(shot ? { kind: "load", shot } : { kind: "load" }));
    }
    case "fire_as_they_bear": case "fire_broadside": case "fire_chasers": {
      const target = vessel();
      const at = target ? { target } : {};
      // A warning shot has no verb of its own (rerecord-queue.md): named by the words, it is never fire at her, even from a chase gun.
      if (WARNING_WORDS.test(clause)) return ok({ kind: "fire", how: "warning", ...at });
      // Firing by broadsides, the standing order (T107), has no verb of its own (rerecord-queue.md): its words decide.
      if (BY_BROADSIDES_SAID.test(clause)) return ok({ kind: "fire", how: "by-broadside", ...at });
      // Nor a broadside held for the captain's word (T130, 3).
      if (HELD_SAID.test(clause)) return ok({ kind: "fire", how: "held", ...at });
      // The chase guns named are fired alone, whichever fire verb Jev chose (ticket T14: "fire the bow guns" too).
      const chasers = findFiringChasers(clause);
      if (chasers) return ok({ kind: "fire", how: "chasers", ...chasers, ...at });
      if (verb === "fire_chasers") {
        const port = findChaserPort(clause);
        return ok({ kind: "fire", how: "chasers", ...(port === "bow" || port === "stern" ? { port } : {}), ...at });
      }
      if (verb === "fire_broadside") return ok(sided({ kind: "fire", how: "broadside", ...at }));
      // Free fire and its range (T96 item 4): on any enemy, never with a target named; only within effective range.
      const { any, within = TILL_CLOSE.test(clause) ? "effective" as const : undefined } = findFreeFire(clause);
      return ok({ kind: "fire", how: "as-they-bear", ...(target ? at : any ? { any } : {}), ...(within ? { within } : {}) });
    }
    case "engage": {
      // "Engage the enemy", "attack her": no target named (ticket T6); a vessel named is engaged.
      const target = vessel();
      if (whichOfThem(clause, ctx)) return ask(whichVessel(ctx));
      return ok(target ? { kind: "fire", how: "engage", target } : { kind: "fire", how: "engage" });
    }
    case "aim_guns": {
      const aim = findAim(clause);
      return aim ? ok({ kind: "aim", aim }) : ask("Her hull, her decks, or her rigging, sir?");
    }
    // Holding fire till the captain's word is not ceasing fire (T130, 3): the guns are held loaded and run out.
    case "cease_fire": return ok(HELD_SAID.test(clause) ? { kind: "fire", how: "held" } : TILL_CLOSE.test(clause) ? { kind: "fire", how: "as-they-bear", within: "effective" } : { kind: "cease-fire" });
    case "grapple": return ok({ kind: "grapple" });
    case "cast_off_grapnels": return ok({ kind: "cast-off" });
    case "boarders_away": {
      // "Board the Vigilante" (T62): the vessel named goes with it, for a struck one is taken possession of.
      const { vessel: target } = possessedVessel(clause, ctx, findMark);
      return ok(target ? { kind: "boarders", what: "away", target } : { kind: "boarders", what: "away" });
    }
    case "muster_boarders": return ok({ kind: "boarders", what: "muster" });
    // "Hoist out the cutter and tow her astern" (T36): veered astern on her painter once she is in the water.
    case "hoist_out_boat": return ok(TOW_ASTERN.test(clause) ? { kind: "hoist", way: "out", boat, tow: true } : { kind: "hoist", way: "out", boat });
    case "hoist_in_boat": return ok({ kind: "hoist", way: "in", boat });
    case "clear_away_boat": return ok({ kind: "hoist", way: "clear", boat });
    case "secure_boat": return ok({ kind: "hoist", way: "secure", boat });
    case "send_boat_away": return POSSESS_WORDS.test(clause) ? possess() : ok({ kind: "boat", what: "away", boat });
    case "take_possession": return possess();
    case "recall_boat": return ok({ kind: "boat", what: "recall", boat, ...recallHow(clause) });
    case "answer_signal": return ok({ kind: "signal", what: "answer" });
    case "ask_repeat": return ok({ kind: "signal", what: "repeat" });
    case "make_of": {
      const id = vessel() ?? askedHer(ctx), asked = SHOWS_HERS.test(clause) ? { flag: true as const, asked: true as const } : /\b(?:flag|colou?rs|ensign)\b/.test(clause) ? { flag: true as const } : {};
      return id && !whichOfThem(clause, ctx) ? ok({ kind: "make-of", vessel: id, ...asked }) : ask(whichVessel(ctx));
    }
    case "spill_sails": return ok({ kind: "trim-sail", work: "spill" });
    case "fill_sails": {
      const groups = findTrimGroups(clause);
      return ok(groups ? { kind: "trim-sail", work: "fill", groups } : { kind: "trim-sail", work: "fill" });
    }
    case "shiver_sails": {
      const groups = findTrimGroups(clause);
      return groups ? ok({ kind: "trim-sail", work: "shiver", groups }) : ask("Which sail, sir: the topsails, or one of them?");
    }
    case "ask_con": return ok({ kind: "ask", about: "con" });
    case "ask_intentions": return ok({ kind: "ask", about: "intentions" });
    case "ask_advice": return ok({ kind: "ask", about: "advice" });
    case "ask_signal": return ok(/\b(?:answer|reply|respond)\b|\b(?:say|said|send|sent|make|tell|signal) (?:\w+ )?back\b/.test(clause) && !/\b(?:did|has|was|does|is) (?:she|they|he|her|his|their|the \w+)\b/.test(clause) ? { kind: "ask", about: "signal", of: "answer" } : { kind: "ask", about: "signal" });
    case "ask_guns": {
      const asked = findAskedSide(clause);
      // Asked after by their crews (T147): "how are the guns manned?"
      const crews = /\b(?:manned|crewed|crews|manning)\b/.test(clause) ? { crews: true as const } : {};
      return ok(asked ? { kind: "ask", about: "guns", side: asked, ...crews } : { kind: "ask", about: "guns", ...crews });
    }
    case "ask_losses": return ok({ kind: "ask", about: "losses" });
    case "sound_well": return ok({ kind: "ask", about: "well" });
    case "ask_damage": return ok({ kind: "ask", about: "damage" });
    case "ask_sight": return ok({ kind: "ask", about: "sight" });
    case "ask_prizes": return ok({ kind: "ask", about: "prizes" });
    case "ask_position": return ok({ kind: "ask", about: "position" });
    case "ask_work": {
      const job = workJob(clause);
      return ok(job ? { kind: "ask", about: "work", job } : { kind: "ask", about: "work" });
    }
    case "ask_boats": return ok(pilotsOwn(clause, ctx) ?? { kind: "ask", about: "boats" });
    case "repel_boarders": return ok({ kind: "repel-boarders" });
    case "man_guns": return ok(ALL_TO_THE_GUNS.test(clause) && !side ? { kind: "man-guns", from: "work" } : manGunsValues(clause, ctx));
    case "ask_which": return ok({ kind: "ask", about: "which" });
    case "ask_sail": return ok({ kind: "ask", about: "sail" });
    case "darken_ship": return ok({ kind: "lights", on: false });
    case "show_lights": return ok({ kind: "lights", on: true });
    case "show_light": return ok(showLightValues(clause, ctx));
    case "keep_lead": return ok({ kind: "lead", what: "keep" });
    case "lead_both": return ok({ kind: "lead", what: "both" });
    case "cast_lead": return ok({ kind: "lead", what: "cast" });
    case "stop_lead": return ok({ kind: "lead", what: "stop" });
    case "deep_sea_lead": return ok({ kind: "lead", what: "deep" });
    case "ask_depth": return ok(pilotsOwn(clause, ctx) ?? { kind: "ask", about: "depth" });
    case "bend_cables": case "come_to_anchor": case "let_go_anchor": case "veer_cable": case "heave_in_cable": case "weigh_anchor":
    case "shift_berth": case "buoy_cable": case "slip_cable": case "cut_cable": case "spring": case "lay_out_anchor": case "recover_anchor": case "lay_back": case "make_cable_fast": {
      const what = ({ bend_cables: "bend", come_to_anchor: "come-to", let_go_anchor: "let-go", veer_cable: "veer", heave_in_cable: "heave-in", weigh_anchor: "weigh",
        shift_berth: "shift", buoy_cable: "buoy", slip_cable: "slip", cut_cable: "cut", spring: "spring", lay_out_anchor: "kedge", recover_anchor: "recover", lay_back: "lay-back", make_cable_fast: "make-fast" } as const)[verb];
      return ok(anchorValues(what, clause, ctx, findMark(clause, ctx)));
    }
    case "ask_anchor": return ok({ kind: "ask", about: "anchor" });
    case "ask_snubbing": return ok({ kind: "ask", about: "snubbing" });
    case "ask_pilot": return ok({ kind: "ask", about: "pilot" });
    case "land_party": return ok(landingValues("land", clause, ctx));
    case "take_off_party": return ok(landingValues("take-off", clause, ctx));
    case "storm_battery": return ok(stormValues(clause, ctx));
    case "withdraw_party": return ok({ kind: "withdraw" });
    case "ask_tide": return ok(ctx.service && ctx.marks.some((m) => m.place && m.id === "entry") && /\b(?:early|too soon)\b/.test(clause) ? { kind: "ask", about: "tide", of: "early" } : { kind: "ask", about: "tide" });
    case "ask_bearing": {
      const pilots = pilotsOwn(clause, ctx);
      if (pilots) return ok(pilots);
      const of = findPlaceAsked(clause, ctx);
      return ok(of ? { kind: "ask", about: "bearing", of } : { kind: "ask", about: "bearing", of: "land" });
    }
    case "ask_aground": return ok({ kind: "ask", about: "aground" });
    case "ask_float": return ok({ kind: "ask", about: "float" });
    case "ask_moon": return ok({ kind: "ask", about: "moon" });
    case "ask_bottom": return ok({ kind: "ask", about: "bottom" });
    case "ask_draught": return ok({ kind: "ask", about: "draught" });
    case "take_departure": return ok(departureValues(clause, ctx));
    case "ask_people": return ok({ kind: "ask", about: "people" });
    case "rally_people": return ok(rallyValues(clause, ctx));
    case "use_discretion": return ok({ kind: "discretion" });
    case "disguise_ship": return ok(disguiseValues(clause, ctx));
    case "make_for_port": return ok({ kind: "make-port" });
    case "stand_out": return ok({ kind: "stand-out" });
    case "stand_in": return ok({ kind: "stand-in" });
    case "leave_for_tonight": return ok({ kind: "another-night" });
    case "wet_sails": return ok({ kind: "wet-sails" });
    case "ask_surf": return ok({ kind: "ask", about: "surf" });
    case "ask_task": return ok({ kind: "ask", about: "task" });
    case "ask_light": return ok({ kind: "ask", about: "light" });
    case "ask_party": return ok(ctx.soldiers && /\b(?:hurt|wounded|injured|sound|fit|unhurt)\b/.test(clause) ? { kind: "ask", about: "party", of: "soldiers" } : { kind: "ask", about: "party" });
    case "ask_hidden": return ok(/\b(?:daybreak|dawn|day|daylight|sunrise|sun|light|morning)\b/.test(clause) && /\b(?:us|we|we're|she|ship)\b/.test(clause) && /\b(?:still|caught|stuck|left|lying|here)\b/.test(clause)
      ? { kind: "ask", about: "hidden", of: "day" } : { kind: "ask", about: "hidden" });
    case "ask_arrival": return ok({ kind: "ask", about: "arrival" });
    case "ask_how_close": return ok({ kind: "ask", about: "how-close" });
    case "ask_hour": return ok(/\b(?:light|daylight)\b/.test(clause) && /\benough\b/.test(clause) ? { kind: "ask", about: "hour", of: "light" } : { kind: "ask", about: "hour" });
    case "ask_weather": return ok({ kind: "ask", about: "weather" });
    case "ask_first": return ok({ kind: "ask", about: "first" });
    case "ask_quarters": return ok({ kind: "ask", about: "quarters" });
    case "wait_for": {
      const wait = waitValues(clause);
      return wait ? ok(wait) : ask("Wait for what, sir: the light, the dark, the boat, the tide, or an hour?");
    }
    case "round_up": return ok({ kind: "round-up" });
    case "turn_away": return ok({ kind: "turn-away" });
    case "boats_meet_outside": return ok({ kind: "meet-outside" });
    case "embark": return ok(embarkValues(clause, ctx));
    case "ask_boat": {
      const of = findBoat(clause);
      return ok(of ? { kind: "ask", about: "boat", of } : { kind: "ask", about: "boats" });
    }
    case "boat_gun": {
      const gun = boatGunValues(clause, ctx);
      return gun ? ok(gun) : ask("The gun is to go in which of the boats, sir?");
    }
    case "sound_men_first": return ok({ kind: "sound-first" });
    case "rock_light": return ok(/\b(?:wind)?mill\b/.test(clause) ? { kind: "rock-light", mill: true } : { kind: "rock-light" });
    case "ask_heading": return ok({ kind: "ask", about: "heading" });
    case "ask_sweeps": return ok({ kind: "ask", about: "sweeps" });
    case "lighten_ship": return ok(lightenValues(clause, ctx));
    case "send_guide_boat": return ok(guideValues(clause, ctx));
    case "mark_waypoint": return read(waypointValues(clause, ctx));
    case "lay_off_entry": return read(layOffValues(clause, ctx));
    case "edge_toward": return read(towardValues(clause));
    case "take_bearing": case "measure_angle": case "wait_for_angle": case "ask_marks": return read(measureValues(verb, clause, ctx));
    case "ask_beat": {
      const to = findPlaceAsked(clause, ctx) ?? findMark(clause, ctx);
      return to ? ok({ kind: "ask", about: "beat", of: to }) : ask("Up to what place, sir?");
    }
    case "ask_struck": {
      const of = vessel();
      return ok(of ? { kind: "ask", about: "struck", of } : { kind: "ask", about: "struck" });
    }
    case "glass_aloft": return ok(glassAloftValues(clause));
    case "yaw_to_fire": {
      const target = vessel(), each = findYawEach(clause) ? { each: true as const } : {};
      return ok({ kind: "yaw", ...(target ? { target } : {}), ...each });
    }
    case "ask_our_speed": return ok({ kind: "ask", about: "speed" });
    case "ask_gun_range": {
      const of = findGunKind(clause);
      return ok(of ? { kind: "ask", about: "gun-range", of } : { kind: "ask", about: "gun-range" });
    }
    case "ask_guns_bear": {
      const of = vessel();
      return ok(of ? { kind: "ask", about: "guns-bear", of } : { kind: "ask", about: "guns-bear" });
    }
    case "ask_guns_ready": {
      const asked = findGunSide(clause);
      return ok(asked ? { kind: "ask", about: "guns-ready", side: asked } : { kind: "ask", about: "guns-ready" });
    }
    case "sweeps": return ok(sweepsValues(clause, ctx));
    case "hail_for_boat": {
      const { vessel: target } = possessedVessel(clause, ctx, findMark);
      // "Hail her and order her to strike" (T155): a summons, not a call for her boat.
      const strike = /\b(?:strike|surrender|yield|haul down)\b/.test(clause) && !/\b(?:boat|send|papers)\b/.test(clause) ? { strike: true as const } : {};
      // Hailed, and nothing said of what for (2026-12-31): one of our boats named is ours, and no stranger; else the vessel in hand.
      if (!("strike" in strike) && !/\b(?:boats?|papers|captain|master|skipper|send)\b|\b(?:come|get|bring)\b.*\b(?:across|over)\b/.test(clause.replace(/\bjolly boat\b/, "jolly"))) {
        const ours = target ? undefined : findBoat(clause);
        if (ours) return ok({ kind: "hail-boat", only: true, boat: ours });
        const her = target ?? askedHer(ctx) ?? ctx.sighted;
        return !target && whichOfThem(clause, ctx) || (!her && (ctx.vessels?.length ?? 0) > 1) ? ask(whichVessel(ctx)) : ok({ kind: "hail-boat", ...(her ? { vessel: her } : {}), only: true });
      }
      return ok(target ? { kind: "hail-boat", vessel: target, ...strike } : { kind: "hail-boat", ...strike });
    }
    case "hoist_colours": {
      // Our own hauled down, or none shown, is `any`: answered on deck, and refused in sight of an enemy (it is to strike).
      const whose = findColours(clause);
      // "The French rag down and our own ensign up": our own going up wins.
      if (findOwnUp(clause)) return ok({ kind: "colours", show: "own" });
      if (findColoursDown(clause)) return ok(whose === "french" ? { kind: "colours", show: "none" } : { kind: "colours", show: "none", any: true });
      return ok({ kind: "colours", show: whose === "french" ? "french" : "own" });
    }
    case "gain_time": {
      const ruse = findRuse(clause);
      return ok(ruse ? { kind: "signal", what: "stall", ruse } : { kind: "signal", what: "stall" });
    }
    case "man_pumps": return ok(findPumpsStop(clause) ? { kind: "pumps", stop: true } : { kind: "pumps", ...findParty(clause) });
    case "signal_prizes": {
      const found = findPrizeSteps(clause, ctx);
      if (!found) return ask("What signal shall I make, sir?");
      const to = prizesSignalled(found.before, clause, ctx);
      return to ? ok({ kind: "signal-vessel", to, steps: found.steps }) : ask("To which prize, sir?");
    }
    case "bend_sail": {
      const storm = findStorm(clause);
      if (storm !== undefined) return ok({ kind: "bend", storm });
      // "The fore topsail's in rags": the sail named with its possessive.
      const sails = findSails(clause.replace(/'s\b/g, ""));
      if (sails && sails !== "everything") return ok({ kind: "bend", sails });
      return namesSailKindOnly(clause) ? ask("Which sail, sir?") : ok({ kind: "bend" });
    }
    case "get_spares_up": return ok({ kind: "bend", up: true });
    case "strike_spares_down": return ok({ kind: "bend", down: true });
    case "shift_chasers": {
      // "Run in the bow chasers" is running them in where they stand (T159), not shifting them.
      const runIn = /\brun (?:the |our )?(?:(bow|stern) )?(?:chasers?|chase guns) in\b|\brun in (?:the |our )?(?:(bow|stern) )?(?:chasers?|chase guns)\b/.exec(clause);
      if (runIn) { const at = runIn[1] ?? runIn[2]; return ok(at ? { kind: "guns", work: "run-in", port: at as "bow" | "stern" } : { kind: "guns", work: "run-in" }); }
      const port = findChaserPort(clause);
      return port ? ok({ kind: "chasers", port }) : ask("To the bow ports, sir, or the stern?");
    }
    case "tow": {
      // A prize told to take a vessel in tow is a flag signal to her (the user, 2026-12-11); else the tow is our own ship's.
      if (SIGNALLED.test(clause)) {
        // "The hoy can't sail, have our prizes pass her a hawser": "her" in the step is the vessel named before it.
        const to = findPrizeSteps(clause, ctx) || findTowCastOff(clause) ? null : prizesSignalled("", clause, ctx);
        const towed = to ? vesselMeant(clause, ctx, vessel() ?? null) : null;
        if (to && towed && "id" in towed) return ok({ kind: "signal-vessel", to, steps: [{ kind: "tow", vessel: towed.id }] });
        return deckValues("signal_prizes", clause, ctx, ok, ask);
      }
      if (findTowCastOff(clause)) return ok({ kind: "tow", what: "cast-off" });
      // One of our own boats taken in tow is veered astern, hoisted out first if she is on the booms (T36).
      const ownBoat = findBoat(clause);
      if (ownBoat) return ok({ kind: "hoist", way: "out", boat: ownBoat, tow: true });
      const meant = vesselMeant(clause, ctx, vessel() ?? null);
      return "ask" in meant ? ask(meant.ask) : ok({ kind: "tow", what: "take", vessel: meant.id });
    }
    case "signal_gun": {
      const to = findSignalGunSide(clause);
      return to ? ok({ kind: "gun", to }) : ask("To leeward, sir, or to windward?");
    }
    case "repair": {
      const what = findRepair(clause);
      return what ? ok({ kind: "repair", ...what, ...findRepairParty(clause) }) : ask("Which mast, sir?");
    }
    case "wreck": {
      const how = findWreck(clause);
      return how ? ok({ kind: "wreck", how }) : ask("Save the wreck, sir, or cut it away?");
    }
    case "under_way": {
      const tack = findSide(clause);
      return ok(tack ? { kind: "under-way", tack } : { kind: "under-way" });
    }
    case "back_sails": {
      // One mast or several, or the quick stop when the words name every sail (laying-aback.md, L5).
      const backing = findBacking(clause), hurry = findAtOnce(clause) ? { atOnce: true as const } : {};
      if (!backing) return ask("Which topsail shall I back, sir?");
      return ok(backing.work === "stop" ? { kind: "trim-sail", work: "stop", ...hurry } : { kind: "trim-sail", work: "back", groups: backing.groups, ...hurry });
    }
    default: return { status: "escalate", reason: `no values read for ${verb}` };
  }
}

/**
 * So many knots over her speed, or under it, found among the words of a station order that gives no
 * rate of closing, no distance and no station: "keep us half a knot quicker than the hoy". Under, if
 * the words say slower or that she is to gain.
 */
function looseGain(clause: string, w: StationWords): number | null {
  if (w.position || w.rateKn !== undefined || w.until !== undefined || !w.rest.some((x) => x === "knot" || x === "knots")) return null;
  const kn = findKnots(clause);
  if (kn === null || kn <= 0 || kn > 6) return null;
  const under = /\b(?:less|slower|under|below|short of|behind)\b/.test(clause) || /\blet (?:her|the \w+) gain\b/.test(clause);
  return under ? -kn : kn;
}

/** A steering order with the distance to run on it, if the words give one ("for 9.3 cables"). */
function withRun(intent: Extract<Intent, { kind: "steer" }>, clause: string): Intent {
  const run = findRun(clause);
  return run ? { ...intent, distanceNm: run.nm } : intent;
}

/** Words that measure something: a distance, a speed, a time. */
const MEASURE = /\b(?:cables?|miles?|nm|fathoms?|yards?|leagues?|knots?|seconds?|minutes?|hours?|bells?|glass(?:es)?)\b/g;
/** The yards that are spars ("lay the yards aback", "the main and mizzen yards"), and a knot tied ("to knot and splice"): no measures. */
const NOT_A_MEASURE = /\b(?:the|those|these|our|her|its|all|both|main|mizzen|fore|topsail|topgallant|royal|lower|upper|course|cro'?jack|crossjack|spritsail) yards?$|\bto knot$/;
/** The words of a measure, its amount with it, for saying back: "4 knots", "a couple of cables". */
const MEASURE_SAID = /(?:(?:\d+(?:\.\d+)?|[¼½¾]|a couple of|a few|half an?|a half|an?|some|several) )?\S+(?: or so)?$/;

/** The measures in the words, where each is, and what it is said as. */
function measuresIn(text: string): { word: string; index: number }[] {
  return [...text.matchAll(MEASURE)]
    .filter((m) => !NOT_A_MEASURE.test(text.slice(0, m.index! + m[0].length)) && !(m[0] === "knot" && /^ and splice\b/.test(text.slice(m.index! + m[0].length))))
    .map((m) => ({ word: m[0], index: m.index! }));
}

/**
 * A measure the order does not hold. With the model frozen (jev-only-orders.md, T148) the officer asks rather than
 * sends it up: the order is not carried out, and he names the words he could not place. A question back keeps its
 * own question.
 */
function unused(clause: string, outcome: JevOutcome, left: { word: string; index: number }[]): JevOutcome {
  if (!left.length || outcome.status === "escalate") return outcome;
  // "What if we're there an hour too soon?": how much too soon makes no odds to the answer.
  if (outcome.status === "exact" && outcome.intent.kind === "ask" && outcome.intent.about === "tide" && outcome.intent.of === "early") return outcome;
  // A question back of the reader's may come of the measure it could not place ("What course, sir?" of "steer 330 at 4 knots").
  const verb = outcome.status === "exact" ? outcome.intent.kind : outcome.verb;
  const said = left.map((m) => MEASURE_SAID.exec(clause.slice(0, m.index + m.word.length))![0]);
  return { status: "clarify", ...(verb ? { verb } : {}), ...(outcome.status === "clarify" && outcome.options ? { options: outcome.options } : {}), question: `Beg pardon, sir: I don't follow the ${said.join(" and the ")}. Give me the order again, and that as an order of its own.` };
}

/** The orders for sail alone, and a course named among an order's words ("course n"), as he would say it back; else null. */
const SAIL_ORDERS = new Set<string>(["make-sail", "carry-sail", "handle-sail"]);
function courseNamed(clause: string): string | null {
  const m = /\b(?:course|heading|steer|steering)(?: of| for| to)? (.+)$/.exec(clause);
  if (!m) return null;
  const words = m[1]!.split(" ");
  for (let n = Math.min(words.length, 5); n > 0; n--) { const deg = parseCourse(words.slice(0, n).join(" ")); if (deg !== null) return `course ${compassName(deg)}`; }
  return null;
}

/**
 * The reading must use every measure in the words. The lexicon is safe because a reading has to
 * use every word; after Jev, code hunts for values and could pass over one ("steer 330 at 4
 * knots" read as "steer 330"). A measure the order does not hold is asked about instead.
 */
function unusedMeasure(clause: string, outcome: JevOutcome, ctx: ParseContext): JevOutcome {
  if (outcome.status === "escalate") return outcome;
  // An order for sail holds no course: one named with it is asked about, and never dropped (T232).
  const course = outcome.status === "exact" && SAIL_ORDERS.has(outcome.intent.kind) ? courseNamed(clause) : null;
  if (course) return { status: "clarify", verb: outcome.status === "exact" ? outcome.intent.kind : undefined, question: `Beg pardon, sir: I have the sail, but not the ${course}. Give me that as an order of its own.` };
  const all = measuresIn(clause);
  // A station order holds a rate and distances: what its reading leaves is what is unused.
  // A speed over hers, or a speed of our own: the knots are the order's value.
  if (outcome.status === "exact" && (outcome.intent.kind === "keep-speed" || (outcome.intent.kind === "keep-station" && outcome.intent.gainKn !== undefined))) {
    return unused(clause, outcome, all.filter((m) => !/^knots?$/.test(m.word)));
  }
  if (outcome.status === "exact" && outcome.intent.kind === "keep-station") {
    const left = new Set(measuresIn(` ${readStationWords(clause, ctx).rest.join(" ")} `).map((m) => m.word));
    return unused(clause, outcome, all.filter((m) => left.has(m.word)));
  }
  // A signal to a prize holds its steps' distances (rerecord-queue.md).
  if (outcome.status === "exact" && outcome.intent.kind === "signal-vessel" && outcome.intent.steps.some((s) => "miles" in s && s.miles !== undefined)) {
    return unused(clause, outcome, all.filter((m) => !/^(?:miles?|nm|cables?|leagues?)$/.test(m.word)));
  }
  // A move under the sweeps holds its distance (T271).
  if (outcome.status === "exact" && outcome.intent.kind === "sweeps" && outcome.intent.run !== undefined) {
    return unused(clause, outcome, all.filter((m) => !/^(?:miles?|nm|cables?|yards?|fathoms?)$/.test(m.word)));
  }
  // A point given from a mark holds one distance (J6's UAT): any other measure is unused.
  if (outcome.status === "exact" && outcome.intent.kind === "make-for" && outcome.intent.off) {
    return unused(clause, outcome, all.filter((m) => !/^(?:miles?|nm|cables?)$/.test(m.word)));
  }
  // An anchoring order holds its fathoms, a departure by bearing its distance (the re-record of 2026-12-19).
  const holds = outcome.status === "exact" ? outcome.intent : null;
  // At anchor "cable" is the anchor's cable, no measure.
  // An officer aloft with a glass (T133): the glass is his telescope, not the half-hour glass.
  // A ruse to gain time (T148): the time it is to buy is no value of it.
  const kept = holds?.kind === "anchor" ? (holds.fathoms !== undefined ? /^(?:fathoms?|cables?)$/ : /^cables?$/)
    : holds?.kind === "departure" && holds.by?.kind === "bearing" ? /^(?:miles?|nm|cables?)$/
    : holds?.kind === "waypoint" && holds.at?.kind === "bearing" ? /^(?:miles?|nm|cables?)$/
    : holds?.kind === "glass-aloft" ? /^glass(?:es)?$/
    : holds?.kind === "signal" && holds.what === "stall" ? /^(?:seconds?|minutes?|hours?|glass(?:es)?)$/ : null;
  if (kept) return unused(clause, outcome, all.filter((m) => !kept.test(m.word)));
  // A weather gauge at a distance holds the distance's words.
  if (outcome.status === "exact" && outcome.intent.kind === "gauge" && outcome.intent.range !== undefined) {
    const d = findStationDistance(clause)!;
    return unused(clause, outcome, all.filter((m) => m.index < d.index || m.index >= d.index + d.text.length));
  }
  const i = outcome.status === "exact" ? outcome.intent : null;
  if (i?.kind === "keep-on" && i.distanceNm !== undefined) return unused(clause, outcome, all.filter((m) => !/^(?:miles?|nm|cables?|yards?|fathoms?)$/.test(m.word)));
  if (i?.kind === "keep-on" && i.minutes !== undefined) return unused(clause, outcome, all.filter((m) => !/^(?:minutes?|hours?)$/.test(m.word)));
  const run = i && "distanceNm" in i && i.distanceNm !== undefined ? findRun(clause) : null;
  const used = (at: number) => !!run && at >= run.index && at < run.index + run.text.length;
  return unused(clause, outcome, all.filter((m) => !used(m.index)));
}
