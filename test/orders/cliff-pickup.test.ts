/** The pickup on a coast the week has roused (docs/design/the-pickup-watched.md): who is about the cove, the people hidden there, and the boat fetching them. */
import { describe, expect, it } from "vitest";
import { pickupWatchedLevel, raidedTwoDaysBefore } from "../../src/cli/pickup-watched-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { lightToShore } from "../../src/orders/cliff-boat.ts";
import { PACE, WEST_POST, type CliffParty } from "../../src/orders/cliff.ts";
import { nextStepAdvice } from "../../src/present/advice.ts";
import { tideHeight } from "../../src/coast/coast.ts";
import { beachSentry, beatAt, fireOf, ROCKS } from "../../src/orders/cliff-pickup.ts";
import { coveWatch, UNEASY } from "../../src/orders/cove-watch.ts";
import { errandBoat } from "../../src/orders/landing.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { cliffWords } from "../../src/present/cliff-words.ts";
import { describeEvent } from "../../src/present/text.ts";
import { keptWorld } from "../support/kept.ts";

function run(w: World, until: (w: World) => boolean, hours = 4): GameEvent[] {
  const end = w.t + hours * 3600, all: GameEvent[] = [];
  while (w.t < end && !until(w)) all.push(...stepWorld(w));
  return all;
}
const seen = (w: World) => w.lanterns![0]!.watch?.reported !== undefined;
const told = (events: GameEvent[]) => events.filter((e) => e.type === "CliffNight").map((e) => e.data!.what);
/** A night with nobody about but whom the test puts there. */
const alone = keptWorld(() => {
  const w = pickupWatchedLevel(1, { attention: 0.2 });
  w.cliff!.parties = [];
  return w;
});
/** The boat on the sand for them, on such a night. Played once, each test given its own copy. */
const onSand = keptWorld(() => {
  const w = alone();
  run(w, seen, 1);
  const s = createSession(w, { scenario: "pickup-watched", seed: 1, autoPause: "off" });
  execute(s, "answer with one light");
  execute(s, "take off the passengers");
  run(w, (x) => x.cliff!.sand?.onSand !== undefined, 3);
  expect(w.cliff!.sand?.onSand).toBeDefined();
  return w;
});

describe("the watch at the cove, from the week's alarm", () => {
  it("is today's quiet pickup at the ordinary alarm: the old round, nobody at the cove, and nobody who tells of a light", () => {
    expect(coveWatch(0.2)).toEqual({ rounds: 1, men: 4, rest: [1200, 2400], picket: 0, told: 0, more: [2400, 3900] });
  });
  it("grows with the alarm, and never the other way", () => {
    const at = Array.from({ length: 21 }, (_, i) => coveWatch(i / 20));
    for (let i = 1; i < at.length; i++) {
      expect(at[i]!.rounds).toBeGreaterThanOrEqual(at[i - 1]!.rounds);
      expect(at[i]!.picket).toBeGreaterThanOrEqual(at[i - 1]!.picket);
      expect(at[i]!.told).toBeGreaterThanOrEqual(at[i - 1]!.told);
      expect(at[i]!.more[0]).toBeLessThanOrEqual(at[i - 1]!.more[0]);
    }
    expect(coveWatch(0.8).rounds).toBe(3);
    expect(coveWatch(0.8).picket).toBe(1);
  });
  it("defaults to a week in which Erquy was raided two days before, by the week's own rules", () => {
    expect(raidedTwoDaysBefore()).toBeGreaterThan(UNEASY);
    expect(pickupWatchedLevel(1).cliff!.pickup!.attention).toBe(raidedTwoDaysBefore());
  });
  it("is the same night for the same seed", () => expect(pickupWatchedLevel(3, { attention: 0.6 }).cliff).toEqual(pickupWatchedLevel(3, { attention: 0.6 }).cliff));
  it("tells the captain the week's signs in words, never the figure, and differently by the alarm", () => {
    const words = [0.2, 0.4, 0.7].map((attention) => {
      const w = pickupWatchedLevel(1, { attention });
      return run(w, (x) => x.cliff!.pickup!.told?.signs === true, 0.1).filter((e) => e.type === "CliffNight").map((e) => describeEvent(e, w)).join(" ");
    });
    expect(new Set(words).size).toBe(3);
    for (const w of words) expect(w).not.toMatch(/\d/);
  });
});

