/**
 * The kinds of finding (docs/design/people-aboard.md, M1): what each kind is, held in one table,
 * and what the officers' pipeline does with a kind because of it.
 */
import { describe, expect, it } from "vitest";
import { FINDINGS, kindsAbout, ofKind, type FindingSpec } from "../../src/orders/findings.ts";
import { BOARD_KINDS, COURSE_KINDS, QUARTERS_KINDS, ROLE_OF } from "../../src/orders/lieutenant.ts";
import { answerQuestion, REASK, SIGNAL_KINDS, stepOfficers, type FindingKind, type Inquiry, type Nature, type OfficerRole } from "../../src/orders/officers.ts";
import { DT, ours, type GameEvent } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

/** Every kind there is today, in the order they were written. */
const KINDS: FindingKind[] = [
  "studding-forward-of-beam", "headed", "sail-for-stream", "could-carry-more", "pressed-hard",
  "shaking-canvas", "flogging-in-gear",
  "standing-into-danger", "wrong-side", "finish-early", "overstood", "not-making-ground", "time-at-risk", "losing-station",
  "board-done", "next-station",
  "broadside-offered", "coming-up-hard", "to-quarters", "stand-down", "run-out", "draw-shot", "allowance-fired", "false-colours", "pumps-wanted", "men-from-guns", "hands-wanted", "tow-offered", "rake-coming", "rake-officer", "heel-against", "fighting-sail", "beyond-good-work", "yaw-beyond",
  "becalmed", "sails-drawing", "out-ranged", "sweeps-tiring",
  "signal-unread", "signals-blind", "recall-unanswered",
  "will-miss-stays", "in-irons", "aback-strain", "nothing-aback",
  "way-on-for-boat", "boat-waiting", "boat-coming-back", "leaving-boat", "boat-no-nearer", "hook-on-with-way",
  "stalled", "griping", "cannot-lie", "out-of-balance", "spare-wanted", "storm-canvas", "refit-wanted", "refit-in-reach", "refit-followed", "spares-below", "spares-aloft", "stay-gone", "her-boat-offered", "close-to-hail",
  "prize-waiting", "give-up-chase", "convoy-lost", "give-up-search", "leave-the-day", "wrong-ship", "guns-idle", "surf-counsel", "no-word-ashore", "leave-aboard", "early-for-men", "four-next", "no-light", "light-unanswered", "lights-showing", "call-offered", "boats-ready", "launch-offered", "seats-offered", "boat-idle", "stand-in-offered", "friends-gone", "leave-the-night", "make-for-port", "repel-offered", "battery-height", "battery-low",
  "riding-hard", "anchor-driving", "press-off", "stream-offered", "cables-unbent", "slip-offered", "spring-offered", "anchor-to-wait", "buoy-offered", "leadsman-at-anchor", "riding-sail", "let-go-here", "sail-at-anchor", "turn-first", "row-her",
  "shoal-water", "less-than-chart", "no-bottom-where-chart", "shoaling-fast", "little-under", "losing-water", "setting-down", "sound-in", "lee-shore", "enemy-shot",
  "pilot-chart", "pilots-ground", "set-off-course", "tide-against", "off-the-line", "near-entry", "coming-in-one", "pool-near", "on-the-bar", "short-of-pool", "dries-here", "doubtful-berth", "lie-outside", "bar-water", "on-the-sand", "tide-lost", "boats-to-come", "time-to-weigh", "jolly-offered", "lights-open", "line-first", "stern-bank", "channel-pace", "course-again", "go-about", "set-to-leeward",
];

/** The master's judgement of sail: a question of these kinds no longer fits once the course, the wind or the sail has changed. */
const CLOSED_BY_CONDITIONS: FindingKind[] = ["studding-forward-of-beam", "headed", "could-carry-more", "pressed-hard"];

