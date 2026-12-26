/**
 * The orders on deck in Jev's tier (every-order-understood.md, O4): Jev names the order, code reads
 * its values with the deck reader's slot finders (decide.ts), and between two orders of one family
 * the words settle which. With stubbed answers: the live answers are in the commands fixture's
 * recordings.
 */
import { describe, expect, it } from "vitest";
import type { ParseContext } from "../../src/command/context.ts";
import { decide } from "../../src/command/decide.ts";
import { VERBS, type JevAnswers, type Verb } from "../../src/command/jev.ts";
import { normalise } from "../../src/command/normalise.ts";

const CTX: ParseContext = {
  presets: ["topsails", "plain sail"],
  marks: [{ id: "hoy", name: "the hoy", aliases: ["hoy"] }, { id: "cask", name: "the cask", aliases: ["mark"] }],
  vessels: ["hoy"],
};
/** Jev sure of one order (or torn between two), and that it is an order. */
const jev = (verb: Verb, opts: { second?: Verb; p?: number; question?: number } = {}): JevAnswers => {
  const p = opts.p ?? 0.96, rest = opts.second ? 0.96 - p : 0;
  return {
    verb: { choice: verb, probabilities: Object.fromEntries(VERBS.map((v) => [v, v === verb ? p : v === opts.second ? rest : 0.04 / (VERBS.length - 2)])) as Record<Verb, number> },
    question: opts.question ?? 0.01, negated: 0.01, offTopic: 0.01, multi: 0.01,
  };
};
const read = (line: string, a: JevAnswers) => decide(normalise(line).text, a, CTX, { single: true });
const exact = (intent: unknown) => ({ status: "exact", intent });

