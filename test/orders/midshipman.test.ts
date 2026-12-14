/**
 * The masthead lookout and the signal midshipman (docs/design/the-boat-ahead.md, G3): the lookout
 * hails a hoist, the midshipman reads it with his glass and answers it, and when he cannot read
 * the cutter's flags he tells the captain so, and why, and proposes a remedy.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { apparentWind } from "../../src/sailing/apparent.ts";
import { awayBoat, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { answerOrder, askRepeat, GLASS, hoistsFlying, hoistsOf, legible, signalFor } from "../../src/orders/signals.ts";
import { envOf, ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

/** A frigate lying to under bare poles heading east, the wind north; her cutter sent away and cast off. */
function away(seed = 1): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed });
  hoistOut(w);
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  expect(awayBoat(w).ok).toBe(true);
  sail(w, 60, (t) => t.includes("BoatAway"));
  w.officers.captainSailAt = 1e9; // bare poles are the captain's choice: the master has nothing to say of the sail
  return w;
}
const boat = (w: World) => boatVessel(w)!;

/** Where our ship is put before each step: a way of holding her in a place relative to the cutter. */
type Place = (w: World) => void;
/** `metres` from the cutter on a bearing clockwise from her head (180 dead astern). */
const off = (bearing: number, metres: number): Place => (w) => {
  const b = boat(w).ship, a = ((b.heading + bearing) * Math.PI) / 180;
  ours(w).ship.x = b.x + metres * Math.sin(a);
  ours(w).ship.y = b.y + metres * Math.cos(a);
};
/** On the line her flags stream along: down it (they blow straight toward us) or up it (straight away). */
const inLine = (metres: number, toward: boolean): Place => (w) => {
  const b = boat(w).ship, env = envOf(w);
  const streams = ((b.heading + apparentWind(b, env.wind, env.current).awa + 180 + (toward ? 0 : 180)) * Math.PI) / 180;
  ours(w).ship.x = b.x + metres * Math.sin(streams);
  ours(w).ship.y = b.y + metres * Math.cos(streams);
};
/** Step until `done`, the ship held in her place; the events of those steps. */
function run(w: World, place: Place, done: (ev: GameEvent[]) => boolean, most = 1800): GameEvent[] {
  const all: GameEvent[] = [], end = w.t + most;
  for (;;) {
    place(w);
    const ev = stepWorld(w);
    all.push(...ev);
    if (done(ev)) return all;
    if (w.t >= end) throw new Error("it never came about");
  }
}
const has = (type: string) => (ev: GameEvent[]) => ev.some((e) => e.type === type);
const of = (ev: GameEvent[], type: string) => ev.filter((e) => e.type === type);
const forSeconds = (w: World, seconds: number) => { const end = w.t + seconds; return () => w.t >= end; };
/** Held dead astern of her, where her flags can be read, until she has a hoist on her halyards. */
const untilSheSignals = (w: World) => run(w, off(180, 2 * CABLE), () => hoistsOf(boat(w)).length > 0);
const words = (e: GameEvent, w: World) => describeEvent(e, w);

