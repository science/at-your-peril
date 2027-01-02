/** Level 3 as one piece (src/cli/level-three.ts): what the morning of the fight hands to the road home, by what really happened in it. */
import { describe, expect, it } from "vitest";
import { afterTheMorning, goesOn, LEVEL_THREE } from "../../src/cli/level-three.ts";
import { NEWS_LEVEL, newsSaid, onFromTheMorning } from "../../src/cli/news-flow.ts";
import { newsLevel } from "../../src/cli/news-level.ts";
import { picketLevel } from "../../src/cli/picket-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { whatCameOfIt } from "../../src/exercise/news-words.ts";
import type { PicketEnd } from "../../src/orders/picket-watch.ts";
import { picketPicture, picketReport } from "../../src/present/picket-words.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { craftOf } from "../../src/present/sailing-frame.ts";
import { carryAway } from "../../src/ship/ship.ts";

/** The morning over at nine, as a fight might have left it. */
function over(how: PicketEnd, o: { fell?: boolean; hailed?: boolean } = {}): World {
  const w = picketLevel(1, { wind: { from: 45, kn: 16 } }), p = w.picket!, r = rulingsOf(ours(w));
  w.t = (16 + 9) * 3600; r.killed = 4; r.wounded = 11;
  p.action = w.t - 5400; p.friend.from = w.t - 5300;
  if (o.hailed !== false) { p.fleet!.told = { sails: w.t - 4000, line: w.t - 3000 }; p.fleet!.count = 7; }
  p.watch = { told: {}, next: w.t, men: 20, officer: o.fell ? "a master's mate" : "Mr Lisle", over: { how, t: w.t },
    fought: { how: "carried", cost: { killed: 4, wounded: 11, taken: 0, hersDown: 30, hersLeft: 80, before: 0 }, minutes: 40, fast: true, t: w.t - 3000, ...(o.fell ? { fell: ["Mr Lisle"] } : {}) } };
  return w;
}

describe("the road home goes on from the morning", () => {
  it("where she was taken, left or lost again, and where she got by with her fleet in sight; and not where he was taken, or let her by and saw nobody", () => {
    for (const how of ["away", "left", "retaken", "by"] as const) expect(goesOn(over(how)), how).toBe(true);
    expect(goesOn(over("taken"))).toBe(false); expect(goesOn(over("by", { hailed: false }))).toBe(false);
  });
  it("with the killed, the wounded, the soldiers, the hour, the place and the prize's people as they are", () => {
    const w = over("away"), s = ours(w).soldiers!; s.killed = 3; s.wounded = 5; s.led = false;
    const a = afterTheMorning(w);
    expect(a).toMatchObject({ how: "away", killed: 4, wounded: 11, soldiers: 47, soldiersHurt: 5, soldiersKilled: 3, kergoat: true, over: 9, wind: 45, hurt: false, hailed: "counted", hermine: { by: "Mr Lisle", men: 20, left: 1, papers: true }, counted: { line: 7 } });
    expect(a.lisle).toBeUndefined(); expect(a.where!.lat).toBeCloseTo(48.45, 1);
    expect(afterTheMorning(over("retaken"))).toMatchObject({ hermine: null, lisle: "taken", prisoners: 20 });
    expect(afterTheMorning(over("away", { fell: true }))).toMatchObject({ lisle: "hurt", hermine: { by: "a master's mate" } });
  });
  it("and the ship as she is aloft: what there is a spare for is bent again, and what is gone is gone, at the chart as in the fight", () => {
    const w = over("left"), me = ours(w); carryAway(me.ship, me.cls, "main-topgallant"); me.ship.sails["fore-topsail"]!.lost = true; me.ship.sails["main-topsail"]!.holes = 0.3;
    const a = afterTheMorning(w); expect(a).toMatchObject({ hurt: true, aloft: { gone: ["main-topgallant"], away: [] } }); expect(a.aloft!.sails["fore-topsail"]).toBeUndefined();
    const at = newsLevel(1, { news: onFromTheMorning(1, a).flow.news }), whole = craftOf(newsLevel(1), { kn: 16 })[0]!, hers = craftOf(at, { kn: 16 })[0]!;
    expect(ours(at).ship.sectionsLost["main-topgallant"]).toBe(true); expect(hers.hurt).toBe(true); expect(hers.speeds.at(-1)![1]).toBeLessThan(whole.speeds.at(-1)![1]);
    expect(at.t).toBe((16 + 10) * 3600); expect(at.levelOrders!.notes!.find((n) => n.head === "The ship")!.text).toMatch(/main topgallant mast is gone.*main topsail has been shot through/);
  });
});