describe("the people hidden at the cove", () => {
  it("show no light while men are awake at a fire at the head of the beach, and the ship sees the fire", () => {
    const w = alone();
    w.cliff!.pickup!.picket = { x: -170, y: -690, men: 12, fireOut: w.t + 5400, beat: 0 };
    const events = run(w, seen, 5);
    expect(told(events)).toEqual(expect.arrayContaining(["fire", "fire-out"]));
    expect(seen(w)).toBe(true);
    expect(w.t).toBeGreaterThan(w.cliff!.pickup!.picket.fireOut + 1200);
    expect(fireOf(w)).toBeNull();
  });
  it("are not said by the first lieutenant to be hindered by soldiers he cannot see", () => {
    const w = alone();
    w.cliff!.pickup!.picket = { x: -170, y: -690, men: 12, fireOut: w.t + 5400, beat: 0 };
    run(w, () => false, 1);
    expect(levelStep(w)!.remind).toMatch(/fire/);
    expect(levelStep(w)!.remind).not.toMatch(/picket|sergeant|twelve/);
  });
  it("stay in the rocks till the boat is on the sand, then come down to her", () => {
    const w = onSand(), p = w.cliff!.pickup!.people;
    expect(Math.hypot(p.x - ROCKS.x, p.y - ROCKS.y)).toBeLessThan(5);
    run(w, () => p.doing === "at-boat", 1);
    expect(p.doing).toBe("at-boat");
  });
});

describe("several lanterns on the path", () => {
  const nights = () => { const w = pickupWatchedLevel(9, { attention: 0.6 }); return { w, events: run(w, () => false, 4.5) }; };
  it("are told one from another, never took for a man who could not have walked so far, and do not stop the clock while nothing can be done", () => {
    const { w, events } = nights(), cliff = events.filter((e) => e.type === "CliffNight" && ["lantern", "pace"].includes(String(e.data!.what))), said = cliff.map((e) => describeEvent(e, w));
    expect(said.some((x) => /The lantern to the (east|west)ward/.test(x ?? ""))).toBe(true);
    for (const e of cliff) if (/coming back/.test((describeEvent(e, w) ?? ""))) expect(Number(e.data!.lastMins) * 60).toBeGreaterThan(Number(e.data!.off));
    const before = w.lanterns![0]!.watch?.reported ?? Infinity;
    expect(cliff.filter((e) => e.t < before && (e.data!.stop || e.significance > 1))).toEqual([]);
  });
});

describe("with the boat on the sand", () => {
  const walker = (over: Partial<CliffParty>): CliffParty => ({ id: "p", kind: "round", men: 4, lanterns: 1, from: WEST_POST, to: 900, starts: 0, pace: PACE.round, doing: "walking", walked: true, x: -900, y: -700, ...over });
  const advised = (w: World) => nextStepAdvice(w) ?? "";
  it("the first lieutenant has a mind of his own about what he sees on the cliff", () => {
    const w = onSand(), quiet = advised(w);
    expect(quiet).toMatch(/leave her/);
    w.cliff!.parties = [walker({})];
    run(w, (x) => !!x.cliff!.watch!.follows.p?.pace, 1);
    const round = advised(w);
    w.cliff!.parties = [walker({ id: "q", kind: "company", men: 30, lanterns: 3, pace: PACE.company })];
    run(w, (x) => !!x.cliff!.watch!.follows.q?.pace, 1);
    const many = advised(w);
    expect(round).toMatch(/leave her/);
    expect(many).toMatch(/call her off/);
    expect(new Set([quiet, round, many]).size).toBe(3);
  });
  it("lies still for a lantern that goes by, and her officer says so when he is back", () => {
    const w = onSand();
    w.cliff!.parties = [walker({ x: -500 })];
    const events = run(w, (x) => x.service!.ended !== undefined, 4), report = events.find((e) => e.type === "LandingReported")!;
    expect(report.data!.lay).toBe(1);
    expect(describeEvent(report, w)).toMatch(/lay still/);
  });
});

describe("the sentry at the water's edge", () => {
  const picketed = (w: World) => { w.cliff!.pickup!.picket = { x: -170, y: -690, men: 12, fireOut: w.t - 3600, beat: 0 }; return w; };
  it("walks all the sand of the cove and back, at the edge of the tide", () => {
    const w = picketed(alone()), xs: number[] = [];
    for (let i = 0; i < 8; i++) {
      run(w, () => false, 1 / 6);
      const s = beachSentry(w)!, edge = -50 * tideHeight(w, w.t, s);
      expect(Math.abs(s.y - edge)).toBeLessThan(15);
      xs.push(s.x);
    }
    expect(Math.min(...xs)).toBeLessThan(-450);
    expect(Math.max(...xs)).toBeGreaterThan(450);
    expect(Math.max(...xs.map(Math.abs))).toBeLessThanOrEqual(700);
  });
  it("hears people at work at the boat when his walk brings him near, and rouses the picket", () => {
    const w = onSand();
    // He is a hundred and fifty metres off, and coming on.
    { const b = beatAt(w, errandBoat(w)!.ship.x - 150); picketed(w).cliff!.pickup!.picket!.beat = b; }
    run(w, (x) => !!x.cliff!.pickup!.picket!.roused || x.service!.ended !== undefined, 2);
    expect(w.cliff!.pickup!.picket!.roused).toBe(true);
    expect(w.cliff!.roused!.by).toBe("boat");
  });
  it("is lain still for within eighty metres, though he carries no lantern", () => {
    const w = onSand();
    { const b = beatAt(w, errandBoat(w)!.ship.x - 60); picketed(w).cliff!.pickup!.picket!.beat = b; }
    run(w, () => false, 1 / 1200);
    expect(w.cliff!.sand!.close).toBeDefined();
  });
});

