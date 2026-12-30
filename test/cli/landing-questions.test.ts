/**
 * The landing in an ordinary player's words (T218): what is asked of us, the light, the passengers, whether we are
 * seen, how long; "take us closer in", "wait for the light", "get us out of here". Half of 84 such lines got a wrong
 * answer or none (docs/review/landing-words.md).
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { alertsOf, createSession, execute, interruptPrompt, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";
import { knownPoint, reckonedOf } from "../../src/orders/dead-reckoning.ts";

const off = (y?: number): Session => {
  const s = createSession(landingLevel(1, 29), { scenario: "landing", seed: 1, autoPause: "normal" });
  const v = ours(s.clock.world);
  if (y !== undefined) {
    v.ship.x = 0; v.ship.y = y;
    const r = s.clock.world.reckoned!;
    r.x = 0; r.y = y;
  }
  return s;
};
const say = (s: Session, line: string) => execute(s, line).join("\n");
const world = (s: Session) => s.clock.world;

describe("what is asked of us", () => {
  it.each(["what do I need to do here?", "what are my orders?", "what's our mission?", "what next?", "what now?", "is there anything else to do?", "what am I supposed to do?", "mission complete"])("%s", (line) => {
    const a = say(off(), line);
    expect(a).toMatch(/lieutenant/i);
    expect(a).toMatch(/cove/);
    expect(a).toMatch(/darken/);
  });
  it("with the passengers ashore and the boat back: to sea", () => {
    const s = off(1400), w = world(s), p = w.shoreParties![0]!;
    p.where = "ashore"; p.place = "cove"; w.service!.ended = "landed";
    expect(say(s, "what now?")).toMatch(/passengers are ashore.*stand out to sea/s);
  });
});

describe("the friends' light", () => {
  it.each(["what time will we see the light?", "when do they signal?", "what signal are we looking for?", "any sign of the light?", "keep a lookout for the light", "where will the light be?", "do you see the light?"])("%s", (line) => {
    const a = say(off(1400), line);
    expect(a).toMatch(/three flashes/i);
    expect(a).toMatch(/half past five/);
  });
  it("answered: they know we are here", () => {
    const s = off(1400), l = world(s).lanterns![0]!;
    l.watch = { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: world(s).t };
    expect(say(s, "did they see our light?")).toMatch(/not answered/);
    l.answered = world(s).t;
    expect(say(s, "did they see our light?")).toMatch(/^.*they've seen our answer/m);
  });
  it("the watch's report of it stops the clock: the order that answers it is put first, and once answered no more", () => {
    const s = off(1400), l = world(s).lanterns![0]!;
    s.clock.paused = true; s.clock.interrupt = { t: world(s).t, type: "ShoreLight", significance: 3, data: {} };
    expect(interruptPrompt(s)).not.toMatch(/answer the light/);
    l.watch = { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: world(s).t };
    expect(interruptPrompt(s)).toMatch(/\(answer the light; resume/);
    expect(alertsOf(s).find((x) => x.kind === "orders")!.answers[0]).toBe("answer the light");
    l.answered = world(s).t;
    expect(interruptPrompt(s)).not.toMatch(/answer the light/);
    expect(alertsOf(s).find((x) => x.kind === "orders")!.answers).not.toContain("answer the light");
  });
  it("a ship at anchor or aground has no course to stay", () => {
    const s = off(1400), v = ours(world(s));
    expect(interruptPrompt(s)).toMatch(/to stay the course/);
    v.ship.aground = { since: world(s).t } as never;
    expect(interruptPrompt(s)).toMatch(/\(resume(?: or next)? to lie as we are; belay/);
  });
});

describe("the passengers", () => {
  it.each(["where are the passengers?", "who is going ashore?", "get the passengers ready", "tell the passengers to get ready", "who commands the boat?", "what about the gold?", "how long will it take them to get to shore?", "are the passengers ashore?", "did they land safely?"])("%s: aboard yet", (line) => {
    const a = say(off(1400), line);
    expect(a).toMatch(/the count/);
    expect(a).toMatch(/cutter/);
    expect(a).toMatch(/aboard|below/);
  });
  it("ashore, and what the boat brought back of them", () => {
    const s = off(1400), p = world(s).shoreParties![0]!;
    p.where = "ashore"; p.place = "cove"; p.met = true; world(s).service!.ended = "landed";
    expect(say(s, "are the passengers ashore?")).toMatch(/ashore at the cove.*friends/s);
  });
});

describe("whether we are seen", () => {
  it.each(["can they see us from the shore?", "are we hidden?", "is anyone watching us?", "can we be seen?"])("%s", (line) => {
    const s = off(1400);
    expect(say(s, line)).toMatch(/daylight/);
  });
  it("in the dark: her lights, then nothing to show her", () => {
    const s = off(1400);
    for (let i = 0; i < 30 && !world(s).sky?.dark; i++) say(s, "wait 10");
    expect(say(s, "are we hidden?")).toMatch(/lights.*darken ship/s);
    say(s, "darken ship");
    expect(say(s, "are we hidden?")).toMatch(/darkened/);
  }, 60_000);
});

describe("standing in", () => {
  it.each(["take us in closer to the beach", "get closer to the shore", "take us to the cove", "sail to the landing place", "go towards the land", "take us in", "stand in"])("%s", (line) => {
    expect(say(off(), line)).toMatch(/Make for the cove|the cove.*aye aye/i);
  });
  it("off it already: nearer by half", () => {
    const s = off(2700);
    knownPoint(world(s), 100, { kind: "fix" }); // a fix: he knows where she is
    expect(say(s, "can we get closer in?")).toMatch(/(?:cables|mile) north.* of the cove, aye aye/);
    expect(ours(world(s)).order?.spec.kind).toBe("make-for");
  });
  it("as near as the master will take her: he says so", () => {
    expect(say(off(2700), "take us in closer")).toMatch(/not swear to her place/);
    expect(say(off(-200), "move in closer")).toMatch(/no nearer|as near/);
  });
  it("how close can we get?", () => expect(say(off(1400), "how close can we get?")).toMatch(/cable/));
  it("how long until we get there?", () => {
    const s = off();
    expect(say(s, "how long until we get there?")).toMatch(/make for the cove|steering for nowhere|not making for/i);
    say(s, "make for the cove"); say(s, "wait 5");
    expect(say(s, "how long until we get there?")).toMatch(/minutes|hour/);
  });
  it.each(["how far out are we?", "how far off are we?"])("%s", (line) => expect(say(off(), line)).toMatch(/The cove bears/));
  it("is it safe to land tonight?", () => expect(say(off(1400), "is it safe to land tonight?")).toMatch(/surf|too far off/i));
});

describe("waiting", () => {
  // The officers' first questions on the coast answered, the wait goes on. The tide runs along this shore since T224: hove to
  // she is a mile and a half to the eastward in the hour, so to wait here she anchors, as the master offers.
  const lie = (s: Session, line: string): string => {
    let a = say(s, line);
    for (let i = 0; i < 8 && world(s).officers.inquiry; i++) a += say(s, /anchor-to-wait|cables-unbent/.test(world(s).officers.inquiry!.kind) ? "yes" : "no");
    return a;
  };
  it.each(["wait for the light", "wait for the signal", "stop here and wait for the light", "wait until we see the light"])("%s: hove to, and on till it shows", (line) => {
    const s = off(1400);
    say(s, "steer north");
    let a = lie(s, line);
    // His reckoning put right by the lead stops the clock on the way; told again, he goes on watching.
    for (let i = 0; i < 6 && world(s).lanterns![0]!.watch?.reported === undefined; i++) a += lie(s, line);
    expect(a).toMatch(/heave to/i);
    expect(world(s).lanterns![0]!.watch?.reported).toBe(3);
  }, 60_000);
  it("wait until dark", () => {
    const s = off(3000);
    lie(s, "wait until dark");
    expect(world(s).sky?.dark).toBe(true);
  }, 60_000);
  it("wait here until 4:30", () => {
    const s = off(3000), t = world(s).t;
    lie(s, "wait here until 16:30");
    expect(world(s).t - t).toBeGreaterThan(20 * 60);
  }, 60_000);
});

describe("to sea", () => {
  it.each(["go back out to sea", "get us out of here", "sail away from the coast", "head for home", "we're done, stand out", "back to Jersey", "take us home", "let's go home", "take us out"])("%s", (line) => {
    expect(say(off(1400), line)).toMatch(/aye aye/i);
    const s = off(1400);
    say(s, line);
    expect(ours(world(s)).order?.spec).toMatchObject({ kind: "steer", seaward: true });
  });
});

describe("the boat", () => {
  it.each(["flash them back", "signal them back", "flash back"])("%s", (line) => {
    const s = off(1400), l = world(s).lanterns![0]!;
    l.watch = { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: world(s).t };
    expect(say(s, line)).toMatch(/one light|a light/i);
  });
  it.each(["Mr Lisle, take them in", "take them in"])("%s", (line) => {
    const s = off(1400);
    world(s).lanterns![0]!.answered = world(s).t;
    expect(say(s, line)).toMatch(/Land the passengers at the cove, aye aye, sir/);
  });
  // Down into her is not yet away in her (the user, 2026-12-29; seats.ts).
  it.each(["get the count and the others into the boat", "get them into the boat", "load the cutter"])("%s", (line) => {
    const s = off(1400);
    say(s, "heave to"); say(s, "hoist out the cutter");
    expect(say(s, line)).toMatch(/The four into the cutter, aye aye, sir.*She'll shove off as soon as/);
  });
  it("the light not seen: he asks again each time the passengers are ordered in, till he is told to send them", () => {
    const s = off(1400);
    expect(say(s, "send the passengers in")).toMatch(/Shall we wait for it/);
    say(s, "darken ship");
    say(s, "heave to");
    expect(say(s, "send the passengers in")).toMatch(/Shall we wait for it/);
    expect(say(s, "send her in")).toMatch(/Land the passengers at the cove, aye aye/);
  });
  it("tow the cutter, said while she is hoisted out", () => {
    const s = off(1400);
    say(s, "heave to"); say(s, "hoist out the cutter");
    expect(say(s, "tow the cutter")).toMatch(/astern/);
  });
  it("the passengers ordered into a boat in tow: she is hauled up and goes", () => {
    const s = off(1400);
    world(s).lanterns![0]!.answered = world(s).t;
    say(s, "heave to"); say(s, "hoist out the cutter and tow her astern");
    for (let i = 0; i < 20; i++) say(s, "wait 1");
    expect(say(s, "land the passengers in the cutter")).toMatch(/haul the cutter up alongside.*Land the passengers|Land the passengers.*haul/s);
    for (let i = 0; i < 25 && world(s).shoreParties![0]!.where === "ship"; i++) say(s, "wait 1");
    expect(world(s).shoreParties![0]!.where).toBe("boat");
  }, 60_000);
});

describe("the work done", () => {
  it("the first lieutenant asks to stand out, once she has lain a while", () => {
    const s = off(1400), w = world(s), p = w.shoreParties![0]!;
    p.where = "ashore"; p.place = "cove"; w.service!.ended = "landed";
    say(s, "heave to");
    let heard = "";
    for (let i = 0; i < 9; i++) heard += say(s, "wait 6");
    expect(heard).toMatch(/passengers are ashore.*stand out to sea/s);
  }, 60_000);
});

it("reads where she is reckoned, not where she is", () => { const s = off(1400); expect(reckonedOf(world(s)).y).toBeCloseTo(1400, 0); });

describe("a night gone wrong", () => {
  it("fast ashore at daybreak, the night ends", () => {
    const s = off(1400), w = world(s);
    ours(w).ship.aground = { at: "forefoot", bottom: "rock" } as never;
    w.service!.ended = "not-landed";
    expect(say(s, "come back tomorrow")).toMatch(/night is over: the landing was not made, and she lies fast ashore/);
    expect(s.dayEnded).toBe(true);
  });
});

describe("dark, and her lights showing", () => {
  it("the first lieutenant asks, and yes darkens her", () => {
    const s = off();
    say(s, "wait until dark");
    for (let i = 0; i < 12 && world(s).officers.inquiry?.kind !== "lights-showing"; i++) say(s, world(s).officers.inquiry ? "no" : "wait until 5:30");
    expect(world(s).officers.inquiry?.kind).toBe("lights-showing");
    expect(say(s, "yes")).toMatch(/Darken ship, aye aye, sir/);
    expect(ours(world(s)).lights).toBe("darkened");
  }, 60_000);
});

describe("the hour, the weather and the sea's words", () => {
  it.each([["what time is it?", /four o'clock in the afternoon/], ["what's the weather like?", /wind's west, sir, a light breeze|wind's west, sir, a gentle breeze/], ["what is a cable?", /tenth of a nautical mile/],
    ["what does the offing mean?", /safe way off the land/], ["where is Mr Lisle?", /cutter/], ["is she safe here?", /cast|fathoms|water/]] as const)("%s", (line, answer) => {
    expect(say(off(), line)).toMatch(answer);
  });
});
