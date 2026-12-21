import { describe, expect, it } from "vitest";
import { modelRequestKey, toReply, type ModelOutput } from "../../src/command/model.ts";
import { loadCorpus } from "./corpus.ts";

const ctx = loadCorpus().context;
const blank = { course_kind: null, degrees: null, tack: null, preset: null, sail_work: null, sails: null, bearing: null, distance_nm: null, mark: null, side: null,
  station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null,
  with_speed: false, detail_words: "" };

describe("the model's structured output as a reply", () => {
  it("chains a sequence of orders", () => {
    const out: ModelOutput = {
      kind: "directive", clarify_about: null, reason: "none", words: "Aye aye, sir.",
      orders: [{ ...blank, kind: "tack" }, { ...blank, kind: "make-for", mark: "1" }],
    };
    expect(toReply(out)).toEqual({
      kind: "directive", directive: { intent: { kind: "tack" }, then: { intent: { kind: "make-for", target: "1" } } },
    });
  });

  it("reads courses, sail plans and marks", () => {
    const one = (o: Partial<ModelOutput["orders"][number]>) =>
      toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind: "steer", ...o }] });
    expect(one({ course_kind: "absolute", degrees: 330 })).toMatchObject({ directive: { intent: { course: { kind: "absolute", deg: 330 } } } });
    expect(one({ kind: "make-sail", preset: "topsails" })).toMatchObject({ directive: { intent: { kind: "make-sail", preset: "topsails" } } });
    expect(one({ kind: "carry-sail" })).toEqual({ kind: "directive", directive: { intent: { kind: "carry-sail" } } });
    expect(one({ kind: "round", mark: "2", side: "starboard" })).toMatchObject({ directive: { intent: { kind: "round", mark: "2", side: "starboard" } } });
    expect(one({ course_kind: "absolute", degrees: 112.5, distance_nm: 0.93 }))
      .toMatchObject({ directive: { intent: { course: { kind: "absolute", deg: 112.5 }, distanceNm: 0.93 } } });
    expect(one({ kind: "handle-sail", sail_work: "clew-up", sails: "the top-gallants" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "handle-sail", work: "clew-up", sails: "topgallants" } } });
    expect(one({ kind: "handle-sail", sail_work: "set", sails: "the guns" })).toMatchObject({ kind: "clarify", verb: "handle-sail" });
    expect(one({ kind: "beat-to", bearing: 45, distance_nm: 5 })).toMatchObject({ directive: { intent: { kind: "beat-to", bearing: 45, distanceNm: 5 } } });
  });

  it("reads station orders, their distances given in the captain's words, and laying aboard", () => {
    const one = (o: Partial<ModelOutput["orders"][number]>) =>
      toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, ...o } as ModelOutput["orders"][number]] });
    const station = { station_mode: null, rate_kn: null, until_words: null, station_part: null, station_side: null, station_range_words: null };
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "close", rate_kn: 1, until_words: "a cable" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "close", rateKn: 1, until: 185.2 } } });
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "station", station_part: "astern", station_range_words: "a couple of cables" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "station", position: { part: "astern", range: 370.4 } } } });
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "station", station_part: "beam", station_side: "lee", station_range_words: "half musket shot" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam", side: "lee", range: 90 } } } });
    expect(one({ ...station, kind: "keep-station", mark: "hoy", station_mode: "separate", until_words: "out of sight" })).toMatchObject({ kind: "clarify", verb: "keep-station" });
    expect(one({ ...station, kind: "keep-station", mark: "hoy" })).toMatchObject({ kind: "clarify", verb: "keep-station" });
    expect(one({ ...station, kind: "lay-aboard", mark: "hoy", side: "larboard" }))
      .toEqual({ kind: "directive", directive: { intent: { kind: "lay-aboard", target: "hoy", side: "larboard" } } });
  });

  it("tells the model which marks are vessels, and who 'her' is", () => {
    expect(modelRequestKey("match her speed", ctx).situation).toContain('Vessels in sight: "hoy". "Her", with no vessel named, means "hoy".');
    const two = { ...ctx, vessels: ["hoy", "boat"] };
    expect(modelRequestKey("match her speed", two).situation).toContain('Vessels in sight: "hoy", "boat". "Her" alone names no one of them.');
    expect(modelRequestKey("match her speed", { ...ctx, vessels: undefined }).situation).toContain("Vessels in sight: none.");
    expect(modelRequestKey("close on her", ctx).system).toContain('"Which vessel, sir, the hoy or the cutter?"');
  });

  it("turns a missing value into a question rather than an order", () => {
    const r = toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind: "steer" }] });
    expect(r).toMatchObject({ kind: "clarify", verb: "steer" });
  });

  it("passes through questions and non-orders", () => {
    expect(toReply({ kind: "clarify", clarify_about: "round", reason: "none", words: "Which mark, sir?", orders: [] }))
      .toEqual({ kind: "clarify", verb: "round", question: "Which mark, sir?" });
    expect(toReply({ kind: "no-order", clarify_about: null, reason: "greeting", words: "Sir?", orders: [] })).toEqual({ kind: "no-order", message: "Sir?" });
  });

  it("keys a request by the line, the context and the prompt", () => {
    expect(modelRequestKey("tack", ctx)).not.toEqual(modelRequestKey("wear", ctx));
  });
});