describe("the letter afterwards", () => {
  const letter = (over: Record<string, unknown>) => cliffWords({ what: "letter", pickup: true, saved: [], left: [], taken: [], watch: { rounds: 3 }, picket: { men: 12, woke: false }, ...over });
  it("has the picket sleep through a quiet night, and not through muskets", () => {
    expect(letter({})).toMatch(/slept through it/);
    expect(letter({ roused: "boat" })).not.toMatch(/slept through it/);
  });
});

describe("near daylight", () => {
  /** Their light shown first at a quarter past six, and the boat sent for it. */
  const late = keptWorld(() => { const w = alone(); w.lanterns![0]!.from = 22.25 * 3600; w.t = 21.75 * 3600; w.sky = undefined; run(w, seen, 2); return w; }); // the night in between, with nothing in it, is not sailed
  it("the first lieutenant says that it will be day before she could be back", () => {
    const w = late();
    expect(levelStep(w)!.remind).toMatch(/day/);
    expect(levelStep(w)!.remind).toMatch(/two lights/);
  }, 120_000);
  it("the night is not over while the boat is in: she comes back with them, or is lost", () => {
    const w = late(), s = createSession(w, { scenario: "pickup-watched", seed: 1, autoPause: "off" });
    execute(s, "answer with one light");
    execute(s, "take off the passengers");
    run(w, (x) => !x.sky!.dark, 3);
    expect(errandBoat(w)).toBeTruthy();
    expect(w.service!.ended).toBeUndefined();
    const events = run(w, (x) => x.service!.ended !== undefined, 4);
    expect(w.service!.ended).toBe("taken-off");
    expect(events.some((e) => e.type === "CliffNight" && e.data!.what === "gone-out")).toBe(false);
  }, 120_000);
});

describe("the boat fetching them", () => {
  it("takes them in one at a time, three minutes each, and brings all four off", () => {
    const w = onSand(), p = w.cliff!.pickup!.people;
    run(w, () => p.doing === "at-boat", 1);
    const from = w.t;
    run(w, () => p.inBoat.length === 1, 1);
    expect(w.t - from).toBeGreaterThan(150);
    expect(w.t - from).toBeLessThan(210);
    const events = run(w, (x) => x.service!.ended !== undefined, 3);
    expect(w.service!.ended).toBe("taken-off");
    expect(p.saved).toHaveLength(4);
    expect(told(events)).toEqual(expect.arrayContaining(["all-out", "letter"]));
  });
  it("called off with two in her, brings those two, and the rest show their light again and can be fetched", () => {
    const w = onSand(), p = w.cliff!.pickup!.people;
    run(w, () => p.inBoat.length === 2, 1);
    lightToShore(w, 1);
    const events = run(w, (x) => !errandBoat(x) && x.service!.ended === undefined, 2);
    expect(events.some((e) => e.type === "LandingReported")).toBe(true);
    expect(p.saved.length).toBeGreaterThanOrEqual(2);
    expect(p.saved.length).toBeLessThan(4);
    const left = 4 - p.saved.length;
    expect(w.shoreParties![0]!.count).toBe(left);
    expect(run(w, () => false, 1).some((e) => e.type === "ShoreLight")).toBe(true);
    const s = createSession(w, { scenario: "pickup-watched", seed: 1, autoPause: "off" });
    execute(s, "answer with one light");
    execute(s, "take off the passengers");
    run(w, (x) => x.service!.ended !== undefined, 4);
    expect(p.saved).toHaveLength(4);
    expect(new Set(p.saved).size).toBe(4);
  });
  it("home with some and the rest taken, the night is over, and those in her are counted as fetched", () => {
    const w = onSand(), p = w.cliff!.pickup!.people, party = w.shoreParties![0]!;
    run(w, () => p.inBoat.length === 2, 1);
    lightToShore(w, 1);
    run(w, (x) => x.cliff!.sand?.off !== undefined && boatOfficerOf(errandBoat(x))?.landing?.cut !== undefined, 1);
    p.taken = party.names!; party.names = []; party.count = 0;
    const events = run(w, (x) => x.service!.ended !== undefined, 2);
    expect(w.service!.ended).toBe("taken-off");
    expect(events.find((e) => e.type === "ServiceEnded")!.data!.saved).toHaveLength(p.saved.length);
    expect(p.saved.length).toBeGreaterThanOrEqual(2);
  });
  it("is given up, and nobody taken in, when it is called off before they are down to her", () => {
    const w = onSand();
    lightToShore(w, 1);
    run(w, (x) => !errandBoat(x), 2);
    expect(w.cliff!.pickup!.people.saved).toEqual([]);
    expect(boatOfficerOf(errandBoat(w))).toBeFalsy();
    expect(w.service!.ended).toBeUndefined();
  });
});