describe("the orders on deck, Jev naming them", () => {
  it("reads a side, a shot and fresh powder from the words", () => {
    expect(read("get the starboard guns out", jev("run_out_guns"))).toEqual(exact({ kind: "guns", work: "run-out", side: "starboard" }));
    expect(read("put grape in the larboard guns", jev("load_guns"))).toEqual(exact({ kind: "load", shot: "grape", side: "larboard" }));
    expect(read("the powder in the guns is damp, reload them", jev("load_guns"))).toEqual(exact({ kind: "load", fresh: true }));
  });

  it("reads two shot to a gun as double shot, whatever the shot is called (gunnery.md, D12)", () => {
    expect(read("two round shot to every gun", jev("load_guns"))).toEqual(exact({ kind: "load", shot: "double" }));
    expect(read("starboard guns, two shot apiece", jev("load_guns"))).toEqual(exact({ kind: "load", shot: "double", side: "starboard" }));
    expect(read("put round shot in the guns", jev("load_guns"))).toEqual(exact({ kind: "load", shot: "round" }));
  });

  it("reads the target named, and the boat, the cutter if none is named", () => {
    expect(read("engage the hoy with the guns as they bear", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "as-they-bear", target: "hoy" }));
    expect(read("put the launch in the water", jev("hoist_out_boat"))).toEqual(exact({ kind: "hoist", way: "out", boat: "launch" }));
    // Our own boat towed: Jev torn between taking her in tow and hoisting her out is the boat towed astern (T58, the user's UAT).
    expect(read("tow the cutter behind us", jev("tow", { second: "hoist_out_boat", p: 0.5 }))).toEqual(exact({ kind: "hoist", way: "out", boat: "first-cutter", tow: true }));
    expect(read("tow the jolly boat behind us", jev("hoist_out_boat", { second: "tow", p: 0.5 }))).toEqual(exact({ kind: "hoist", way: "out", boat: "jolly-boat", tow: true }));
    // A vessel, not our boat, torn the same way, is still asked.
    expect(read("tow the hoy behind us", jev("tow", { second: "hoist_out_boat", p: 0.5 }))).toMatchObject({ status: "clarify" });
    // Clear away and secure (T37); the cutter towed astern (T36).
    expect(read("have the cutter's gripes cast off ready to go over the side", jev("clear_away_boat"))).toEqual(exact({ kind: "hoist", way: "clear", boat: "first-cutter" }));
    expect(read("the jolly boat can be griped down again where she was", jev("secure_boat"))).toEqual(exact({ kind: "hoist", way: "secure", boat: "jolly-boat" }));
    expect(read("put the cutter in the water and veer her astern", jev("hoist_out_boat"))).toEqual(exact({ kind: "hoist", way: "out", boat: "first-cutter", tow: true }));
    expect(read("get her back aboard", jev("hoist_in_boat"))).toEqual(exact({ kind: "hoist", way: "in", boat: "first-cutter" }));
  });

  it("settles a family by the words, whichever of the two Jev ranks first", () => {
    expect(read("send the hands to their quarters", jev("beat_retreat"))).toEqual(exact({ kind: "quarters", beat: "to" }));
    expect(read("stand the men down from their quarters", jev("beat_to_quarters"))).toEqual(exact({ kind: "quarters", beat: "retreat" }));
    expect(read("get the boarders ready to go over", jev("boarders_away"))).toEqual(exact({ kind: "boarders", what: "muster" }));
    expect(read("let her have the full broadside", jev("fire_as_they_bear", { second: "fire_broadside", p: 0.5 }))).toEqual(exact({ kind: "fire", how: "broadside" }));
  });

  it("sends quarters with no word of it up the tiers, and asks which kind of firing when the words do not say", () => {
    expect(read("pipe the hands to dinner", jev("beat_to_quarters", { second: "beat_retreat", p: 0.5 })).status).toBe("escalate");
    expect(read("fire", jev("fire_broadside", { second: "fire_as_they_bear", p: 0.5 }))).toMatchObject({ status: "clarify", verb: "fire" });
  });

  it("takes a question about a vessel as the order make_of, not as a reason to send it up", () => {
    expect(read("how is the hoy getting on?", jev("make_of", { question: 0.98 }))).toEqual(exact({ kind: "make-of", vessel: "hoy" }));
    expect(read("how is the hoy getting on?", jev("tack", { question: 0.98 })).status).toBe("escalate");
  });

  it("asks which topsail to back, and which sail to shiver, when none is named", () => {
    expect(read("lay the main topsail to the mast", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "back", groups: ["main"] }));
    expect(read("back them", jev("back_sails")).status).toBe("clarify");
    expect(read("let them lift", jev("shiver_sails")).status).toBe("clarify");
    expect(read("let her sails draw again", jev("fill_sails"))).toEqual(exact({ kind: "trim-sail", work: "fill" }));
  });

  it("backs several masts at a word, the after yards for 'the topsails', and lays all aback when the words name every sail (laying-aback.md, L5)", () => {
    const back = (groups: string[], more = {}) => exact({ kind: "trim-sail", work: "back", groups, ...more });
    expect(read("brace the fore and main topsails aback", jev("back_sails"))).toEqual(back(["fore", "main"]));
    expect(read("lay the mizzen and the main topsails to the mast", jev("back_sails"))).toEqual(back(["main", "mizzen"]));
    expect(read("get the topsails aback", jev("back_sails"))).toEqual(back(["main", "mizzen"]));
    expect(read("brace all three topsails aback", jev("back_sails"))).toEqual(back(["fore", "main", "mizzen"]));
    expect(read("lay the main topsail to the mast at once", jev("back_sails"))).toEqual(back(["main"], { atOnce: true }));
    expect(read("throw everything aback", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "stop" }));
    expect(read("throw all aback to stop her", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "stop" }));
    expect(read("throw everything aback this instant", jev("back_sails"))).toEqual(exact({ kind: "trim-sail", work: "stop", atOnce: true }));
    expect(read("back the spanker", jev("back_sails")).status).toBe("clarify");
  });

  describe("the orders taught at the re-record of 2026-12-11 (rerecord-queue.md)", () => {
    it("colours: French, ours, the French hauled down, and ours hauled down left to the deck", () => {
      expect(read("show them the frog colours", jev("hoist_colours"))).toEqual(exact({ kind: "colours", show: "french" }));
      expect(read("up with the king's colours", jev("hoist_colours"))).toEqual(exact({ kind: "colours", show: "own" }));
      expect(read("get that french flag down from aloft", jev("hoist_colours"))).toEqual(exact({ kind: "colours", show: "none" }));
      expect(read("strike our colours", jev("hoist_colours"))).toEqual(exact({ kind: "colours", show: "none", any: true }));
    });

    it("quarters without the drum, however it is said", () => {
      expect(read("send the men to their quarters, but no drumming", jev("beat_to_quarters"))).toEqual(exact({ kind: "quarters", beat: "to", quietly: true }));
      expect(read("pass the word for quarters without beating the drum", jev("beat_to_quarters"))).toEqual(exact({ kind: "quarters", beat: "to", quietly: true }));
    });

    it("the questions answered at once: the guns with their side, the losses, the well, the damage, the sails in sight, the prizes", () => {
      expect(read("is anything still charged to larboard", jev("ask_guns", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "guns", side: "larboard" }));
      expect(read("what is left in the lee guns", jev("ask_guns", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "guns", side: "lee" }));
      for (const [verb, about] of [["ask_losses", "losses"], ["sound_well", "well"], ["ask_damage", "damage"], ["ask_sight", "sight"], ["ask_prizes", "prizes"], ["ask_position", "position"], ["ask_work", "work"], ["ask_boats", "boats"]] as const) {
        expect(read("well, how do we stand?", jev(verb, { question: 0.98 }))).toEqual(exact({ kind: "ask", about }));
      }
      expect(read("is a crew fishing the mainmast now", jev("ask_work", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "work", job: { what: "mast", section: "main-lower" } }));
    });

    it("a warning shot is fire_as_they_bear's, and never asked about as a broadside", () => {
      expect(read("put one into the water under the hoy's forefoot", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "warning", target: "hoy" }));
      expect(read("send one skipping across her bows", jev("fire_as_they_bear", { second: "fire_broadside", p: 0.5 }))).toEqual(exact({ kind: "fire", how: "warning" }));
    });

    it("engaging or attacking a vessel is engage, whichever fire verb Jev chose, unless the guns are to fire as they bear (ticket T6)", () => {
      expect(read("engage the hoy", jev("fire_broadside", { second: "fire_as_they_bear", p: 0.5 }))).toEqual(exact({ kind: "fire", how: "engage", target: "hoy" }));
      expect(read("go in and attack her", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "engage" }));
      expect(read("bring the hoy to action", jev("engage"))).toEqual(exact({ kind: "fire", how: "engage", target: "hoy" }));
      expect(read("engage the hoy with the guns as they bear", jev("engage"))).toEqual(exact({ kind: "fire", how: "as-they-bear", target: "hoy" }));
      expect(read("fire on the hoy", jev("engage"))).toEqual(exact({ kind: "fire", how: "as-they-bear", target: "hoy" }));
      expect(read("let fly at the hoy", jev("engage", { second: "fire_as_they_bear", p: 0.5 }))).toEqual({ status: "clarify", verb: "fire", question: "Beg pardon, sir: engage her, or fire as they bear?" });
    });

    it("readings mended after the re-record of 2026-12-11", () => {
      expect(read("get the French rag down and our own ensign up before we fire", jev("hoist_colours"))).toEqual(exact({ kind: "colours", show: "own" }));
      expect(read("the fore topsail's in rags, have the sailmaker send up the spare and bend it", jev("bend_sail"))).toEqual(exact({ kind: "bend", sails: "fore topsail" }));
      expect(read("this gale will tear the staysails to ribbons, have the bosun bend the heavy weather canvas", jev("bend_sail"))).toEqual(exact({ kind: "bend", storm: true }));
      expect(read("stop by the cask", jev("make_for"))).toEqual(exact({ kind: "bring-to", target: "cask" }));
      expect(read("make for the cask", jev("make_for"))).toEqual(exact({ kind: "make-for", target: "cask" }));
      expect(read("the hoy can't sail, have our prizes pass her a hawser and take her in tow", jev("tow"))).toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "tow", vessel: "hoy" }] }));
      expect(read("as soon as the guns will reach the hoy, start firing, each in its turn", jev("fire_as_they_bear", { second: "engage", p: 0.5 })))
        .toEqual(exact({ kind: "fire", how: "as-they-bear", target: "hoy" }));
      expect(read("let the hoy have a warning shot from the bow chaser", jev("fire_as_they_bear", { second: "fire_chasers", p: 0.5 })))
        .toEqual(exact({ kind: "fire", how: "warning", target: "hoy" }));
      expect(read("all prizes to keep clear of the hoy", jev("keep_station", { second: "signal_prizes", p: 0.5 })))
        .toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "keep-from", vessel: "hoy" }] }));
      // A signal that does not read whole is still asked about.
      expect(read("signal them to do as they please", jev("heave_to", { second: "signal_prizes", p: 0.5 }))).toMatchObject({ status: "clarify" });
    });

    it("the weather gauge and raking her, one order each (the-masters-close-orders.md)", () => {
      expect(read("work up to windward of the hoy and stay there", jev("take_weather_gauge"))).toEqual(exact({ kind: "gauge", target: "hoy" }));
      expect(read("get the wind of the hoy, keeping three cables off", jev("take_weather_gauge"))).toEqual(exact({ kind: "gauge", target: "hoy", range: 555.6 }));
      expect(read("get up to windward of the hoy at three knots", jev("take_weather_gauge"))).toMatchObject({ status: "clarify", verb: "gauge" });
      expect(read("get across the hoy's stern and rake her", jev("rake"))).toEqual(exact({ kind: "rake", target: "hoy" }));
      expect(read("keep the hoy where our broadside bears, on the beam", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam" } }));
    });

    it("her boat hailed for (T62): the struck vessel named, or her", () => {
      expect(read("hail the hoy to send her boat", jev("hail_for_boat"))).toEqual(exact({ kind: "hail-boat", vessel: "hoy" }));
      expect(read("have her send a boat across", jev("hail_for_boat"))).toEqual(exact({ kind: "hail-boat" }));
    });

    it("possession: the vessel named, never a mark that is no vessel nor a boat of ours", () => {
      expect(read("the hoy has struck, send the cutter over to take her", jev("take_possession"))).toEqual(exact({ kind: "boat", what: "possess", boat: "first-cutter", vessel: "hoy" }));
      expect(read("send the launch to take charge of her", jev("take_possession"))).toEqual(exact({ kind: "boat", what: "possess", boat: "launch" }));
      expect(read("send a party to the mark and take her", jev("take_possession"))).toEqual(exact({ kind: "boat", what: "possess", boat: "first-cutter" }));
    });

    it("gaining time: the ruse from the words", () => {
      expect(read("fumble the answer", jev("gain_time"))).toEqual(exact({ kind: "signal", what: "stall" }));
      expect(read("send up some rubbish and take all day about it", jev("gain_time"))).toEqual(exact({ kind: "signal", what: "stall", ruse: "wrong" }));
      expect(read("make it look as if our halyards are in a tangle", jev("gain_time"))).toEqual(exact({ kind: "signal", what: "stall", ruse: "foul" }));
      expect(read("give her something to puzzle over", jev("gain_time"))).toEqual(exact({ kind: "signal", what: "stall", ruse: "muddle" }));
    });

    it("the pumps: so many men, from a station, or secured", () => {
      expect(read("ten men at the pumps", jev("man_pumps"))).toEqual(exact({ kind: "pumps", men: 10 }));
      expect(read("the after guns' crews to the pumps", jev("man_pumps"))).toEqual(exact({ kind: "pumps", from: "guns" }));
      expect(read("the waisters are to work the pumps", jev("man_pumps"))).toEqual(exact({ kind: "pumps", from: "trimmers" }));
      expect(read("knock off at the pumps", jev("man_pumps"))).toEqual(exact({ kind: "pumps", stop: true }));
    });

    it("a signal to the prizes: whom it is made to, and its steps found among the words", () => {
      expect(read("make the hoy's signal to stop where she is", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: ["hoy"], steps: [{ kind: "heave-to" }] }));
      expect(read("have the prizes shape a course for plymouth", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "port", port: "Plymouth" }] }));
      expect(read("tell the hoy to stay two miles off us", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: ["hoy"], steps: [{ kind: "keep-from", vessel: "us", miles: 2 }] }));
      expect(read("the prizes are to give the hoy a wide berth", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "keep-from", vessel: "hoy" }] }));
      expect(read("cancel the last signal to the prizes", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "annul" }] }));
      expect(read("send her into plymouth", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: ["hoy"], steps: [{ kind: "port", port: "Plymouth" }] }));
      expect(read("make a signal to her", jev("signal_prizes"))).toMatchObject({ status: "clarify", verb: "signal-vessel" });
    });

    it("a signal to a boat of ours is asked about, never made as to a prize", () => {
      const ours: ParseContext = { ...CTX, ours: { boats: ["hoy"], prizes: [] } };
      expect(decide(normalise("tell the hoy to lie to").text, jev("signal_prizes"), ours, { single: true })).toMatchObject({ status: "clarify" });
    });

    it("new sails: the sail named, every split sail, or a question when only its kind is named", () => {
      expect(read("the jib has blown out, bend another", jev("bend_sail"))).toEqual(exact({ kind: "bend", sails: "jib" }));
      expect(read("bend new canvas where the old is torn", jev("bend_sail"))).toEqual(exact({ kind: "bend" }));
      expect(read("bend a new topsail", jev("bend_sail"))).toMatchObject({ status: "clarify", verb: "bend" });
      expect(read("get the spare topsails into the tops ready", jev("get_spares_up"))).toEqual(exact({ kind: "bend", up: true }));
      expect(read("take the spares out of the tops and stow them below", jev("strike_spares_down"))).toEqual(exact({ kind: "bend", down: true }));
    });

    it("the chase guns fired alone, whichever fire verb Jev names, and a warning shot from one is still a warning (T14)", () => {
      expect(read("give her a taste of the bow chasers", jev("fire_chasers"))).toEqual(exact({ kind: "fire", how: "chasers", port: "bow" }));
      expect(read("the bow guns may open on her", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "chasers", port: "bow" }));
      expect(read("have the stern chasers play on the hoy", jev("fire_broadside"))).toEqual(exact({ kind: "fire", how: "chasers", port: "stern", target: "hoy" }));
      expect(read("let fly from forward", jev("fire_chasers"))).toEqual(exact({ kind: "fire", how: "chasers", port: "bow" }));
      expect(read("let the hoy have a warning shot from the bow chaser", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "warning", target: "hoy" }));
    });

    it("firing by broadsides, the standing order, read from the words after either fire verb (T107)", () => {
      expect(read("from now on we fire in broadsides, gentlemen", jev("fire_broadside"))).toEqual(exact({ kind: "fire", how: "by-broadside" }));
      expect(read("let each broadside go as soon as it is ready", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "by-broadside" }));
    });

    it("a broadside held for the captain's word, read from the words after a fire verb or cease fire (T130, 3)", () => {
      expect(read("have the guns ready and wait for my word to fire", jev("fire_broadside"))).toEqual(exact({ kind: "fire", how: "held" }));
      expect(read("stand by to give her a broadside, gentlemen", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "held" }));
      expect(read("nobody fires until I give the word", jev("cease_fire"))).toEqual(exact({ kind: "fire", how: "held" }));
      expect(read("hold your fire, men", jev("cease_fire"))).toEqual(exact({ kind: "cease-fire" }));
    });

    it("a tow is our own ship's unless a prize is told to take it (the user, 2026-12-11)", () => {
      expect(read("make the hoy fast astern and tow her", jev("tow"))).toEqual(exact({ kind: "tow", what: "take", vessel: "hoy" }));
      expect(read("signal all prizes to take the hoy along in tow", jev("tow"))).toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "tow", vessel: "hoy" }] }));
      expect(read("the prizes are to get a hawser across to the hoy", jev("signal_prizes"))).toEqual(exact({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "tow", vessel: "hoy" }] }));
    });

    it("hands given to the sailmaker or the boatswain are for his work (T7)", () => {
      expect(read("let the sailmaker have four men for the canvas", jev("repair"))).toEqual(exact({ kind: "repair", what: "sails", men: 4 }));
      expect(read("send six men to help the boatswain", jev("repair"))).toEqual(exact({ kind: "repair", what: "rigging", men: 6 }));
      expect(read("set the carpenter and boatswain to their repairs", jev("repair"))).toEqual(exact({ kind: "repair" }));
    });

    it("storm canvas bent, or the ordinary canvas again (balance-and-spares.md, C8)", () => {
      expect(read("put her in her storm canvas", jev("bend_sail"))).toEqual(exact({ kind: "bend", storm: true }));
      expect(read("we've done with the storm canvas, shift it", jev("bend_sail"))).toEqual(exact({ kind: "bend", storm: false }));
      expect(read("back to our working canvas", jev("bend_sail"))).toEqual(exact({ kind: "bend", storm: false }));
    });

    it("the chase guns, the tow, a gun to leeward, the wreck", () => {
      expect(read("run a couple of nines forward to fire ahead", jev("shift_chasers"))).toEqual(exact({ kind: "chasers", port: "bow" }));
      expect(read("shift the chasers into the cabin to fire astern", jev("shift_chasers"))).toEqual(exact({ kind: "chasers", port: "stern" }));
      expect(read("shift the chasers back where they belong", jev("shift_chasers"))).toEqual(exact({ kind: "chasers", port: "back" }));
      expect(read("make the hoy fast astern and tow her", jev("tow"))).toEqual(exact({ kind: "tow", what: "take", vessel: "hoy" }));
      expect(read("let the hoy go and take in the hawser", jev("tow"))).toEqual(exact({ kind: "tow", what: "cast-off" }));
      expect(read("tow the mark", jev("tow"))).toMatchObject({ status: "clarify", verb: "tow" });
      expect(read("let off a gun on the lee side", jev("signal_gun"))).toEqual(exact({ kind: "gun", to: "leeward" }));
      expect(read("fire a challenge to windward", jev("signal_gun"))).toEqual(exact({ kind: "gun", to: "windward" }));
      expect(read("fire a gun", jev("signal_gun"))).toMatchObject({ status: "clarify", verb: "gun" });
      expect(read("take axes to the wreck", jev("wreck"))).toEqual(exact({ kind: "wreck", how: "cut" }));
      expect(read("salvage the spars from the wreck", jev("wreck"))).toEqual(exact({ kind: "wreck", how: "save" }));
    });

    it("repairs: what is repaired, the mast section fished, and a party of men", () => {
      expect(read("get a sail under her and fother that leak", jev("repair"))).toEqual(exact({ kind: "repair", what: "leak" }));
      expect(read("get a fish on the mainmast with ten men from the guns", jev("repair"))).toEqual(exact({ kind: "repair", what: "mast", section: "main-lower", men: 10, from: "guns" }));
      expect(read("fish the main topmast", jev("repair"))).toEqual(exact({ kind: "repair", what: "mast", section: "main-top" }));
      expect(read("fish the mast", jev("repair"))).toMatchObject({ status: "clarify", verb: "repair" });
      expect(read("set about making good our hurts", jev("repair"))).toEqual(exact({ kind: "repair" }));
    });

    it("intercept a vessel, and haul off to refit", () => {
      expect(read("cut across and head the hoy off", jev("intercept"))).toEqual(exact({ kind: "intercept", target: "hoy" }));
      expect(read("cut across and head off the cask", jev("intercept"))).toMatchObject({ status: "clarify", verb: "intercept" });
      expect(read("take us out of her reach and set the rigging to rights", jev("haul_off_refit"))).toEqual(exact({ kind: "refit" }));
    });
  });

  it("takes the questions to the master about the con as orders, not as a reason to send them up (the-con.md)", () => {
    expect(read("is the helm mine or yours?", jev("ask_con", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "con" }));
    expect(read("what will you do next, master?", jev("ask_intentions", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "intentions" }));
    expect(read("what will you do next, master?", jev("wear", { question: 0.98 })).status).toBe("escalate");
  });
});