/** The orders on deck from the model (every-order-understood.md, O5): one kind for each closed value, the rest in detail_words. */
describe("the orders on deck from the model", () => {
  const deck = (kind: ModelOutput["orders"][number]["kind"], detail = "", mark: string | null = null) =>
    toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind, detail_words: detail, mark }] });
  const intent = (i: unknown) => ({ kind: "directive", directive: { intent: i } });

  it("reads a side, a shot, fresh powder, a boat and the sails from the captain's words", () => {
    expect(deck("run-out-guns", "starboard")).toEqual(intent({ kind: "guns", work: "run-out", side: "starboard" }));
    expect(deck("load-guns", "grape shot")).toEqual(intent({ kind: "load", shot: "grape" }));
    expect(deck("load-guns", "fresh powder")).toEqual(intent({ kind: "load", fresh: true }));
    expect(deck("hoist-out-boat", "the launch")).toEqual(intent({ kind: "hoist", way: "out", boat: "launch" }));
    expect(deck("hoist-in-boat")).toEqual(intent({ kind: "hoist", way: "in", boat: "first-cutter" }));
    expect(deck("back-sails", "the main topsail")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["main"] }));
    expect(deck("fire-as-they-bear", "", "cask")).toEqual(intent({ kind: "fire", how: "as-they-bear", target: "cask" }));
    // Firing by broadsides, the standing order (T107): the broadside's kind, its words deciding.
    expect(deck("fire-broadside", "hold the guns for a full broadside each time")).toEqual(intent({ kind: "fire", how: "by-broadside" }));
    expect(deck("fire-broadside", "starboard")).toEqual(intent({ kind: "fire", how: "broadside", side: "starboard" }));
    // Held for the captain's word (T130, 3): the broadside's kind or cease fire, its words deciding.
    expect(deck("fire-broadside", "stand by and wait for my word")).toEqual(intent({ kind: "fire", how: "held" }));
    expect(deck("cease-fire", "not a gun fires until I give the word")).toEqual(intent({ kind: "fire", how: "held" }));
  });

  it("backs several masts, lays all aback, and reads 'at once' (laying-aback.md, L5)", () => {
    expect(deck("back-sails", "the main and mizzen topsails")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["main", "mizzen"] }));
    expect(deck("back-sails", "the topsails")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["main", "mizzen"] }));
    expect(deck("back-sails", "the fore topsail, at once")).toEqual(intent({ kind: "trim-sail", work: "back", groups: ["fore"], atOnce: true }));
    expect(deck("back-sails", "all")).toEqual(intent({ kind: "trim-sail", work: "stop" }));
    expect(deck("back-sails", "everything, this instant")).toEqual(intent({ kind: "trim-sail", work: "stop", atOnce: true }));
  });

  it("takes the questions to the master about the con as orders (the-con.md)", () => {
    expect(deck("ask-con")).toEqual(intent({ kind: "ask", about: "con" }));
    expect(deck("ask-intentions")).toEqual(intent({ kind: "ask", about: "intentions" }));
  });

  describe("the kinds taught at the re-record of 2026-12-11 (rerecord-queue.md)", () => {
    const withCtx = (kind: ModelOutput["orders"][number]["kind"], detail = "", mark: string | null = null) =>
      toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind, detail_words: detail, mark }] }, ctx);

    it("the colours, hoisted or hauled down; ours hauled down is left to the deck", () => {
      expect(deck("hoist-colours", "French")).toEqual(intent({ kind: "colours", show: "french" }));
      expect(deck("hoist-colours", "own")).toEqual(intent({ kind: "colours", show: "own" }));
      expect(deck("hoist-colours", "")).toEqual(intent({ kind: "colours", show: "own" }));
      expect(deck("haul-down-colours", "French")).toEqual(intent({ kind: "colours", show: "none" }));
      expect(deck("haul-down-colours", "own")).toEqual(intent({ kind: "colours", show: "none", any: true }));
    });

    it("quarters quietly, the warning shot, possession", () => {
      expect(deck("beat-to-quarters", "quietly")).toEqual(intent({ kind: "quarters", beat: "to", quietly: true }));
      expect(deck("fire-warning", "", "hoy")).toEqual(intent({ kind: "fire", how: "warning", target: "hoy" }));
      expect(deck("fire-warning")).toEqual(intent({ kind: "fire", how: "warning" }));
      expect(deck("fire-chasers", "bow")).toEqual(intent({ kind: "fire", how: "chasers", port: "bow" }));
      expect(deck("fire-chasers", "stern", "hoy")).toEqual(intent({ kind: "fire", how: "chasers", port: "stern", target: "hoy" }));
      expect(deck("fire-chasers")).toEqual(intent({ kind: "fire", how: "chasers" }));
      expect(deck("repair", "the sails, four men")).toEqual(intent({ kind: "repair", what: "sails", men: 4 }));
      expect(deck("take-possession", "the cutter", "hoy")).toEqual(intent({ kind: "boat", what: "possess", boat: "first-cutter", vessel: "hoy" }));
      expect(deck("take-possession", "", "first-cutter")).toEqual(intent({ kind: "boat", what: "possess", boat: "first-cutter" }));
      expect(deck("hail-for-boat", "", "hoy")).toEqual(intent({ kind: "hail-boat", vessel: "hoy" }));
      expect(deck("hail-for-boat", "", "first-cutter")).toEqual(intent({ kind: "hail-boat" }));
    });

    it("the questions answered at once", () => {
      expect(deck("ask-guns", "larboard")).toEqual(intent({ kind: "ask", about: "guns", side: "larboard" }));
      expect(deck("ask-guns", "lee")).toEqual(intent({ kind: "ask", about: "guns", side: "lee" }));
      for (const [kind, about] of [["ask-losses", "losses"], ["sound-well", "well"], ["ask-damage", "damage"], ["ask-sight", "sight"], ["ask-prizes", "prizes"], ["ask-position", "position"], ["ask-work", "work"], ["ask-boats", "boats"]] as const) {
        expect(deck(kind)).toEqual(intent({ kind: "ask", about }));
      }
      expect(deck("ask-work", "is a crew fishing the mainmast now")).toEqual(intent({ kind: "ask", about: "work", job: { what: "mast", section: "main-lower" } }));
    });

    it("gaining time, the pumps", () => {
      expect(deck("gain-time", "foul")).toEqual(intent({ kind: "signal", what: "stall", ruse: "foul" }));
      expect(deck("gain-time", "")).toEqual(intent({ kind: "signal", what: "stall" }));
      expect(deck("man-pumps", "ten men from the guns")).toEqual(intent({ kind: "pumps", men: 10, from: "guns" }));
      expect(deck("man-pumps", "the sail trimmers")).toEqual(intent({ kind: "pumps", from: "trimmers" }));
      expect(deck("secure-pumps")).toEqual(intent({ kind: "pumps", stop: true }));
    });

    it("a signal to a prize or to all of them, its steps read from the captain's words", () => {
      expect(withCtx("signal-prize", "steer west for three miles then heave to", "hoy"))
        .toEqual(intent({ kind: "signal-vessel", to: ["hoy"], steps: [{ kind: "course", heading: 270, miles: 3 }, { kind: "heave-to" }] }));
      expect(withCtx("signal-all-prizes", "keep two miles from the hoy")).toEqual(intent({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "keep-from", vessel: "hoy", miles: 2 }] }));
      expect(withCtx("signal-all-prizes", "make for Plymouth")).toEqual(intent({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "port", port: "Plymouth" }] }));
      expect(withCtx("signal-all-prizes", "take the hoy in tow")).toEqual(intent({ kind: "signal-vessel", to: "prizes", steps: [{ kind: "tow", vessel: "hoy" }] }));
      expect(withCtx("signal-prize", "heave to")).toMatchObject({ kind: "clarify", verb: "signal-vessel" });
      expect(withCtx("signal-prize", "dance a hornpipe", "hoy")).toMatchObject({ kind: "clarify", verb: "signal-vessel" });
    });

    it("sails bent, the spares got up, the chase guns, the tow, a signal gun, repairs, the wreck, intercept and refit", () => {
      expect(deck("bend-sails", "the fore topsail")).toEqual(intent({ kind: "bend", sails: "fore topsail" }));
      expect(deck("bend-sails", "")).toEqual(intent({ kind: "bend" }));
      expect(deck("spares-up")).toEqual(intent({ kind: "bend", up: true }));
      expect(deck("spares-down")).toEqual(intent({ kind: "bend", down: true }));
      expect(deck("bend-storm-canvas")).toEqual(intent({ kind: "bend", storm: true }));
      expect(deck("bend-ordinary-canvas")).toEqual(intent({ kind: "bend", storm: false }));
      expect(deck("shift-chasers", "bow")).toEqual(intent({ kind: "chasers", port: "bow" }));
      expect(deck("shift-chasers", "")).toMatchObject({ kind: "clarify", verb: "chasers" });
      expect(deck("return-chasers")).toEqual(intent({ kind: "chasers", port: "back" }));
      expect(deck("take-in-tow", "", "hoy")).toEqual(intent({ kind: "tow", what: "take", vessel: "hoy" }));
      expect(deck("take-in-tow")).toMatchObject({ kind: "clarify", verb: "tow" });
      // Hoisted out, then taken in tow, as two orders: one, the boat towed astern (T58).
      expect(toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [
        { ...blank, kind: "hoist-out-boat", detail_words: "the cutter" }, { ...blank, kind: "take-in-tow", mark: "first-cutter" }] }))
        .toEqual(intent({ kind: "hoist", way: "out", boat: "first-cutter", tow: true }));
      // One of our own boats taken in tow is hoisted out and veered astern (T36).
      expect(deck("take-in-tow", "", "first-cutter")).toEqual(intent({ kind: "hoist", way: "out", boat: "first-cutter", tow: true }));
      expect(deck("take-in-tow", "the jolly boat")).toEqual(intent({ kind: "hoist", way: "out", boat: "jolly-boat", tow: true }));
      expect(deck("hoist-out-boat", "the cutter, tow")).toEqual(intent({ kind: "hoist", way: "out", boat: "first-cutter", tow: true }));
      expect(deck("clear-away-boat", "the jolly boat")).toEqual(intent({ kind: "hoist", way: "clear", boat: "jolly-boat" }));
      expect(deck("secure-boat", "the cutter")).toEqual(intent({ kind: "hoist", way: "secure", boat: "first-cutter" }));
      expect(deck("cast-off-tow")).toEqual(intent({ kind: "tow", what: "cast-off" }));
      expect(deck("signal-gun", "leeward")).toEqual(intent({ kind: "gun", to: "leeward" }));
      expect(deck("signal-gun")).toMatchObject({ kind: "clarify", verb: "gun" });
      expect(deck("repair", "the fore topmast, ten men")).toEqual(intent({ kind: "repair", what: "mast", section: "fore-top", men: 10 }));
      expect(deck("repair", "the leak")).toEqual(intent({ kind: "repair", what: "leak" }));
      expect(deck("repair", "")).toEqual(intent({ kind: "repair" }));
      expect(deck("save-wreck")).toEqual(intent({ kind: "wreck", how: "save" }));
      expect(deck("cut-away-wreck")).toEqual(intent({ kind: "wreck", how: "cut" }));
      expect(deck("intercept", "", "hoy")).toEqual(intent({ kind: "intercept", target: "hoy" }));
      expect(deck("intercept")).toMatchObject({ kind: "clarify", verb: "intercept" });
      expect(deck("refit")).toEqual(intent({ kind: "refit" }));
    });

    it("no longer tells the model that engaging a vessel is no order: it is engage (ticket T6)", () => {
      const system = modelRequestKey("engage her", ctx).system;
      expect(system).not.toMatch(/"engage her" is a "no-order"/i);
      expect(system).toContain('Engaging or attacking a vessel ("engage the hoy", "attack her", "engage the enemy") is an order: "engage".');
      expect(system).not.toMatch(/"fire-as-they-bear": [^\n]*"attack her"/);
      expect(system).toContain('"Cross her stern and rake her" is ONE "rake" order, never two.');
    });

    it("the master's close orders: the weather gauge, raking her, engaging her (the-masters-close-orders.md)", () => {
      const one = (o: Partial<ModelOutput["orders"][number]>) =>
        toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, ...o } as ModelOutput["orders"][number]] });
      expect(one({ kind: "gauge", mark: "hoy" })).toEqual(intent({ kind: "gauge", target: "hoy" }));
      expect(one({ kind: "gauge", mark: "hoy", station_range_words: "three cables" })).toEqual(intent({ kind: "gauge", target: "hoy", range: 555.6 }));
      expect(one({ kind: "gauge", mark: "hoy", station_range_words: "a fair way" })).toMatchObject({ kind: "clarify", verb: "gauge" });
      expect(one({ kind: "gauge" })).toMatchObject({ kind: "clarify", verb: "gauge" });
      expect(one({ kind: "rake", mark: "hoy" })).toEqual(intent({ kind: "rake", target: "hoy" }));
      expect(one({ kind: "rake" })).toMatchObject({ kind: "clarify", verb: "rake" });
      expect(deck("engage", "", "hoy")).toEqual(intent({ kind: "fire", how: "engage", target: "hoy" }));
      expect(deck("engage")).toEqual(intent({ kind: "fire", how: "engage" }));
      expect(one({ kind: "keep-station", mark: "hoy", station_mode: "station", station_part: "beam" }))
        .toEqual(intent({ kind: "keep-station", target: "hoy", mode: "station", position: { part: "beam" } }));
    });
  });

  it("asks when a value the order needs is not given, naming the order it is", () => {
    expect(deck("aim-guns")).toMatchObject({ kind: "clarify", verb: "aim" });
    expect(deck("back-sails", "")).toMatchObject({ kind: "clarify", verb: "trim-sail" });
    expect(deck("back-sails", "the spanker")).toMatchObject({ kind: "clarify", verb: "trim-sail" });
    expect(toReply({ kind: "clarify", clarify_about: "fire-broadside", reason: "none", words: "Which side, sir?", orders: [] })).toMatchObject({ verb: "fire" });
  });

  it("writes the officer's refusal in code from the reason, whatever words the model sends", () => {
    const no = (reason: ModelOutput["reason"], words: string) => toReply({ kind: "no-order", clarify_about: null, reason, words, orders: [] });
    expect(no("not-an-order", "The gunner says the starboard battery is foul, sir, and I'll see to it.")).toEqual({ kind: "no-order", message: "Begging your pardon, sir, that is not an order I can carry out from the quarterdeck." });
    expect(no("question", "We're making six knots, sir.")).toEqual({ kind: "no-order", message: "You'd best ask that of the officer who keeps that reckoning, sir." });
    expect(no("greeting", "Good morning, sir.")).toEqual({ kind: "no-order", message: "Good morning, sir." });
    expect(no("greeting", "Good morning, sir. The wind has backed two points and we're making 6 knots.")).toEqual({ kind: "no-order", message: "Sir." });
  });
});

