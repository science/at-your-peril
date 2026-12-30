/**
 * Waiting for the bar, the tide, the moon, the boats and the surf (src/orders/waits.ts): each wait stops at the thing itself, an officer saying that it has
 * come; and what is not to be had is said to be so, with nothing run on.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tideTurns } from "../../src/coast/coast.ts";
import { secondsUntil } from "../../src/core/clock.ts";
import { barWater } from "../../src/orders/channel.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { rockSeen } from "../../src/orders/rock-glimpse.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const bay = keptWorld(() => pilotsLevel(1)), cove = keptWorld(() => landingLevel(1)), later = keptWorld(() => pickupLevel(1));
const at = (h: number, m: number) => (h - 8) * 3600 + m * 60;
const play = (w: World, scenario: string) => { const s = createSession(w, { scenario, seed: 1, autoPause: "off" }); return { w, v: ours(w), s, say: (l: string) => execute(s, l).join("\n") }; };
const pilots = () => play(bay(), "pilots-channel");
/** Lying to in the offing at such an hour, so that no wait is longer than its test wants. */
const atHour = (h: number, m: number) => { const p = pilots(); p.w.t = at(h, m); delete p.w.reckoned; return p; };

describe("water on the bar", () => {
  it("he lies to, is told the hour, and the pilot says when there is water", () => {
    const p = atHour(15, 25), from = barWater(p.w)!.from, said = p.say("heave to until there's water on the bar");
    expect(said).toMatch(/Heave to, aye aye, sir\..*we'll lie here till there's water on the bar, (which should be about a quarter to four|and it can't be many minutes)/s);
    expect(said).toMatch(/Pilot: There's water on the bar now, Captain, and there will be for about three hours/);
    expect(p.w.t - from).toBeGreaterThanOrEqual(0); expect(p.w.t - from).toBeLessThan(5);
  }, 60_000);
  it("the order after it is carried out then, and not before", () => {
    const p = atHour(15, 30), from = barWater(p.w)!.from;
    p.say("lay off the entry for me");
    const said = p.say("wait until there's water on the bar, then make for the entry");
    expect(said).toMatch(/There's water on the bar now, Captain.*Make for the entry, aye aye, sir/s);
    expect(p.w.t).toBeGreaterThanOrEqual(from - 1); expect(p.v.order?.spec.kind).toBe("make-for");
  }, 60_000);
  it("water on it already: he says so, and nothing is run on", () => {
    const p = atHour(17, 0), t = p.w.t;
    expect(p.say("wait until there's water on the bar")).toMatch(/Pilot: There's water on the bar for her now, Captain/); expect(p.w.t).toBe(t);
    p.say("no"); expect(p.w.t).toBe(t);
  });
  it("shut till morning: he says when it opens, and nothing is run on", () => {
    const p = atHour(21, 0), t = p.w.t;
    expect(p.say("wait until there's water on the bar")).toMatch(/Pilot: Not on this tide, Captain\. The bar's shut till about .* in the morning, and there'll be no light for the marks at that hour\./); expect(p.w.t).toBe(t);
  });
  it("no bar where she is", () => expect(play(cove(), "landing").say("wait for water on the bar")).toMatch(/no bar here that I know of/));
});

describe("the tide", () => {
  it("till high water, by the master's tables, and he says that it has come as it comes", () => {
    const p = atHour(17, 15), said = p.say("wait till high water");
    expect(said).toMatch(/till high water, (which should be about|and it can't be many)/); expect(said).toMatch(/Master\): It's high water, sir: the tide has done making\./);
    expect(p.say("wait for the ebb")).toMatch(/ebbing already/);
  }, 60_000);
  it("till the ebb makes, and till the tide turns", () => {
    expect(atHour(17, 15).say("wait until the ebb makes")).toMatch(/The tide has turned, sir, and the ebb's making/);
    expect(atHour(17, 15).say("wait until the tide turns")).toMatch(/The tide has turned, sir\./);
    expect(atHour(17, 15).say("wait for the flood")).toMatch(/flood's making already/);
  }, 60_000);
  it("a tide away, he names the hour and how to be called at it", () => {
    const p = atHour(18, 30), t = p.w.t, said = p.say("wait till high water");
    expect(said).toMatch(/long while off, sir: high water at about .* in the morning\. \(call me at .* in the morning\)/); expect(p.w.t).toBe(t);
    const hour = /\(call me at ([^)]*)\)/.exec(said)![1]!, high = tideTurns(p.w, t, 14 * 3600).find((x) => x.kind === "high")!.t;
    expect(Math.abs(t + secondsUntil(t, hour)! - high)).toBeLessThan(1800);
  });
});

describe("the moon", () => {
  it("none tonight: he says so plainly", () => { const p = pilots(), t = p.w.t; expect(p.say("wait until the moon sets")).toMatch(/no moon to wait for, sir: it's the dark of the moon/); expect(p.w.t).toBe(t); });
  it("up already; and till it sets, said once", () => {
    const p = play(later(), "pickup"); p.w.t = at(22, 20);
    p.say("wait 1");
    expect(p.say("wait until the moon rises")).toMatch(/moon's up now, sir/);
    const said = p.say("wait until the moon sets");
    expect(said.match(/The moon's set, sir/g)).toHaveLength(1); expect(p.w.sky?.moonUp).toBe(false);
  }, 60_000);
});

describe("the boats", () => {
  it("none away: he says so", () => expect(pilots().say("wait until the boats are back")).toMatch(/We've no boat away, sir/));
});

describe("the boats going to and fro for the soldiers", () => {
  const pool = (count: number) => {
    const p = atHour(18, 0), four = p.w.shoreParties!.find((x) => x.kind === "passengers")!;
    Object.assign(p.v.ship, onTheLine(0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
    for (const x of Object.values(p.v.ship.sails)) x.stage = "furled";
    p.v.lights = "darkened"; delete p.w.channel!.planning;
    Object.assign(four, { where: "ashore", place: "cove", met: true }); p.w.service!.ended = "landed";
    Object.assign(soldiersOf(p.w)!, { place: "cove", count });
    p.say("let go the anchor"); return p;
  };
  it.each(["wait until the boats are back", "wait for the boat"])("%s: till they have done, and he says they are back", (line) => {
    const p = pool(6);
    p.say("send the jolly boat for the soldiers");
    expect(soldiersOf(p.w)!.ferried?.jolly).toBeTruthy();
    let said = p.say(line); for (let i = 0; i < 8 && p.w.officers.inquiry; i++) said += `\n${p.say("no")}`;
    expect(said).toMatch(/we'll wait till the jolly boat's back and done with the soldiers/); expect(said).toMatch(/The boats are all back with us, sir/);
    expect(soldiersOf(p.w)!.where).toBe("ship"); expect(soldiersOf(p.w)!.ferried?.jolly).toBeFalsy();
  }, 120_000);
});

describe("the surf", () => {
  it("too far off to tell, nothing is run on", () => { const p = play(cove(), "landing"), t = p.w.t; expect(p.say("wait until the surf goes down")).toMatch(/too far off to tell yet.*take us in closer/); expect(p.w.t).toBe(t); });
});

describe("in the pool", () => {
  it("he is moored, and waits as he lies: no order to heave to", () => {
    const p = atHour(17, 15);
    Object.assign(p.v.ship, onTheLine(0), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    for (const x of Object.values(p.v.ship.sails)) x.stage = "furled";
    p.say("let go the anchor"); p.say("wait 3");
    const said = p.say("wait until the tide turns");
    expect(said).toMatch(/we'll wait till the tide turns/); expect(said).not.toMatch(/Heave to/); expect(said).toMatch(/The tide has turned, sir/);
  }, 60_000);
});

describe("the white rock in the dark", () => {
  /** In the pool, or as far from it down the line, at seven in the evening, when it does not show. */
  const dark = (along: number) => {
    const p = atHour(19, 0);
    Object.assign(p.v.ship, onTheLine(along), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
    for (const x of Object.values(p.v.ship.sails)) x.stage = "furled";
    p.v.lights = "darkened"; delete p.w.channel!.planning; while (rockSeen(p.w)) p.w.t++;
    return p;
  };
  it("time runs on till it shows, he is told of it, and may have its bearing", () => {
    const p = dark(0);
    p.say("let go the anchor");
    let said = p.say("tell me when you see the white rock"); for (let i = 0; i < 6 && !rockSeen(p.w); i++) said += `\n${p.say(p.w.officers.inquiry ? "no" : "tell me when you see the white rock")}`;
    expect(said).toMatch(/I'll keep a glass on the place/); expect(said).toMatch(/There's the white rock, sir, very faint/);
    expect(said).not.toMatch(/Heave to/);
    expect(p.say("what does the white rock bear?")).toMatch(/white rock bears south/);
    const t = p.w.t; expect(p.say("tell me when you see the white rock")).toMatch(/There's the white rock/); expect(p.w.t).toBe(t);
  }, 60_000);
  it("she is not hove to for it on her way out: her orders stand", () => {
    const p = dark(-300), order = JSON.stringify(p.v.crew.helm.order);
    expect(p.say("tell me when you see the white rock")).not.toMatch(/Heave to/);
    expect(p.v.crew.manoeuvre?.kind).not.toBe("heave-to"); expect(JSON.stringify(p.v.crew.helm.order)).toBe(order);
  }, 60_000);
  it("too far off, he says so, and nothing is run on", () => {
    const p = dark(-1700), t = p.w.t;
    expect(p.say("tell me when you see the white rock")).toMatch(/too far off to make it out in the dark/); expect(p.w.t).toBe(t);
  });
  it("nobody speaks of it unasked", () => {
    const p = dark(0); p.say("let go the anchor");
    let said = ""; for (let i = 0; i < 20; i++) said += `\n${p.say(p.w.officers.inquiry ? "no" : "wait 1")}`;
    expect(said).not.toMatch(/white rock/i);
  }, 60_000);
  it("where there is none", () => expect(play(cove(), "landing").say("tell me when you see the white rock")).toMatch(/no white rock here/));
});
