/** Every lesson sailed to its end by a captain who does what the book says and nothing else (learning-the-ropes.md, "It must never be wrong"): from its beginning, and from where he has spoilt it. */
import { describe, expect, it } from "vitest";
import { execute, ruledLines, tick, type Session } from "../../src/cli/session.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { rangeTo } from "../../src/core/relative.ts";
import { CABLE } from "../../src/core/units.ts";
import { knownOf } from "../../src/orders/known.ts";
import { ours } from "../../src/orders/world.ts";
import { perceive } from "../../src/present/view.ts";
import { pageOf } from "../../src/cli/learning.ts";
import { LESSONS } from "../../src/learn/lessons.ts";
import { byTheBook, lesson } from "./by-the-book.ts";

/** What he did first, and how long he left it so (s of his own time). */
const SPOILT: Record<string, [string[], number]> = {
  "gone the wrong way": [["steer west", "x20"], 25],
  "stopped, with every sail spilled": [["stop the ship"], 120],
  "hove to": [["heave to", "x20"], 15],
  "on the other tack": [["wear", "x20"], 20],
  "no sail on her": [["take in all sail", "x20"], 20],
  "a line that nobody follows": [["wibble the grockle"], 1],
};

describe("by the book alone", () => {
  for (const l of LESSONS) {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) it(`${l.id}, seed ${seed}`, () => {
      const s = lesson(l.id, seed), r = byTheBook(s);
      expect(r.unread).toEqual([]);
      expect(r.over, r.lines.join(" | ")).toBe(true);
      expect(r.amiss, "nothing went amiss").toEqual([]);
      expect(r.wallS, "minutes of his").toBeLessThan(8 * 60);
      expect(perceive(s.clock.world).damage, "nothing carried away").toEqual([]);
    });
    for (const pace of [3, 30]) it(`${l.id}, by one who ${pace < 10 ? "does not stop to read" : "reads slowly"}`, () => {
      const r = byTheBook(lesson(l.id, 4), { pace });
      expect(r.over, r.lines.join(" | ")).toBe(true);
      expect(r.unread).toEqual([]);
    });
    for (const [how, [lines, wait]] of Object.entries(SPOILT)) it(`${l.id}, ${how}`, () => {
      const s = lesson(l.id, 1);
      for (const x of lines) execute(s, x);
      for (let i = 0; i < wait; i++) tick(s, 1);
      const r = byTheBook(s, { turns: 90 });
      expect(r.unread).toEqual([]);
      expect(r.over, r.lines.join(" | ")).toBe(true);
    });
  }
});

describe("the strange sail, by one who does it in his own order (docs/review/lessons-stranger.md)", () => {
  const met = (s: Session) => [...s.learn!.met];
  /** On at twenty times till it is so, or a quarter of an hour of his has gone. */
  const till = (s: Session, so: () => boolean) => { for (let i = 0; i < 400 && !so(); i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); } };
  const her = (s: Session) => s.clock.world.ships.find((v) => v.id === "stranger")!;
  it("asked before anything is in sight, it is still to be asked", () => {
    const s = lesson("strange");
    execute(s, "what do you see?"); execute(s, "x20");
    till(s, () => !!knownOf(ours(s.clock.world), "stranger"));
    expect(met(s)).toEqual([]);
    execute(s, "what do you make of her?");
    expect(met(s)).toEqual(["ask"]);
  });
  it.each([1, 2, 3, 4])("his colours shown two miles off, she answers them all the same (seed %i)", (seed) => {
    const s = lesson("strange", seed);
    execute(s, "x20");
    till(s, () => !!knownOf(ours(s.clock.world), "stranger"));
    execute(s, "what do you make of her?"); execute(s, "make for her");
    till(s, () => rangeTo(ours(s.clock.world).ship, her(s).ship) < 17 * CABLE);
    execute(s, "show our flag");
    till(s, () => s.learn!.over);
    expect(met(s)).toEqual(["ask", "ours", "hers"]);
  });
});

