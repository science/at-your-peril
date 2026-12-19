/**
 * The god view of the opposing captain (the-opposing-captain.md, P6): the frame carries his mind (his
 * plan and how it goes, the decision in hand and the last taken, his dead reckoning of our ship) and
 * each ship's damage as the umpires rule it. Neither is for the player: the captain's-eye setting of
 * the page leaves them out (test/viz/eye.test.ts).
 */
import { describe, expect, it } from "vitest";
import { snapshot } from "../../src/inspect/frame.ts";
import { PLANS } from "../../src/orders/captain.ts";
import { rule } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { engaged, sail, shamFight } from "../orders/support.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { drillPace } from "../../src/crew/gun-drill.ts";

const ship = (w: World, id: string) => snapshot(w).ships.find((s) => s.id === id)!;

describe("his mind in the frame", () => {
  it("carries his temperament, belief, plan, the last decision taken and by whom, and his reckoning of our ship", () => {
    const { w } = shamFight();
    sail(w, 60);
    const m = ship(w, "circe").mind!;
    expect(m).toMatchObject({ enemy: "apollo", temperament: "eager", believes: "smart", fighting: true });
    expect(PLANS).toContain(m.plan!.kind);
    expect(m.plan!.since).toBeLessThanOrEqual(w.t);
    expect(m.last).toMatchObject({ by: "rules" });
    expect(Object.keys(m.last!.probs).length).toBeGreaterThan(0);
    expect(m.last!.probs[m.last!.chosen]).toBeGreaterThan(0);
    // His reckoning of the Apollo: from where she is now, ahead on her course and speed.
    expect(m.reckoning.length).toBeGreaterThan(2);
    expect(Math.hypot(m.reckoning[0]!.x - ours(w).ship.x, m.reckoning[0]!.y - ours(w).ship.y)).toBeLessThan(1);
  });

  it("carries his character and what he has learned of us, when he has one (captain-by-the-labels.md, V4 and V5)", () => {
    const character = { doctrine: 0.75, range: 0.9, alarm: 70, think: 1.2, hold: 3 };
    const { w } = shamFight({ captain: { character } });
    sail(w, 30);
    const m = ship(w, "circe").mind!;
    expect(m.character).toEqual(character);
    expect(m.learnt).toMatchObject({ crossings: expect.any(Number), foresee: 70 });
    expect(ship(shamFight().w, "circe").mind!.character).toBeUndefined();
  });

  it("is absent for our own ship, and for a ship with no captain", () => {
    const { w } = shamFight();
    sail(w, 5);
    expect(ship(w, "apollo").mind).toBeUndefined();
    expect(snapshot(engaged()).ships.find((s) => s.id === "target")!.mind).toBeUndefined();
  });
});

describe("the damage in the frame", () => {
  it("carries the umpires' rulings on a ship: men out by group, guns dismounted, braces cut, beaten", () => {
    const w = engaged({ south: 300 });
    const v = w.ships.find((x) => x.id === "target")!;
    for (let i = 0; i < 6; i++) rule(w, v, { by: ours(w).id, gun: "upper-starboard-7", target: "target", shot: "round", notional: true, speed: 450, from: { x: ours(w).ship.x, y: ours(w).ship.y }, pellets: 1, part: "hull", face: "side", side: "larboard", u: 0, z: 2.2, below: false, raking: false } as never);
    const d = ship(w, "target").damage!;
    expect(d.menOut).toBeGreaterThan(0);
    expect(d.complement).toBe(v.cls.complement);
    expect(Object.values(d.out).reduce((a, b) => a + b, 0)).toBe(d.menOut);
    expect(d.beaten).toBeNull();
    expect(ship(w, "apollo").damage).toBeUndefined();
  });

  it("in real damage, carries what her captain has been told beside the truth, and the men told that make him strike (real-damage.md, step 7)", () => {
    const w = engaged({ south: 300 });
    const v = w.ships.find((x) => x.id === "target")!;
    expect(ship(w, "target").damage?.told).toBeUndefined();
    w.damage = "real";
    for (let i = 0; i < 6; i++) rule(w, v, { by: ours(w).id, gun: "upper-starboard-7", target: "target", shot: "round", notional: true, speed: 450, from: { x: ours(w).ship.x, y: ours(w).ship.y }, pellets: 1, part: "hull", face: "side", side: "larboard", u: 0, z: 2.2, below: false, raking: false } as never);
    const d = ship(w, "target").damage!;
    expect(d.told).toBeDefined();
    expect(d.told!.men).toBeLessThanOrEqual(d.menOut);
    expect(d.told!.pending).toBeGreaterThanOrEqual(0);
    expect(d.told!.strikeAtMen).toBeGreaterThan(0);
  });

  it("carries each ball's sweep through her for a few seconds, in her own frame, to draw on her hull (raking-fire.md, R6)", () => {
    const w = engaged({ south: 300 });
    const v = w.ships.find((x) => x.id === "target")!;
    rule(w, v, { by: ours(w).id, gun: "upper-starboard-7", target: "target", shot: "round", notional: true, speed: 450, from: { x: ours(w).ship.x, y: ours(w).ship.y }, pellets: 1, part: "hull", face: "stern", side: "starboard", u: -20.75, w: 1, z: 2.6, dir: { x: 1, y: 0, z: 0 }, below: false, raking: true, inc: 0 } as never);
    const sw = ship(w, "target").damage!.sweeps;
    expect(sw).toHaveLength(1);
    expect(sw[0]).toMatchObject({ raking: true, age: 0 });
    expect(sw[0]!.from.x).toBeCloseTo(-20.75, 0);
    expect(sw[0]!.to.x - sw[0]!.from.x).toBeGreaterThan(30);
    sail(w, 12);
    expect(ship(w, "target").damage!.sweeps).toHaveLength(0);
  });

  it("carries a drawn French crew's figures and her gun crews' pace against an average crew's (french-crews.md, T98)", () => {
    const w = createFirstCommand(4);
    const vig = w.ships.find((v) => v.id === "vigilante")!.ship.crew;
    const crew = ship(w, "vigilante").mind!.crew!;
    expect(crew).toEqual({ gunnery: vig.gunnery, training: vig.training, seamanship: vig.seamanship, master: vig.master, stays: vig.stays, pace: drillPace(vig.gunnery!) });
    expect(ship(shamFight().w, "circe").mind!.crew).toBeUndefined();
  });
});
