/**
 * T170 step 2 (docs/design/the-jersey-nights.md): the career through the landing's nights. The 28th refused, the
 * 29th follows; the boat capsized on the 28th, the secret failure: the night again, or on without the gold; the 29th
 * not used, the 30th's gale and the landing has failed (an honest attempt, played again from the 28th).
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { newCareer, serviceDate, type Career } from "../../src/exercise/career.ts";
import { dauvergne } from "../../src/exercise/jersey.ts";
import { goOnWithoutGold, landingEnded, SERVICE } from "../../src/exercise/service.ts";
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

  it("capsized on the 28th: the night again, or on to the 29th without the gold, his standing the less", () => {
    const c = landingEnded(atLanding(), "not-landed", 3, null, { goldLost: true });
    expect(c.service!.capsized).toBe(true);
    expect(c.service!.landingNight ?? 28).toBe(28);
    expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0);
    const on = goOnWithoutGold(c);
    expect(on.service!.landingNight).toBe(29);
    expect(on.service!.goldLost).toBe(true);
    expect(on.service!.capsized).toBeUndefined();
    expect(regard(on)).toBe(regard(c) - 2);
    expect(on.standing.seamanship).toBe(c.standing.seamanship - 1);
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

  it("in the career's pages: after the capsize, the night again or on; after the gale, the gale told", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-nights-"));
    const store = careerStore("hale", dir);
    store.save(landingEnded(atLanding(), "not-landed", 3, null, { goldLost: true }));
    const f = openCareer(store);
    expect(f.lines.join(" ")).toMatch(/capsized/);
    expect(f.lines.join(" ")).toMatch(/1\. Play the night of the 28th again/);
    const on = flowLine(f.flow, "2");
    expect(on.then).toEqual({ level: "landing", service: true });
    expect(store.load()!.service!.landingNight).toBe(29);

    store.save(landingEnded(atLanding(29), "not-landed", 3, null));
    const g = openCareer(store);
    expect(g.lines.join(" ")).toMatch(/gale/);
  });
});