describe("an open question and a change of the wind", () => {
  // "in-irons" is never a question: the master has no proposal for it, and only tells the captain.
  // The two about the ship's way and her boat are dropped whenever their cause is gone (no boat recalled with
  // way on, none waiting to be hooked on), as it is in this world: test/cli/deck.test.ts has them.
  // "leave-aboard" likewise: M. de Kergoat is not waiting for his leave in it (kergoat-leave.test.ts).
  // "aback-strain" likewise: dropped when no yards wait to be backed.
  const BOATS: FindingKind[] = ["way-on-for-boat", "boat-waiting", "boat-coming-back", "boat-no-nearer", "hook-on-with-way", "aback-strain", "nothing-aback", "leave-aboard"];
  for (const kind of KINDS.filter((k) => k !== "in-irons" && !BOATS.includes(k))) {
    const closes = CLOSED_BY_CONDITIONS.includes(kind);
    it(`${kind}: ${closes ? "closed by it" : "still open after it"}`, () => {
      const w = frigateAtSea();
      sail(w, 5);
      // A question that stands by itself, as one offered in answer to the captain's words does; the
      // master's doubt of a tack is about the captain's own orders, as it always is.
      const q: Inquiry = { kind, role: "master", nature: "harm", facts: {}, proposal: { kind: "heave-to" }, at: w.t, matter: `${kind}|` };
      w.officers.inquiry = kind === "will-miss-stays" ? { ...q, orders: [{ kind: "tack", regardless: true }] } : { ...q, offered: true };
      const rising: GameEvent = { t: w.t, type: "WindRising", significance: 2, data: { from: 5, force: 6 } };
      stepOfficers(w, [rising], ours(w).tel!, DT);
      expect(w.officers.inquiry === null).toBe(closes);
    });
  }
});

/**
 * What each kind was before the table, copied from the code as it stood (officers.ts, lieutenant.ts,
 * midshipman.ts, 2026-12-07): the table must say the same of every one.
 */
