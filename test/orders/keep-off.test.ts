/**
 * Hove to off the place he was sent to, in a stream that carries her away (the user's journals of mission 2: "make for the
 * cove", and two hours later she lay four miles from it, the light never seen). He works her back to it, and says so once.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { anchorChecks } from "../../src/orders/anchor-watch.ts";
import type { Inquiry } from "../../src/orders/officers.ts";
import { intentions } from "../../src/present/con.ts";
import { describeEvent, inquiryWords } from "../../src/present/text.ts";
import { keptWorld } from "../support/kept.ts";

const HOUR = 3600;

/** Off the cove at four in the afternoon, his reckoning right, a mile and a half to windward of where he would lie, the flood found. */
function offTheCove(): World {
  const w = landingLevel(4, 29), v = ours(w);
  Object.assign(v.ship, { x: -2200, y: 3600 });
  Object.assign(w.reckoned!, { x: -2200, y: 3600 });
  w.reckoned!.doubt = { t: w.t, base: 600, run: 0, by: { kind: "start" } };
  w.tideSet = { known: { t: w.t, east: 1.5 * KNOT, north: 0, by: "land", part: 1 }, first: 90 };
  issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
  return w;
}

/** Run on, every question of his answered no, and what was told. `each`, giving true, ends it. */
function run(w: World, seconds: number, each?: (w: World, said: GameEvent[]) => unknown): GameEvent[] {
  const said: GameEvent[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    said.push(...stepWorld(w));
    if (w.officers.inquiry) { const spec = answerInquiry(w, "no"); if (spec) issueOrder(w, spec); }
    if (each?.(w, said) === true) break;
  }
  return said;
}

const arrive = (w: World) => { let done = false; run(w, 2 * HOUR, (_, said) => (done = said.some((e) => e.type === "OrderCompleted"))); return done; };
/** Come to her place off the cove and hove to there: played once, each test given its own copy. */
const arrived = keptWorld(() => { const w = offTheCove(); expect(arrive(w)).toBe(true); return w; });

