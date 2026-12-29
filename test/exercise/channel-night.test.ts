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
  it("and the week goes by three choices, as every new week does (T260)", () => {
    expect(channelNightEnded(atNight(), { landed: true, brought: 88 }, 7).service!.week!.three).toEqual({});
  });
  it("shut in till morning, the coast has been warned; and it costs him nobody's regard", () => {
    const before = atNight(), c = channelNightEnded(before, { landed: true, brought: 120, seen: true }, 7);
    expect(c.service!.week!.alarmed).toBe(true); expect(regard(c)).toBe(regard(before)); expect(c.standing).toEqual(before.standing); expect(c.service!.stranded).toBeUndefined();
  });
  it("the four not landed, the service has failed: the men are lost, and it is an attempt, to be played again from the same night", () => {
    const c = channelNightEnded(atNight(), { landed: false, brought: 0 }, 7);
    expect(c.missions[SERVICE]?.attempts).toBe(1); expect(servicePart(c)).toBe("landing"); expect(serviceDate(c)).toBe(28); expect(c.service!.channel).toBe(true); expect(c.service!.week).toBeUndefined();
    expect(c.service!.evening).toMatch(/failed/); expect(c.service!.evening).toMatch(/hundred and twenty/); expect(c.service!.evening).not.toMatch(/three nights|next night|tomorrow|second night/);
  });
  it("a career kept while there were three nights is at the 28th, and nothing is carried over", () => {
    const old = { ...atNight(29), service: { ...atNight(29).service!, brought: 16, warned: true } } as Career; expect(serviceDate(old)).toBe(28);
    const c = channelNightEnded(old, { landed: true, brought: 40 }, 7); expect(c.service!.week).toMatchObject({ royalists: { came: 40 } }); expect(c.service!.week!.alarmed).toBeUndefined();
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
  it("at Mont Orgueil he asks for the log, which says nothing of the soldiers; and he needs no telling of it afterwards (T275)", () => {
    const beats = (c: Career) => SCENES["service-close"](c).beats, close = (c: Career) => beats(c).find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ");
    expect(close(home(88))).toMatch(/asks for the log.*nothing in it of the four passengers.*gold.*bread/); expect(close(home(0))).not.toMatch(/bread/);
    const stair = beats(home(88)).at(-1)!; expect(stair.lines.join(" ")).not.toMatch(/I take it/); expect(stair.lines.join(" ").replace(/\s+/g, " ")).toMatch(/any more than there is in your log/);
    expect(stair.choices!.map((c) => c.label)).toEqual(["Tell him that you saw nobody.", "Ask him what will become of them now."]);
  });
  it("a captain who lay in the offing, and brought the men off, is thanked for them and not for a coast that he never roused (T275)", () => {
    const close = (c: Career) => SCENES["service-close"](c).beats.find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ");
    for (const n of [120, 60]) { expect(close(home(n))).not.toMatch(/roused|kept busy/); expect(close(home(n))).toMatch(/not do it in this room/); }
    expect(close(home(120, ["brehat"]))).toMatch(/done for/);
  });
  it("aground at the pickup, and off by the flood: it is in no letter, and costs him nothing", () => {
    const c = home(50, [], false, { rock: false, floats: true, seen: true });
    expect(carrowLetter(c).lines.join(" ")).not.toMatch(/aground/); expect(c.service!.stranded).toBeUndefined(); expect(c.standing.seamanship).toBe(home(50).standing.seamanship);
  });
});
