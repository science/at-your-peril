/** What a captain says to an officer in his own words, played on the page on 2026-12-29 (docs/review/mission-2-rehearsal.md): a yes with an order after it, "do that then" to advice, and "on deck" typed in the cabin the night begins in. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const begun = () => {
  const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
  const say = (l: string) => execute(s, l).join(" ").replace(/\s+/g, " ");
  return { w, s, say };
};

describe("advice followed", () => {
  it.each(["Yes, do that then.", "Do that.", "All right, let's do as he says.", "do what the master advises, please", "Do that, and let's not dawdle.", "Do that then, and quick about it"])("%s", (words) => {
    const { w, say } = begun(); say("lay off the entry for me"); say("resume"); say("wait 1");
    expect(say("what would you advise?")).toContain("(full and by on the larboard tack)");
    expect(say(words)).toMatch(/full and by/i); expect(ours(w).order?.spec.kind).toBe("full-and-by");
  });
  it("what he was told with the clock running is done, and the prompt after it is no advice", () => {
    const { w, say } = begun(); say("lay off the entry for me"); say("make for the entry"); let told = "";
    for (let i = 0; i < 6 && !/\(full and by on the larboard tack\)/.test(told); i++) told = say("next");
    expect(told).toMatch(/\(full and by on the larboard tack\).*Your orders, sir\?/);
    say("Do as he says, Mr Penhallow"); expect(ours(w).order?.spec).toMatchObject({ kind: "full-and-by", tack: "larboard" });
  });
  it("with nothing advised, it is not guessed at", () => { const { say } = begun(); say("lay off the entry for me"); say("make for the entry"); say("wait 6"); expect(say("do that then")).toMatch(/understand/); });
});

describe("a yes with an order after it", () => {
  const asked = () => {
    const g = begun(); g.say("lay off the entry for me"); g.say("resume"); g.say("wait 1");
g.w.officers.inquiry = { kind: "lights-showing", role: "first-lieutenant", nature: "objective", facts: {}, proposal: { kind: "lights", show: "darkened" }, at: g.w.t, matter: "asked", offered: true } as never;
    return g;
  };
  it("carries out both, and drops neither", () => {
    const { w, say } = asked();
    expect(say("Yes, and set topsails.")).toMatch(/first lieutenant: un.*topsails/i); expect(w.officers.inquiry?.kind).not.toBe("lights-showing");
    expect(ours(w).sailOrder?.spec).toMatchObject({ kind: "make-sail", preset: "topsails" });
  });
  it("says so when the second is not understood", () => { const { w, say } = asked(); expect(say("Yes. And give the cook my compliments on the pudding.")).toMatch(/understand/); expect(w.officers.inquiry?.kind).not.toBe("lights-showing"); });
  it("nor a question with it", () => { const { w, say } = asked(); expect(say("Yes, darken her, and what have we got till the tide turns, by the way?")).toMatch(/understand|tide|water/); expect(w.officers.inquiry?.kind).not.toBe("lights-showing"); });
  it("nor the sentence after a yes that only Jev can read", () => { const { say } = asked(); expect(say("Yes, never a glimmer aboard. And set topsails.")).toMatch(/un.*topsails/i); });
  it("a yes that only enlarges on itself is one yes", () => { const { w, say } = asked(); expect(say("Yes, please do that, that's a good idea.")).not.toMatch(/understand/); expect(w.officers.inquiry?.kind).not.toBe("lights-showing"); });
});

describe("on deck, said in the cabin the night begins in", () => {
  it.each(["on deck", "I'm going up on deck.", "Let's go up on deck, I want to see it for myself.", "go on deck", "Right, up on deck with me then", "Up we go on deck, then."])("%s", (words) => {
    const { s, say } = begun(); say("lay off the entry for me"); expect(s.clock.paused).toBe(true);
    say(words); expect(s.clock.paused).toBe(false);
  });
});

describe("two questions in one breath, and a question with an order", () => {
  it("each is answered in its turn", () => {
    const { say } = begun(); say("lay off the entry for me"); say("resume"); say("wait 1");
    const two = say("What now then, pilot? Have we missed the tide?");
    expect(two).not.toMatch(/One thing at a time/); expect(two).toMatch(/water on the bar|enough from/);
    const both = say("Set the topsails. How far is it to the entry?");
    expect(both).toMatch(/topsails/i); expect(both).toMatch(/entry/); expect(both).not.toMatch(/One thing/);
  });
});

describe("a course, and more said after it that nobody can make out", () => {
  it("the course is taken, and what was not understood is told", () => {
    const { w, say } = begun(); say("lay off the entry for me"); say("resume"); say("wait 1");
    const said = say("North northwest, good God, that was close. Was that a seal?");
    expect(said).toMatch(/Aye aye/); expect(said).toMatch(/understand/); expect(ours(w).order?.spec).toMatchObject({ kind: "steer", heading: 337.5 });
  });
  it("but not where the rest may take it back", () => {
    const { w, say } = begun(); say("lay off the entry for me"); say("resume"); say("wait 1"); const was = ours(w).order;
    for (const line of ["North northwest, no, I mean west by north, whatever he said", "North, unless the pudding is burnt"]) { say(line); expect(ours(w).order, line).toBe(was); }
  });
});

describe("a yes to what the first lieutenant has proposed, with more after it", () => {
  const proposed = () => { const b = begun(); b.w.officers.inquiry = null; b.w.levelOrders!.proposed = { words: "Shall we hoist out the cutter and send the passengers in? (hoist out the cutter)", t: b.w.t }; return b; };
  it.each(["Yes, over the side with her, and Mr Lisle's to take care of the old priest", "Yes, and let the purser weep over his candles"])("%s: the yes is done", (line) => {
    expect(proposed().say(line)).not.toMatch(/boarders|One thing/); expect(proposed().say(line)).toMatch(/cutter|sway/i);
  });
  it("but not a yes that is put off", () => expect(proposed().say("Yes, when the purser has done weeping")).not.toMatch(/Out cutter|hoist/i));
});
