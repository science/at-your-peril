/** The channel's night in the career (docs/design/the-night-joined.md, J2 and J5): what it leaves behind, and what the mission is judged by. Behind `Service.channel`, which is off. */
import { describe, expect, it } from "vitest";
import { newCareer, serviceDate, type Career } from "../../src/exercise/career.ts";
import { channelNightEnded, pickupEnded, servicePart } from "../../src/exercise/service.ts";
import { carrowLetter } from "../../src/exercise/service-close.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";

const SERVICE = "a-particular-service" as const;
const atNight = (night?: 28 | 29 | 30): Career => {
  const c = newCareer("Thomas Hale");
  return { ...c, path: [SERVICE], ashore: [...c.ashore, dauvergneAs(1)], service: { channel: true, pilot: "smuggler", berth: "cabin", nephew: "put-off", told: "some", ...(night ? { landingNight: night } : {}) } };
};
const regard = (c: Career) => c.ashore.find((p) => p.id === "dauvergne")?.regard ?? 0;

describe("the night over", () => {
  it("the four landed, the week begins with the men who were brought off", () => {
    const c = channelNightEnded(atNight(), { landed: true, brought: 88 }, 7);
    expect(servicePart(c)).toBe("week"); expect(c.service!.week!.royalists).toMatchObject({ came: 88, fit: 88, left: 32 }); expect(c.service!.week!.alarmed).toBeUndefined();
    expect(c.service!.week!.seed).toBe(7);
  });
  it("shut in till morning, the coast has been warned; and it costs him nobody's regard", () => {
    const before = atNight(), c = channelNightEnded(before, { landed: true, brought: 120, seen: true }, 7);
    expect(c.service!.week!.alarmed).toBe(true); expect(regard(c)).toBe(regard(before)); expect(c.standing).toEqual(before.standing); expect(c.service!.stranded).toBeUndefined();
  });
  it("the four not landed, the next night follows, with the soldiers who are aboard kept", () => {
    const c = channelNightEnded(atNight(), { landed: false, brought: 16, seen: true }, 7);
    expect(servicePart(c)).toBe("landing"); expect(serviceDate(c)).toBe(29); expect(c.service).toMatchObject({ brought: 16, warned: true });
    const then = channelNightEnded(c, { landed: true, brought: 40 }, 7);
    expect(then.service!.week).toMatchObject({ royalists: { came: 40 }, alarmed: true });
  });
  it("told over in the morning: the second night leaves half an hour at the bar, and on the third she cannot be taken in", () => {
    const second = channelNightEnded(atNight(), { landed: false, brought: 0 }, 7), third = channelNightEnded(second, { landed: false, brought: 0 }, 7);
    expect(second.service!.evening).toMatch(/second night of the three.*half an hour/s);
    expect(third.service!.evening).toMatch(/last night of the three.*not.*marks.*boats/s);
  });
  it("the third night lost, it is an attempt, and all of it begins again", () => {
    const c = channelNightEnded(channelNightEnded(atNight(29), { landed: false, brought: 16, seen: true }, 7), { landed: false, brought: 16 }, 7);
    expect(c.missions[SERVICE]?.attempts).toBe(1); expect(serviceDate(c)).toBe(28); expect(c.service!.brought).toBeUndefined(); expect(c.service!.warned).toBeUndefined(); expect(c.service!.channel).toBe(true);
  });
});

describe("what the mission is judged by", () => {
  const home = (came: number, destroyed: string[] = [], prize = false, stranded: Parameters<typeof pickupEnded>[2] = null): Career => {
    const c = channelNightEnded(atNight(), { landed: true, brought: came }, 7), w = c.service!.week!;
    for (const d of destroyed) (w.targets as Record<string, string>)[d] = "destroyed";
    if (prize) w.prizes.push("privateer-brehat" as never);
    c.service!.part = "pickup"; return pickupEnded(c, "taken-off", stranded);
  };
  const outcome = (c: Career) => c.missions[SERVICE]?.outcome;
  it("a hundred men and the four fetched again are as much as the best week; fifty are as much as a battery", () => {
    expect([0, 22, 49].map((n) => outcome(home(n)))).toEqual(["empty", "empty", "empty"]);
    expect([50, 99].map((n) => outcome(home(n)))).toEqual(["approved", "approved"]);
    expect([100, 120].map((n) => outcome(home(n)))).toEqual(["distinguished", "distinguished"]);
    expect(outcome(home(50, ["brehat"]))).toBe("distinguished"); expect(outcome(home(22, ["brehat"]))).toBe("approved");
    expect(outcome(home(50, [], true))).toBe("distinguished"); expect(outcome(home(0, [], true))).toBe("empty");
  });
  it("the older night is judged as it was", () => {
    const c = home(120); const old = structuredClone(c); delete old.service!.channel; old.service!.part = "pickup"; delete old.missions[SERVICE];
    expect(outcome(pickupEnded(old, "taken-off"))).toBe("empty");
  });
  it("Sir Edmund writes of a service that he may not be told of, and of nothing else that was done on that beach", () => {
    for (const c of [home(100), home(50), home(120, ["brehat"])]) {
      const said = carrowLetter(c).lines.join(" ");
      expect(said).toMatch(/may not put upon paper/); expect(said).not.toMatch(/royalist|Kergoat|soldiers|aground|hundred|fifty|that you ,|that you \.|undefined/i);
    }
    expect(carrowLetter(home(22)).lines.join(" ")).not.toMatch(/may not put upon paper/);
  });
  it("at Mont Orgueil he asks for the log first, and finds nothing in it; and he asks only a captain who has such a night to leave out of it", () => {
    const close = (c: Career) => SCENES["service-close"](c).beats.find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ");
    expect(close(home(88))).toMatch(/log.*28th of November.*stood off and on.*saw none of it/); expect(close(home(22))).toMatch(/stood off and on/);
    const old = home(88); delete old.service!.channel; expect(close(old)).not.toMatch(/stood off and on/);
  });
  it("aground at the pickup, and off by the flood: it is in no letter, and costs him nothing", () => {
    const c = home(50, [], false, { rock: false, floats: true, seen: true });
    expect(carrowLetter(c).lines.join(" ")).not.toMatch(/aground/); expect(c.service!.stranded).toBeUndefined(); expect(c.standing.seamanship).toBe(home(50).standing.seamanship);
  });
});