describe("hove to off the cove, and the stream carrying her from it", () => {
  it("he fills and works her back to her place, and says so once", () => {
    const w = arrived();
    const at = { ...reckonedOf(w) };
    let most = 0;
    const said = run(w, 1.5 * HOUR, () => { const r = reckonedOf(w); most = Math.max(most, Math.hypot(r.x - at.x, r.y - at.y)); });
    const told = said.filter((e) => e.type === "WorksBack" || e.type === "SetHoveTo");
    expect(told).toHaveLength(1);
    expect(said.filter((e) => e.type === "HandsChanged"), "the ship is his while he keeps her there").toEqual([]);
    expect(describeEvent(told[0]!, w)).toMatch(/^Master: She'll not lie here hove to, sir: the stream will carry us .* to the \w+ward in the hour\. I'll fill as she's set away, and work her up off the cove again\.$/);
    expect(said.filter((e) => e.type === "OrderCompleted" && e.data!.kind === "make-for"), "no call for orders each time she is back").toEqual([]);
    expect(most).toBeLessThan(1.35 * NAUTICAL_MILE); // by seeds 4 to 6, 1920 to 2340 m; left to it, she would be two miles and more to leeward
  });

  it("with the pilot aboard, he says how the tide will take her and the master what he does about it", () => {
    const w = landingLevel(4, 29, "flood", { pilot: true }), v = ours(w);
    Object.assign(v.ship, { x: -2200, y: 3600 });
    Object.assign(w.reckoned!, { x: -2200, y: 3600 });
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    arrive(w);
    const said = run(w, 1.5 * HOUR), told = said.filter((e) => e.type === "WorksBack");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toMatch(/^Master: We're set .*: I'll fill and work her up off the cove again/);
    for (const e of said.filter((e) => e.type === "SetHoveTo")) expect(describeEvent(e, w)).toMatch(/She'll not lie here, Captain/);
  });

  it("left hove to by the captain's own order, or given another, she is let be", () => {
    for (const spec of [{ kind: "heave-to" }, { kind: "steer", heading: 0 }] as const) {
      const w = arrived();
      issueOrder(w, spec);
      expect(run(w, 0.75 * HOUR).filter((e) => e.type === "WorksBack")).toEqual([]);
      expect(w.keepOff).toBeUndefined();
    }
  });

  it("their light in sight but our answer not seen, he works her back still: she must be near enough to be answered from (the newcomer's landing, seed 8)", () => {
    const w = arrived();
    let worked = false;
    run(w, HOUR, () => {
      worked ||= !!w.keepOff?.board;
      for (const l of w.lanterns ?? []) l.watch = { ...(l.watch ?? { group: 0, seen: 3, lit: false, told: true }), at: w.t, reported: w.t };
      return worked;
    });
    expect(worked).toBe(true);
  });

  it("our answer seen, he keeps her where she lies: there is a boat to hoist out", () => {
    const w = arrived();
    const at = { ...reckonedOf(w) };
    for (const l of w.lanterns ?? []) { l.watch = { group: 0, seen: 3, lit: false, told: true, at: w.t, reported: w.t }; l.answered = w.t; }
    const said = run(w, HOUR);
    expect(said.filter((e) => e.type === "WorksBack")).toEqual([]);
    expect(w.keepOff?.board).toBeUndefined();
    expect(reckonedOf(w).x).toBeGreaterThan(at.x);
  });

  it("in a stream too weak to speak of at first, he says it when he first works her back", () => {
    const w = arrived();
    w.tideSet!.hoveTold = true;
    delete w.keepOff!.told;
    const said = run(w, 1.5 * HOUR).filter((e) => e.type === "WorksBack");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/^Master: We're set .* to the \w+ward, sir: I'll fill and work her up off the cove again, and so keep her there\.$/);
  });

  it("the light overdue while he works her back, the first lieutenant says so, and what to do: his own orders are not the captain's (the newcomer's landing, seed 6)", () => {
    const w = arrived();
    for (const l of w.lanterns!) { l.x = 1e6; l.y = 1e6; } // a light she cannot see from here
    w.t = w.lanterns![0]!.from; w.sky = undefined; ours(w).lights = "darkened";
    let worked = false, read = 0, words = "";
    const OVERDUE = /No light yet from the shore, sir\..*we should have seen it by now if we lay where we think\..*Shall we .+\? \((?:take us closer to the land|make for .+)\)/;
    run(w, 2 * HOUR, (_, said) => {
      worked ||= !!w.keepOff?.board;
      for (; read < said.length; read++) if (said[read]!.type === "LevelReminder") words += `${describeEvent(said[read]!, w)}\n`;
      return worked && OVERDUE.test(words);
    });
    expect(worked).toBe(true);
    expect(words).toMatch(OVERDUE);
  });

  it("asked what he intends, he says he keeps her there", () => {
    const w = arrived();
    run(w, 600);
    expect(intentions(w)).toBe("Sir, I intend to keep her off the cove, and work her back as the stream sets her away.");
  });
});

describe("making for the cove, and gaining nothing against the stream", () => {
  it("where there is ground for it, he offers to anchor and wait for the turn of it", () => {
    const w = landingLevel(4, 29);
    Object.assign(ours(w).ship, { x: -450, y: 1500 });
    Object.assign(w.reckoned!, { x: -450, y: 1500 });
    w.tideSet = { known: { t: w.t, east: 1.5 * KNOT, north: 0, by: "land", part: 1 }, first: 90, stemTold: true, stemAt: w.t };
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    const offer = () => anchorChecks(w).find((f) => f.kind === "anchor-to-wait");
    expect(offer()?.facts).toMatchObject({ tide: "yes" });
    expect(inquiryWords({ ...offer()!, facts: { fathoms: "22", ground: "sand", tide: "yes" } } as unknown as Inquiry, w)).toBe("Shall I let go the anchor, sir, and wait for the stream to turn? Twenty-two fathoms, sand.");
    w.t += 3600; // said an hour ago, and refused or let pass
    expect(offer()).toBeUndefined();
  });
});