const ROLES: Record<FindingKind, OfficerRole> = {
  "studding-forward-of-beam": "master", headed: "master", "could-carry-more": "master", "pressed-hard": "master",
  "shaking-canvas": "master", "flogging-in-gear": "master",
  "standing-into-danger": "master", "wrong-side": "master", "finish-early": "master", overstood: "master", "losing-station": "master",
  "not-making-ground": "first-lieutenant", "time-at-risk": "first-lieutenant",
  "board-done": "first-lieutenant", "next-station": "first-lieutenant",
  "coming-up-hard": "master", "to-quarters": "first-lieutenant", "stand-down": "first-lieutenant", "run-out": "first-lieutenant", "draw-shot": "first-lieutenant", "allowance-fired": "first-lieutenant", "false-colours": "first-lieutenant",
  "rake-coming": "master", "rake-officer": "first-lieutenant", "heel-against": "master", "beyond-good-work": "first-lieutenant", "yaw-beyond": "first-lieutenant",
  "fighting-sail": "master", // new with T125
  "signal-unread": "signal-midshipman", "signals-blind": "signal-midshipman", "recall-unanswered": "signal-midshipman",
  "will-miss-stays": "master", "in-irons": "master", "aback-strain": "master", "nothing-aback": "master",
  "way-on-for-boat": "master", "hook-on-with-way": "first-lieutenant", // new with recovering-the-boat.md
  stalled: "master", griping: "master", "cannot-lie": "master", // new with under-way.md
  becalmed: "master", "sails-drawing": "master", "out-ranged": "first-lieutenant", "sweeps-tiring": "first-lieutenant", // new with sweeps.md
  "out-of-balance": "master", "spare-wanted": "master", "storm-canvas": "master", "refit-wanted": "first-lieutenant", "refit-in-reach": "master", "refit-followed": "master", "spares-below": "first-lieutenant", "spares-aloft": "first-lieutenant", // balance-and-spares.md
  "stay-gone": "master", // the-wreck.md
  "boat-waiting": "first-lieutenant", "boat-coming-back": "first-lieutenant", "leaving-boat": "first-lieutenant", "boat-no-nearer": "first-lieutenant", // new with recalling-the-boat.md
  "pumps-wanted": "first-lieutenant", // new with real-damage.md, step 4b
  "men-from-guns": "first-lieutenant", // new with T131
  "hands-wanted": "first-lieutenant", // new with the-convoy-orders.md, 7
  "tow-offered": "first-lieutenant", "riding-hard": "master", "anchor-driving": "master", "press-off": "master", "stream-offered": "first-lieutenant", "cables-unbent": "master", "slip-offered": "first-lieutenant", "leadsman-at-anchor": "master", "spring-offered": "first-lieutenant", "riding-sail": "master", "turn-first": "master", // new with towing.md Q7
  "her-boat-offered": "first-lieutenant", // new with T62
  "close-to-hail": "master", // new with T62
  "give-up-chase": "first-lieutenant", // new with T185
  "wrong-ship": "officer-of-the-watch", "guns-idle": "first-lieutenant", // new with T184
  "prize-waiting": "first-lieutenant", "convoy-lost": "first-lieutenant", "give-up-search": "first-lieutenant", // new with T83 (d)
  "leave-the-day": "first-lieutenant", // T109
  "anchor-to-wait": "master", "buoy-offered": "first-lieutenant", // T178 part 3
  "leave-aboard": "first-lieutenant",
  "early-for-men": "first-lieutenant",
  "four-next": "first-lieutenant", // before-light.ts
  "no-light": "first-lieutenant", // T187
  "no-word-ashore": "first-lieutenant", // T225
  "light-unanswered": "first-lieutenant", // T241
  "lights-showing": "first-lieutenant", // T218
  "call-offered": "first-lieutenant", // call-offer.ts
  "seats-offered": "first-lieutenant", // seats.ts
  "boats-ready": "first-lieutenant", // boats-ready.ts
  "launch-offered": "first-lieutenant", // launch-offer.ts
  "boat-idle": "first-lieutenant", // seats.ts
  "sail-for-stream": "master", // tide-set.ts
  "stand-in-offered": "master", // stand-in-offer.ts
  "friends-gone": "first-lieutenant", // 2026-12-26
  "surf-counsel": "first-lieutenant", "leave-the-night": "master", // T178 part 2
  "make-for-port": "first-lieutenant", // T132
  "repel-offered": "first-lieutenant", // new with T82
  "shoal-water": "master", "less-than-chart": "master", "no-bottom-where-chart": "master", "shoaling-fast": "master", "little-under": "master", "losing-water": "master", "sound-in": "master", // new with the-coast.md, CS7; shoaling-fast with J7 4
  "setting-down": "master",
  "lee-shore": "master", // new with T100
  "pilot-chart": "pilot", "pilots-ground": "pilot", "set-off-course": "pilot", "tide-against": "pilot", // new with T219
  "off-the-line": "pilot", "near-entry": "pilot", "coming-in-one": "pilot", "pool-near": "pilot", "on-the-bar": "pilot", "doubtful-berth": "master", "dries-here": "master", "lie-outside": "first-lieutenant", "short-of-pool": "pilot", "bar-water": "pilot", "on-the-sand": "pilot", "tide-lost": "first-lieutenant", "boats-to-come": "first-lieutenant", "time-to-weigh": "first-lieutenant", "jolly-offered": "master", "lights-open": "master", "line-first": "master", "stern-bank": "master", "channel-pace": "master", "course-again": "master", "go-about": "master", "set-to-leeward": "master", // T241, T267
  "enemy-shot": "first-lieutenant", // new with T106
  "battery-height": "first-lieutenant", "battery-low": "master", // new with T85
  "broadside-offered": "first-lieutenant",
  "let-go-here": "master", "sail-at-anchor": "master", "row-her": "master", // new with T273
};
const NATURES: Record<FindingKind, Nature> = {
  "studding-forward-of-beam": "harm", headed: "harm", "could-carry-more": "opportunity", "pressed-hard": "strain",
  "shaking-canvas": "harm", "flogging-in-gear": "harm",
  "standing-into-danger": "danger", "wrong-side": "objective", "finish-early": "objective", overstood: "objective", "losing-station": "objective",
  "not-making-ground": "objective", "time-at-risk": "objective",
  "board-done": "objective", "next-station": "objective",
  "coming-up-hard": "danger", "to-quarters": "objective", "stand-down": "objective", "run-out": "objective", "draw-shot": "objective", "allowance-fired": "objective", "false-colours": "objective",
  "rake-coming": "danger", "rake-officer": "danger", "heel-against": "harm", "beyond-good-work": "harm", "yaw-beyond": "harm", "fighting-sail": "harm",
  becalmed: "harm", "sails-drawing": "harm", "out-ranged": "objective", "sweeps-tiring": "harm", // new with sweeps.md
  "signal-unread": "objective", "signals-blind": "objective", "recall-unanswered": "objective",
  "will-miss-stays": "harm", "in-irons": "harm", "aback-strain": "harm", "nothing-aback": "objective",
  "way-on-for-boat": "objective", "hook-on-with-way": "harm", stalled: "harm", griping: "harm", "cannot-lie": "harm", "out-of-balance": "harm", "spare-wanted": "harm", "storm-canvas": "strain", "refit-wanted": "harm", "refit-in-reach": "danger", "refit-followed": "harm", "spares-below": "objective", "spares-aloft": "objective", "stay-gone": "harm",
  "boat-waiting": "objective", "boat-coming-back": "objective", "leaving-boat": "objective", "boat-no-nearer": "objective",
  "pumps-wanted": "harm", // new with real-damage.md, step 4b
  "men-from-guns": "objective", // new with T131
  "hands-wanted": "harm", // new with the-convoy-orders.md, 7
  "tow-offered": "opportunity", "riding-hard": "harm", "anchor-driving": "danger", "press-off": "harm", "stream-offered": "harm", "cables-unbent": "objective", "slip-offered": "danger", "spring-offered": "harm", "leadsman-at-anchor": "opportunity", "riding-sail": "danger", "turn-first": "danger", // new with towing.md Q7
  "her-boat-offered": "opportunity", // new with T62
  "close-to-hail": "objective", // new with T62
  "give-up-chase": "objective", // new with T185
  "wrong-ship": "objective", "guns-idle": "objective", // new with T184
  "prize-waiting": "objective", "convoy-lost": "objective", "give-up-search": "objective", // new with T83 (d)
  "leave-the-day": "objective", // T109
  "anchor-to-wait": "objective", "buoy-offered": "objective", // T178 part 3
  "leave-aboard": "objective",
  "early-for-men": "objective",
  "four-next": "objective", // before-light.ts
  "no-light": "objective", // T187
  "no-word-ashore": "objective", // T225
  "light-unanswered": "objective", // T241
  "lights-showing": "objective", // T218
  "call-offered": "objective", // call-offer.ts
  "seats-offered": "objective", // seats.ts
  "boats-ready": "objective", // boats-ready.ts
  "launch-offered": "objective", // launch-offer.ts
  "boat-idle": "objective", // seats.ts
  "sail-for-stream": "objective", // tide-set.ts
  "stand-in-offered": "objective", // stand-in-offer.ts
  "friends-gone": "objective", // 2026-12-26
  "surf-counsel": "objective", "leave-the-night": "objective", // T178 part 2
  "make-for-port": "objective", // T132
  "repel-offered": "danger", // new with T82
  "shoal-water": "danger", "less-than-chart": "danger", "no-bottom-where-chart": "danger", "shoaling-fast": "danger", "little-under": "danger", "losing-water": "danger", "sound-in": "danger", // new with the-coast.md, CS7; shoaling-fast with J7 4
  "setting-down": "danger",
  "lee-shore": "danger",
  "pilot-chart": "opportunity", "pilots-ground": "strain", "set-off-course": "strain", "tide-against": "strain", // T219
  "off-the-line": "strain", "near-entry": "strain", "coming-in-one": "strain", "pool-near": "strain", "on-the-bar": "strain", "doubtful-berth": "danger", "dries-here": "danger", "lie-outside": "objective", "short-of-pool": "strain", "bar-water": "danger", "on-the-sand": "strain", "tide-lost": "objective", "boats-to-come": "objective", "time-to-weigh": "objective", "jolly-offered": "strain", "lights-open": "strain", "line-first": "danger", "stern-bank": "danger", "channel-pace": "strain", "course-again": "objective", "go-about": "objective", "set-to-leeward": "objective", // T241, T267
  "enemy-shot": "harm",
  "battery-height": "danger", "battery-low": "opportunity", // new with T85
  "broadside-offered": "harm",
  "let-go-here": "danger", "sail-at-anchor": "danger", "row-her": "danger", // new with T273
};

