/** Lanterns on the cliff path (docs/design/the-cliff-path.md): the parties, the boat on the sand, the lights and the jolly boat. */
import { describe, expect, it } from "vitest";
import { cliffLevel } from "../../src/cli/cliff-level.ts";
import { drawCliff, lanternOf, PACE, WAY_DOWN, WEST_POST, type CliffParty } from "../../src/orders/cliff.ts";
import { lightToShore, NOISY, sendDecoy } from "../../src/orders/cliff-boat.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { errandBoat } from "../../src/orders/landing.ts";
import { levelStep } from "../../src/orders/level-orders.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { keptWorld } from "../support/kept.ts";

const party = (over: Partial<CliffParty>): CliffParty => ({ id: "p", kind: "round", men: 4, lanterns: 1, from: WEST_POST, to: 900, starts: 0, pace: PACE.round, doing: "walking", walked: true, x: WEST_POST, y: -400, ...over });
function run(w: World, until: (w: World) => boolean, hours = 4): GameEvent[] {
  const end = w.t + hours * 3600, all: GameEvent[] = [];
  while (w.t < end && !until(w)) all.push(...stepWorld(w));
  return all;
}
/** Seed 1's night, begun once (she is sailed in and brought to her anchor each time it is made), each test given its own copy. */
const nightOne = keptWorld(() => cliffLevel(1));
/** That night with its own people sent home, run on until the friends' light is reported. */
const lightReported = keptWorld(() => {
  const w = nightOne();
  w.cliff!.parties = [];
  run(w, (x) => x.lanterns![0]!.watch?.reported !== undefined, 1);
  return w;
});
/** The boat put on the sand with the four in her, the night's own people sent home. */
const onSand = keptWorld(() => {
  const w = lightReported();
  const s = createSession(w, { scenario: "cliff-path", seed: 1, autoPause: "off" });
  execute(s, "answer with one light");
  execute(s, "land the passengers at the cove");
  run(w, (x) => x.cliff!.sand?.onSand !== undefined, 3);
  expect(w.cliff!.sand?.onSand).toBeDefined();
  return w;
});
const told = (events: GameEvent[]) => events.filter((e) => e.type === "CliffNight").map((e) => e.data!.what);

describe("the night's people", () => {
  it("is the round every night, and on some an officer or a company, the same for the same seed", () => {
    const levels = Array.from({ length: 6 }, (_, i) => cliffLevel(i + 1)); // the draw reads a night and changes nothing in it
    const nights = Array.from({ length: 60 }, (_, i) => drawCliff(levels[i % 6]!, 40_000 + i));
    expect(nights.every((n) => n[0]!.kind === "round")).toBe(true);
    const seeds = new Set(levels.map((w) => w.cliff!.parties.map((p) => p.kind).join()));
    for (let seed = 7; seed <= 24 && seeds.size <= 2; seed++) seeds.add(cliffLevel(seed).cliff!.parties.map((p) => p.kind).join());
    expect(seeds.size).toBeGreaterThan(2);
    expect(cliffLevel(3).cliff!.parties).toEqual(levels[2]!.cliff!.parties);
  }, 120_000);
  it("shows no lantern at a post, or when they have covered it", () => {
    const w = nightOne();
    expect(lanternOf(w, party({}))).not.toBeNull();
    expect(lanternOf(w, party({ doing: "waiting" }))).toBeNull();
    expect(lanternOf(w, party({ dark: true }))).toBeNull();
  });
  it("is on no other level", () => expect(landingLevel(1).cliff).toBeUndefined());
});

