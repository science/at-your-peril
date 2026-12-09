/**
 * The sham fight (docs/design/gunnery.md, model 7; D11): the Circe hove to two miles beyond a start
 * line fills and comes on as the Apollo crosses it. Finished when the umpires rule her beaten;
 * failed when they rule us beaten, when both ships have spent their powder, or when the time allowed
 * runs out. Closing within half a cable is a foul and costs fifteen minutes, as a hard blow does.
 */
import { describe, expect, it } from "vitest";
import { allowedFor, createTrial } from "../../src/exercise/trials.ts";
import { createBoard } from "../../src/exercise/board.ts";
import { finishedResult } from "../../src/exercise/result.ts";
import { trialOrders } from "../../src/exercise/orders.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { stepWorld, ours, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const CABLE = 185.2, MILE = 1852;
const circe = (w: World): Vessel => w.ships.find((v) => v.id === "circe")!;
const range = (w: World) => Math.hypot(ours(w).ship.x - circe(w).ship.x, ours(w).ship.y - circe(w).ship.y);
/** Step until `until` holds, or `limit` seconds pass; every event of ours. */
function run(w: World, limit: number, until: (e: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (const end = w.t + limit; w.t < end; ) { const ev = stepWorld(w); all.push(...ev); if (until(ev)) break; }
  return all;
}
/** Her ruled beaten: a third of her people out of action. */
const beat = (v: Vessel) => { v.rulings = { out: { marines: 50, "sail-trimmers": 50 }, dismounted: [], cut: [], leaks: 0, log: [], touched: { sails: [], sections: [] } }; };

describe("the sham-fight trial", () => {
  it("lays the Circe hove to two miles beyond the start line, cleared for action and waiting; ten rounds of blank a gun for each ship", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    const ex = w.exercise!, c = circe(w);
    expect(ex.kind).toBe("engage");
    expect(c.cls.id).toBe("thames");
    expect(captainOf(c)!.fighting).toBe(false);
    expect(Math.abs(c.ship.u)).toBeLessThan(0.5);
    expect(range(w) / MILE).toBeGreaterThan(1.9);
    expect(range(w) / MILE).toBeLessThan(3);
    expect(gunsOf(ours(w)).powder).toMatchObject({ blank: true, issued: 10 * ours(w).cls.armament!.length });
    expect(gunsOf(c).powder).toMatchObject({ blank: true, issued: 10 * c.cls.armament!.length });
    expect(c.quarters?.readyAt).toBe(0);
  });

  it("draws her side of the line, to windward or to leeward, from the day's dice", () => {
    const sides = new Set<number>();
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const w = createTrial("sham-fight", seed, { par: false }), c = circe(w).ship, wind = (w.wind.meanDir * Math.PI) / 180;
      sides.add(Math.sign((c.x - ours(w).ship.x) * Math.sin(wind) + (c.y - ours(w).ship.y) * Math.cos(wind)));
    }
    expect(sides).toEqual(new Set([1, -1]));
  });

  it("sets her captain fighting as we cross the start line", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    const ev = run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    expect(ev.map((e) => e.type)).toContain("StartCrossed");
    expect(captainOf(circe(w))!.fighting).toBe(true);
  });

  it("is finished when the umpires rule her beaten, and accomplished inside the time allowed", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    beat(circe(w));
    const ev = run(w, 5, (e) => e.some((x) => x.type === "Finished"));
    const fin = ev.find((e) => e.type === "Finished")!;
    expect(fin).toBeDefined();
    expect(describeEvent(fin, w)).toMatch(/Circe/);
    const r = finishedResult(w.exercise!);
    expect(r.accomplished).toBe(true);
    expect(r.engage).toMatchObject({ menOut: 0, gunsOut: 0, fouls: 0 });
  });

  it("stands her captain down as she strikes: no more firing, the retreat beaten, hove to", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    run(w, 60);
    beat(circe(w));
    run(w, 5, (e) => e.some((x) => x.type === "Finished"));
    run(w, 5);
    const c = circe(w);
    expect(captainOf(c)!.fighting).toBe(false);
    expect(c.quarters).toBeNull();
    expect(gunsOf(c).fire ?? null).toBeNull();
    expect(c.order?.spec.kind).toBe("heave-to");
  });

  it("sails the course across the start line toward her, once, and gives over the ship beyond it (P9 matches: he turned back across it)", async () => {
    const { issueOrder } = await import("../../src/orders/orders.ts");
    const { lineCrossing } = await import("../../src/core/marks.ts");
    for (const seed of [1, 2, 3, 4]) {
      const w = createTrial("sham-fight", seed, { par: false });
      const ex = w.exercise as { engage: { start: [string, string] } };
      const [a, b] = ex.engage.start.map((id) => w.objects.find((o) => o.id === id)!);
      issueOrder(w, { kind: "sail-course" });
      let crossings = 0;
      for (const end = w.t + 900; w.t < end; ) {
        const p0 = { x: ours(w).ship.x, y: ours(w).ship.y };
        stepWorld(w);
        if (lineCrossing(a!, b!, p0, ours(w).ship) !== 0) crossings++;
        if (!ours(w).order && crossings) break;
      }
      expect(crossings, `seed ${seed}`).toBe(1);
      expect(ours(w).order ?? null, `seed ${seed}: the course done`).toBeNull();
      expect(range(w), `seed ${seed}: no farther from her than at the line`).toBeLessThan(2.2 * MILE);
    }
  }, 300_000);

  it("ceases our fire as she strikes (P9 matches: the guns fired on for minutes, the umpire ruling hits)", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    run(w, 60);
    beatToQuarters(w);
    ours(w).quarters!.readyAt = 0;
    gunsOf(ours(w)).fire = "as-they-bear";
    run(w, 1);
    expect(gunsOf(ours(w)).fire).toBe("as-they-bear");
    beat(circe(w));
    const ev = run(w, 5, (e) => e.some((x) => x.type === "Finished"));
    expect(gunsOf(ours(w)).fire ?? null).toBeNull();
    expect(describeEvent(ev.find((e) => e.type === "RuledBeaten")!, w)).toMatch(/hauled down her colours: cease firing!/);
  });

  it("is failed when the umpires rule us beaten, and she fights no more", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    beat(ours(w));
    const ev = run(w, 5, (e) => e.some((x) => x.type === "ExerciseFailed"));
    expect(ev.find((e) => e.type === "ExerciseFailed")?.data?.why).toBe("ruled beaten");
    expect(w.exercise!.result).toMatchObject({ accomplished: false, reason: "ruled beaten" });
    expect(captainOf(circe(w))!.fighting).toBe(false);
    // The user, 2026-12-08: a lost round, and the offer of a rematch: the level begun again is a new seed, a new fight.
    const said = describeEvent(ev.find((e) => e.type === "ExerciseFailed")!, w)!;
    expect(said).toMatch(/We have lost this round, sir\. If you want a rematch, the Admiralty will likely grant it/);
    expect(said).toMatch(/quit, and start the sham fight again: another day, another wind, another captain/);
  });

  it("is failed when both ships have spent their powder", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    for (const v of [ours(w), circe(w)]) { gunsOf(v).powder!.left = 0; for (const s of Object.values(gunsOf(v).state)) s.loaded = null; }
    const ev = run(w, 5, (e) => e.some((x) => x.type === "ExerciseFailed"));
    expect(ev.find((e) => e.type === "ExerciseFailed")?.data?.why).toBe("powder spent");
    expect(describeEvent(ev.find((e) => e.type === "ExerciseFailed")!, w)).toMatch(/rematch/);
  });

  it("run out of time, the rematch is offered too", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    expect(describeEvent({ t: 7200, type: "TimeExpired", significance: 3, data: { limit: 7200 } } as GameEvent, w)).toMatch(/time allowed is run out[\s\S]*rematch/);
  });

  it("in working up the rematch is the next day's: a new wind, and another captain", () => {
    const w = createBoard(1, { part: 3, par: false });
    expect(describeEvent({ t: 0, type: "ExerciseFailed", significance: 3, data: { why: "ruled beaten" } } as GameEvent, w)).toMatch(/rematch[\s\S]*end the day[\s\S]*tomorrow/);
    const circeOn = (day: number) => captainOf(createBoard(1, { part: 3, day, par: false }).ships.find((v) => v.id.endsWith("circe")))!.character;
    expect(circeOn(1)).toBeDefined();
    expect(circeOn(2)).not.toEqual(circeOn(1));
  });

  it("counts a closer approach than half a cable a foul, once each time, at fifteen minutes", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    run(w, 600, (e) => e.some((x) => x.type === "StartCrossed"));
    const c = circe(w).ship, me = ours(w).ship;
    c.x = me.x + 0.4 * CABLE; c.y = me.y;
    const ev = run(w, 2);
    expect(ev.filter((e) => e.type === "PenaltyTaken")).toHaveLength(1);
    expect(w.exercise!.progress.penalties).toBe(15 * 60);
  });

  it("has a par: the master and first lieutenant's own fight by the coded tactics, won inside the hour", () => {
    const w = createTrial("sham-fight", 2);
    const ex = w.exercise!;
    expect(ex.par).toBeGreaterThan(20 * 60);
    expect(ex.par).toBeLessThan(60 * 60);
    expect(ex.limit).toBe(allowedFor(ex.par));
    expect(ex.kind === "engage" && ex.parEngage).toMatchObject({ menOut: expect.any(Number), powderUsed: expect.any(Number) });
    expect(captainOf(circe(w))!.fighting).toBe(false); // the player's game untouched
    expect(ours(w).officer).toBeFalsy();
  });

  it("is ordered in the Port Admiral's words: blank powder, the umpires, the half cable", () => {
    const w = createTrial("sham-fight", 1, { par: false });
    const text = trialOrders(w).join("\n");
    expect(text).toMatch(/sham fight/);
    expect(text).toMatch(/blank/);
    expect(text).toMatch(/umpire/);
    expect(text).toMatch(/half a cable/);
    expect(text).toMatch(/No guns are to be shifted to the bow or stern ports.*broadsides/); // the user, 2026-12-08
    expect(text).toMatch(/Circe/);
  });
});