describe("told no, when the matter has grown worse since he asked", () => {
  it("the answer is to it as it stands: he does not ask again in the same second (the pilot and the shoal, 2026-12-30)", () => {
    const w = frigateAtSea(), o = w.officers, base = { ...ofKind("shoal-water"), facts: {}, proposal: { kind: "heave-to" as const } };
    o.memory["shoal-water|1,1"] = { kind: "shoal-water", nature: "danger", raises: 1, at: w.t - 60, level: 0, goneSince: null };
    o.inquiry = { ...base, at: w.t - 60, matter: "shoal-water|1,1" };
    o.findings = [{ ...base, matter: "1,1", level: 1 }] as typeof o.findings;
    answerQuestion(w, "no");
    expect(o.memory["shoal-water|1,1"]!.level).toBe(1);
  });
});

describe("the table of the kinds of finding", () => {
  const spec = (k: FindingKind): FindingSpec => FINDINGS[k];

  it("has an entry for every kind, and no other", () => {
    expect(Object.keys(FINDINGS).sort()).toEqual([...KINDS].sort());
  });

  it("says who speaks of each kind, and what its nature is, as the checks did", () => {
    for (const k of KINDS) {
      expect(spec(k).role, k).toBe(ROLES[k]);
      expect(spec(k).nature, k).toBe(NATURES[k]);
    }
  });

  it("gives the lists of kinds the code kept by hand, in their order", () => {
    expect(kindsAbout("sail")).toEqual(["studding-forward-of-beam", "headed", "could-carry-more", "pressed-hard"]);
    expect(kindsAbout("canvas")).toEqual(["shaking-canvas", "flogging-in-gear", "spare-wanted", "storm-canvas"]);
    expect(COURSE_KINDS).toEqual(["standing-into-danger", "wrong-side", "finish-early", "overstood", "not-making-ground", "time-at-risk", "losing-station"]);
    expect(BOARD_KINDS).toEqual(["board-done", "next-station"]);
    expect(QUARTERS_KINDS).toEqual(["to-quarters", "stand-down", "repel-offered", "battery-height", "battery-low", "broadside-offered", "coming-up-hard", "run-out", "draw-shot", "allowance-fired", "false-colours", "pumps-wanted", "men-from-guns", "hands-wanted", "rake-coming", "rake-officer", "heel-against", "fighting-sail", "beyond-good-work", "yaw-beyond", "out-ranged", "sweeps-tiring", "guns-idle", "refit-wanted", "refit-in-reach", "refit-followed", "spares-below", "spares-aloft", "enemy-shot"]);
    expect(SIGNAL_KINDS).toEqual(["signal-unread", "signals-blind", "recall-unanswered"]);
    expect(kindsAbout("handling")).toEqual(["will-miss-stays", "in-irons", "aback-strain", "nothing-aback", "stalled", "becalmed", "sails-drawing", "cannot-lie", "griping", "out-of-balance", "stay-gone", "tow-offered", "riding-hard", "anchor-driving", "press-off", "stream-offered", "cables-unbent", "slip-offered", "spring-offered", "anchor-to-wait", "buoy-offered", "leadsman-at-anchor", "riding-sail", "let-go-here", "sail-at-anchor", "turn-first", "row-her"]);
    expect(kindsAbout("boats")).toEqual(["way-on-for-boat", "boat-waiting", "boat-coming-back", "leaving-boat", "boat-no-nearer", "her-boat-offered", "close-to-hail", "surf-counsel", "no-word-ashore", "leave-aboard", "early-for-men", "four-next", "no-light", "light-unanswered", "lights-showing", "call-offered", "boats-ready", "launch-offered", "seats-offered", "boat-idle", "friends-gone", "leave-the-night", "hook-on-with-way"]);
    // Every kind is about one thing, so the lists together are all of them.
    expect(kindsAbout("convoy")).toEqual(["prize-waiting", "give-up-chase", "convoy-lost", "give-up-search", "leave-the-day", "make-for-port", "wrong-ship"]);
    expect(kindsAbout("pilotage")).toEqual(["sail-for-stream", "stand-in-offered", "shoal-water", "less-than-chart", "no-bottom-where-chart", "shoaling-fast", "little-under", "losing-water", "setting-down", "sound-in", "lee-shore", "pilot-chart", "pilots-ground", "set-off-course", "tide-against", "off-the-line", "near-entry", "coming-in-one", "pool-near", "on-the-bar", "short-of-pool", "dries-here", "doubtful-berth", "lie-outside", "set-to-leeward", "bar-water", "on-the-sand", "tide-lost", "boats-to-come", "time-to-weigh", "jolly-offered", "lights-open", "line-first", "stern-bank", "channel-pace", "course-again", "go-about"]);
    expect((["sail", "canvas", "course", "board", "quarters", "signals", "handling", "boats", "convoy", "pilotage"] as const).flatMap(kindsAbout).sort()).toEqual([...KINDS].sort());
  });

  it("gives the map of who speaks of the course, the board and quarters, and of nothing else", () => {
    expect(ROLE_OF).toEqual({
      "standing-into-danger": "master", "wrong-side": "master", "finish-early": "master", overstood: "master", "losing-station": "master",
      "not-making-ground": "first-lieutenant", "time-at-risk": "first-lieutenant",
      "board-done": "first-lieutenant", "next-station": "first-lieutenant",
      "coming-up-hard": "master", "to-quarters": "first-lieutenant", "stand-down": "first-lieutenant", "repel-offered": "first-lieutenant", "battery-height": "first-lieutenant", "battery-low": "master", "broadside-offered": "first-lieutenant", "run-out": "first-lieutenant", "draw-shot": "first-lieutenant", "allowance-fired": "first-lieutenant", "false-colours": "first-lieutenant", "pumps-wanted": "first-lieutenant", "men-from-guns": "first-lieutenant", "hands-wanted": "first-lieutenant",
      "rake-coming": "master", "rake-officer": "first-lieutenant", "heel-against": "master", "fighting-sail": "master", "beyond-good-work": "first-lieutenant", "yaw-beyond": "first-lieutenant", "out-ranged": "first-lieutenant", "sweeps-tiring": "first-lieutenant", "guns-idle": "first-lieutenant", "refit-wanted": "first-lieutenant", "refit-in-reach": "master", "refit-followed": "master", "spares-below": "first-lieutenant", "spares-aloft": "first-lieutenant", "enemy-shot": "first-lieutenant",
    });
  });

  it("names the kinds a change of course, wind or sail closes a question of: the master's judgement of sail", () => {
    expect(KINDS.filter((k) => spec(k).closedBy === "conditions")).toEqual(CLOSED_BY_CONDITIONS);
    expect(CLOSED_BY_CONDITIONS).toEqual(kindsAbout("sail"));
  });

  it("keeps the time allowed in mind for the whole trial, and less water than the chart for his reckoning; every other kind as its nature says", () => {
    expect(spec("time-at-risk").forget).toBe(Infinity);
    // Its matter is his reckoning since its last known point: said once for it (the landing at seed 3, played).
    expect(spec("less-than-chart").forget).toBe(Infinity);
    expect(spec("no-bottom-where-chart").forget).toBe(Infinity);
    expect(spec("sound-in").forget).toBe(Infinity);
    // Nothing to do till the light, and more sail against the stream: once a night (call-offer.ts, tide-set.ts).
    expect(spec("call-offered").forget).toBe(Infinity);
    expect(spec("seats-offered").forget).toBe(Infinity); // the passengers down into the boat before their light: offered once (seats.ts)
    expect(spec("boat-idle").forget).toBe(Infinity); // a boat come free with men on the beach: asked once of each (seats.ts)
    expect(spec("four-next").forget).toBe(Infinity); // and the four with her next trip, their friends being met (before-light.ts)
    expect(spec("boats-ready").forget).toBe(Infinity); // and the boats got ready before it (boats-ready.ts)
    expect(spec("sail-for-stream").forget).toBe(Infinity);
    expect(spec("off-the-line").forget).toBe(45); expect(spec("coming-in-one").forget).toBe(45); // the marks open again once closed are to be said again (T241)
    expect(spec("lights-open").forget).toBe(45); // and so the two lights by night (T241, PC7)
    expect(spec("rake-officer")).toMatchObject({ forget: Infinity, stops: false }); // once in a fight, and it does not stop the clock (T261)
    expect(spec("stern-bank")).toMatchObject({ forget: Infinity, reask: { after: Infinity }, stops: true }); // once for each time she anchors
    for (const k of KINDS.filter((x) => spec(x).role === "pilot" && x !== "off-the-line" && x !== "coming-in-one")) expect(spec(k), k).toMatchObject({ forget: Infinity, reask: { after: Infinity } }); // said once (T219)
    for (const k of KINDS.filter((x) => spec(x).role !== "pilot" && x !== "time-at-risk" && x !== "less-than-chart" && x !== "no-bottom-where-chart" && x !== "sound-in" && x !== "call-offered" && x !== "boats-ready" && x !== "launch-offered" && x !== "seats-offered" && x !== "boat-idle" && x !== "four-next" && x !== "sail-for-stream" && x !== "lights-open" && x !== "channel-pace" && x !== "rake-officer" && x !== "broadside-offered" && x !== "stern-bank")) expect(spec(k).forget, k).toBeUndefined();
    expect(spec("broadside-offered")).toMatchObject({ forget: Infinity, reask: { after: Infinity } }); // proposed once in the night (the user, 2026-12-30)
    expect(REASK.objective.forget).toBe(300);
  });
});