describe("the boat on the sand", () => {
  it("lands them one at a time, and all four in some twelve minutes when nobody comes", () => {
    const w = onSand(), from = w.t;
    run(w, (x) => x.cliff!.landed.length === 1, 1);
    expect(w.t - from).toBeGreaterThan(150);
    expect(w.t - from).toBeLessThan(210);
    const events = run(w, (x) => x.service!.ended !== undefined, 3);
    expect(w.cliff!.landed.map((x) => x.who)).toEqual(["the young woman", "the count", "his nephew", "the priest"]);
    expect(w.service!.ended).toBe("landed");
    expect(told(events)).toContain("all-out");
  }, 120_000);
  it("comes off at one light with those still in her, and those landed go on with their friends", () => {
    const w = onSand();
    run(w, (x) => x.cliff!.landed.length === 2, 1);
    lightToShore(w, 1);
    const events = run(w, (x) => x.service!.ended !== undefined, 3);
    expect(w.cliff!.landed).toHaveLength(2);
    expect(w.service!.ended).toBe("part-landed");
    expect(levelStep(w)?.remind).toMatch(/\(stand out to sea\)$/); // or a captain who does as he is told lies there till day
    expect(w.shoreParties![0]).toMatchObject({ where: "ship", count: 2, names: ["his nephew", "the priest"] });
    expect(events.find((e) => e.type === "LandingReported")!.data).toMatchObject({ cut: "called", out: ["the young woman", "the count"] });
  }, 120_000);
  it("come off with nobody landed, the friends show their light again if nobody is about, and not with a company on the sand", () => {
    for (const quiet of [true, false]) {
      const w = onSand();
      lightToShore(w, 1);
      if (!quiet) w.cliff!.parties.push(party({ kind: "company", men: 30, dark: true, x: WAY_DOWN - 600, y: -700, to: WAY_DOWN, pace: PACE.company }));
      run(w, (x) => x.shoreParties![0]!.where === "ship", 2);
      expect(w.cliff!.landed).toHaveLength(0);
      const events = run(w, () => false, 1);
      expect(events.some((e) => e.type === "ShoreLight"), String(quiet)).toBe(quiet);
      expect(events.map((e) => e.type)).not.toContain("DistanceDoubted");
    }
  }, 120_000);
  it("stops work while a lantern is in her officer's sight, and goes on when it has been gone five minutes", () => {
    const w = onSand();
    w.cliff!.parties.push(party({ x: -300, y: -700, to: 900 }));
    run(w, (x) => x.cliff!.sand!.close !== undefined, 0.2);
    const n = w.cliff!.landed.length;
    run(w, (x) => x.cliff!.sand!.close === undefined, 1);
    expect(w.cliff!.landed.length).toBe(n);
    run(w, (x) => x.service!.ended !== undefined, 3);
    expect(w.service!.ended).toBe("landed");
    expect(w.cliff!.roused).toBeUndefined(); // a man on the path does not see a boat lying close on the sand
  }, 120_000);
  it("is caught, or driven off under fire, when a company comes down in the dark and nobody calls her off", () => {
    const w = onSand();
    w.cliff!.parties.push(party({ kind: "company", men: 30, dark: true, x: WAY_DOWN - 60, y: -700, to: WAY_DOWN, pace: PACE.company }));
    const events = run(w, (x) => x.service!.ended !== undefined, 3);
    expect(told(events)).toContain("shots");
    expect(["boat-taken", "part-landed", "not-landed"]).toContain(w.service!.ended);
    expect(w.cliff!.roused?.by).toBe("boat");
  }, 120_000);
});

describe("before she goes in", () => {
  it("called off while the passengers are still going down into her, she is told by word of mouth, and does not go", () => {
    const w = lightReported();
    const s = createSession(w, { scenario: "cliff-path", seed: 1, autoPause: "off" });
    execute(s, "answer with one light");
    execute(s, "land the passengers at the cove");
    run(w, (x) => x.ships.some((v) => v.officer?.kind === "boat" && v.officer.landing?.stage === "embarking"), 0.5);
    expect(execute(s, "call the boat off").join()).toMatch(/within hail/);
    expect(w.cliff!.shown).toBeUndefined();
    const from = w.t, events = run(w, (x) => errandBoat(x) === null, 1);
    expect(events.find((e) => e.type === "LandingReported")?.data?.cut).toBe("hailed");
    expect(w.t - from).toBeLessThan(600);
    expect(w.shoreParties![0]).toMatchObject({ where: "ship", count: 4 });
    expect(w.cliff!.sand?.onSand).toBeUndefined();
  }, 120_000);
  it("soldiers seen to go to the beach before the friends' light: he is told there will be no landing, and may give it up", () => {
    const w = nightOne();
    w.cliff!.parties = [party({ kind: "company", men: 30, lanterns: 3, x: -1000, y: -600, to: WAY_DOWN, pace: PACE.company })];
    w.lanterns![0]!.from = w.t + 1800;
    run(w, () => false, 2);
    expect(levelStep(w)?.remind).toMatch(/driven off.*\(come back tomorrow\)/);
  }, 120_000);
});