describe("a signal seen, read and answered", () => {
  it("the lookout hails it 5 to 20 s after it flies; the midshipman reads it 10 to 30 s later, answers on his own authority and reports", () => {
    const w = away();
    const astern = off(180, 2 * CABLE);
    const seen = run(w, astern, has("SignalSeen"));
    const h = hoistsOf(boat(w))[0]!;
    expect(w.t - h.up).toBeGreaterThanOrEqual(5);
    expect(w.t - h.up).toBeLessThanOrEqual(20.5);
    const hail = of(seen, "SignalSeen")[0]!;
    expect(words(hail, w)).toBe("Lookout: Deck there! The cutter's made a signal.");
    expect(hail.significance).toBe(1);
    expect(hoistsOf(ours(w))).toEqual([]);
    const seenAt = w.t;
    const read = run(w, astern, has("SignalRead"));
    expect(w.t - seenAt).toBeGreaterThanOrEqual(10);
    expect(w.t - seenAt).toBeLessThanOrEqual(30.5);
    const report = of(read, "SignalRead")[0]!;
    expect(report.significance).toBe(2);
    expect(report.data).toMatchObject({ role: "signal-midshipman", number: h.number, late: false });
    expect(words(report, w)).toMatch(/^Signal midshipman: Signal from the cutter, sir: number \d\d, alter course in succession, \w+ points to (starboard|larboard)\. I have answered it\.$/);
    expect(hoistsOf(ours(w))).toEqual([expect.objectContaining({ kind: "answer", answers: { vessel: boat(w).id, serial: h.serial } })]);
    expect(of([...seen, ...read], "Inquiry")).toEqual([]);
    // Answered, she turns at her point; he reports the executive.
    const o = officerOf(w)!, point = { ...o.course[0]! };
    const turned = run(w, astern, has("SignalExecuted"));
    expect(o.leg).toBe(1);
    // (T50: 40 m, since the rudder's drag and the helm's dampener: she was 34 m from her point when the executive was told.)
    expect(Math.hypot(boat(w).ship.x - point.x, boat(w).ship.y - point.y)).toBeLessThan(40);
    expect(words(of(turned, "SignalExecuted")[0]!, w)).toBe("Signal midshipman: The cutter's preparative is down, sir: she alters course.");
    expect(of(turned, "SignalExecuted")[0]!.significance).toBe(1);
  });

  it("he reads every signal of her course, and the last is that it is completed", () => {
    const w = away();
    const all = run(w, off(180, 2 * CABLE), () => officerOf(w)!.duty === "lying-to", 2 * 3600);
    const reads = of(all, "SignalRead");
    expect(reads).toHaveLength(4);
    expect(reads.map((e) => signalFor(e.data!.number as number)!.kind)).toEqual(["alter-course", "alter-course", "alter-course", "course-completed"]);
    expect(words(reads[3]!, w)).toBe("Signal midshipman: Signal from the cutter, sir: number 70, my course is completed: prepare to hoist me in. I have answered it.");
    expect(of(all, "SignalSeen")).toHaveLength(4);
    expect(of(all, "SignalExecuted")).toHaveLength(3); // her sails coming down is reported as that, not as an executive
    expect(of(all, "Inquiry")).toEqual([]);
    // Answered, the last comes down, and our pendant with it.
    sail(w, 60);
    expect(hoistsOf(boat(w)).every((h) => h.down !== undefined)).toBe(true);
    expect(hoistsOf(ours(w)).every((h) => h.down !== undefined)).toBe(true);
  });

  it("a hoist further off than a glass can pick out a boat's flag (about four and a half miles) is not seen at all", () => {
    const w = away();
    const all = run(w, off(180, 5 * NAUTICAL_MILE), () => hoistsOf(boat(w)).some((h) => h.down !== undefined), 1200);
    expect(of(all, "SignalSeen")).toEqual([]);
    expect(hoistsOf(ours(w))).toEqual([]);
    // He had warned, a minute after she drew so far off, that he could read nothing there; of the hoist itself he knows nothing.
    const asked = of(all, "Inquiry");
    expect(asked.map((e) => e.data!.kind)).toEqual(["signals-blind"]);
    expect(words(asked[0]!, w)).toBe("Signal midshipman: Should the cutter signal now, sir, I could not read it: she is too far off for my glass. Shall we close her, sir?");
  });

  it("in a copy sailed for par, with no captain to ask, he still reads and answers", () => {
    const w = away();
    w.officers.enabled = false;
    run(w, off(180, 2 * CABLE), has("SignalRead"));
    expect(hoistsOf(ours(w))).toHaveLength(1);
  });
});

