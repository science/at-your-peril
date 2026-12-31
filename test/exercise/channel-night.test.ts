/** The channel's night in the career (docs/design/the-night-joined.md, J2 and J5): what it leaves behind, and what the mission is judged by. Behind `Service.channel`, which is off. */
import { describe, expect, it } from "vitest";
import { newCareer, serviceDate, type Career } from "../../src/exercise/career.ts";
import { channelNightEnded, pickupEnded, servicePart } from "../../src/exercise/service.ts";
import { carrowLetter } from "../../src/exercise/service-close.ts";
import { beachLevel, raidsLevel } from "../../src/exercise/esteem.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { dauvergneAs } from "../../src/exercise/jersey.ts";
import { companyOf } from "../../src/exercise/council-facts.ts";
import { openingWords } from "../../src/exercise/royalists.ts";
import { morningReport } from "../../src/exercise/week-day.ts";
import { spiritsOf } from "../../src/exercise/treatment.ts";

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
  it("afloat in the pool when day broke, the coast is warned as well, and nobody says that she was on the sand (the user, 2026-12-30)", () => {
    const w = channelNightEnded(atNight(), { landed: true, brought: 120, seen: true, afloat: true }, 7).service!.week!;
    expect(w).toMatchObject({ alarmed: true, afloat: true }); expect(morningReport(w).join("\n")).toMatch(/M\. de Kergoat: .*at daybreak, while we lay in the pool/); expect(openingWords(w)).toMatch(/inside the sands there when it was light/); expect(openingWords(w) + morningReport(w).join()).not.toMatch(/on the sand/);
  });
  it("fired into from the beach, and got away, he is thought the less of by everybody who knows of it (the user, 2026-12-30)", () => {
    const before = atNight(), c = channelNightEnded(before, { landed: true, brought: 120, shelled: true, killed: 3, wounded: 8 }, 7), sir = (x: Career) => x.ashore.find((p) => p.id === "carrow")!.regard;
    expect(regard(c)).toBe(regard(before) - 2); expect(sir(c)).toBe(sir(before) - 1); expect(c.standing.seamanship).toBe(before.standing.seamanship - 1);
    for (const p of c.people) expect(p.regard).toBe(before.people.find((x) => x.role === p.role)!.regard - 1);
    expect(spiritsOf(c)).toBe(spiritsOf(before) - 1); expect(c.service!.week).toMatchObject({ shelled: true, killed: 3, wounded: 8 }); expect(c.service!.week!.alarmed).toBeUndefined();
    expect(openingWords(c.service!.week!)).toMatch(/gun on the beach/);
    // Not landed, the night is played again, and nothing is carried over from it.
    const failed = channelNightEnded(before, { landed: false, brought: 0, shelled: true }, 7); expect(regard(failed)).toBe(regard(before)); expect(failed.standing).toEqual(before.standing);
  });
  it("and both of them let him know that they have heard of it, Sir Edmund without saying what", () => {
    const end = (shelled: boolean) => { const c = channelNightEnded(atNight(), { landed: true, brought: 88, ...(shelled ? { shelled } : {}) }, 7); c.service!.week!.targets.brehat = "destroyed"; c.service!.part = "pickup"; return pickupEnded(c, "taken-off"); };
    const castle = (c: Career) => { const b = SCENES["service-close"](c).beats.find((x) => x.title === "Mont Orgueil")!; return `${b.lines.join(" ")} ${b.choices![0]!.label}`.replace(/\s+/g, " "); }, letter = (c: Career) => carrowLetter(c).lines.join(" ").replace(/\s+/g, " ");
    expect(castle(end(true))).toMatch(/brought a gun down to that beach.*All of it: the gun/); expect(castle(end(false))).not.toMatch(/a gun down/);
    expect(letter(end(true))).toMatch(/by word of mouth.*did not like to hear it/); expect(letter(end(true))).not.toMatch(/beach|sand|field|gun on/); expect(letter(end(false))).not.toMatch(/did not like to hear/);
  });
  it("shut in and got out again before anybody fired, nobody is warned, and nobody thinks the less of him (the user, 2026-12-29)", () => {
    const before = atNight(), c = channelNightEnded(before, { landed: true, brought: 120, killed: 3, wounded: 8 }, 7);
    expect(c.service!.week!.alarmed).toBeUndefined(); expect(c.service!.week!.attention).toEqual(channelNightEnded(before, { landed: true, brought: 120 }, 7).service!.week!.attention);
    expect(c.service!.week).toMatchObject({ killed: 3, wounded: 8 }); expect(regard(c)).toBe(regard(before)); expect(c.standing).toEqual(before.standing); expect(c.service!.stranded).toBeUndefined();
  });
  it("on the sand when day broke, and got away: every battery has been warned, all the week (the user, 2026-12-30)", () => {
    const w = channelNightEnded(atNight(), { landed: true, brought: 120, seen: true, wounded: 2 }, 7).service!.week!;
    expect(w).toMatchObject({ alarmed: true, wounded: 2, royalists: { came: 120 } }); expect(w.attention.brehat).toBeGreaterThan(channelNightEnded(atNight(), { landed: true, brought: 120 }, 7).service!.week!.attention.brehat);
    expect(morningReport(w).join("\n")).toMatch(/M\. de Kergoat: .*at daybreak, while we lay on the sand/); expect(openingWords(w)).toMatch(/lay on the sand there until it was light/);
    expect(channelNightEnded(atNight(), { landed: false, brought: 0, seen: true }, 7).service!.week).toBeUndefined();
  });
  it("the four landed and nobody brought off, the week begins as for anybody, and it is no attempt to be played again (the user, 2026-12-30)", () => {
    const c = channelNightEnded(atNight(), { landed: true, brought: 0 }, 7), w = c.service!.week!;
    expect(servicePart(c)).toBe("week"); expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0); expect(w.royalists).toMatchObject({ came: 0, fit: 0, left: 120 });
    expect(openingWords(w)).toMatch(/hundred and twenty soldiers.*still there/); expect(morningReport(w).join(" ")).toMatch(/cable tier.*it's empty/); expect(companyOf(c, w).sitters.map((x) => x.seat)).not.toContain("royalist");
  });
  it("the ship lost there, with the four landed or not, his career is over; and the night is kept as it began, to be gone back to (the user, 2026-12-30)", () => {
    for (const landed of [true, false]) {
      const before = atNight(), c = channelNightEnded(before, { landed, brought: 40, lost: true, shelled: true, killed: 5, wounded: 17 }, 7);
      expect(c.missions[SERVICE]?.attempts).toBe(1); expect(c.ended).toMatch(/dismissed the service.*Pelican/); expect(c.service!.week).toBeUndefined(); expect(c.service!.evening).toMatch(/court martial.*sword/s);
      expect(c.checkpoint!.path).toEqual([SERVICE]); expect(c.checkpoint!.ended).toBeUndefined(); expect(c.checkpoint!.ashore).toEqual(before.ashore); expect(c.checkpoint!.service).toMatchObject({ channel: true });
    }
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
  const dead = (c: Career, n: number): Career => { const x = structuredClone(c), r = x.service!.week!.royalists!; r.fit -= n; r.dead += n; return x; };
  /** By the night that tells the hurt apart (the-wounded-first.md): so many brought off, the hurt first; and the week as it went. */
  const since = (n: number, destroyed: string[] = [], log: object[] = []): Career => {
    const c = channelNightEnded(atNight(), { landed: true, brought: n, hurt: Math.min(120, n) }, 7), w = c.service!.week!;
    for (const d of destroyed) (w.targets as Record<string, string>)[d] = "destroyed";
    w.log.push(...(log as typeof w.log)); c.service!.part = "pickup"; return pickupEnded(c, "taken-off");
  };
  const raid = (o: string, more: object = {}) => ({ day: 1, choice: { kind: "raid", battery: "brehat" }, how: "reported", outcome: o, words: "", ...more }), shown = { day: 2, choice: { kind: "show", district: "brehat" }, how: "reported", outcome: "seen", words: "" };
  const sea = (c: Career) => c.standing.seamanship - atNight().standing.seamanship, sir = (c: Career) => c.ashore.find((p) => p.id === "carrow")!.regard - atNight().ashore.find((p) => p.id === "carrow")!.regard, best = ["brehat", "roselier"];
  it("the beach: two thirds of the hurt are enough, all of the hurt are what was asked, and everybody is better than anybody hoped (the user, 2026-12-30)", () => {
    expect([79, 80, 119, 120, 179, 180].map((n) => beachLevel(since(n).service!.week!))).toEqual([0, 1, 1, 2, 2, 3]); expect([19, 20, 50, 100].map((n) => beachLevel(home(n).service!.week!))).toEqual([0, 1, 2, 3]);
  });
  it("the raids: one tried that cost nobody, with the ship shown, is enough; one battery is what was asked; two are better than anybody hoped (the user, 2026-12-30)", () => {
    const level = (destroyed: string[], log: object[] = []) => raidsLevel(since(0, destroyed, log).service!.week!), fell = { lost: { marines: { killed: 0, wounded: 0, missing: 0 }, seamen: { killed: 1, wounded: 0, missing: 0 } } };
    expect([level([]), level(["brehat"]), level(best)]).toEqual([0, 2, 3]);
    expect(level([], [raid("beaten-off"), shown])).toBe(1); expect(level([], [raid("beaten-off")])).toBe(0); expect(level([], [shown])).toBe(0); expect(level([], [raid("beaten-off", fell), shown])).toBe(0);
    expect(level([], [raid("avoided"), shown])).toBe(0); expect(level([], [raid("beaten-off"), { ...shown, outcome: "kept-off" }])).toBe(0); expect(level([], [raid("spiked", fell)])).toBe(1);
  });
  it("Sir Edmund, who sent him, goes by the men three parts in four and by the raids for the fourth, and the result is his", () => {
    expect([180, 120, 80, 0].map((n) => outcome(since(n, best)))).toEqual(["distinguished", "approved", "adequate", "adequate"]);
    expect([180, 120, 80, 0].map((n) => outcome(since(n, ["brehat"])))).toEqual(["distinguished", "approved", "adequate", "empty"]);
    expect([180, 120, 80, 0].map((n) => outcome(since(n)))).toEqual(["approved", "adequate", "adequate", "empty"]);
    expect([180, 120, 80, 0].map((n) => sir(since(n)))).toEqual([1, 0, 0, -1]); expect([180, 120, 0].map((n) => sir(since(n, best)))).toEqual([2, 1, 0]);
  });
  it("the rest of the service hears of the raids, and goes three parts in four by them; what is less than was asked is not spoken of", () => {
    expect([180, 120, 80, 0].map((n) => sea(since(n)))).toEqual([1, 0, 0, 0]); expect([180, 120, 80, 0].map((n) => sea(since(n, ["brehat"])))).toEqual([2, 2, 2, 1]); expect([180, 120, 80, 0].map((n) => sea(since(n, best)))).toEqual([3, 3, 2, 2]);
    expect(since(180).esteem ?? []).toEqual([]); expect(since(0, best).esteem).toHaveLength(1);
  });
  it("d'Auvergne goes by the soldiers, three parts in four, and by the raids for the fourth", () => {
    const moved = (c: Career) => regard(c) - 1;
    expect([0, 19, 20, 50, 100, 120].map((n) => moved(home(n)))).toEqual([-2, -2, 0, 1, 2, 2]);
    expect([0, 20, 50, 100].map((n) => moved(home(n, ["brehat"])))).toEqual([-1, 0, 2, 3]);
    expect([0, 20, 50, 100].map((n) => moved(home(n, best)))).toEqual([0, 1, 2, 4]);
  });
  it("and the service, of him as a seaman, by the raids first, and Sir Edmund by the men, of a night that told no hurt apart", () => {
    expect([0, 50, 100].map((n) => sea(home(n)))).toEqual([0, 0, 1]); expect([0, 50, 100].map((n) => sea(home(n, ["brehat"])))).toEqual([1, 2, 2]); expect([0, 50, 100].map((n) => sea(home(n, best)))).toEqual([2, 3, 3]);
    expect([0, 50, 100].map((n) => sir(home(n)))).toEqual([-1, 0, 1]); expect([0, 100].map((n) => sir(home(n, best)))).toEqual([0, 2]);
  });
  it("the men who fell in the raids take nothing from d'Auvergne's esteem", () => {
    const before = channelNightEnded(atNight(), { landed: true, brought: 104 }, 7), end = (n: number) => pickupEnded(dead(before, n), "taken-off"); expect(regard(end(60))).toBe(regard(end(0)));
  });
  it("the older night is judged as it was", () => {
    const c = home(120); const old = structuredClone(c); delete old.service!.channel; old.service!.part = "pickup"; delete old.missions[SERVICE];
    expect(outcome(pickupEnded(old, "taken-off"))).toBe("empty");
  });
  it("Sir Edmund has heard of the men by word of mouth, and nothing that was done on that beach is in his letter, nor who was carried there", () => {
    const letter = (c: Career) => carrowLetter(c).lines.join(" ");
    for (const n of [0, 85, 120, 150, 180]) for (const down of [[], ["brehat"], best]) expect(letter(since(n, down))).not.toMatch(/royalist|Kergoat|soldiers|wounded|hurt|channel|hundred|his friends|gold|undefined|\.\.|  /i);
    for (const n of [0, 22, 60, 120]) for (const down of [[], ["brehat"], ["brehat", "roselier"]]) for (const prize of [false, true]) {
      const said = letter(home(n, down, prize)); expect(said).not.toMatch(/royalist|Kergoat|soldiers|aground|channel|hundred|fifty|his friends|four persons|gold|that you ,|that you \.|undefined|\.\.|  /i);
      if (n >= 50) expect(said).toMatch(/not to be put upon paper, and I have heard it/); else expect(said).not.toMatch(/upon paper/);
    }
  });
  it("and where the two do not agree about him, Sir Edmund says so", () => {
    const letter = (c: Career) => carrowLetter(c).lines.join(" ");
    expect(letter(home(0, ["brehat", "roselier"]))).toMatch(/writes nothing else about you, good or bad.*I lent you to him for another thing as well/); expect(letter(home(0, ["brehat", "roselier"]))).not.toMatch(/warmest|glad of you again|does not ask for you/);
    expect(letter(home(120))).toMatch(/his warmest thanks.*You have satisfied him, and I set more store by that than by anything else that I could hear of you.*I had looked for something from the week as well/); expect(letter(home(120, ["brehat", "roselier"]))).toMatch(/warmest thanks.*the best letter/);
  });
  it("with nobody brought off he is cold, whatever was blown up: he had asked for the men as well as the four", () => {
    for (const down of [[], ["brehat"], ["brehat", "roselier"]]) {
      const c = home(0, down), beats = SCENES["service-close"](c).beats, castle = beats.find((b) => b.title === "Mont Orgueil")!, said = castle.lines.join(" ").replace(/\s+/g, " ");
      expect(said).toMatch(/a part of what I asked of you/); expect(said).not.toMatch(/That is what I asked of you|that was the errand|to thank/);
      expect(castle.choices!.map((x) => (x.reply ?? []).join(" ")).join(" ")).not.toMatch(/I had meant to/);
      expect(beats.at(-1)!.lines.join(" ").replace(/\s+/g, " ")).toMatch(/nobody else came up the hill/);
      expect(carrowLetter(c).lines.join(" ")).not.toMatch(/thanks|asks for you again/);
    }
    expect(SCENES["service-close"](home(60, ["brehat"])).beats.find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ")).toMatch(/That is what I asked of you/);
  });
  it("what is said on the stair moves nobody: he has made up his mind about it", () => {
    for (const n of [0, 30, 120]) for (const x of SCENES["service-close"](home(n)).beats.at(-1)!.choices!) expect(x.effects).toEqual([]);
  });
  it("at Mont Orgueil he asks for the log, which says nothing of the soldiers; and he needs no telling of it afterwards (T275)", () => {
    const beats = (c: Career) => SCENES["service-close"](c).beats, close = (c: Career) => beats(c).find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ");
    expect(close(home(88))).toMatch(/asks for the log.*nothing in it of the four passengers.*gold.*bread/); expect(close(home(0))).not.toMatch(/bread/);
    const stair = beats(home(88)).at(-1)!; expect(stair.lines.join(" ")).not.toMatch(/I take it/); expect(stair.lines.join(" ").replace(/\s+/g, " ")).toMatch(/any more than there is in your log/);
    expect(stair.choices!.map((c) => c.label)).toEqual(["Tell him that you saw nobody.", "Ask him what will become of them now."]);
  });
  it("a captain who lay in the offing, and brought the men off, is thanked for them and not for a coast that he never roused (T275)", () => {
    const close = (c: Career) => SCENES["service-close"](c).beats.find((b) => b.title === "Mont Orgueil")!.lines.join(" ").replace(/\s+/g, " ");
    for (const n of [120, 60]) { expect(close(home(n))).not.toMatch(/roused|kept busy|had hoped/); expect(close(home(n))).toMatch(/not do it in this room/); }
    expect(close(home(120, ["brehat"]))).toMatch(/done for/);
  });
  it("aground at the pickup, and off by the flood: it is in no letter, and costs him nothing", () => {
    const c = home(50, [], false, { rock: false, floats: true, seen: true });
    expect(carrowLetter(c).lines.join(" ")).not.toMatch(/aground/); expect(c.service!.stranded).toBeUndefined(); expect(c.standing.seamanship).toBe(home(50).standing.seamanship);
  });
});
