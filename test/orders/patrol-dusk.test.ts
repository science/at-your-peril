/**
 * The night with the patrol lugger from its beginning at dusk (docs/design/the-patrol-lugger.md): the wind and the sky drawn,
 * the berths and what each costs, the watch-house on the point, and what is left to do when the coast has been roused.
 */
import { describe, expect, it } from "vitest";
import { BERTHS, drawPatrolNight, patrolAtAnchor, patrolLevel } from "../../src/cli/patrol-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { keptWorld } from "../support/kept.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { noteShown, patrolOf, patrolVessel } from "../../src/orders/patrol.ts";
import { berthCosts, nightFacts } from "../../src/orders/patrol-counsel.ts";
import { friendsAgain, settle, SETTLES_S, WATCHMAN_SURE } from "../../src/orders/patrol-shore.ts";
import { liesBetween } from "../../src/orders/patrol-boat.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { patrolStep } from "../../src/orders/patrol-aims.ts";
import { owedWord } from "../../src/orders/night-signal.ts";
import { describeEvent } from "../../src/present/text.ts";
import { knownOf, nameOf } from "../../src/orders/known.ts";
import { lightNow } from "../../src/orders/clarity.ts";

const CLEAR = { wind: { from: 230, kn: 9 }, overcast: false }, THICK = { ...CLEAR, overcast: true };
const clear = keptWorld(() => patrolLevel(1, CLEAR)), thick = keptWorld(() => patrolLevel(1, THICK)), anchored = keptWorld(() => patrolAtAnchor(1));

function run(w: World, seconds: number, until: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [], end = w.t + seconds;
  while (w.t < end) {
    const es = stepWorld(w);
    all.push(...es);
    if (until(es)) break;
  }
  return all;
}
const said = (es: GameEvent[], what: string) => es.find((e) => e.type === "NightPatrol" && e.data!.what === what);
/** Quite dark, the lugger far away along the shore, and nobody but the watch-house to see. */
function dark(w: World): World {
  w.t = 11 * 3600;
  w.lanterns = [];
  Object.assign(patrolVessel(w)!.ship, { x: -15000, y: 2000 });
  return w;
}

describe("the night drawn", () => {
  const nights = Array.from({ length: 200 }, (_, i) => drawPatrolNight(i + 1));

  it("is the season's: mostly from the west, onto the shore on some nights, clear on about half", () => {
    const ashore = nights.filter((n) => n.wind.from >= 292 || n.wind.from <= 67).length, covered = nights.filter((n) => n.overcast).length;
    expect(ashore).toBeGreaterThan(10);
    expect(ashore).toBeLessThan(45);
    expect(covered).toBeGreaterThan(75);
    expect(covered).toBeLessThan(125);
    for (const n of nights) expect(n.wind.kn).toBeLessThan(17);
  });

  it("is the same night for the same seed", () => expect(drawPatrolNight(7)).toEqual(drawPatrolNight(7)));

  it("covered, lets through less of the stars' light", () => {
    const a = dark(clear()), b = dark(thick());
    expect(lightNow(b)).toBeLessThan(lightNow(a) / 3);
  });
});

describe("lying at the berth the captain has chosen", () => {
  it("the master keeping her there, he is not asked again where she is to lie (scripts/yes-man.ts, 2026-12-28: six times in an hour, she lying at it)", () => {
    const w = clear(), outer = BERTHS[0]!;
    expect(patrolStep(w)!.remind).toMatch(/Where shall we lie/);
    issueOrder(w, { kind: "make-for", target: outer.id, name: outer.name });
    expect(patrolStep(w)!.remind).toBeUndefined();
    Object.assign(ours(w).ship, { x: outer.x, y: outer.y });
    ours(w).order = null;
    w.keepOff = { spec: { kind: "make-for", target: outer.id, name: outer.name }, x: outer.x, y: outer.y } as World["keepOff"];
    expect(patrolStep(w)!.aim).toMatch(/dark/);
    expect(patrolStep(w)!.remind ?? "").not.toMatch(/Where shall we lie/);
    ours(w).lights = "darkened";
    expect(patrolStep(w)!.remind).toBeUndefined();
  });
});

