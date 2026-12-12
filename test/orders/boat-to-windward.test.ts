/**
 * Ticket T24 (the playtest, item 10): a boat sent to a prize to windward was slow to reach her: 25 minutes to one 3 cables
 * to windward (seed 1), over two hours from a cable and a half (seed 4, umpires), circling her under sail and missing her
 * side. A boat pulls the last stretch under oars, her sails down, as boats did.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { boatsReport, hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}
const taken = (id: string) => (es: GameEvent[]) => es.some((e) => e.type === "PrizeTaken" && e.data?.vessel === id);

/** The sloop lying to, the boat hoisted out; the Sainte-Anne struck `cables` dead to windward of her. */
function scene(boat: string, cables: number): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w, boat).ok) throw new Error("no boat");
  run(w, 1200, (es) => es.some((e) => e.type === "BoatHoistedOut" && e.data?.boat === boat));
  const sa = ship(w, "sainte-anne"), from = (w.wind.meanDir * Math.PI) / 180, me = ours(w).ship;
  Object.assign(sa.ship, { x: me.x + cables * CABLE * Math.sin(from), y: me.y + cables * CABLE * Math.cos(from), u: 0, v: 0 });
  const cv = w.convoy!.vessels.find((x) => x.id === "sainte-anne")!;
  cv.state = "struck"; cv.believes = "enemy";
  showColours(sa, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, sa);
  return w;
}

describe("a boat to a prize to windward (ticket T24)", () => {
  for (const boat of ["first-cutter", "jolly-boat"]) {
    it(`the ${boat} reaches a prize 3 cables to windward within 20 minutes`, () => {
      const w = scene(boat, 3);
      expect(possess(w, "sainte-anne", boat)).toMatchObject({ ok: true });
      const t0 = w.t;
      run(w, 3600, taken("sainte-anne"));
      expect(w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.state).toBe("taken");
      expect(w.t - t0).toBeLessThan(20 * 60);
    });

    it(`the ${boat} reaches a prize a cable and a half to windward within 12 minutes`, () => {
      const w = scene(boat, 1.5);
      possess(w, "sainte-anne", boat);
      run(w, 30);
      expect(boatsReport(w, (s) => `${s / 60} min`)).toMatch(/is pulling for the Sainte-Anne$/);
      const t0 = w.t;
      run(w, 3600, taken("sainte-anne"));
      expect(w.convoy!.vessels.find((x) => x.id === "sainte-anne")!.state).toBe("taken");
      expect(w.t - t0).toBeLessThan(12 * 60);
      expect(officerOf(w, boat)).toBeTruthy();
    });
  }
});