describe("what the lessons tell is so (docs/review/lessons-stranger.md)", () => {
  const say = (s: Session) => { const p = pageOf(s.learn!, s.clock); return [p.say, p.more ?? ""].join(" "); };
  it("the first time that he is told to hurry the clock, he is told what x20 is", () => {
    const s = lesson("talk"); execute(s, "what do I do now?"); execute(s, "get her under way");
    expect(pageOf(s.learn!, s.clock)).toMatchObject({ line: "x20", say: expect.stringMatching(/twenty seconds of hers/) });
  });
  it("a cable is said to be two hundred yards where it is first met", () => expect(LESSONS.find((l) => l.id === "buoy")!.aims.map((a) => a.words).join()).toContain("two hundred yards"));
  it("sail enough set to be seen is no longer called three small sails", () => {
    const s = lesson("sail");
    expect(say(s)).toContain("three small sails");
    execute(s, "set reefed topsails"); execute(s, "x20");
    for (let i = 0; i < 60 && pageOf(s.learn!, s.clock).line !== "set plain sail"; i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); }
    expect(pageOf(s.learn!, s.clock).line).toBe("set plain sail");
    expect(say(s)).not.toContain("three small sails");
  });
  it("she is not said to be upright with the sail off her in a strong breeze, for she leans still", () => {
    const s = lesson("sail"); byTheBook(s);
    expect(Math.abs(ours(s.clock.world).ship.heel)).toBeGreaterThan(5);
    expect(s.learn!.lesson!.ending.join(" ")).not.toContain("upright");
  });
});

/** On at twenty times till it is so, or a quarter of an hour of his has gone. */
const until = (s: Session, so: () => boolean) => { for (let i = 0; i < 900 && !so(); i++) { if (s.clock.paused) execute(s, "x20"); tick(s, 1); } };

