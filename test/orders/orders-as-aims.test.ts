/**
 * Orders as aims (docs/design/orders-as-aims.md, A1 to A3; T247): an order about a boat or an anchor is kept until it is done, and
 * the officer who has charge of it tries again, by louder means only where the order is not a quiet one.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { aimAbout } from "../../src/orders/kept.ts";
import { quietService } from "../../src/orders/loudness.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { engaged, frigateAtSea } from "./support.ts";
import { alongside, away, cutter, off, roads } from "../support/order-table.ts";

const FAR = 5556; // three miles: too far to read a flag
const follow = () => ({ kind: "follow" }) as const;
/** The session, everything said so far, and a way to run on until something is so (minutes at most). */
function play(w: World) {
  const s: Session = createSession(w, { autoPause: "off" }), said: string[] = [];
  const say = (l: string): string => { const out = execute(s, l).join("\n"); said.push(out); return out; };
  return { s, w: s.clock.world, say, all: () => said.join("\n"), until: (done: () => boolean, most: number) => { let n = 0; while (!done() && n++ < most) say("wait 1"); return done(); } };
}

describe("the first lieutenant sees a recall done", () => {
  it("fires a gun of himself when the recall is not answered, says so, and she comes", () => {
    const g = play(away("leading", follow, { m: FAR }));
    g.say("recall the cutter");
    expect(g.until(() => /firing a gun with it/.test(g.all()), 4)).toBe(true);
    expect(g.all()).not.toMatch(/Shall I fire/);
    expect(g.until(() => officerOf(g.w)?.duty === "returning" && !officerOf(g.w)!.signalled, 4)).toBe(true);
    g.until(() => false, 30);
    expect(off(g.w)).toBeLessThan(3600); // a dead beat of three miles: she is two hours about it
  });

  it("asks before the gun when the captain said quietly, and fires none", () => {
    const g = play(away("leading", follow, { m: FAR }));
    expect(g.say("recall the cutter quietly")).toMatch(/no gun/);
    g.until(() => false, 6);
    expect(g.all()).toMatch(/Shall I fire a gun with the recall, sir\? It will be heard for miles\./);
    expect(ours(g.w).guns?.signalGun).toBeUndefined();
    expect(hoistsOf(ours(g.w)).some((h) => h.gun !== undefined)).toBe(false);
    g.say("no"); // told no, he offers the next thing: to close her
    expect(g.until(() => /recall[^\n]*Shall we (close her|take station)/.test(g.all()), 4)).toBe(true);
  });

  it("fires it at once when he is told to recall her with a gun", () => {
    const g = play(away("leading", follow, { m: FAR }));
    expect(g.say("fire a gun to recall her")).toMatch(/Recall the cutter[^\n]*a gun with it/i);
    expect(hoistsOf(ours(g.w)).some((h) => h.kind === "recall")).toBe(true);
    expect(g.until(() => officerOf(g.w)?.duty === "returning", 4)).toBe(true);
  });

  it("goes on to the gun when the order is given again", () => {
    const g = play(away("leading", follow, { m: FAR }));
    g.say("recall the cutter");
    expect(g.say("recall the cutter")).toMatch(/not answered it\. I'll fire a gun with it/);
  });

  it("says she is on her way only while she is getting nearer", () => {
    const g = play(away("returning", null, { m: 926 }));
    g.say("wait 1");
    expect(g.say("recall the cutter")).toMatch(/on her way back to us already/);
    const a = aimAbout(g.w, "first-cutter")!;
    a.best = 10; a.moved = g.w.t - 400; // she has gained nothing for more than six minutes
    expect(g.say("recall the cutter")).toMatch(/trying to come back to us, sir, and has got no nearer these \w+ minutes/);
  });
});

describe("a signal she cannot read brings her in to read it", () => {
  it("a gun with it, and she stands toward us, reads it, and does it", () => {
    const g = play(away("leading", () => ({ kind: "course", heading: 0 }), { m: FAR }));
    g.say("signal the cutter to heave to");
    expect(g.until(() => /standing toward us, sir, to make out our signal/.test(g.all()), 6)).toBe(true);
    expect(g.until(() => officerOf(g.w)?.signalled?.kind === "heave-to", 90)).toBe(true);
    expect(off(g.w)).toBeLessThan(FAR);
  });

  it("a lantern by night, and no gun once she is coming to read it", () => {
    const g = play(away("leading", null, { m: 1852, hour: 23 }));
    g.w.overcast = true; // no moon to read a flag by
    g.say("signal the cutter to heave to");
    expect(g.until(() => /showing her a lantern/.test(g.all()), 3)).toBe(true);
    expect(g.until(() => officerOf(g.w)?.signalled?.kind === "heave-to", 40)).toBe(true);
    expect(g.all()).toMatch(/standing toward us, sir, to make out our signal/);
    expect(g.all()).not.toMatch(/firing a gun/);
  });
});

describe("an order that wants her alongside first", () => {
  it("hoist in: he recalls her himself, and hoists her in when she comes", () => {
    const g = play(away("leading", follow));
    expect(g.say("hoist in the cutter")).toMatch(/Recall the cutter, aye aye, sir\.[^\n]*We'll hoist her in when she's alongside/);
    expect(g.until(() => !cutter(g.w) && ours(g.w).boats.boats["first-cutter"]?.stage === "stowed", 50)).toBe(true);
    expect(g.all()).not.toMatch(/Shall I/);
  });

  it("hoist in, as she makes sail to go: her sails come down again, and she is hoisted in", () => {
    const g = play(alongside());
    g.say("away the cutter");
    expect(g.say("hoist in the cutter")).toMatch(/^First lieutenant: Hoist in the cutter, aye aye, sir\./);
    expect(g.until(() => !cutter(g.w) && ours(g.w).boats.boats["first-cutter"]?.stage === "stowed", 15)).toBe(true);
  });

  it("veer her astern: the same, and she is veered when she has been alongside", () => {
    const g = play(away("returning", follow));
    expect(g.say("veer the cutter astern")).toMatch(/veer her astern when she's been alongside/);
    expect(g.until(() => officerOf(g.w)?.duty === "in-tow", 50)).toBe(true);
  });

  it("a newer order about her takes its place", () => {
    const g = play(away("leading", null));
    g.say("hoist in the cutter");
    g.say("signal the cutter to steer north");
    expect(ours(g.w).boats.hoistWhenIn).toBe("first-cutter");
    g.until(() => officerOf(g.w)?.signalled?.kind === "course", 4);
    g.say("wait 1");
    expect(ours(g.w).boats.hoistWhenIn).toBeUndefined();
    expect(aimAbout(g.w, "first-cutter")).toMatchObject({ want: "told" });
  });
});

describe("an anchor", () => {
  it("is let go as soon as its cable is bent, when it was ordered before", () => {
    const g = play(roads({ bent: false }));
    expect(g.say("let go the anchor")).toMatch(/cable to be bent first, ten minutes, and I'll let go as soon as it is/);
    expect(g.until(() => tackleOf(ours(g.w)).some((a) => a.where === "down"), 14)).toBe(true);
    expect(g.all()).toMatch(/cable is bent[^]*I've let go, sir: the best bower is down in \w+ fathoms/);
  });

  it("is not let go once the captain has ordered something else of it", () => {
    const g = play(roads({ bent: false }));
    g.say("let go the anchor");
    g.say("belay the anchor");
    g.until(() => false, 14);
    expect(tackleOf(ours(g.w)).some((a) => a.where === "down")).toBe(false);
  });
});

describe("the orders in hand are shown", () => {
  it("in the text game with how each stands, and on the page, and are gone when done or never ordered", () => {
    const g = play(away("leading", null, { m: 926 }));
    expect(g.say("orders")).not.toMatch(/In hand/);
    g.say("hoist in the cutter");
    expect(g.say("orders")).toMatch(/In hand:\n  The cutter to come alongside, and be hoisted in, ordered \d\d:\d\d: our recall is flying, and she has not answered it\./);
    g.until(() => officerOf(g.w)?.duty === "returning", 5);
    expect(g.say("orders")).toMatch(/be hoisted in, ordered \d\d:\d\d: she is on her way\./);
    expect(chartFrame(g.w).orders.find((o) => o.key === "in-hand")?.parts).toMatchObject([{ words: "The cutter to come alongside, and be hoisted in", state: "in hand" }]);
    g.until(() => !cutter(g.w), 50);
    g.say("wait 1");
    expect(g.say("orders")).not.toMatch(/In hand/);
  });
});

describe("nobody asks what would undo an order in hand, or what has just been settled (A4)", () => {
  it("a boat told to lie to is not said to be waiting, and nobody asks to recall her", () => {
    const g = play(away("lying-to", null, { m: 926 }));
    g.say("signal the cutter to heave to");
    g.until(() => false, 12);
    expect(g.all()).not.toMatch(/lies waiting|Shall I make her recall|Shall I hail/);
  });

  it("the recall flying and not answered, nobody offers to make sail", () => {
    const g = play(away("leading", follow, { m: FAR }));
    g.say("recall the cutter quietly");
    g.until(() => false, 5);
    expect(g.all()).not.toMatch(/Shall I make sail/);
  });

  it("our way is spoken of once: the master's question standing, the first lieutenant does not say it again", () => {
    const g = play(away("leading", null, { m: 1852 }));
    g.say("steer north");
    g.say("set plain sail");
    g.until(() => false, 9);
    expect(g.say("recall the cutter")).toMatch(/will not come alongside with more than (?:three|two and a half|two)\. Shall we heave to, sir\?/);
    g.until(() => officerOf(g.w)?.standingOff === true, 5);
    g.say("wait 1");
    expect(officerOf(g.w)?.standingOff).toBe(true);
    expect(g.all()).not.toMatch(/while we have this way on/);
  });

  it("an anchor waiting for its cable, nobody offers to get her under way or make sail", () => {
    const g = play(roads({ bent: false }));
    g.say("let go the anchor");
    g.until(() => tackleOf(ours(g.w)).some((a) => a.where === "down"), 14);
    expect(g.all()).not.toMatch(/Shall I (make sail|get her under way|set)|Shall we (tack|wear|make sail)/);
  });
});

describe("a quiet service", () => {
  it("is a darkened ship by night, and is over once our people know that the enemy has the alarm, and not before", () => {
    const w = away("leading", null, { hour: 23 }), me = ours(w);
    expect(quietService(w)).toBe(false);
    me.lights = "darkened";
    expect(quietService(w)).toBe(true);
    w.alarm = { posts: [{ id: "x", name: "x", x: 0, y: 0, height: 0, district: "x", neighbours: [], alarmedAt: 0 }], due: [] };
    expect(quietService(w)).toBe(true); // nobody aboard has seen its fire
    w.alarm.posts[0]!.seenTold = true;
    expect(quietService(w)).toBe(false);
  });

  it("an alarm along the coast that nobody aboard has seen: no gun is fired with the recall, and he asks", () => {
    const w = away("leading", follow, { m: FAR });
    w.service = { party: "nobody", place: "nowhere" }; // a secret service: the order is a quiet one
    w.alarm = { posts: [{ id: "x", name: "x", x: 900_000, y: 0, height: 0, district: "x", neighbours: [], alarmedAt: 0, by: "smoke" }], due: [] };
    const g = play(w);
    g.say("recall the cutter");
    g.until(() => false, 6);
    expect(g.all()).toMatch(/Shall I fire a gun with the recall, sir\?/);
    expect(ours(g.w).guns?.signalGun).toBeUndefined();
  });

  it("under false colours it is over when an enemy fires on us, or an escort is seen to clear for action", () => {
    const w = away("leading", null), me = ours(w);
    w.convoy = { vessels: [{ id: "e", role: "escort", believes: "friend" }, { id: "m", role: "merchant", believes: "friend" }] } as unknown as NonNullable<World["convoy"]>;
    me.colours = "french";
    expect(quietService(w)).toBe(true);
    const [escort, merchant] = w.convoy.vessels;
    merchant!.alarmAt = 1; merchant!.believes = "enemy"; // her ensign at the masthead, not made out from the ship
    escort!.believes = "enemy"; // and an escort that we have never sighted
    expect(quietService(w)).toBe(true);
    (me.known ??= { list: {} } as never).list["e"] = { id: "e" } as never;
    expect(quietService(w)).toBe(false);
    escort!.believes = "friend";
    expect(quietService(w)).toBe(true);
    w.firedOnUs = ["e"];
    expect(quietService(w)).toBe(false);
  });
});

describe("the sail and the guns (A5)", () => {
  const at = (preset: string, windKn = 13): World => frigateAtSea({ preset, heading: 90, speedKn: preset === "bare poles" || windKn < 1 ? 0 : 5, windKn });

  it("a speed ordered as she lies hove to: he fills her away, as for a sail order, and she makes it", () => {
    const g = play(at("topsails"));
    g.say("heave to");
    g.until(() => ours(g.w).ship.u < 0.5, 20);
    expect(g.say("make three knots")).toMatch(/Make three knots, aye aye, sir\.[^\n]* Fill away/);
    expect(g.until(() => Math.abs(ours(g.w).ship.u / 0.514 - 3) < 0.4, 25)).toBe(true);
  });

  it("a course, with nothing to steer by: he takes it, and says why it will not come about", () => {
    expect(play(at("bare poles")).say("steer west")).toMatch(/^Master: Aye aye, sir[^\n]* But she's under bare poles, with no way on her to steer by: she wants sail first\.$/);
    expect(play(at("plain sail", 0.5)).say("steer south")).toBe("Master: Aye aye, sir. But there's not a breath, and she has no way on her to steer by.");
    expect(play(at("plain sail", 0.5)).say("make three knots")).toMatch(/But there's not a breath/);
    expect(play(at("topsails")).say("steer south")).toBe("Master: Aye aye, sir.");
  });

  it("'fire at her rigging' is where the guns are laid, as 'aim at her rigging' is", () => {
    const g = play(engaged({ south: 500 }));
    expect(g.say("fire at her rigging")).toBe(play(engaged({ south: 500 })).say("aim at her rigging"));
  });
});