describe("on her way in", () => {
  it("does not stop for a lantern far off along the cliff, and lies in one place for one that is near", () => {
    const w = lightReported();
    const s = createSession(w, { scenario: "cliff-path", seed: 1, autoPause: "off" });
    execute(s, "answer with one light");
    execute(s, "land the passengers at the cove");
    const boat = () => w.ships.find((v) => v.officer?.kind === "boat" && v.officer.landing)!;
    run(w, () => boat()?.ship.y < 200, 1);
    w.cliff!.parties = [party({ x: -1200, y: -400, to: -1201, pace: 0.0001 })];
    run(w, () => false, 0.05);
    expect(w.cliff!.sand?.close).toBeUndefined();
    w.cliff!.parties = [party({ x: 0, y: -700, to: 1, pace: 0.0001 })];
    run(w, (x) => x.cliff!.sand?.close?.at !== undefined, 1);
    const at = { ...boat().ship };
    run(w, () => false, 0.4);
    expect(Math.hypot(boat().ship.x - at.x, boat().ship.y - at.y)).toBeLessThan(60);
  }, 120_000);
  it("the master does not doubt his place when their light was only covered from a lantern", () => {
    const w = nightOne();
    w.cliff!.parties = [party({ x: 300, y: -700, to: -900, from: 900 })];
    const events = run(w, (x) => x.lanterns![0]!.watch?.reported !== undefined, 2);
    expect(w.t - w.lanterns![0]!.from).toBeGreaterThan(600);
    expect(events.map((e) => e.type)).not.toContain("DistanceDoubted");
  }, 120_000);
});

describe("the lights and the jolly boat", () => {
  it("a light toward the beach may bring the round down to look", () => {
    const down = Array.from({ length: 12 }, (_, i) => {
      const w = nightOne();
      w.cliff!.parties = [party({ id: `r${i}`, x: -400, y: -700 })];
      lightToShore(w, 1);
      stepWorld(w);
      return w.cliff!.parties[0]!.doing;
    });
    expect(new Set(down)).toEqual(new Set(["walking", "to-beach"]));
  }, 120_000);
  it("goes to the point, makes her noise, rouses the coast, and draws the round to it; and they come back", () => {
    const w = nightOne();
    w.cliff!.parties = [party({ x: -500, y: -700 })];
    expect(sendDecoy(w, "west", false)).toBe("away");
    const events = run(w, (x) => x.cliff!.decoy.stage === "noise", 1);
    expect(told(events)).toContain("noise");
    expect(w.cliff!.roused?.by).toBe("noise");
    run(w, (x) => x.cliff!.parties[0]!.doing !== "walking" && x.cliff!.parties[0]!.doing !== "waiting", 0.1);
    expect(w.cliff!.parties[0]!.doing).toBe("drawn");
    run(w, (x) => x.cliff!.parties[0]!.doing === "walking", 1);
    expect(w.cliff!.parties[0]!.x).toBeCloseTo(NOISY.west.x, -2);
  }, 120_000);
  it("lies off the point till she is shown a light", () => {
    const w = nightOne();
    w.cliff!.parties = [];
    sendDecoy(w, "east", true);
    run(w, (x) => x.cliff!.decoy.stage === "lying", 1);
    run(w, () => false, 0.2);
    expect(w.cliff!.roused).toBeUndefined();
    expect(sendDecoy(w, undefined, false)).toBe("at once");
    expect(w.cliff!.decoy.stage).toBe("noise");
  }, 120_000);
});