describe("the lugger in sight as the night begins", () => {
  it("is the lugger, for nobody has read her name", () => {
    const w = clear(), me = ours(w).ship;
    Object.assign(patrolVessel(w)!.ship, { x: me.x - 2500, y: me.y - 1500 });
    run(w, 30);
    expect(nameOf(w, knownOf(ours(w), "patrol")!)).toBe("the lugger");
    expect(describeEvent({ t: w.t, type: "CloseQuarters", significance: 3, data: { object: "patrol", inSeconds: 60 } }, w)).toMatch(/The lugger close aboard, .*, sir! She'll be into us\.$/);
  });
});

describe("the lugger once she has had our answer", () => {
  it("is said to know us, and not to have missed us", () => {
    const w = anchored(), v = patrolVessel(w)!, c = patrolOf(v)!, me = ours(w).ship;
    c.satisfied = true;
    Object.assign(v.ship, { x: me.x - 3000, y: me.y + 350, heading: 90 });
    const passing = run(w, 1500).filter((e) => e.type === "NightPatrol" && e.data!.what === "passing" && e.data!.band !== "clear")[0]!;
    expect(describeEvent(passing, w)).toMatch(/She has had our answer, and should let us be: it's the boat I'd keep out of her way\./);
    const by = { ...passing, data: { who: "officer-of-the-watch", what: "by", rel: 90, range: 0.5, nearest: 0.3, answered: true } };
    expect(describeEvent(by, w)).toMatch(/The lugger's gone by, sir, .* at the nearest\. She has had our answer, and lets us be\.$/);
  });
});

describe("the lugger, satisfied, and a light from the ship she has spoken", () => {
  it("knows whose it is: she neither comes to it nor runs the ship down", () => {
    const w = anchored(), v = patrolVessel(w)!, c = patrolOf(v)!, me = ours(w).ship;
    c.satisfied = true;
    Object.assign(v.ship, { x: me.x + 1500, y: me.y, heading: 270 });
    noteShown(w, { x: me.x, y: me.y, count: 1, height: 6, from: "ship" });
    run(w, 5);
    expect(c.phase).toBe("beat");
    // Bound for a mark right beyond her, he goes round her.
    Object.assign(v.ship, { x: me.x + 700, y: me.y, heading: 270 });
    c.quarry = { id: "light:boat", what: "light", x: me.x - 800, y: me.y, t: w.t };
    c.phase = "going-to-look";
    let near = Infinity;
    for (let i = 0; i < 1200; i++) { stepWorld(w); near = Math.min(near, Math.hypot(v.ship.x - me.x, v.ship.y - me.y)); }
    expect(near).toBeGreaterThan(80);
  });
});

describe("the lugger seen dark, and lost again", () => {
  it("is not said to have put out lights she was not showing", () => {
    const w = anchored(), v = patrolVessel(w)!, me = ours(w).ship;
    v.lights = "darkened";
    Object.assign(patrolOf(v)!, { phase: "searching", points: [], until: w.t + 3000, nextLook: w.t + 3000, satisfied: true });
    Object.assign(v.ship, { x: me.x + 350, y: me.y + 100, heading: 90 });
    run(w, 60);
    Object.assign(v.ship, { x: me.x + 3000 });
    const es = run(w, 60);
    expect(said(es, "lights-gone")).toBeUndefined();
    expect(describeEvent(said(es, "lost-dark")!, w)).toMatch(/I've lost her again, sir, .*\. She's showing no light\./);
  });
});

describe("a lantern to the boat", () => {
  it("is not advised with the lugger between us and the cove, for she would see it first", () => {
    const w = anchored(), words = (d: Record<string, unknown>) => describeEvent({ t: w.t, type: "NightPatrol", significance: 2, data: { who: "officer-of-the-watch", what: "sighted", rel: 0, range: 1, course: 90, boat: true, ...d } }, w)!;
    expect(words({})).toMatch(/\(show three lights\)$/);
    expect(words({ between: true })).toMatch(/I'd show the boat no lantern, sir: the lugger lies between, and would see it first\.$/);
    w.lanterns![0]!.watch = { bearing: 180, reported: w.t } as never;
    const me = ours(w).ship, her = patrolVessel(w)!.ship;
    Object.assign(her, { x: me.x, y: me.y - 900 });
    expect(liesBetween(w, her)).toBe(true);
    Object.assign(her, { x: me.x + 2000, y: me.y });
    expect(liesBetween(w, her)).toBe(false);
  });
  it("nor is one light in answer to the boat's own lantern, while the lugger is in sight and lies between: he had said as much himself", () => {
    const w = anchored(), words = (d: Record<string, unknown>) => describeEvent({ t: w.t, type: "NightPatrol", significance: 2, data: { who: "officer-of-the-watch", what: "boat-light", rel: 0, name: "cutter", ...d } }, w)!;
    expect(words({})).toMatch(/That's the cutter, looking for us\. \(show one light\)$/);
    expect(words({ between: true })).toMatch(/That's the cutter, looking for us\. I'd not answer her yet, sir: the lugger lies between, and would see our light first\.$/);
  });
});

describe("the berths", () => {
  it("are told at the start, the master for the ship and the first lieutenant for the boat, with the orders that go to them", () => {
    const w = clear(), es = run(w, 5), words = (what: string) => describeEvent(said(es, what)!, w)!;
    expect(ours(w).crew.moored).toBeFalsy();
    expect(words("berths")).toMatch(/The outer, a mile and three quarters off the shore, lies outside the lugger's road.*The middle.*square in the lugger's road.*The inner.*inside the lugger's road.*I'd lie in the outer/);
    expect(words("berths-boat")).toMatch(/clear night.*topsails won't show beyond six cables.*coming in, though not the ship once she's furled.*I'd lie in the inner.*\(make for the outer berth; make for the middle berth; make for the inner berth\)/);
  });

  it("cost what the coast, the tide and the sky make them cost", () => {
    const [outer, middle, inner] = berthCosts(clear()) as [ReturnType<typeof berthCosts>[0], ReturnType<typeof berthCosts>[0], ReturnType<typeof berthCosts>[0]];
    expect([outer.road, middle.road, inner.road]).toEqual(["outside", "in", "inside"]);
    expect(outer.pull).toBeGreaterThan(2 * inner.pull);
    expect(inner.low).toBeLessThan(inner.water);
    expect([inner.house!.sail, inner.house!.bare, outer.house!.sail]).toEqual([true, false, false]);
    expect(berthCosts(thick())[2]!.house!.sail).toBe(false);
  });

  it("the wind on the land is a reason of the master's against the inner", () => {
    const w = patrolLevel(1, { wind: { from: 340, kn: 9 }, overcast: false });
    expect(nightFacts(w).onshore).toBe(true);
    expect(describeEvent(said(run(w, 5), "berths")!, w)).toMatch(/the wind's on the land.*clawing off with a point on either hand/);
  });

  it("the choice is the aim till she lies somewhere", () => expect(patrolStep(clear())!.aim).toMatch(/Choose where she is to lie while the boat is in/));
});

describe("the watch-house on the point", () => {
  const off = (w: World, m: number) => Object.assign(ours(w).ship, { x: w.patrol!.house!.x - m, y: w.patrol!.house!.y + 500 });

  it("rouses the coast for a ship under sail kept in sight on a clear night, and our deck sees the fire", () => {
    const w = dark(clear());
    off(w, 600);
    const es = run(w, WATCHMAN_SURE + 60, (x) => !!said(x, "shore-alarm"));
    expect(w.patrol!.roused).toMatchObject({ by: "shore" });
    expect(describeEvent(said(es, "shore-alarm")!, w)).toMatch(/A musket, sir, .*put fire to something by the watch-house on the east point/);
  });

  it("sees nothing of her there on a covered night, nor of a ship furled in the inner berth on a clear one", () => {
    const w = dark(thick());
    off(w, 600);
    run(w, WATCHMAN_SURE + 60);
    expect(w.patrol!.roused).toBeUndefined();
    const a = anchored(), inner = BERTHS[2]!;
    a.patrol!.house = { ...clear().patrol!.house! };
    Object.assign(ours(a).ship, { x: inner.x, y: inner.y });
    dark(a);
    run(a, 5);
    expect(a.patrol!.house.since).toBeUndefined();
  });
});

describe("the coast roused", () => {
  const roused = (w: World) => { w.patrol!.roused = { t: w.t, by: "ship", soldiers: w.t + 3000 }; return w; };

  it("the first lieutenant says what is left: out of sight, and in again for the friends' second hour", () => {
    const w = roused(dark(clear())), es = run(w, 40, (x) => !!said(x, "left-to-do"));
    expect(describeEvent(said(es, "left-to-do")!, w)).toMatch(/no landing them while the coast's awake.*come in again for two o'clock in the morning.*\(stand out to sea\)/);
    expect(patrolStep(w)!.aim).toMatch(/Keep out of sight of it, and be off the cove again, dark, by two/);
  });

  it("off the cove again for the second hour, he does not tell him to make for the berth she is lying at, nor for the one she is bound for", () => {
    const w = roused(dark(clear())), me = ours(w).ship, outer = w.patrol!.berths!.find((b) => b.name === "the outer berth")!;
    w.t = w.patrol!.second! - 1800;
    w.patrol!.roused!.t = w.t - 6000;
    Object.assign(me, { x: outer.x, y: outer.y + 3 * NAUTICAL_MILE });
    expect(patrolStep(w)!.remind).toMatch(/\(make for the outer berth\)$/);
    issueOrder(w, { kind: "make-for", target: outer.id, name: outer.name } as never);
    expect(patrolStep(w)!.remind).toBeUndefined();
    ours(w).order = undefined as never;
    Object.assign(me, { x: outer.x + 500, y: outer.y });
    delete w.reckoned; // the master knows where she is
    const step = patrolStep(w)!;
    expect(step.aim).toMatch(/^Be off the cove, dark, by two/);
    expect(step.remind).toBeUndefined();
  });

  it("closing the land for the second hour, he does not have her heave to because she is nearer and it is early again: heave to, make for the berth, heave to, for two hours", () => {
    const w = roused(dark(clear())), me = ours(w).ship, outer = w.patrol!.berths!.find((b) => b.name === "the outer berth")!;
    w.t = w.patrol!.second! - 3 * 3600;
    w.patrol!.roused!.t = w.t - 6000;
    Object.assign(me, { x: outer.x, y: outer.y + 5 * NAUTICAL_MILE, u: 3 });
    delete w.reckoned;
    expect(patrolStep(w)!.remind).toMatch(/\(heave to\)$/);
    issueOrder(w, { kind: "make-for", target: outer.id, name: outer.name } as never);
    expect(patrolStep(w)!.remind).toBeUndefined();
  });

  it("told to come back tomorrow he goes, for they went home at the alarm: he offered to show two lights to an empty beach, a dozen times till day (2026-12-28)", () => {
    const night = () => { const w = clear(), l = w.lanterns![0]!; dark(w); w.lanterns = [l]; Object.assign(l, { answered: w.t, answer: 1, watch: { at: w.t, seen: w.t, reported: 3, bearing: 180 } }); return w; };
    const quiet = night(), unheard = roused(night()), up = roused(night());
    unheard.patrol!.roused!.unheard = true;
    expect(owedWord(quiet)).toBe(true); expect(owedWord(unheard)).toBe(true); // nobody aboard knows that they are gone
    expect(owedWord(up)).toBe(false);
    const said = execute(createSession(up, { scenario: "landing-patrol", seed: 1, autoPause: "off" }), "come back tomorrow").join("\n");
    expect(said).not.toMatch(/two lights|They'll go home at nine/); expect(said).toMatch(/They've gone home, sir\. If they come down again tomorrow night, we'll try it again then\./); expect(up.service!.ended).toBe("refused"); expect(up.service!.unsignalled).toBeUndefined();
    // Quiet again, and their second hour not come or nothing seen of them at it, they are not on the beach either; seen there, they are.
    const later = roused(night()); settle(later); expect(owedWord(later)).toBe(false);
    later.patrol!.before!.again = true; expect(owedWord(later)).toBe(true);
  });

  it("the second hour gone by, he names first the order that ends the night, and not the one that only sails her: it was given him every twenty minutes till day", () => {
    const w = roused(dark(clear()));
    w.t = w.patrol!.second! + 3601;
    expect(patrolStep(w)!.remind).toMatch(/Shall we give it up for tonight, and stand out\? \(come back tomorrow\)$/);
  });

  it("with the boat away, he says what the deck can know of her, and no more", () => {
    const riding = { t: 0, type: "NightPatrol", significance: 2 as const, data: { what: "left-to-do", who: "first-lieutenant", left: "aboard", riding: true, again: 18 * 3600 } };
    expect(describeEvent(riding, clear())).toMatch(/\(slip the cable; set topsails; then stand out to sea\)$/); // she goes nowhere bare
    const words = (left: string) => describeEvent({ t: 0, type: "NightPatrol", significance: 2, data: { what: "left-to-do", who: "first-lieutenant", left, name: "cutter" } }, clear())!;
    // Whether the passengers were out of her is not known on deck till she comes back.
    expect(words("in")).toMatch(/If he has not put them ashore he'll bring them back to where he left us; if he has, there'll be soldiers.*\(show one light\)/);
    expect(words("off")).toMatch(/The cutter's off the beach, sir: it's only to find her before the lugger does.*\(show one light\)/);
    const w = roused(dark(anchored()));
    execute(createSession(w, { scenario: "landing-patrol", seed: 1, autoPause: "off" }), "land the passengers at the cove");
    run(w, 400, () => w.ships.some((b) => b.officer?.kind === "boat"));
    w.shoreParties![0]!.where = "boat";
    delete w.patrol!.roused!.counselled;
    w.patrol!.watch!.boatSeen = true;
    expect(said(run(w, 5), "left-to-do")!.data!.left).toBe("off");
  });

  it("the lugger gives it up when she has seen nothing for an hour and a half, and asks no questions of a strange hull after", () => {
    const w = roused(dark(clear())), v = patrolVessel(w)!, c = patrolOf(v)!;
    Object.assign(c, { phase: "shadowing", since: w.t - SETTLES_S - 1, nextLook: 0 });
    run(w, 5);
    expect(w.patrol!.roused).toBeUndefined();
    expect(w.patrol!.before).toBeDefined();
    expect(c.phase).toBe("beat");
    Object.assign(v.ship, { x: ours(w).ship.x + 450, y: ours(w).ship.y });
    const es = run(w, 600, (x) => !!said(x, "alarm") || !!said(x, "challenge"));
    expect(said(es, "alarm")).toBeDefined();
    expect(said(es, "challenge")).toBeUndefined();
  });

  it("the friends show their light again at two if there is no guard on the beach, once, and what the aim says does not tell which", () => {
    const again = (guard: boolean) => {
      const w = roused(clear());
      w.lanterns![0]!.met = w.t;
      settle(w);
      w.patrol!.before!.guard = guard;
      friendsAgain(w);
      return w;
    };
    const free = again(false), watched = again(true);
    expect(free.lanterns![0]).toMatchObject({ from: 18 * 3600 });
    expect(free.lanterns![0]!.met).toBeUndefined();
    expect(watched.lanterns![0]!.met).toBeDefined();
    expect(patrolStep(free)).toEqual(patrolStep(watched));
    roused(free);
    settle(free);
    expect(free.patrol!.before).toMatchObject({ over: true });
    expect(patrolStep(free)!.aim).toMatch(/no landing tonight/);
  });
});