describe("the kinds taught at the re-record of 2026-12-19", () => {
  const deck = (kind: ModelOutput["orders"][number]["kind"], detail = "", mark: string | null = null, more: Partial<ModelOutput["orders"][number]> = {}) =>
    toReply({ kind: "directive", clarify_about: null, reason: "none", words: "", orders: [{ ...blank, kind, detail_words: detail, mark, ...more }] });
  const intent = (i: unknown) => ({ kind: "directive", directive: { intent: i } });

  it("the questions answered at once", () => {
    for (const [kind, about] of [["ask-which", "which"], ["ask-sail", "sail"], ["ask-depth", "depth"], ["ask-anchor", "anchor"], ["ask-tide", "tide"], ["ask-aground", "aground"],
      ["ask-float", "float"], ["ask-moon", "moon"], ["ask-bottom", "bottom"], ["ask-draught", "draught"], ["ask-our-speed", "speed"], ["ask-gun-range", "gun-range"],
      ["ask-guns-bear", "guns-bear"], ["ask-guns-ready", "guns-ready"]] as const) {
      expect(deck(kind)).toEqual(intent({ kind: "ask", about }));
    }
    expect(deck("ask-gun-range", "carronades")).toEqual(intent({ kind: "ask", about: "gun-range", of: "carronades" }));
    expect(deck("ask-guns-ready", "starboard")).toEqual(intent({ kind: "ask", about: "guns-ready", side: "starboard" }));
    expect(deck("ask-guns-bear", "", "hoy")).toEqual(intent({ kind: "ask", about: "guns-bear", of: "hoy" }));
    expect(deck("ask-bearing", "the land")).toEqual(intent({ kind: "ask", about: "bearing", of: "land" }));
  });

  it("the lights, the lead, the sweeps and the anchors", () => {
    expect(deck("darken-ship")).toEqual(intent({ kind: "lights", on: false }));
    expect(deck("show-lights")).toEqual(intent({ kind: "lights", on: true }));
    expect(deck("show-light", "two lights")).toEqual(intent({ kind: "show-light", count: 2 }));
    for (const [kind, what] of [["keep-lead", "keep"], ["lead-both", "both"], ["cast-lead", "cast"], ["stop-lead", "stop"], ["deep-sea-lead", "deep"]] as const) {
      expect(deck(kind)).toEqual(intent({ kind: "lead", what }));
    }
    expect(deck("sweeps", "half")).toEqual(intent({ kind: "sweeps", work: "half" }));
    expect(deck("sweeps", "in")).toEqual(intent({ kind: "sweeps", work: "in" }));
    expect(deck("veer-cable", "the small bower, 60 fathoms")).toEqual(intent({ kind: "anchor", what: "veer", anchor: "small-bower", fathoms: 60 }));
    expect(deck("heave-in-cable", "the kedge")).toEqual(intent({ kind: "anchor", what: "heave-in", anchor: "kedge", scope: "short" }));
    expect(deck("weigh-anchor")).toEqual(intent({ kind: "anchor", what: "weigh" }));
  });

  it("the guns manned, free fire, the yaw, make for a point off a mark", () => {
    expect(deck("man-guns", "every crew, larboard")).toEqual(intent({ kind: "man-guns", from: "crews", side: "larboard" }));
    expect(deck("man-guns", "work")).toEqual(intent({ kind: "man-guns", from: "work" }));
    expect(deck("man-guns", "marines")).toEqual(intent({ kind: "man-guns", from: "marines" }));
    expect(deck("fire-as-they-bear", "any enemy")).toEqual(intent({ kind: "fire", how: "as-they-bear", any: true }));
    expect(deck("fire-as-they-bear", "effective range", "hoy")).toEqual(intent({ kind: "fire", how: "as-they-bear", target: "hoy", within: "effective" }));
    expect(deck("yaw", "", "hoy")).toEqual(intent({ kind: "yaw", target: "hoy" }));
    expect(deck("yaw", "each broadside")).toEqual(intent({ kind: "yaw", each: true }));
    expect(deck("repel-boarders")).toEqual(intent({ kind: "repel-boarders" }));
    expect(deck("make-for", "", "hoy", { bearing: 0, distance_nm: 1 })).toEqual(intent({ kind: "make-for", target: "hoy", off: { bearing: 0, nm: 1 } }));
  });

  it("the boats ashore, the raid and the departure", () => {
    expect(deck("land", "land the passengers in the launch")).toEqual(intent({ kind: "land", boat: "launch", party: "passengers" }));
    expect(deck("take-off", "")).toEqual(intent({ kind: "take-off", boat: "first-cutter" }));
    expect(deck("storm", "send the boats to blow up the battery")).toEqual(intent({ kind: "storm", work: "destroy" }));
    expect(deck("withdraw")).toEqual(intent({ kind: "withdraw" }));
    expect(deck("departure", "")).toEqual(intent({ kind: "departure", by: null }));
  });

  it("the people asked after, the remedies and the fight handed over (T111)", () => {
    expect(deck("ask-people")).toEqual(intent({ kind: "ask", about: "people" }));
    expect(deck("rally", "hatches")).toEqual(intent({ kind: "rally", how: "hatches" }));
    expect(deck("rally", "cheer")).toEqual(intent({ kind: "rally", how: "cheer" }));
    expect(deck("rally", "colours")).toEqual(intent({ kind: "rally", how: "colours" }));
    expect(deck("rally", "mr lisle to the after guns")).toEqual(intent({ kind: "rally", how: "officer", to: "after guns", who: "mr lisle" }));
    expect(deck("rally", "a midshipman to the forward guns")).toEqual(intent({ kind: "rally", how: "officer", to: "forward guns", who: "midshipman" }));
    expect(deck("rally", "the after guns")).toEqual(intent({ kind: "rally", how: "officer", to: "after guns" }));
    expect(deck("discretion")).toEqual(intent({ kind: "discretion" }));
  });

  it("the disguise under false colours (T120)", () => {
    for (const how of ["wave", "below", "hail-french", "slack", "up", "end"]) expect(deck("disguise", how)).toEqual(intent({ kind: "disguise", how }));
  });

  it("making for port once both escorts have struck (T132)", () => {
    expect(deck("make-port")).toEqual(intent({ kind: "make-port" }));
  });

  it("an officer sent aloft with a glass, and called down (T133)", () => {
    expect(deck("glass-aloft")).toEqual(intent({ kind: "glass-aloft" }));
    expect(deck("glass-aloft", "she's hull down")).toEqual(intent({ kind: "glass-aloft" }));
    expect(deck("glass-aloft", "come down to the deck")).toEqual(intent({ kind: "glass-aloft", down: true }));
  });

  it("men for the pumps and the repairs by side, the idlers and the guns (T131)", () => {
    expect(deck("man-pumps", "four men from the starboard battery")).toEqual(intent({ kind: "pumps", men: 4, from: "guns", side: "starboard" }));
    expect(deck("man-pumps", "the idlers")).toEqual(intent({ kind: "pumps", from: "idlers" }));
    expect(deck("man-pumps", "the spare hands")).toEqual(intent({ kind: "pumps", from: "spare" }));
    expect(deck("man-pumps", "whoever has nothing to do")).toEqual(intent({ kind: "pumps", from: "spare" }));
    expect(deck("man-pumps", "the sail trimmers have nothing to do")).toEqual(intent({ kind: "pumps", from: "trimmers" }));
    expect(deck("repair", "the leak, the gun crews")).toEqual(intent({ kind: "repair", what: "leak", from: "guns" }));
    expect(deck("repair", "the mainmast, men from the guns")).toEqual(intent({ kind: "repair", what: "mast", section: "main-lower", from: "guns" }));
  });

  it("a broadside held for the captain's word (T130)", () => {
    for (const words of ["hold everything for my order", "stand by the guns", "fire only when I say", "when I give the word"]) {
      expect(deck("fire-broadside", words)).toEqual(intent({ kind: "fire", how: "held" }));
    }
    expect(deck("cease-fire", "until I give the word")).toEqual(intent({ kind: "fire", how: "held" }));
    expect(deck("cease-fire", "")).toEqual(intent({ kind: "cease-fire" }));
  });
});
