/**
 * The plain questions of a captain who knows little of the sea, answered by the officer whose business each is, from what the ship knows
 * (src/present/boat-answers.ts, sky-answers.ts; docs/review/pilots-channel-newcomer.md, "Left, and why").
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { ferryLeft, holdsOf, soldiersOf, SOLDIERS } from "../../src/orders/ferry.ts";
import { tripsFor } from "../../src/orders/trips.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { glassNow } from "../../src/present/sky-answers.ts";
import { keptWorld } from "../support/kept.ts";

const bay = keptWorld(() => pilotsLevel(1)), cove = keptWorld(() => landingLevel(1)), erquy = keptWorld(() => raidLevel(1)), road = keptWorld(() => anchorageLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const session = (w: World, scenario: string): Session => createSession(w, { scenario, seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** At anchor in the pool, the four ashore and the soldiers down on the beach. */
function inPool(t: number): Session {
  const w = bay(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  w.service!.ended = "landed";
  soldiersOf(w)!.place = "cove";
  const s = session(w, "pilots-channel");
  say(s, "let go the anchor");
  return s;
}

describe("how many trips can we make?", () => {
  it("in the pool: what each boat takes and how long, when we must weigh, and how many trips there is time for", () => {
    const s = inPool(at(17, 45)), said = say(s, "how many trips can we make?");
    expect(said).toMatch(/1st Lieut\.\)|first lieutenant/);
    expect(said).toMatch(/The cutter takes thirteen at a time, sir, and is about [a-z-]+ minutes there and back; the jolly boat nine, in about [a-z-]+ minutes; the launch nineteen, in about [a-z-]+ minutes\. To be out over the bar we must weigh by .* in the evening, and till then there's time for .* of the cutter, .* of the jolly boat and .* of the launch\./);
    const t = tripsFor(s.clock.world)!, can = t.boats.reduce((n, b) => n + b.trips! * b.holds, 0);
    expect(said).toMatch(can >= SOLDIERS ? /time enough for the hundred and twenty still to come/ : /at the most, and there are a hundred and twenty still to come/);
  });
  it("too late for another, he says so", () => expect(say(inPool(at(18, 45)), "how many trips can we make?")).toMatch(/no time for another, sir.*a hundred and twenty still to come/));
  it("the bar shut on her, there is soon no water for a boat at the beach", () => expect(say(inPool(at(20, 30)), "how many trips can we make?")).toMatch(/None, sir: there's too little water left for a boat to come to them/));
  it("all of them aboard: there are none to fetch", () => {
    const s = inPool(at(18)); soldiersOf(s.clock.world)!.ferried!.aboard = SOLDIERS;
    expect(ferryLeft(s.clock.world)).toBe(0); expect(say(s, "how many trips can we make?")).toMatch(/no more to fetch, sir: we have all a hundred and twenty/);
  });
  it("from outside the sands: what it is from there, and what it would be from the pool", () => {
    const said = say(session(bay(), "pilots-channel"), "how many trips can we make?");
    expect(said).toMatch(/From out here the cutter would be about two hours upon each trip, sir\. From the pool the cutter takes thirteen.*ten trips for the cutter alone/);
  });
  it("four passengers go in one, and the raid's party in one", () => {
    expect(say(session(cove(), "landing"), "how many trips can we make?")).toMatch(/One's enough, sir: they'll all go in the cutter together/);
    expect(say(session(erquy(), "raid"), "how many trips can we make?")).toMatch(/One, sir: the party goes in and comes off together/);
  });
});

describe("how long will the boats take, and how many can they carry?", () => {
  it("the pull in, and when her officer would be looked for", () => expect(say(session(cove(), "landing"), "how long will the boats take?")).toMatch(/pull to the cove from here, sir.*If Mr Lisle went now in the cutter, I'd look for him back by .* in the evening/));
  it("in the pool, there and back", () => expect(say(inPool(at(18)), "how long will the boats take?")).toMatch(/The cutter takes thirteen at a time, sir, and is about .* there and back; the jolly boat nine, in about .*; the launch nineteen/));
  it("as many as the errand itself puts in them", () => {
    const w = bay(), cls = ours(w).cls;
    expect([holdsOf(cls, "first-cutter"), holdsOf(cls, "jolly-boat")]).toEqual([13, 9]);
    expect(say(session(w, "pilots-channel"), "how many can the boats carry?")).toMatch(/The launch nineteen, sir, beside her own people, the cutter thirteen, and the jolly boat nine\./);
    expect(say(session(erquy(), "raid"), "how many can the boats carry?")).toMatch(/The launch twenty-six, sir, beside those who stay to keep her, the cutter nineteen, and the jolly boat twelve/);
  });
});

describe("can we tack at this speed? (the user's UAT, 2026-12-28)", () => {
  const off = (kn: number, short = false) => { const w = bay(); if (short) for (const [n, x] of Object.entries(ours(w).ship.sails)) if (!/topsail|jib/.test(n)) x.stage = "furled"; const me = ours(w).ship; me.heading = 258 + 68; me.u = kn * 0.5144; ours(w).crew.helm.order = { kind: "wind", twa: -68 }; return session(w, "pilots-channel"); };
  it("way enough on her: she'll stay, and it is no order to tack", () => { const s = off(4.5); expect(say(s, "can we tack at this speed?")).toMatch(/aster\)?: She'll stay, sir/); expect(ours(s.clock.world).crew.manoeuvre).toBeFalsy(); });
  it("next to none, and under short sail: he'd not try it, and says what would serve", () => expect(say(off(1, true), "can we tack at this speed?")).toMatch(/aster\)?: I'd not try it, sir: .*(?:more way|wear)/));
});

describe("will the wind hold?", () => {
  it("nothing coming: the glass is steady, and he will not answer for it", () => expect(say(session(cove(), "landing"), "will the wind hold?")).toMatch(/aster\)?: I think so, sir\. The glass is steady.*I'd not answer for the wind till morning/));
  it("a gale some hours off: the glass is falling", () => {
    const w = road(), blow = w.wind.pending.find((c) => c.toSpeed !== undefined && c.toSpeed > w.wind.meanSpeed + 4);
    if (blow) w.t = Math.max(w.t, blow.at - 3 * 3600);
    expect(glassNow(w)).toBe("falling"); expect(say(session(w, "anchorage"), "will the wind hold?")).toMatch(/I doubt it, sir\. The glass is falling/);
  });
  it("a change a day off, the glass does not tell him", () => {
    const w = cove(); w.wind.pending = [{ at: w.t + 20 * 3600, toSpeed: 18, over: 3600 }];
    expect(glassNow(w)).toBe("steady");
  });
  it("and asked of the weather, the glass he names is the glass there is", () => expect(say(session(cove(), "landing"), "what's the weather like?")).toMatch(/and the sea [a-z ]+\. The glass is steady\./));
});

describe("the tide and the day", () => {
  it("how long till high water, and the hour of it", () => {
    const s = session(bay(), "pilots-channel");
    expect(say(s, "how long till high water?")).toMatch(/About two hours and three quarters, sir\. It's high water about half past five in the afternoon, by my tables, and the ebb makes after it\./);
    expect(say(s, "how long until the tide turns?")).toBe(say(s, "how long till high water?"));
  });
  it("when does it get light: day yet, and when it breaks; by night, when it breaks", () => {
    const s = session(bay(), "pilots-channel");
    expect(say(s, "when does it get light?")).toMatch(/It's day yet, sir, and will be till about a quarter to five in the afternoon\. It breaks again about seven o'clock in the morning, and the sun's up about half past seven\./);
    s.clock.world.t = at(22); 
    expect(say(s, "when does it get light?")).toMatch(/Day breaks about seven o'clock in the morning, sir, and the sun's up about half past seven\./);
  });
});