describe("the count of the killed and wounded", () => {
  it("is the surgeon's last, on the day's paper and on the table: men are hit, and die, after she is carried", () => {
    const w = over("away"), r = rulingsOf(ours(w)); r.killed = 9; r.wounded = 19;
    expect(picketReport(w).join(" ")).toMatch(/nine killed and nineteen wounded/); expect(afterTheMorning(w)).toMatchObject({ killed: 9, wounded: 19 });
  });
});
describe("a brig that was let by and gone after", () => {
  it("is told of as a chase, and not as gone in half an hour", () => {
    const w = over("by", { hailed: false }), p = w.picket!; delete p.action; delete p.watch!.fought; p.watch!.told.by = w.t - 3 * 3600;
    expect(picketReport(w).join(" ")).toMatch(/you go after her\. At the end of three hours you are no nearer/); p.watch!.told.by = w.t - 900; expect(picketReport(w).join(" ")).toMatch(/in half an hour there is nothing of her/);
  });
});

describe("the water that was in her when it was over", () => {
  it("is told of among his papers, and a dry well is not", () => {
    const ship = (t: number) => { const w = over("away"); ours(w).ship.water = t * 1000; return newsLevel(1, { news: onFromTheMorning(1, afterTheMorning(w)).flow.news }).levelOrders!.notes!.find((n) => n.head === "The ship")!.text; };
    expect(ship(0)).not.toMatch(/in the well/); expect(ship(112)).toMatch(/There were five feet \w+ inch(es)? in the well when it was over\./);
  });
});

describe("every paper of it", () => {
  it("reads whole, and agrees with the morning that was played", () => {
    for (const how of ["away", "left", "retaken", "by"] as const) for (const fell of [false, true]) for (const hailed of [false, true]) for (const soldiers of [0, 50]) {
      if (how === "by" && !hailed) continue;
      const w = over(how, { fell, hailed }), me = ours(w); if (!soldiers) delete me.soldiers;
      const { flow, result } = onFromTheMorning(1, afterTheMorning(w)), n = flow.news, notes = newsLevel(1, { news: n }).levelOrders!.notes!.map((x) => x.text).join("\n");
      const done = { ...n, t: 80, came: [{ t: 80, at: { kind: "port" as const, port: "plymouth" as const } }], own: { port: "plymouth" as const, left: 10, arrives: 80, letter: { number: "counted" as const, bound: "unknown" as const } } };
      const all = [...result.lines, notes, ...whatCameOfIt(done).flatMap((p) => p.lines)].join("\n").replace(/\s+/g, " "), what = `${how} ${fell} ${hailed} ${soldiers}`;
      expect(all, what).not.toMatch(/undefined|NaN|\bzero\b|last seen at nine|twenty-five of your people/); expect(all, what).toMatch(/seven strokes/);
      expect(/The Hermine is in Hamoaze/.test(all), what).toBe(how === "away"); expect(/Nothing has been heard yet of Mr Lisle/.test(all), what).toBe(how === "retaken" && !fell);
      expect(all, what).toMatch(/The wind was at northeast when the sun rose/); expect(/hailed that|hails that there is another sail/.test(all), what).toBe(!hailed);
    }
  });
});

describe("the two in one game", () => {
  const ended = (scenario: string, how: PicketEnd) => { const w = over(how); const s = createSession(w, { scenario, seed: 1, autoPause: "normal" }); s.dayEnded = true; return s; };
  it("the morning over, he goes on, or has it again; by itself the morning is as it was", () => {
    const on = ended(LEVEL_THREE, "away"); execute(on, "go on"); expect([on.quit, on.goOn]).toEqual([true, NEWS_LEVEL]);
    const again = ended(LEVEL_THREE, "away"); execute(again, "again"); expect(again.goOn).toBe(LEVEL_THREE);
    for (const s of [ended("picket", "away"), ended(LEVEL_THREE, "taken")]) { execute(s, "go on"); expect(s.goOn).toBeUndefined(); }
  });
  it("the slate, then the chart; and at the end of it all the morning again", () => {
    const { flow, result } = onFromTheMorning(1, afterTheMorning(over("left")));
    expect(result.lines.join("\n")).toMatch(/MR HEXT'S SLATE/); expect(newsSaid(flow, "").then).toEqual({ chart: true });
    flow.stage = { kind: "over" }; flow.most = 2; expect(newsSaid(flow, "1").then).toEqual({ morning: true }); flow.stage = { kind: "over" }; expect(newsSaid(flow, "2").then).toEqual({ menu: true });
  });
});

describe("the painting over the day's paper", () => {
  it("is of her signal where she has got by, if he saw it made; and of the prize where she is ours, holed and with no more of her masts gone than is painted", () => {
    const by = over("by"); expect(picketPicture(by)).toEqual({}); by.picket!.watch!.told.signal = 0; expect(picketPicture(by)).toEqual({ shows: "m3-signal" });
    const ours = over("away"); expect(picketPicture(ours)).toEqual({}); const her = ours.ships.find((v) => v.id === ours.picket!.her)!; her.ship.water = 20000; expect(picketPicture(ours)).toEqual({ shows: "m3-prize" });
    carryAway(her.ship, her.cls, "fore-topgallant"); expect(picketPicture(ours)).toEqual({ shows: "m3-prize-mast" }); carryAway(her.ship, her.cls, "main-top"); expect(picketPicture(ours)).toEqual({});
    for (const how of ["left", "retaken", "taken"] as const) { const w = over(how); w.picket!.watch!.told.signal = 0; expect(picketPicture(w), how).toEqual({}); }
  });
});