describe("what the pages are given", () => {
  it("the deck sees each lantern of a party as a light, and not whose it is; the god view marks who they are", () => {
    const w = nightOne();
    w.cliff!.parties = [party({ kind: "company", men: 30, lanterns: 3, x: -500, y: -700, to: WAY_DOWN })];
    const f = captainFrame(w);
    expect(f.lights?.filter((l) => l.kind === "lantern")).toHaveLength(3);
    expect(f.lights!.map((l) => l.name)).toEqual(["a light", "a light", "a light"]);
    expect(snapshot(w).lanterns!.map((l) => l.name).join()).toMatch(/a company, 30 men/);
  });
});

describe("what the watch says", () => {
  it("tells a lantern when it shows, its pace, and its going out, and never whose it is", () => {
    const w = onSand();
    w.cliff!.parties.push(party({ id: "c", kind: "company", men: 30, lanterns: 2, covers: true, x: -1900, y: -400, to: WAY_DOWN, pace: PACE.company }));
    const events = run(w, (x) => x.cliff!.sand?.off !== undefined || x.service!.ended !== undefined, 1);
    expect(told(events).slice(0, 3)).toEqual(["lantern", "pace", "choices"]);
    expect(told(events)).toContain("gone-out");
    expect(JSON.stringify(events.filter((e) => e.type === "CliffNight" && e.data!.what !== "letter"))).not.toMatch(/company|officer's|thirty/);
  }, 120_000);
  it("counsels the captain of the lanterns that will be there first, and answers what lanterns there are", () => {
    const w = onSand();
    w.cliff!.parties.push(party({ id: "c", kind: "company", men: 30, lanterns: 3, x: -1700, y: -400, to: WAY_DOWN, pace: PACE.company }));
    run(w, () => false, 0.12);
    w.cliff!.parties.push(party({ id: "r", x: 890, y: -550, from: 900, to: WEST_POST, pace: 0.4 }));
    const events = run(w, (x) => !!x.cliff!.watch?.follows.r?.pace, 0.3);
    expect(w.cliff!.watch!.follows.r!.pace).toBeDefined();
    expect(events.filter((e) => e.data?.what === "choices" && e.data.side === "east")).toEqual([]);
    const s = createSession(w, { scenario: "cliff-path", seed: 1, autoPause: "off" });
    const said = execute(s, "any lanterns on the cliff?").join();
    expect(said).toMatch(/Officer of the watch: Three lanterns together: .* to the westward of the beach, and over it in about .*A lantern: .* to the eastward/);
  }, 120_000);
  it("a light shown before the soldiers were there is no news of the beach after", () => {
    const w = nightOne();
    w.cliff!.parties = [party({ id: "c", kind: "company", men: 30, lanterns: 2, covers: true, x: -1700, y: -400, to: WAY_DOWN, pace: PACE.company })];
    run(w, (x) => x.cliff!.watch?.beach !== undefined, 1);
    const beach = w.cliff!.watch!.beach!;
    w.lanterns![0]!.watch = { group: 0, seen: 3, lit: false, told: true, reported: 3, bearing: 180, at: beach - 200, toldAt: beach - 200 };
    expect(levelStep(w)?.remind).toMatch(/not on the beach yet/);
    run(w, (x) => x.t > beach + 300, 1);
    expect(levelStep(w)?.remind).toMatch(/no light from the shore since those lanterns/);
    const s = createSession(w, { scenario: "cliff-path", seed: 1, autoPause: "off" });
    const advice = execute(s, "what would you advise?").join();
    expect(advice).toMatch(/not send the boat until we do/);
    expect(advice).not.toMatch(/quarter past seven/);
  }, 120_000);
  it("ends with a letter that says who they were", () => {
    const w = onSand();
    const events = run(w, (x) => x.service!.ended !== undefined, 3);
    expect(told(events)).toContain("letter");
  }, 120_000);
});