describe("a signal he cannot read (the user's requirement, 2026-12-06)", () => {
  it("her flags edge-on: he tells the captain once, with the reason, and proposes a station from which he could read; no answer goes up", () => {
    const w = away();
    const blind = inLine(2 * CABLE, true);
    untilSheSignals(w);
    const before = run(w, blind, has("SignalSeen"));
    expect(of(before, "Inquiry")).toEqual([]); // the hands were under a minute bending it on: too soon for the warning of a blind place
    const asked = run(w, blind, has("Inquiry"));
    const h = hoistsOf(boat(w))[0]!;
    expect(legible(w, boat(w), ours(w), GLASS)).toMatchObject({ ok: false, why: "edge-on" });
    const q = of(asked, "Inquiry")[0]!;
    expect(q.data).toMatchObject({ kind: "signal-unread", role: "signal-midshipman", nature: "objective" });
    expect((q.data!.facts as Record<string, string>).why).toBe("edge-on");
    expect(q.data!.proposal).toEqual({ kind: "keep-station", target: boat(w).id, name: "the cutter", mode: "station", at: { astern: 2 * CABLE } });
    expect(words(q, w)).toBe("Signal midshipman: The cutter has made a signal, sir, but I cannot make it out: her flags blow straight toward us. Shall we take station astern of her, sir?");
    expect(q.significance).toBe(2);
    expect(hoistsOf(ours(w))).toEqual([]);
    expect(of(asked, "SignalRead")).toEqual([]);
    // Said once for that hoist.
    const more = run(w, blind, forSeconds(w, 20));
    expect(of(more, "Inquiry")).toEqual([]);
    expect(of(more, "Remark")).toEqual([]);
    expect(h.down).toBeUndefined();
    // The angle comes right while it still flies: he reads it then, and says it is late. The question is dropped.
    const late = run(w, off(180, 2 * CABLE), has("SignalRead"), 5);
    const report = of(late, "SignalRead")[0]!;
    expect(report.data).toMatchObject({ late: true });
    expect(words(report, w)).toMatch(/^Signal midshipman: I have the cutter's signal now, sir: number \d\d, alter course in succession, \w+ points to (starboard|larboard)\. Answered, though late\.$/);
    expect(hoistsOf(ours(w))).toHaveLength(1);
    expect(w.officers.inquiry).toBeNull();
  });

  it("yes to his question gives the order: the master takes station astern of her", () => {
    const w = away();
    untilSheSignals(w);
    run(w, inLine(2 * CABLE, true), has("Inquiry"));
    const spec = answerInquiry(w, true)!;
    expect(spec).toMatchObject({ kind: "keep-station", at: { astern: 2 * CABLE } });
    issueOrder(w, spec);
    expect(ours(w).crew.station).toMatchObject({ vessel: boat(w).id, at: { astern: 2 * CABLE } });
  });

  it("up the line of her flags they blow straight away from us, and he says that", () => {
    const w = away();
    untilSheSignals(w);
    const q = of(run(w, inLine(2 * CABLE, false), has("Inquiry")), "Inquiry")[0]!;
    expect(q.data!.kind).toBe("signal-unread");
    expect(words(q, w)).toBe("Signal midshipman: The cutter has made a signal, sir, but I cannot make it out: her flags blow straight away from us. Shall we take station astern of her, sir?");
  });

  it("never read, he reports the executive as of a signal he could not make out", () => {
    const w = away();
    untilSheSignals(w);
    const all = run(w, inLine(2 * CABLE, true), has("SignalExecuted"));
    expect(words(of(all, "SignalExecuted")[0]!, w)).toBe("Signal midshipman: The cutter has hauled down her preparative, sir: she carries out a signal I never made out.");
    expect(of(all, "SignalRead")).toEqual([]);
    expect(of(all, "Inquiry")).toHaveLength(1);
    // When her signal comes down the matter is over.
    run(w, inLine(2 * CABLE, true), () => hoistsOf(boat(w))[0]!.down !== undefined, 60);
    sail(w, 1);
    expect(w.officers.findings.filter((f) => f.kind === "signal-unread")).toEqual([]);
  });

  it("too far off for the glass: he proposes to close her", () => {
    const w = away();
    untilSheSignals(w);
    const far = off(180, 1.5 * NAUTICAL_MILE);
    const q = of(run(w, far, has("Inquiry")), "Inquiry")[0]!;
    expect(q.data!.kind).toBe("signal-unread");
    expect((q.data!.facts as Record<string, string>).why).toBe("too-far");
    expect(q.data!.proposal).toEqual({ kind: "keep-station", target: boat(w).id, name: "the cutter", mode: "station", at: { astern: 2 * CABLE } });
    expect(words(q, w)).toBe("Signal midshipman: The cutter has made a signal, sir, but I cannot make it out: she is too far off for my glass. Shall we close her, sir?");
  });

  it("too far off with the master already ordered to his station on her: he has nothing to propose, and only says so", () => {
    const w = away();
    issueOrder(w, { kind: "keep-station", target: boat(w).id, name: "the cutter", mode: "station", at: { astern: 2 * CABLE } });
    untilSheSignals(w);
    const all = run(w, off(180, 1.5 * NAUTICAL_MILE), has("Remark"));
    const r = of(all, "Remark").find((e) => e.data!.kind === "signal-unread")!;
    expect(words(r, w)).toBe("Signal midshipman: The cutter has made a signal, sir, but I cannot make it out: she is too far off for my glass.");
    expect(of(all, "Inquiry")).toEqual([]);
  });
});

describe("lying where her signals could not be read", () => {
  it("after a minute there with nothing flying, he warns the captain, with the reason and the remedy; once for that spell", () => {
    const w = away();
    const from = w.t;
    const asked = run(w, inLine(2 * CABLE, false), has("Inquiry"), 120);
    expect(hoistsOf(boat(w))).toEqual([]);
    expect(w.t - from).toBeGreaterThanOrEqual(60);
    expect(w.t - from).toBeLessThan(75);
    const q = of(asked, "Inquiry")[0]!;
    expect(q.data).toMatchObject({ kind: "signals-blind", role: "signal-midshipman", nature: "objective" });
    expect(words(q, w)).toBe("Signal midshipman: Should the cutter signal now, sir, I could not read it: her flags blow straight away from us. Shall we take station astern of her, sir?");
    answerInquiry(w, false);
    const more = run(w, inLine(2 * CABLE, false), forSeconds(w, 30));
    expect(of(more, "Inquiry")).toEqual([]);
    expect(of(more, "Remark")).toEqual([]);
  });

  it("the warning is dropped when she lies where she can read again", () => {
    const w = away();
    run(w, inLine(2 * CABLE, false), has("Inquiry"), 120);
    expect(w.officers.inquiry?.kind).toBe("signals-blind");
    run(w, off(180, 2 * CABLE), forSeconds(w, 2));
    expect(w.officers.inquiry).toBeNull();
    expect(w.officers.findings.filter((f) => f.kind === "signals-blind")).toEqual([]);
  });

  it("no warning while she can be read, nor once her course is run", () => {
    const w = away();
    const all = run(w, off(180, 2 * CABLE), () => officerOf(w)!.duty === "lying-to", 2 * 3600);
    expect(of(all, "Inquiry")).toEqual([]);
    const after = run(w, inLine(2 * CABLE, false), forSeconds(w, 180));
    expect(of(after, "Inquiry").filter((e) => e.data!.kind === "signals-blind")).toEqual([]);
  });
});

describe("the captain's own signals: answer it, and repeat (G4)", () => {
  it("answer it: the pendant goes up for a signal the midshipman cannot read, and she turns at her point", () => {
    const w = away();
    expect(answerOrder(w)).toEqual({ ok: false, why: "none" });
    untilSheSignals(w);
    const blind = inLine(2 * CABLE, true);
    run(w, blind, () => hoistsFlying(boat(w), w.t).length === 1);
    const h = hoistsOf(boat(w))[0]!;
    expect(answerOrder(w)).toEqual({ ok: true });
    expect(hoistsOf(ours(w))).toEqual([expect.objectContaining({ kind: "answer", place: "mizzen-topgallant", answers: { vessel: boat(w).id, serial: h.serial } })]);
    expect(answerOrder(w)).toEqual({ ok: false, why: "answered" });
    const o = officerOf(w)!;
    run(w, blind, () => o.reached !== undefined);
    const reached = w.t;
    run(w, blind, () => h.executed !== undefined, 20);
    expect(h.executed! - reached).toBeLessThan(21); // no minute's standing on: only until our pendant is close up
    expect(hoistsOf(ours(w))).toHaveLength(1); // the midshipman sends no second pendant up
  });

  it("repeat: the interrogative goes up; seeing it she hauls her signal down and makes it again, and her minute begins again", () => {
    const w = away();
    expect(askRepeat(w)).toEqual({ ok: false, why: "no signal" });
    untilSheSignals(w);
    const blind = inLine(2 * CABLE, true);
    run(w, blind, () => hoistsFlying(boat(w), w.t).length === 1);
    const first = hoistsOf(boat(w))[0]!;
    expect(askRepeat(w)).toEqual({ ok: true });
    const ask = hoistsOf(ours(w))[0]!;
    expect(ask).toMatchObject({ kind: "interrogative", flags: ["interrogative"], place: "mizzen-topgallant" });
    expect(ask.up - w.t).toBeGreaterThanOrEqual(10);
    expect(ask.up - w.t).toBeLessThanOrEqual(20);
    expect(askRepeat(w)).toEqual({ ok: false, why: "flying" });
    // She sees it 5 to 20 s after it flies and has read it 10 to 30 s later: her signal comes down and goes up again.
    run(w, blind, () => hoistsOf(boat(w)).length === 2, 120);
    expect(w.t - ask.up).toBeGreaterThanOrEqual(15);
    expect(w.t - ask.up).toBeLessThanOrEqual(50.5);
    const again = hoistsOf(boat(w))[1]!;
    expect(w.t - first.down!).toBeLessThanOrEqual(0.5);
    expect(again).toMatchObject({ kind: "signal", number: first.number, preparative: true, repeat: true });
    expect(officerOf(w)!.signal).toBe(again.serial);
    // Our interrogative comes down when her repeat flies.
    run(w, blind, () => again.up <= w.t, 61);
    sail(w, 1);
    expect(ask.down).toBeDefined();
    // Still unread and unanswered, she stands on a minute from when the repeat flew, then turns.
    run(w, inLine(2 * CABLE, true), () => again.executed !== undefined, 120);
    expect(again.executed! - again.up).toBeGreaterThanOrEqual(60);
    expect(again.executed! - again.up).toBeLessThan(62);
    expect(officerOf(w)!.leg).toBe(1);
  });

  it("she repeats a signal once for each turn: asked again, she stands on and turns", () => {
    const w = away();
    untilSheSignals(w);
    const blind = inLine(2 * CABLE, true);
    run(w, blind, () => hoistsFlying(boat(w), w.t).length === 1);
    askRepeat(w);
    run(w, blind, () => hoistsOf(boat(w)).length === 2 && hoistsOf(boat(w))[1]!.up <= w.t, 180);
    sail(w, 2); // our interrogative comes down
    expect(askRepeat(w)).toEqual({ ok: true });
    run(w, blind, () => officerOf(w)!.leg === 1, 180);
    expect(hoistsOf(boat(w)).filter((h) => h.kind === "signal")).toHaveLength(2);
  });

  it("repeat after she has turned: she makes her last signal again without the preparative, and the midshipman reads it as a repeat", () => {
    const w = away();
    const astern = off(180, 2 * CABLE);
    run(w, astern, () => officerOf(w)!.leg === 1);
    run(w, astern, () => hoistsOf(boat(w))[0]!.down !== undefined, 60);
    const first = hoistsOf(boat(w))[0]!;
    expect(askRepeat(w)).toEqual({ ok: true });
    const all = run(w, astern, (ev) => ev.some((e) => e.type === "SignalRead"), 240);
    const again = hoistsOf(boat(w))[1]!;
    expect(again).toMatchObject({ number: first.number, preparative: false, repeat: true });
    expect(again.executed).toBeUndefined();
    const report = of(all, "SignalRead")[0]!;
    expect(report.data).toMatchObject({ number: first.number, repeat: true, late: false });
    expect(words(report, w)).toMatch(/^Signal midshipman: The cutter repeats her signal, sir: number \d\d, alter course in succession, \w+ points to (starboard|larboard)\. I have answered it\.$/);
    // Answered, it comes down; nothing is said of an executive, for she has turned already.
    const after = run(w, astern, () => again.down !== undefined, 60);
    expect(of([...all, ...after], "SignalExecuted")).toEqual([]);
    expect(officerOf(w)!.leg).toBe(1);
  });

  it("with no boat away there is nobody to ask", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90 });
    expect(askRepeat(w)).toEqual({ ok: false, why: "not away" });
    expect(answerOrder(w)).toEqual({ ok: false, why: "none" });
  });
});