describe("the verbs taught at the re-record of 2026-12-19, their values read from the words", () => {
  it("the questions answered at once", () => {
    for (const [verb, about] of [["ask_which", "which"], ["ask_sail", "sail"], ["ask_depth", "depth"], ["ask_anchor", "anchor"], ["ask_tide", "tide"], ["ask_aground", "aground"],
      ["ask_float", "float"], ["ask_moon", "moon"], ["ask_bottom", "bottom"], ["ask_draught", "draught"], ["ask_our_speed", "speed"], ["ask_gun_range", "gun-range"],
      ["ask_guns_bear", "guns-bear"], ["ask_guns_ready", "guns-ready"]] as const) {
      expect(read("well, how do we stand?", jev(verb, { question: 0.98 }))).toEqual(exact({ kind: "ask", about }));
    }
    expect(read("how far can our carronades throw a ball", jev("ask_gun_range", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "gun-range", of: "carronades" }));
    expect(read("how long before the larboard battery can fire", jev("ask_guns_ready", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "guns-ready", side: "larboard" }));
    expect(read("are we in a position to give the hoy a broadside", jev("ask_guns_bear", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "guns-bear", of: "hoy" }));
    expect(read("which way does the cove lie from us", jev("ask_bearing", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "bearing", of: "cove" }));
  });

  it("the lights, the lead and the sweeps", () => {
    expect(read("put out every lantern aboard", jev("darken_ship"))).toEqual(exact({ kind: "lights", on: false }));
    expect(read("light her up again", jev("show_lights"))).toEqual(exact({ kind: "lights", on: true }));
    expect(read("give them two lanterns back", jev("show_light"))).toEqual(exact({ kind: "show-light", count: 2 }));
    expect(read("give them an answer", jev("show_light"))).toEqual(exact({ kind: "show-light", count: 1 }));
    for (const [verb, what] of [["keep_lead", "keep"], ["lead_both", "both"], ["cast_lead", "cast"], ["stop_lead", "stop"], ["deep_sea_lead", "deep"]] as const) {
      expect(read("see to the soundings", jev(verb))).toEqual(exact({ kind: "lead", what }));
    }
    expect(read("put the men to the long oars", jev("sweeps"))).toEqual(exact({ kind: "sweeps", work: "out" }));
    expect(read("only half the oars manned", jev("sweeps"))).toEqual(exact({ kind: "sweeps", work: "half" }));
    expect(read("fresh men on the oars", jev("sweeps"))).toEqual(exact({ kind: "sweeps", work: "relieve" }));
  });

  it("the anchors, the anchor named and the scope", () => {
    expect(read("pay out the small bower to 60 fathoms", jev("veer_cable"))).toEqual(exact({ kind: "anchor", what: "veer", anchor: "small-bower", fathoms: 60 }));
    expect(read("ease the best bower some more", jev("veer_cable"))).toEqual(exact({ kind: "anchor", what: "veer", anchor: "best-bower", scope: "more" }));
    expect(read("bring the kedge cable in", jev("heave_in_cable"))).toEqual(exact({ kind: "anchor", what: "heave-in", anchor: "kedge", scope: "short" }));
    expect(read("get the stream out astern in the launch", jev("lay_out_anchor"))).toEqual(exact({ kind: "anchor", what: "kedge", anchor: "stream", astern: true }));
    expect(read("anchor us in 9 fathoms with a spring", jev("come_to_anchor"))).toEqual(exact({ kind: "anchor", what: "come-to", fathoms: 9, spring: true }));
    expect(read("the spring, to bring our broadside on the hoy", jev("spring"))).toEqual(exact({ kind: "anchor", what: "spring", how: "bear", target: "hoy" }));
    for (const [verb, what] of [["bend_cables", "bend"], ["let_go_anchor", "let-go"], ["weigh_anchor", "weigh"], ["slip_cable", "slip"], ["cut_cable", "cut"], ["recover_anchor", "recover"]] as const) {
      expect(read("see to the ground tackle", jev(verb))).toEqual(exact({ kind: "anchor", what }));
    }
  });

  it("the guns manned, free fire, the yaw, repelling boarders", () => {
    expect(read("put every gun crew on the larboard battery", jev("man_guns"))).toEqual(exact({ kind: "man-guns", from: "crews", side: "larboard" }));
    expect(read("fight both sides again", jev("man_guns"))).toEqual(exact({ kind: "man-guns", from: "crews" }));
    expect(read("get the repair gangs back on the guns", jev("man_guns"))).toEqual(exact({ kind: "man-guns", from: "work" }));
    expect(read("pull the work crews back to the larboard battery", jev("man_guns"))).toEqual(exact({ kind: "man-guns", from: "work", side: "larboard" }));
    expect(read("the soldiers to help on the guns", jev("man_guns"))).toEqual(exact({ kind: "man-guns", from: "marines" }));
    expect(read("let fly at anything french that bears", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "as-they-bear", any: true }));
    expect(read("only shoot once she is within effective range", jev("fire_as_they_bear"))).toEqual(exact({ kind: "fire", how: "as-they-bear", within: "effective" }));
    expect(read("bring her round so the broadside bears on the hoy", jev("yaw_to_fire"))).toEqual(exact({ kind: "yaw", target: "hoy" }));
    expect(read("every time a broadside is ready, yaw and let them have it", jev("yaw_to_fire"))).toEqual(exact({ kind: "yaw", each: true }));
    expect(read("all hands to the side with pikes", jev("repel_boarders"))).toEqual(exact({ kind: "repel-boarders" }));
  });

  it("the boats ashore, the raid and the departure", () => {
    expect(read("get the passengers to the beach in the launch", jev("land_party"))).toEqual(exact({ kind: "land", boat: "launch", party: "passengers" }));
    expect(read("fetch our people back from the beach", jev("take_off_party"))).toEqual(exact({ kind: "take-off", boat: "first-cutter" }));
    expect(read("go ashore and blow it up", jev("storm_battery"))).toEqual(exact({ kind: "storm", work: "destroy" }));
    expect(read("get them back to the boats", jev("withdraw_party"))).toEqual(exact({ kind: "withdraw" }));
    expect(read("fix our place from here, master", jev("take_departure"))).toEqual(exact({ kind: "departure", by: null }));
  });

  it("the people asked after, the remedies and the fight handed over (T111)", () => {
    expect(read("is the lower deck content", jev("ask_people", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "people" }));
    expect(read("see nobody slips below: a mid at every ladder with a pistol", jev("rally_people"))).toEqual(exact({ kind: "rally", how: "hatches" }));
    expect(read("get the lads shouting, it'll put heart in them", jev("rally_people"))).toEqual(exact({ kind: "rally", how: "cheer" }));
    expect(read("let every man know that flag stays up whatever comes", jev("rally_people"))).toEqual(exact({ kind: "rally", how: "colours" }));
    expect(read("Lisle's to go aft and put some heart into those gun crews", jev("rally_people"))).toEqual(exact({ kind: "rally", how: "officer", to: "after guns", who: "mr lisle" }));
    expect(read("one of the young gentlemen forward to the bow guns, to keep them at it", jev("rally_people"))).toEqual(exact({ kind: "rally", how: "officer", to: "forward guns", who: "midshipman" }));
    expect(read("somebody see to the crews aft, they're faltering", jev("rally_people"))).toEqual(exact({ kind: "rally", how: "officer", to: "after guns" }));
    expect(read("the fight is his to manage now", jev("use_discretion"))).toEqual(exact({ kind: "discretion" }));
  });

  it("the disguise under false colours (T120)", () => {
    expect(read("get the lads at the rail waving like long lost cousins", jev("disguise_ship"))).toEqual(exact({ kind: "disguise", how: "wave" }));
    expect(read("get most of the crew off the deck so we look short-handed", jev("disguise_ship"))).toEqual(exact({ kind: "disguise", how: "below" }));
    expect(read("shout something to them in their own language", jev("disguise_ship"))).toEqual(exact({ kind: "disguise", how: "hail-french" }));
    expect(read("handle the ship badly on purpose so she seems like a trader", jev("disguise_ship"))).toEqual(exact({ kind: "disguise", how: "slack" }));
    expect(read("get everyone back up top", jev("disguise_ship"))).toEqual(exact({ kind: "disguise", how: "up" }));
    expect(read("stop pretending, we're done with that", jev("disguise_ship"))).toEqual(exact({ kind: "disguise", how: "end" }));
  });

  it("making for port once both escorts have struck (T132)", () => {
    expect(read("we've done enough, take us back to the admiral", jev("make_for_port"))).toEqual(exact({ kind: "make-port" }));
  });

  it("an officer sent aloft with a glass, and called down (T133)", () => {
    expect(read("I want somebody up the mast with a telescope to look at her", jev("glass_aloft"))).toEqual(exact({ kind: "glass-aloft" }));
    expect(read("she's hull down, get a man aloft with the long glass", jev("glass_aloft"))).toEqual(exact({ kind: "glass-aloft" }));
    expect(read("that's enough looking, tell him to climb back down", jev("glass_aloft"))).toEqual(exact({ kind: "glass-aloft", down: true }));
  });

  it("the readings mended after the live run of 2026-12-19", () => {
    expect(read("just man every other oar so we keep some guns going", jev("sweeps"))).toEqual(exact({ kind: "sweeps", work: "half" }));
    expect(read("the breeze is back, bring the oars inboard", jev("sweeps"))).toEqual(exact({ kind: "sweeps", work: "in" }));
    expect(read("those men are worn out, put new hands on the sweeps", jev("sweeps"))).toEqual(exact({ kind: "sweeps", work: "relieve" }));
    expect(read("which way to the battery from here", jev("ask_bearing", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "bearing", of: "battery" }));
    expect(read("can you point me toward the cove", jev("ask_bearing", { question: 0.98 }))).toEqual(exact({ kind: "ask", about: "bearing", of: "cove" }));
    expect(read("close the hoy to two cables and run along parallel with her", jev("keep_station"))).toEqual(exact({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam", range: 370.4 } }));
    expect(read("take our four guests in to the cove and set them on the sand", jev("land_party"))).toEqual(exact({ kind: "land", boat: "first-cutter", party: "passengers", place: "cove" }));
    expect(read("get the shore party onto the sand", jev("land_party"))).toEqual(exact({ kind: "land", boat: "first-cutter", party: "party" }));
    expect(read("go in and lift the shore party off the sand", jev("take_off_party"))).toEqual(exact({ kind: "take-off", boat: "first-cutter", party: "shore party" }));
    expect(read("get the men ashore in the cove under the cape and have them take that battery", jev("storm_battery"))).toEqual(exact({ kind: "storm", place: "cove under cape" }));
    expect(read("anchor her with a spring on the cable", jev("spring"))).toEqual(exact({ kind: "anchor", what: "come-to", spring: true }));
    expect(read("the battery on the point is the one: land a party behind it and take it", jev("storm_battery"))).toEqual(exact({ kind: "storm", battery: "battery on point" }));
    expect(read("reckon from 48 41.5 north, 2 28.3 west", jev("take_departure"))).toEqual(exact({ kind: "departure", by: { kind: "position", lat: 48 + 41.5 / 60, lon: -(2 + 28.3 / 60) } }));
  });
});

describe("a word in the line settles what Jev had wrong (the re-record of 2026-12-25)", () => {
  it.each([
    ["what will you do next, master?", "ask_task", { kind: "ask", about: "intentions" }],
    ["what are the breakers doing", "ask_work", { kind: "ask", about: "surf" }],
    ["have those people on the beach made themselves known yet", "ask_party", { kind: "ask", about: "light" }],
    ["hail the hoy, tell her master to strike or we fire", "ask_struck", { kind: "hail-boat", vessel: "hoy", strike: true }],
    ["bide here till that lantern shows itself", "wait_for", { kind: "wait-for", what: "light", here: true }],
    ["we'll hang about for Mr Lisle and the cutter", "wait_for", { kind: "wait-for", what: "boat" }],
    ["run in the starboard side's guns", "run_in_guns", { kind: "guns", work: "run-in", side: "starboard" }],
    ["get a buoy on that cable", "buoy_cable", { kind: "anchor", what: "buoy" }],
    ["take us off this coast", "stand_out", { kind: "stand-out" }],
    ["does our smuggler know where we are", "ask_hidden", { kind: "ask", about: "pilot" }],
    ["how many vessels have struck to us", "ask_struck", { kind: "ask", about: "prizes" }],
    ["Lisle forward to the guns, and keep them at it", "man_guns", { kind: "rally", how: "officer", to: "forward guns", who: "mr lisle" }],
    ["get Mr Lisle up forward with the gun crews", "man_guns", { kind: "rally", how: "officer", to: "forward guns", who: "mr lisle" }],
    ["get the anchor to dig in", "lay_back", { kind: "anchor", what: "lay-back" }],
    ["that's enough cable, hold it there", "make_cable_fast", { kind: "anchor", what: "make-fast" }],
    ["why does she keep pulling up short?", "ask_snubbing", { kind: "ask", about: "snubbing" }],
    ["have a word with Renouf about these rocks", "ask_pilot", { kind: "ask", about: "pilot" }],
    ["has the hoy given in?", "ask_struck", { kind: "ask", about: "struck", of: "hoy" }],
  ] as const)("%s", (line, verb, intent) => {
    expect(read(line, jev(verb))).toEqual(exact(intent));
  });
  it("waiting for nothing named is asked about", () => {
    expect(read("let us bide a while", jev("wait_for"))).toMatchObject({ status: "clarify" });
  });
});
