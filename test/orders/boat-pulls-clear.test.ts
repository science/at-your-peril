/**
 * A boat pulling for a prize to windward pulls clear of our side first (tickets.md, T40; found by the T36 session at
 * seed 1 in the first command). With the prize within a pull and too near the wind to fetch, she casts off and pulls
 * (T24), and she lies on our lee side with our hull between her and the prize. She skipped the sheer off and turned
 * for the prize at once, so she scraped down our side ("The cutter has scraped down our starboard side, sir"). From
 * her davits or the booms as from tow, the cutter and the jolly boat: once she has left the side she never touches
 * us, nor comes within about ten metres of our hull, and she still reaches the prize.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { hoistOut, hoistOutToTow } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** Step up to `s` seconds, until `done` says so: the events. */
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}

/** The gap (m) between the boat's centre and the ship's hull, taken as her centreline from stern to bow less half her beam. */
function gapTo(me: Vessel, boat: Vessel): number {
  const s = me.ship, h = (s.heading * Math.PI) / 180, half = me.cls.hull.lwl / 2;
  const fx = Math.sin(h), fy = Math.cos(h);
  const along = Math.max(-half, Math.min(half, (boat.ship.x - s.x) * fx + (boat.ship.y - s.y) * fy));
  return Math.hypot(boat.ship.x - (s.x + fx * along), boat.ship.y - (s.y + fy * along)) - me.cls.hull.beam / 2;
}

/** The sloop lying to under bare poles, the boat in the water (alongside, or veered astern), the Sainte-Anne struck `cables` dead to windward. */
function scene(boat: string, tow: boolean, cables: number): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!(tow ? hoistOutToTow(w, boat) : hoistOut(w, boat)).ok) throw new Error("no boat");
  run(w, 1200, (es) => es.some((e) => (tow ? e.type === "BoatVeered" : e.type === "BoatHoistedOut") && e.data?.boat === boat));
  const sa = ship(w, "sainte-anne"), from = (w.wind.meanDir * Math.PI) / 180, me = ours(w).ship;
  Object.assign(sa.ship, { x: me.x + cables * CABLE * Math.sin(from), y: me.y + cables * CABLE * Math.cos(from), u: 0, v: 0 });
  cv(w, "sainte-anne").state = "struck";
  cv(w, "sainte-anne").believes = "enemy";
  showColours(sa, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, sa);
  return w;
}

describe("a boat pulling for a prize to windward (T40)", () => {
  for (const boat of ["first-cutter", "jolly-boat"]) {
    for (const tow of [false, true]) {
      for (const cables of [1.5, 3]) {
        it(`the ${boat}${tow ? ", sent from tow," : ""} pulls clear of our side before she turns for a prize ${cables} cables to windward`, () => {
          const w = scene(boat, tow, cables), me = ours(w);
          expect(possess(w, "sainte-anne", boat)).toMatchObject({ ok: true });
          let castOff = -1, left = -1, closest = Infinity, closestAt = -1, pulled = false, takenAt = -1;
          const touches: GameEvent[] = [], trace: string[] = [];
          const end = w.t + 30 * 60;
          while (w.t < end && takenAt < 0) {
            const es = run(w, 1);
            if (es.some((e) => e.type === "PrizeTaken" && e.data?.vessel === "sainte-anne")) takenAt = w.t;
            const b = ship(w, boat), o = officerOf(w, boat);
            if (castOff < 0 && o?.duty === "possessing") castOff = w.t;
            if (castOff < 0) continue;
            pulled ||= !!o?.oars;
            touches.push(...es.filter((e) => e.type === "ContactStarted" && e.data?.object === boat));
            const gap = gapTo(me, b);
            if (left < 0 && gap >= 10) left = w.t;
            if (left >= 0 && gap < closest) { closest = gap; closestAt = w.t; }
            if (w.t - castOff <= 180) trace.push(`+${Math.round(w.t - castOff)} gap ${gap.toFixed(1)} hdg ${Math.round(b.ship.heading)} u ${b.ship.u.toFixed(1)} oars ${!!o?.oars} clear ${!!o?.clear}`);
          }
          const why = `closest ${closest.toFixed(1)} m at +${Math.round(closestAt - castOff)} s; left the side at +${Math.round(left - castOff)} s\n${trace.join("\n")}`;
          expect(castOff, "never cast off").toBeGreaterThan(0);
          expect(pulled, "she did not pull").toBe(true);
          expect(touches.map((e) => `+${Math.round(e.t - castOff)} s: ${e.data?.part} ${e.data?.side}`), why).toEqual([]);
          expect(left - castOff, why).toBeLessThan(90);
          expect(closest, why).toBeGreaterThanOrEqual(9.5);
          expect(takenAt, "the prize was not taken").toBeGreaterThan(0);
        });
      }
    }
  }
});
