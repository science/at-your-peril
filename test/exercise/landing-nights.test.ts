/**
 * T170 step 2 (docs/design/the-jersey-nights.md): the career through the landing's nights. The 28th refused, the
 * 29th follows, and the 30th; the boat capsized on the 28th, the service failed (T175): the night again, or let it stand; the 30th
 * not used, the landing has failed (an honest attempt, played again from the 28th).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { newCareer, serviceDate, type Career } from "../../src/exercise/career.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";
import { landingEnded, SERVICE, serviceFailed } from "../../src/exercise/service.ts";
import { GOLD_LOST_COST } from "../../src/exercise/gold-lost.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";

const atLanding = (night?: 28 | 29 | 30): Career => {
  const c = newCareer("Thomas Hale");
  return {
  ...c, path: [SERVICE], ashore: [...c.ashore, dauvergneAs(1)],
  service: { pilot: "master", berth: "cabin", nephew: "put-off", told: "some", ...(night ? { landingNight: night } : {}) },
  };
};
const regard = (c: Career) => c.ashore.find((p) => p.id === "dauvergne")?.regard ?? 0;

describe("the career through the landing's nights (T170)", () => {
  it("begins on the 28th, when the friends first come down", () => {
    expect(serviceDate(atLanding())).toBe(28);
  });

  it("the 28th not used: the 29th follows, nothing counted against him", () => {
    const c = landingEnded(atLanding(), "not-landed", 3, null);
    expect(c.service!.landingNight).toBe(29);
    expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0);
    expect(c.service!.evening).toMatch(/come down again tonight: the second night of the three/);
  });

  it("the 28th and the 29th left by his own word: the next night follows, and nothing is counted against him", () => {
    const c = landingEnded(atLanding(), "refused", 3, null);
    expect(c.service!.landingNight).toBe(29);
    expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0);
    expect(c.standing).toEqual(atLanding().standing);
    const third = landingEnded(c, "refused", 3, null);
    expect(third.service).toMatchObject({ landingNight: 30, evening: expect.stringMatching(/the last night of the three/) });
    expect(third.missions[SERVICE]?.attempts ?? 0).toBe(0); expect(third.standing).toEqual(atLanding().standing);
  });

  it("capsized on the 28th (T175): the service has failed; the night again, or let it stand, the secret failure", () => {
    const c = landingEnded(atLanding(), "capsized", 3, null);
    expect(c.service!.capsized).toBe(true);
    expect(c.service!.landingNight ?? 28).toBe(28);
    expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0);
    const failed = serviceFailed(c);
    expect(failed.missions[SERVICE]!.outcome).toBe("failed");
    expect(failed.service!.capsized).toBeUndefined();
    expect(failed.service!.goldLost).toBe(true);
    expect(failed.path).toEqual(["gold-lost"]);
    expect(regard(failed)).toBe(regard(c) + GOLD_LOST_COST.dauvergne);
    expect(failed.standing.seamanship).toBe(c.standing.seamanship + GOLD_LOST_COST.seamanship);
  });

  it("the 30th not used: the landing has failed: an honest attempt, from the 28th again", () => {
    const c = landingEnded(atLanding(30), "not-landed", 3, null);
    expect(c.missions[SERVICE]!.honest).toBe(true);
    expect(c.service!.landingNight).toBe(28);
    expect(c.service!.evening).toMatch(/The three nights are gone.*landing has failed/);
  });

  it("landed on any of the three: the week, the night kept", () => {
    for (const night of [28, 29, 30] as const) {
      const c = landingEnded(atLanding(night), "landed", 3, null);
      expect(c.service!.part).toBe("week");
      expect(c.service!.landingNight).toBe(night);
    }
  });

  it("in the career's pages: after the capsize, the night again, or the service let fail and its scene; after the third night, that it has failed", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-nights-"));
    const store = careerStore("hale", dir);
    store.save(landingEnded(atLanding(), "capsized", 3, null));
    const f = openCareer(store);
    expect(f.lines.join(" ")).toMatch(/capsized/);
    expect(f.lines.join(" ")).toMatch(/1\. Play the night of the 28th again/);
    expect(f.lines.join(" ")).toMatch(/2\. Let it stand: the service has failed/);
    const again = flowLine(f.flow, "1");
    expect(again.then).toEqual({ level: "landing", service: true });
    store.save(landingEnded(atLanding(), "capsized", 3, null));
    const g = openCareer(store);
    const scene = flowLine(g.flow, "2").lines.join(" ");
    expect(scene).toMatch(/THE MORNING AFTER/);
    expect(scene).toMatch(/there can be no landing without the money/);
    expect(store.load()!.missions[SERVICE]!.outcome).toBe("failed");

    store.save(landingEnded(atLanding(30), "not-landed", 3, null));
    const h = openCareer(store);
    expect(h.lines.join(" ").replace(/\s+/g, " ")).toMatch(/The three nights are gone/);
  });
});

describe("the friends are on the beach from dusk, whichever hour the boat goes in (T206, 2; T219, the user, 2026-12-25)", () => {
  const HALF_PAST_FIVE = 9.5 * 3600;
  it("their light shows from about half past five on every night, in the dark and with the tide still making: nobody could tell them of another hour", async () => {
    const { tideHeight } = await import("../../src/coast/coast.ts");
    for (const night of [28, 29] as const) {
      expect(landingLevel(1, night).lanterns![0]!.from).toBe(HALF_PAST_FIVE);
      expect(landingLevel(1, night, "middle-watch").lanterns![0]!.from).toBe(HALF_PAST_FIVE);
    }
    const w = landingLevel(1, 29), cove = { x: 0, y: -600 };
    expect(tideHeight(w, HALF_PAST_FIVE + 900, cove)).toBeGreaterThan(tideHeight(w, HALF_PAST_FIVE, cove));
  });

  it("the written orders give the light from dusk, the friends gone at nine unless they are answered; begun at eleven, he is not told at once that it is late", async () => {
    const { landingStep } = await import("../../src/orders/landing-aims.ts");
    const dusk = landingLevel(1, 29), dark = landingLevel(1, 29, "middle-watch");
    expect(dusk.levelOrders!.lines.join(" ")).toMatch(/groups of three flashes, from about half past five in the evening\. If they have had no light from you by nine o'clock they will go home, .*Once you have answered they will wait for her until an hour before daylight/);
    expect(dark.levelOrders!.lines.join(" ")).toMatch(/groups of three flashes, from about half past five in the evening\. If they have had no light from you by nine o'clock they will go home, .*Once you have answered they will wait for her until an hour before daylight/);
    expect(landingStep(dark)!.remind).not.toMatch(/we should have seen it by now/); dark.t += 1500; expect(landingStep(dark)!.remind).toMatch(/we should have seen it by now/);
    expect(landingStep(dusk)!.aim).toBe("Close the cove, darkened, by half past five in the evening, when the friends' light should show.");
    expect(landingStep(dusk)!.remind).toMatch(/We should be off it, darkened, by half past five, when their light should show\./);
  });

  it("the sea is as it was: what it is at eight is the night's", () => {
    expect(landingLevel(1, 29).sea.waveHeight).toBeCloseTo(0.96, 1);
  });

  it("asked for advice, he gives the tide at the hour of the light", async () => {
    const { nextStepAdvice } = await import("../../src/present/advice.ts");
    expect(nextStepAdvice(landingLevel(1, 29))).toMatch(/At half past five the tide will be making\./);
  });
});
