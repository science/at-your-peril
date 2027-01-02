/**
 * The captain who means to lie outside the sands and leave it to the boats (docs/review/mission-2-whole.md, 3 and 4; the user, 2026-12-28: "playing it safe isn't
 * terrible"): he has an order for it, she is anchored where she floats at low water, he is told once what he gives up, and nobody asks him again to go in.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { draughtOf } from "../../src/orders/lighten.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { anchorValues } from "../../src/command/deck-lexicon.ts";
import { contextFor } from "../../src/command/context.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { layOffEntry } from "../../src/orders/channel-entry.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Nearly stopped so far along the line. */
const put = (along: number, t: number, off = 0): World => {
  const w = start(), me = ours(w); Object.assign(me.ship, onTheLine(along, off), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; w.t = t; w.landWatch = { lastSeen: t, bearing: 185 }; delete w.reckoned; return w;
};
/** Water under her keel where she lies, at the bottom of the tide (m). */
const atLow = (w: World) => { let least = Infinity; for (let t = w.t; t < w.t + 13 * 3600; t += 600) least = Math.min(least, depthAt(w, ours(w).ship, t)); return least - draughtOf(ours(w)); };
/** Run till her anchor holds, or for two hours, saying yes to nothing. */
const till = (s: Session, done: (w: World) => boolean, turns = 40) => { let all = ""; for (let i = 0; i < turns && !done(s.clock.world); i++) all += `${say(s, "wait 5")}\n`; return all; };
/** Under plain sail on the starboard tack, seven cables or so from the entry. */
const beating = (t: number): World => { const w = start(); Object.assign(ours(w).ship, onTheLine(-2950, 500), { heading: 200, u: 2.3 }); ours(w).crew.helm.order = { kind: "course", heading: 200 }; w.t = t; w.landWatch = { lastSeen: t, bearing: 185 }; delete w.reckoned; return w; };
const GO_IN = /stand in for the entry|make for the entry|Shall we weigh|come back to (?:it|the entry) then/;

describe("\"anchor outside the sands and send the boats in\"", () => {
  it("the master takes her there and anchors her where she floats at low water; what he gives up is said once; and nobody has him stand off, stand in or weigh", () => {
    const w = beating(at(15, 40)), s = session(w), first = say(s, "anchor outside the sands and send the boats in");
    expect(first).toMatch(/outside the sands/); expect(first).toMatch(/fathoms/); expect(first).toMatch(/one load of the soldiers.*one trip and no more.*The rest are left/); expect(first).not.toMatch(/tomorrow|another night/);
    const said = till(s, (x) => !!ours(x).crew.moored && !ours(x).comingTo);
    expect(ours(w).crew.moored).toBeTruthy(); expect(atLow(w)).toBeGreaterThan(1.2); expect(byTheLine(ours(w).ship).along).toBeGreaterThan(-3200);
    expect(said).not.toMatch(GO_IN); expect(said).not.toMatch(/They're opening|helm is yours/);
    const rest = till(s, (x) => x.t > at(16, 45)); w.t = at(17, 28); till(s, (x) => x.lanterns![0]!.watch?.reported !== undefined);
    expect(rest).not.toMatch(GO_IN);
    expect(levelStep(w)!.remind).toMatch(/Shall we send them both\? \(answer with one light/); expect(levelStep(w)!.remind).not.toMatch(/tomorrow|make for the entry/);
    expect(say(s, "what do I do now?")).not.toMatch(/pilot's marks/);
  });
  it("there already, he is taken at his word; and from the pool he is told how she must go", () => {
    const s = session(put(-2350, at(15, 50))); say(s, "let go the anchor"); say(s, "wait 5");
    expect(say(s, "anchor outside the sands")).toMatch(/lies outside|lies there/); expect(s.clock.world.channel!.outside).toBe("lies");
    const p = session(put(0, at(16, 50))); say(p, "let go the anchor"); expect(say(p, "anchor outside the sands")).toMatch(/inside the sands/);
  });
  it("on a sea with no such sands, it is said", () => {
    const w = start(); delete w.channel; expect(say(session(w), "anchor outside the sands")).toMatch(/no sands/);
  });
  it("his mind changed, he makes for the entry, and the pilot has the way in again", () => {
    const s = session(put(-3300, at(15, 50))); say(s, "anchor outside the sands"); say(s, "make for the entry");
    expect(s.clock.world.channel!.outside).toBeUndefined(); expect(say(s, "what do I do now?")).toMatch(/pilot's marks/);
  });
});

describe("anchored outside by his own order, with nothing said of why", () => {
  const down = () => { const w = put(-2350, at(15, 40)), s = session(w); say(s, "let go the anchor"); let said = ""; for (let i = 0; i < 6 && w.officers.inquiry?.kind !== "lie-outside"; i++) said += say(s, "wait 2"); return { w, s, said }; };
  it("the first lieutenant asks once which he means, and says what he would give up", () => {
    const { w, s, said } = down();
    expect(said).toMatch(/first lieutenant: .*boats.*one load of the soldiers.*lie here/s); expect(alertsOf(s)[0]!.answers).toEqual(["lie here", "wait for the water"]); expect(w.officers.inquiry!.role).toBe("first-lieutenant");
  });
  it("he means to lie there: nobody asks him to weigh, for the pilot's reasons or the first lieutenant's", () => {
    const { w, s } = down(); expect(say(s, "lie here")).toMatch(/aye/i);
    const said = till(s, (x) => x.t > at(16, 40)); expect(said).not.toMatch(GO_IN); expect(w.channel!.outside).toBe("lies");
    expect(levelStep(w)!.aim).not.toMatch(/Weigh/);
  });
  it("he waits for the water: the pilot says when to weigh; and told no, he is taken at his word", () => {
    const { w, s } = down(); say(s, "wait for the water");
    const said = till(s, (x) => x.officers.inquiry?.kind === "bar-water"); expect(said).toMatch(/Shall we weigh, and stand in/);
    say(s, "no"); expect(w.channel!.outside).toBe("lies");
    expect(till(s, (x) => x.t > at(16, 40))).not.toMatch(GO_IN);
  });
});

describe("the anchor ordered down where the ebb would leave her", () => {
  it("the master says when she would sit down, and asks to lie farther out; yes, and she floats all night", () => {
    const w = put(-1900, at(16, 5)), s = session(w), said = say(s, "let go the anchor");
    expect(said).toMatch(/master: .*(?:nine|ten|eleven)(?: o'clock)? in the evening.*farther out.*fathoms/s); expect(ours(w).crew.moored).toBeFalsy();
    say(s, "yes"); till(s, (x) => !!ours(x).crew.moored && !ours(x).comingTo);
    expect(ours(w).crew.moored).toBeTruthy(); expect(atLow(w)).toBeGreaterThan(1.2);
  });
  it("no, and it is let go there; and in good water he asks nothing", () => {
    const w = put(-1900, at(16, 5)), s = session(w); say(s, "let go the anchor"); say(s, "no"); say(s, "wait 1"); expect(ours(w).crew.moored).toBeTruthy();
    const d = session(put(-2350, at(16, 5))); say(d, "let go the anchor"); say(d, "wait 1"); expect(ours(d.clock.world).crew.moored).toBeTruthy();
  });
  it("\"anchor off the entry\" from the offing: she is brought up in water that floats her, and is not handed over standing in", () => {
    const w = beating(at(15, 40)), s = session(w); say(s, "anchor off the entry");
    const said = till(s, (x) => !!ours(x).crew.moored && !ours(x).comingTo);
    expect(ours(w).crew.moored).toBeTruthy(); expect(atLow(w)).toBeGreaterThan(1.2); expect(said).not.toMatch(/helm is yours|Stand off to windward|put her about/);
  });
});

describe("his order given before the light's end can be told", () => {
  it("no hour is given that nobody knows", () => { const w = start(); expect(say(session(w), "anchor outside the sands")).toMatch(/till the light goes|till .* in the afternoon/); });
});

it("Jev's verb for coming to an anchor has \"outside\" read from the words", () => {
  const ctx = contextFor(start());
  expect(anchorValues("come-to", "bring up outside the bar, the cutter can do the rest", ctx)).toEqual({ kind: "anchor", what: "come-to", outside: true });
  expect(anchorValues("come-to", "bring up in 9 fathoms", ctx)).toEqual({ kind: "anchor", what: "come-to", fathoms: 9 });
});

it("the four landed and the soldiers on the beach yet, \"next\" again does not say that there is nothing to wait for", () => {
  const w = put(-2350, at(18, 20)), s = session(w); ours(w).lights = "darkened"; w.service!.ended = "landed"; w.channel!.outside = "lies";
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
  say(s, "let go the anchor"); say(s, "wait 5"); w.officers.inquiry = null;
  const said = [1, 2, 3].map(() => say(s, "next")).join("\n");
  expect(said).toMatch(/water yet for the boats.*send the cutter and the jolly boat for the soldiers/); expect(said).not.toMatch(/nothing here to wait for/);
});

it("weighing when no boat could have the soldiers off in time, he is not told of them as if one could", () => {
  const weigh = (h: number, m: number) => {
    const w = put(-2350, at(h, m)), s = session(w); ours(w).lights = "darkened"; w.service!.ended = "landed"; w.channel!.outside = "lies";
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); const p = soldiersOf(w)!; p.place = "cove";
    say(s, "let go the anchor"); say(s, "wait 5"); w.officers.inquiry = null; return say(s, "weigh anchor");
  };
  expect(weigh(18, 15)).toMatch(/on the beach yet/); expect(weigh(19, 0)).not.toMatch(/on the beach yet/);
});

it("standing down to the berth that he has chosen outside the sands, the master does not say that no anchor would hold her", () => {
  const w = pilotsLevel(3), me = ours(w); w.t = at(16, 50); layOffEntry(w);
  Object.assign(me.ship, onTheLine(-2100 - 3 * 1852, 300), { heading: 349, u: 2.5, v: 0, r: 0 }); me.crew.helm.order = { kind: "course", heading: 349 }; me.lights = "darkened"; delete w.reckoned;
  for (let i = 0; i < 4; i++) stepWorld(w);
  const s = session(w); say(s, "anchor outside the sands"); const told: string[] = [];
  for (let i = 0; i < 3 * 7200 && !me.crew.moored; i++) for (const e of stepWorld(w)) if (e.data?.kind) told.push(String(e.data.kind));
  expect(me.crew.moored).toBeTruthy(); expect(told).not.toContain("lee-shore");
});

describe("anchored outside, and miles too far off for the boats (played 2027-01-02: told twice that their light was to be seen from there, he waited for it till the water had gone)", () => {
  const NEARER = "weigh anchor, then anchor outside the sands";
  const far = () => { const w = put(-10500, at(15, 40)), s = session(w); say(s, "let go the anchor"); const said = till(s, () => false, 3); return { w, s, said }; };
  it("he does not ask whether the boats shall do it from there", () => { const { w, said } = far(); expect(said).not.toMatch(/take the four in from here/); expect(w.officers.inquiry?.kind).not.toBe("lie-outside"); });
  it("told that she is to lie there, they say that it is too far, and the order that serves", () => {
    const { s, w } = far(), answer = say(s, "anchor outside the sands");
    expect(answer).toMatch(/too far/); expect(answer).toContain(NEARER); expect(answer).not.toMatch(/The boats will do it from there/);
    expect(levelStep(w)!.aim).toMatch(/too far off/); expect(levelStep(w)!.remind).toContain(NEARER);
    w.t = at(17, 50); ours(w).lights = "darkened";
    expect(levelStep(w)!.remind).not.toMatch(/to be seen from here/);
  });
  it("in reach for the boats, but where a lantern ashore cannot be seen, it is the same", () => { const w = put(-6000, at(15, 40)), s = session(w); say(s, "let go the anchor"); till(s, () => false, 3); expect(say(s, "anchor outside the sands")).toContain(NEARER); });
  it("off the entry, that the light can be seen is given as the master's reckoning, who may have her wrong", () => {
    const w = put(-2350, at(15, 40)), s = session(w); say(s, "anchor outside the sands"); till(s, (x) => !!ours(x).crew.moored);
    w.t = at(17, 50); ours(w).lights = "darkened"; expect(levelStep(w)!.remind).toMatch(/No light yet.*By the master's reckoning/);
  });
  it("weighing for it by his order, he is not asked again", () => { const { s, w } = far(); say(s, "anchor outside the sands"); say(s, NEARER); expect(levelStep(w)?.remind ?? "").not.toContain(NEARER); });
});
