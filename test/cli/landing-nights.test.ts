/**
 * T170 (the user's decisions, 2026-12-20; docs/design/the-jersey-nights.md): the landing's nights are designed, not
 * drawn. The 28th is too rough: a boat forced in is likely to capsize, the gold lost and the people got out. The 29th,
 * the new moon, is feasible, not calm. (The 30th's gale is the career's, not a level.)
 */
import { describe, expect, it } from "vitest";
import { LANDING_NIGHTS, landingEpoch, landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { SURF_MOST, SURF_RUN } from "../../src/orders/landing.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";
import { stepWorld } from "../../src/orders/world.ts";

/** The level's sea at eight in the evening, when the light first shows. */
function seaAtEight(w: World): number {
  while (w.t < 12 * 3600) stepWorld(w);
  return w.sea.waveHeight;
}

/** The 29th's at seed 1, sailed once: two tests ask for it. */
const the29th = (() => { let sea: number | null = null; return () => (sea ??= seaAtEight(landingLevel(1, 29))); })();

/**
 * Put a mile and a half off the cove (the ship's handling is not what this tests) and anchored there in twenty
 * fathoms, as the user designed the night (T178 part 1: "sail in, drop anchor and then put the cutter in the water"),
 * the light answered, the cutter sent in with the passengers: what was said, to her report.
 */
function sendBoat(seed: number, night: 28 | 29): { said: string; w: World } {
  const s: Session = createSession(landingLevel(seed, night, "flood", night === 28 ? { rough: true } : {}), { scenario: "landing", seed, autoPause: "normal" });
  const w = s.clock.world, log: string[] = [];
  const say = (line: string) => { const out = execute(s, line); log.push(`> ${line}`, ...out); return out; };
  const hold = () => { ours(w).ship.x = 0; ours(w).ship.y = 1.5 * NAUTICAL_MILE; };
  say("darken ship");
  say("have the cables bent");
  for (let i = 0; i < 3; i++) { hold(); say("wait 5"); }
  hold();
  say("come to an anchor");
  for (let i = 0; i < 10 && !log.some((l) => /Brought up in/.test(l)); i++) say("wait 2");
  expect(log.some((l) => /Brought up in/.test(l)), log.slice(-20).join("\n")).toBe(true);
  for (let i = 0; i < 60 && !log.some((l) => /A light on the shore/.test(l)); i++) say("wait 5");
  say("answer with one light");
  say("hoist out the cutter");
  for (let i = 0; i < 20 && !log.some((l) => /cutter's in the water/.test(l)); i++) say("wait 2");
  say("Mr Lisle, land the passengers at the cove");
  // On the 28th the first lieutenant asks, his question unanswered, before she is called away (T178 part 2): forced in.
  if (night === 28) { expect(w.officers.inquiry?.kind).toBe("surf-counsel"); say("risk it"); }
  for (let i = 0; i < 60 && !log.some((l) => /The cutter's back, sir/.test(l)); i++) say("wait 5");
  for (let i = 0; i < 12 && !w.service?.ended; i++) say("wait 5");
  return { said: log.join("\n"), w };
}

describe("the landing's nights (T170)", () => {
  it("are the 28th, 29th of November 1796 by the night named", () => {
    expect(new Date(landingEpoch(28)).toISOString()).toBe("1796-11-28T08:10:00.000Z");
    expect(new Date(landingEpoch(29)).toISOString()).toBe("1796-11-29T08:10:00.000Z");
    expect(landingLevel(1, 28, "flood", { rough: true }).epoch).toBe(landingEpoch(28));
  });

  it("in the game the 28th is as fair as the 29th (the user, 2026-12-26)", () => {
    expect(LANDING_NIGHTS[28]).toEqual(LANDING_NIGHTS[29]);
    const w = landingLevel(1, 28);
    expect(w.service?.capsize).toBeUndefined();
    expect(seaAtEight(w)).toBeCloseTo(the29th(), 1);
  });

  it("the rough night of the tests: at eight, surf a boat would run in stern-first, near the most; the same on every seed", () => {
    const a = seaAtEight(landingLevel(1, 28, "flood", { rough: true })), b = seaAtEight(landingLevel(7, 28, "flood", { rough: true }));
    expect(a).toBeGreaterThan(1.3);
    expect(a).toBeLessThanOrEqual(SURF_MOST);
    expect(b).toBeCloseTo(a, 2);
    expect(toKnots(landingLevel(1, 28, "flood", { rough: true }).wind.meanSpeed)).toBeGreaterThan(14);
  });

  it("the 29th feasible, not calm: stern-first surf, the same on every seed", () => {
    const a = the29th(), b = seaAtEight(landingLevel(7, 29));
    expect(a).toBeGreaterThanOrEqual(SURF_RUN);
    expect(a).toBeLessThan(0.9);
    expect(b).toBeCloseTo(a, 2);
  });

  it("on the 28th the first lieutenant asks whether to risk the boat; forced in, she is likely to capsize, the gold lost and everyone got out", () => {
    const runs = [1, 2, 3].map((seed) => sendBoat(seed, 28));
    expect(runs[0]!.said).toMatch(/Shall we risk it, or come back tomorrow\?/);
    const capsized = runs.filter((r) => /capsized in the surf/.test(r.said));
    expect(capsized.length).toBeGreaterThanOrEqual(1);
    for (const r of capsized) {
      expect(r.said).toMatch(/the gold went to the bottom/);
      expect(r.w.service?.goldLost).toBe(true);
      expect(r.w.shoreParties![0]!.where).toBe("ship");
      // The capsize ends the mission there (T175): without the gold there is nothing to land them for.
      expect(r.w.service?.ended).toBe("capsized");
      expect(r.said).toMatch(/Without the gold there is nothing to land them for/);
      expect(landingStep(r.w)).toEqual({ aim: "There is no landing now: the gold is lost. Stand out to sea before daylight." }); // T187
    }
  });

  it("on the 29th the boat lands them", () => {
    const r = sendBoat(1, 29);
    expect(r.said).toMatch(/passengers landed, all four/);
    expect(r.said).not.toMatch(/capsized/);
  });
});
