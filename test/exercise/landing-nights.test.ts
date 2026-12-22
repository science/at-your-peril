/**
 * T170 step 2 (docs/design/the-jersey-nights.md): the career through the landing's nights. The 28th refused, the
 * 29th follows; the boat capsized on the 28th, the service failed (T175): the night again, or let it stand; the 29th
 * not used, the 30th's gale and the landing has failed (an honest attempt, played again from the 28th).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { newCareer, serviceDate, type Career } from "../../src/exercise/career.ts";
import { dauvergne } from "../../src/exercise/jersey.ts";
import { landingEnded, SERVICE, serviceFailed } from "../../src/exercise/service.ts";
import { GOLD_LOST_COST } from "../../src/exercise/gold-lost.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { careerStore } from "../../src/cli/saves.ts";

const atLanding = (night?: 28 | 29): Career => {
  const c = newCareer("Thomas Hale");
  return {
  ...c, path: [SERVICE], ashore: [...c.ashore, dauvergne(c)],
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
    expect(c.service!.evening).toMatch(/come down again tomorrow night/);
  });

  it("the 28th left on his officers' word (T178 part 2): kept as refused, the 29th follows, and the morning says he was right", () => {
    const c = landingEnded(atLanding(), "refused", 3, null);
    expect(c.service!.landingNight).toBe(29);
    expect(c.service!.refused).toBe(true);
    expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0);
    expect(c.standing).toEqual(atLanding().standing);
    expect(c.service!.evening).toMatch(/We were right to come away/);
    // The 29th left: the 30th's gale, as a night not used.
    expect(landingEnded(c, "refused", 3, null).service!.evening).toMatch(/gale/);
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

  it("the 29th not used: the 30th's gale, and the landing has failed: an honest attempt, from the 28th again", () => {
    const c = landingEnded(atLanding(29), "not-landed", 3, null);
    expect(c.missions[SERVICE]!.honest).toBe(true);
    expect(c.service!.landingNight).toBe(28);
    expect(c.service!.evening).toMatch(/gale/);
    expect(c.service!.evening).toMatch(/landing has failed/);
  });

  it("landed on the 28th or the 29th: the week, the night kept", () => {
    for (const night of [28, 29] as const) {
      const c = landingEnded(atLanding(night), "landed", 3, null);
      expect(c.service!.part).toBe("week");
      expect(c.service!.landingNight).toBe(night);
    }
  });

  it("in the career's pages: after the capsize, the night again, or the service let fail and its scene; after the gale, the gale told", () => {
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
    expect(scene).toMatch(/there is no landing without the money/);
    expect(store.load()!.missions[SERVICE]!.outcome).toBe("failed");

    store.save(landingEnded(atLanding(29), "not-landed", 3, null));
    const h = openCareer(store);
    expect(h.lines.join(" ")).toMatch(/gale/);
  });
});