describe("the great guns: she is turned till they bear", () => {
  const cask = (s: Session) => s.clock.world.objects.find((o) => o.id === "cask")!;
  const page = (s: Session) => pageOf(s.learn!, s.clock);
  const ran = (seed = 1): Session => { const s = lesson("guns", seed); byTheBook(s, { done: () => s.learn!.met.has("out") }); return s; };
  it("they have leave to fire, and the cask is ahead, where no gun points: he is told to turn her, and the words for it do it", () => {
    const s = ran();
    until(s, () => page(s).line === "bring the guns to bear on the cask");
    expect(s.learn!.met.has("fire")).toBe(false);
    expect(execute(s, "do the guns bear?").join()).toMatch(/No, sir: it's .*(?:ahead|bow)/);
    expect(execute(s, "bring the guns to bear on the cask").join()).toMatch(/I'll yaw her to E(SE| by S)? to bring the starboard broadside to bear, and/);
    expect(page(s).say).toContain("She is turning");
    expect(s.clock.rate, "slowly enough to be seen").toBeLessThan(5);
    execute(s, "x20"); tick(s, 0.5);
    expect(page(s).line, "x20 is not offered where it would be undone").toBeUndefined();
    until(s, () => s.learn!.over);
    expect(rangeTo(ours(s.clock.world).ship, cask(s))).toBeLessThan(4 * CABLE);
  });
  it.each(["steer east", "steer west", "yaw to bring the guns to bear", "turn so the guns point at the cask"])("“%s” will do it as well", (line) => {
    const s = ran();
    until(s, () => page(s).line === "bring the guns to bear on the cask");
    if (line === "steer west") execute(s, "run out the larboard guns");
    execute(s, line);
    until(s, () => s.learn!.over);
    expect(s.learn!.met.has("bear")).toBe(true);
  });
  it("turned before they may fire, he sees that they bear, and has only to say the word", () => {
    const s = lesson("guns");
    byTheBook(s, { done: () => pageOf(s.learn!, s.clock).line === "fire as they bear" });
    until(s, () => rangeTo(ours(s.clock.world).ship, cask(s)) < 3 * CABLE);
    execute(s, "steer east");
    until(s, () => page(s).say.includes("They bear"));
    expect(page(s).line).toBe("fire as they bear");
    expect(byTheBook(s).over).toBe(true);
  });
  it("turned the wrong way, with the cask over the side whose guns are in, he is told so", () => {
    const s = ran();
    until(s, () => page(s).line === "bring the guns to bear on the cask");
    execute(s, "steer west");
    until(s, () => !!page(s).amiss);
    expect(page(s).amiss).toMatch(/other side/);
    expect(byTheBook(s).over).toBe(true);
  });
});

describe("a place with nothing at it: the rule, and what it is good for", () => {
  const page = (s: Session) => pageOf(s.learn!, s.clock);
  const marked = (seed = 1) => { const s = lesson("chart", seed); byTheBook(s, { done: () => s.learn!.met.has("mark") }); return s; };
  const world = (s: Session) => s.clock.world;
  const line = (s: Session, to = world(s).waypoints!.at(-1)!) => ({ id: "1", a: toLatLon(world(s).origin, ours(world(s)).ship), b: toLatLon(world(s).origin, to) });
  it("the place marked, he is shown the rule, and the words that ask the same of the master", () => {
    const p = page(marked());
    expect(p.line).toBeUndefined();
    expect(p.key).toMatchObject({ words: "Take up “Rule from the ship”", key: "rule-ship", line: "how long to waypoint P?" });
  });
  it("a line ruled from her to the place, the clock stopped or not: he has the course and the time, and may send her by either", () => {
    const s = marked();
    s.clock.paused = true;
    ruledLines(s, [line(s)]);
    expect([...s.learn!.met]).toContain("rule");
    expect(page(s).say).toMatch(/S(?:SE|E by S|outh).*\b(?:minutes)\b/);
    expect(page(s).line).toBe("make for waypoint P");
    const course = /“(steer [^”]+)”/.exec(page(s).say)![1]!;
    execute(s, course);
    expect(page(s).say).toContain("on her way");
    until(s, () => s.learn!.over);
  });
  it("a line to somewhere else is not it", () => {
    const s = marked();
    ruledLines(s, [line(s, { ...world(s).waypoints![0]!, x: 4000, y: 4000 })]);
    expect([...s.learn!.met]).not.toContain("rule");
    expect(page(s).amiss).toMatch(/somewhere else/);
  });
  it.each(["how long to waypoint P?", "how long will it take to get to waypoint P?", "what is the course to waypoint P?", "when shall we be at waypoint P?", "how far is it to the waypoint?"])("“%s”: the master has it off the chart, with the time", (ask) => {
    const s = marked();
    expect(execute(s, ask).join()).toMatch(/Waypoint P bears .*, by account, sir\. About .* minutes at seven/);
    expect([...s.learn!.met]).toContain("rule");
  });
  it("sent there without it, he is not kept back for the want of a line", () => {
    const s = marked();
    execute(s, "make for waypoint P");
    until(s, () => s.learn!.over);
    expect(s.learn!.over).toBe(true);
  });
});

describe("alongside: the hoy with the ship's cheese in her", () => {
  const page = (s: Session) => pageOf(s.learn!, s.clock);
  it("he is taken through it a thing at a time: the chase, the side, the grapnels, the boarders", () => {
    const s = lesson("alongside"), r = byTheBook(s, { turns: 90 });
    expect(r.over).toBe(true);
    expect([...new Set(r.lines)].filter((l) => !/^(?:x\d+|resume|yes|no)$/.test(l))).toEqual(["chase the hoy", "lay the hoy aboard on her lee side", "grapple", "boarders away"]);
  });
  it("on the other side, if he will: she is taken from to windward as well", () => {
    const s = lesson("alongside");
    byTheBook(s, { done: () => page(s).line === "lay the hoy aboard on her lee side" });
    execute(s, "lay the hoy aboard to windward");
    expect(byTheBook(s, { turns: 90 }).over).toBe(true);
  });
  it("her: the hoy is what is to be boarded, till she is, and then the people may leave their quarters", () => {
    const s = lesson("alongside");
    expect(execute(s, "grapple her").join()).toMatch(/not alongside/i);
    byTheBook(s, { turns: 90 });
    expect(s.clock.world.toBoard).toBeUndefined();
  });
});
