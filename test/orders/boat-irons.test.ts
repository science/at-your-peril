/**
 * Ticket T41: a boat in irons stays there, and the ship does not give way to her own boat. Found in the first command
 * at seed 1 (the T40 session): the cutter, away to her prize, lay head to wind with no way and could not get out, and
 * the sloop keeping station turned onto her. A boat's crew put out oars and pull her head round; the master gives way
 * to a boat of ours that cannot.
 */
import { describe, expect, it } from "vitest";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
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

/** The sloop lying to, `boat` hoisted out and sent to the Sainte-Anne, struck six cables off on `bearing` from the wind. */
function sent(boat: string, bearing: number): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w, boat).ok) throw new Error("no boat");
  run(w, 1200, (es) => es.some((e) => e.type === "BoatHoistedOut" && e.data?.boat === boat));
  const me = ours(w).ship, sa = ship(w, "sainte-anne"), b = ((w.wind.meanDir + bearing) * Math.PI) / 180;
  Object.assign(sa.ship, { x: me.x + 6 * CABLE * Math.sin(b), y: me.y + 6 * CABLE * Math.cos(b), u: 0, v: 0 });
  const cv = w.convoy!.vessels.find((x) => x.id === "sainte-anne")!;
  cv.state = "struck"; cv.believes = "enemy";
  showColours(sa, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, sa);
  expect(possess(w, "sainte-anne", boat)).toMatchObject({ ok: true });
  for (let i = 0; i < 2400 && !officerOf(w, boat)?.clear; i++) stepWorld(w);
  return w;
}

describe("a boat in irons (T41)", () => {
  for (const boat of ["first-cutter", "jolly-boat"]) for (const side of [1, -1]) {
    it(`the ${boat}, head to wind with no way (${side > 0 ? "wind a little on her starboard bow" : "on her larboard bow"}), has her head off and way on within 40 s, and takes her prize`, () => {
      const w = sent(boat, 90);
      const c = ship(w, boat);
      Object.assign(c.ship, { heading: (w.wind.meanDir - side * 3 + 360) % 360, u: 0, v: 0, r: 0 });
      c.crew.manoeuvre = null;
      const t0 = w.t;
      let out: number | null = null;
      const es = run(w, 1800, (all) => {
        if (out === null && Math.abs(norm180(w.wind.meanDir - c.ship.heading)) > 60 && c.ship.u > 0.5) out = w.t - t0;
        return all.some((e) => e.type === "PrizeTaken");
      });
      expect(out).not.toBeNull();
      expect(out!).toBeLessThan(40);
      expect(es.some((e) => e.type === "PrizeTaken")).toBe(true);
    });
  }

  // T42: no waiting in irons. Her oars go out as soon as she lies head to wind with no way, not after 20 s.
  for (const boat of ["first-cutter", "jolly-boat"]) {
    it(`the ${boat}, head to wind with no way, is out of irons within 20 s`, () => {
      const w = sent(boat, 90);
      const c = ship(w, boat);
      Object.assign(c.ship, { heading: (w.wind.meanDir - 3 + 360) % 360, u: 0, v: 0, r: 0 });
      c.crew.manoeuvre = null;
      const t0 = w.t;
      let out: number | null = null;
      run(w, 60, () => {
        if (out === null && Math.abs(norm180(w.wind.meanDir - c.ship.heading)) > 60 && c.ship.u > 0.5) out = w.t - t0;
        return out !== null;
      });
      expect(out).not.toBeNull();
      expect(out!).toBeLessThan(20);
    });
  }
});
